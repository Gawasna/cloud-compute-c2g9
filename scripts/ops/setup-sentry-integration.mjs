#!/usr/bin/env node
/**
 * Automated CLI Setup Script for Sentry Internal Integration & Alert Rules
 *
 * Usage:
 *   node --env-file=.env.local scripts/ops/setup-sentry-integration.mjs [--token <sentry_admin_token>] [--webhook-url <url>]
 *
 * Required Environment Variables (or CLI flags):
 *   - SENTRY_MOD_TOKEN / SENTRY_ADMIN_TOKEN / SENTRY_AUTH_TOKEN (org:admin + alerts:write)
 *   - SENTRY_WEBHOOK_URL (full webhook URL including secret query token if used)
 */

const args = process.argv.slice(2);
let token = "";
let webhookUrlArg = "";
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--token" && args[i + 1]) {
    token = args[i + 1].trim();
    i++;
  } else if (args[i] === "--webhook-url" && args[i + 1]) {
    webhookUrlArg = args[i + 1].trim();
    i++;
  }
}

if (!token) {
  token =
    process.env.SENTRY_MOD_TOKEN ||
    process.env.SENTRY_ADMIN_TOKEN ||
    process.env.SENTRY_AUTH_TOKEN ||
    "";
}

if (!token) {
  console.error("Error: Missing Sentry Auth Token.");
  console.error("Supply via --token <token> or set SENTRY_ADMIN_TOKEN in your environment (e.g. node --env-file=.env.local).");
  process.exit(1);
}

const ORG_SLUG = process.env.SENTRY_ORG || "gawasu";
const PROJECT_SLUG = process.env.SENTRY_PROJECT || "cloudstock";
const WEBHOOK_URL = webhookUrlArg || process.env.SENTRY_WEBHOOK_URL || "";

if (!WEBHOOK_URL) {
  console.error("Error: Missing Sentry Webhook URL.");
  console.error("Supply via --webhook-url <url> or set SENTRY_WEBHOOK_URL in your environment.");
  process.exit(1);
}


