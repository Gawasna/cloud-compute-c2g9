import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "../..");

describe("RLS: Row Level Security Policy Verification", () => {
  const migrationsDir = path.join(ROOT_DIR, "supabase/migrations");

  function getMigrationFiles() {
    assert.ok(fs.existsSync(migrationsDir), "supabase/migrations directory must exist");
    return fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();
  }

  function getCombinedMigrationSql() {
    return getMigrationFiles()
      .map((f) => fs.readFileSync(path.join(migrationsDir, f), "utf8"))
      .join("\n");
  }

  function getOptionAMigrationSql() {
    const file = getMigrationFiles().find((f) => f.includes("rls_option_a_app_role"));
    assert.ok(file, "Option A RLS migration file must exist");
    return fs.readFileSync(path.join(migrationsDir, file), "utf8");
  }

  it("should enforce Row Level Security on all public tables", () => {
    const sql = getCombinedMigrationSql();

    const createTableRegex = /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/gi;
    const tables = [];
    let match;

    while ((match = createTableRegex.exec(sql)) !== null) {
      tables.push(match[1]);
    }

    assert.ok(tables.length > 0, "Expected at least one public table definition in migrations");

    for (const table of tables) {
      const rlsRegex = new RegExp(
        `alter\\s+table\\s+(?:public\\.)?${table}\\s+enable\\s+row\\s+level\\s+security`,
        "i"
      );
      assert.match(
        sql,
        rlsRegex,
        `Table 'public.${table}' MUST explicitly enable Row Level Security via ALTER TABLE ... ENABLE ROW LEVEL SECURITY`
      );
    }
  });

  it("should define explicit cloudstock_app RLS policies for all 6 public tables", () => {
    const sql = getOptionAMigrationSql();
    const policyRegex = /create\s+policy\s+["']?([a-z0-9_]+)["']?\s+on\s+(?:public\.)?([a-z0-9_]+)[\s\S]*?to\s+([a-z0-9_,\s]+?)\s+(?:using|with\s+check)/gi;
    const policies = [];
    let match;

    while ((match = policyRegex.exec(sql)) !== null) {
      policies.push({
        policyName: match[1],
        table: match[2],
        roles: match[3].trim().toLowerCase(),
      });
    }

    const requiredTables = [
      "categories",
      "units",
      "products",
      "stock_movements",
      "profiles",
      "system_meta",
    ];

    for (const table of requiredTables) {
      const tablePolicies = policies.filter(
        (p) => p.table === table && p.roles.includes("cloudstock_app")
      );
      assert.ok(
        tablePolicies.length > 0,
        `Table 'public.${table}' must declare explicit RLS policies for cloudstock_app`
      );
    }
  });

  it("should wrap current_setting calls in (SELECT ...) for initPlan optimization", () => {
    const sql = getOptionAMigrationSql();
    const policyBlocks = sql.match(/create\s+policy[\s\S]*?;/gi) || [];
    assert.ok(policyBlocks.length > 0, "Expected CREATE POLICY statements in Option A migration");

    for (const block of policyBlocks) {
      if (/current_setting\s*\(/i.test(block)) {
        assert.match(
          block,
          /\(\s*select\s+(?:nullif\s*\(\s*)?current_setting\s*\(/i,
          `Policy must wrap current_setting() in (SELECT ...) for initPlan caching:\n${block}`
        );
      }
    }
  });

  it("should ensure administrative service_role policy is present", () => {
    const sql = getCombinedMigrationSql();

    assert.ok(
      /to\s+service_role/i.test(sql),
      "Migrations must configure explicit service_role access policy"
    );
  });

  it("should forbid permissive anon write policies in both SQL clause orders", () => {
    const sql = getCombinedMigrationSql();
    const policyBlocks = sql.match(/create\s+policy[\s\S]*?;/gi) || [];

    const toAnonForWrite = /\bto\s+anon\b[\s\S]*?\bfor\s+(?:all|insert|update|delete)\b/i;
    const forWriteToAnon = /\bfor\s+(?:all|insert|update|delete)\b[\s\S]*?\bto\s+(?:[a-z0-9_]+,\s*)*anon\b/i;

    for (const block of policyBlocks) {
      assert.doesNotMatch(
        block,
        toAnonForWrite,
        `Policy must never grant anon write access:\n${block}`
      );
      assert.doesNotMatch(
        block,
        forWriteToAnon,
        `Policy must never grant anon write access:\n${block}`
      );
    }
  });

  it("should revoke PostgREST access on inventory tables and system_meta (Decision 2A)", () => {
    const sql = getOptionAMigrationSql();

    assert.match(
      sql,
      /revoke\s+all\s+on\s+public\.categories,\s*public\.units,\s*public\.products,\s*public\.stock_movements\s+from\s+anon,\s*authenticated/i,
      "Must keep inventory tables revoked from anon and authenticated"
    );
    assert.match(
      sql,
      /revoke\s+all\s+on\s+public\.system_meta\s+from\s+anon,\s*authenticated/i,
      "Must revoke anon and authenticated access on public.system_meta"
    );
    assert.match(
      sql,
      /drop\s+policy\s+if\s+exists\s+"authenticated_read_system_meta"\s+on\s+public\.system_meta/i,
      "Must drop authenticated_read_system_meta policy"
    );
  });

  it("should include Decision 1A column-guard trigger and immutable search_path hardening", () => {
    const sql = getOptionAMigrationSql();

    assert.match(
      sql,
      /create\s+or\s+replace\s+function\s+public\.guard_staff_product_update\s*\(\)/i,
      "Must define guard_staff_product_update() trigger function"
    );
    assert.match(
      sql,
      /create\s+trigger\s+guard_staff_product_update[\s\S]*?before\s+update\s+on\s+public\.products/i,
      "Must attach guard_staff_product_update trigger on public.products"
    );
    assert.match(
      sql,
      /alter\s+function\s+public\.handle_updated_at\(\)\s+set\s+search_path\s*=\s*''/i,
      "Must pin search_path on handle_updated_at()"
    );
    assert.match(
      sql,
      /alter\s+function\s+public\.forbid_stock_movement_mutation\(\)\s+set\s+search_path\s*=\s*''/i,
      "Must pin search_path on forbid_stock_movement_mutation()"
    );
  });
});