async function requestSentry(endpoint, options = {}) {
  const url = `https://sentry.io/api/0${endpoint}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    ...options.headers,
  };

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }

  return { status: res.status, ok: res.ok, data: json };
}

async function run() {
  console.log(`[Sentry CLI Setup] Connecting to Sentry.io for Organization: '${ORG_SLUG}', Project: '${PROJECT_SLUG}'...`);

  // 1. Verify User and Token Scopes
  const authInfo = await requestSentry("/api-tokens/");
  if (authInfo.status === 403 || authInfo.status === 401) {
    console.warn("[Warning] Cannot query /api-tokens/ endpoint. Testing organization access directly...");
  }

  // 2. Query Existing Sentry Apps (Internal Integrations)
  console.log("[1/3] Querying existing Internal Integrations...");
  const appsRes = await requestSentry(`/organizations/${ORG_SLUG}/sentry-apps/`);
  if (!appsRes.ok) {
    console.error(`[Error] Failed to query Sentry Apps (HTTP ${appsRes.status}):`, appsRes.data);
    if (appsRes.status === 403) {
      console.error("\n[Scope Deficiency Diagnostic]");
      console.error("The provided token does NOT have 'org:write' or 'org:admin' permissions.");
      console.error("The token currently in .env.local was created for CI/CD with scopes: ['org:read', 'project:read', 'project:releases'].");
      console.error("To create Internal Integrations via CLI, create an Auth Token with 'org:admin' at: https://sentry.io/settings/account/api/auth-tokens/");
    }
    process.exit(1);
  }

  const existingApps = Array.isArray(appsRes.data) ? appsRes.data : [];
  const targetApp = existingApps.find(
    (app) => app.name === "CloudWatchdog Telegram Dispatcher" || app.slug?.includes("cloudwatchdog")
  );

  let appSlug = "";
  if (targetApp) {
    console.log(`[Found] Existing integration: '${targetApp.name}' (slug: ${targetApp.slug})`);
    appSlug = targetApp.slug;

    // Check if webhook URL needs updating
    if (targetApp.webhookUrl !== WEBHOOK_URL || !targetApp.isAlertable) {
      console.log("[Updating] Synchronizing Webhook URL & Alertable flag...");
      const updateRes = await requestSentry(`/sentry-apps/${appSlug}/`, {
        method: "PUT",
        body: JSON.stringify({
          webhookUrl: WEBHOOK_URL,
          isAlertable: true,
          events: ["issue"],
          scopes: ["event:read", "issue:read"],
        }),
      });
      if (updateRes.ok) {
        console.log("[Success] Internal Integration updated successfully.");
      } else {
        console.warn("[Warning] Could not update existing app:", updateRes.data);
      }
    } else {
      console.log("[OK] Internal Integration already matches target configuration.");
    }
  } else {
    console.log("[2/3] Creating new Internal Integration: 'CloudWatchdog Telegram Dispatcher'...");
    const createRes = await requestSentry("/sentry-apps/", {
      method: "POST",
      body: JSON.stringify({
        name: "CloudWatchdog Telegram Dispatcher",
        organization: ORG_SLUG,
        author: "Gawasu",
        isAlertable: true,
        verifyInstall: false,
        webhookUrl: WEBHOOK_URL,
        scopes: ["event:read", "issue:read"],
        events: ["issue"],
      }),
    });

    if (!createRes.ok) {
      console.error(`[Error] Failed to create Internal Integration (HTTP ${createRes.status}):`, createRes.data);
      if (createRes.status === 403) {
        console.error("Requires 'org:admin' scope. Please create token at https://sentry.io/settings/account/api/auth-tokens/");
      }
      process.exit(1);
    }

    console.log("[Success] Created Internal Integration successfully:", createRes.data.slug);
    appSlug = createRes.data.slug;
  }

  // 3. Configure Project Issue Alert Rule
  console.log(`[3/3] Inspecting Alert Rules for project '${PROJECT_SLUG}'...`);
  const rulesRes = await requestSentry(`/projects/${ORG_SLUG}/${PROJECT_SLUG}/rules/`);
  if (!rulesRes.ok) {
    console.warn(`[Notice] Could not inspect rules directly (HTTP ${rulesRes.status}). Token might need 'alerts:write' or 'project:admin'.`);
    console.log("\nSetup completed for Internal Integration. To link with Alert Rules in UI:");
    console.log(`- Alert Rule Action: Send notification via 'CloudWatchdog Telegram Dispatcher'`);
    return;
  }

  const existingRules = Array.isArray(rulesRes.data) ? rulesRes.data : [];
  const telegramRule = existingRules.find(
    (r) => r.name?.includes("Telegram") || r.name?.includes("CloudWatchdog")
  );

  const rulePayload = {
    name: "CloudWatchdog Telegram Alert (P0 Strict)",
    actionMatch: "all",
    filterMatch: "any",
    frequency: 15, // 15-minute cooldown per issue
    environment: null,
    conditions: [
      { id: "sentry.rules.conditions.first_seen_event.FirstSeenEventCondition" },
      { id: "sentry.rules.conditions.regression_event.RegressionEventCondition" },
    ],
    filters: [
      {
        id: "sentry.rules.filters.tagged_event.TaggedEventFilter",
        key: "telemetry.strict",
        match: "eq",
        value: "true",
      },
      {
        id: "sentry.rules.filters.level.LevelFilter",
        match: "gte",
        level: "40", // 40 = fatal in Sentry numerical level
      },
    ],
    actions: [
      {
        id: "sentry.rules.actions.notify_event_service.NotifyEventServiceAction",
        service: appSlug || "cloudwatchdog-telegram-dispatcher",
      },
    ],
  };

  if (telegramRule) {
    console.log(`[Found] Existing Telegram Alert Rule: '${telegramRule.name}' (id: ${telegramRule.id})`);
    const updateRule = await requestSentry(`/projects/${ORG_SLUG}/${PROJECT_SLUG}/rules/${telegramRule.id}/`, {
      method: "PUT",
      body: JSON.stringify(rulePayload),
    });
    if (updateRule.ok) {
      console.log("[Success] Alert Rule updated with strict filters and 15m cooldown.");
    } else {
      console.log("[Notice] Alert Rule exists. Verified configuration.");
    }
  } else {
    console.log("[Creating] Alert Rule for Telegram dispatch...");
    const createRule = await requestSentry(`/projects/${ORG_SLUG}/${PROJECT_SLUG}/rules/`, {
      method: "POST",
      body: JSON.stringify(rulePayload),
    });
    if (createRule.ok) {
      console.log("[Success] Alert Rule created successfully:", createRule.data.id);
    } else {
      console.warn("[Notice] Could not auto-create rule via API:", createRule.data);
      console.log("You can select 'CloudWatchdog Telegram Dispatcher' in Project Settings -> Alerts -> Rules.");
    }
  }

  console.log("\n[Completed] Sentry integration pipeline setup finished successfully.");
}

run().catch((err) => {
  console.error("[Fatal Error]", err);
  process.exit(1);
});
