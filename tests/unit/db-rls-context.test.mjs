import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyRlsSession,
  getRlsContext,
  runWithRlsContext,
} from "../../src/lib/db/rls-context.ts";

describe("Unit: RLS AsyncLocalStorage context & session setup", () => {
  it("returns undefined outside any RLS context", () => {
    assert.equal(getRlsContext(), undefined);
  });

  it("propagates userId and role through nested async calls", async () => {
    const result = await runWithRlsContext(
      { userId: "11111111-1111-4111-8111-111111111111", role: "admin" },
      async () => {
        await new Promise((r) => setTimeout(r, 10));
        return getRlsContext();
      }
    );
    assert.deepEqual(result, {
      userId: "11111111-1111-4111-8111-111111111111",
      role: "admin",
    });
    assert.equal(getRlsContext(), undefined);
  });

  it("isolates concurrent admin and viewer contexts without cross-contamination", async () => {
    const [adminSeen, viewerSeen] = await Promise.all([
      runWithRlsContext({ userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", role: "admin" }, async () => {
        await new Promise((r) => setTimeout(r, 20));
        return getRlsContext();
      }),
      runWithRlsContext({ userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", role: "viewer" }, async () => {
        await new Promise((r) => setTimeout(r, 5));
        return getRlsContext();
      }),
    ]);

    assert.equal(adminSeen?.role, "admin");
    assert.equal(adminSeen?.userId, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    assert.equal(viewerSeen?.role, "viewer");
    assert.equal(viewerSeen?.userId, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
  });

  it("applies transaction-local SET LOCAL ROLE and parameterized set_config (fail-closed when empty)", async () => {
    const calls = [];
    const fakeClient = {
      async query(text, params) {
        calls.push({ text, params });
        return { rows: [] };
      },
    };

    // No context -> empty strings (fail-closed)
    await applyRlsSession(fakeClient);
    assert.deepEqual(calls, [
      { text: "SET LOCAL ROLE cloudstock_app", params: undefined },
      {
        text: "SELECT set_config('app.user_id', $1, true), set_config('app.user_role', $2, true)",
        params: ["", ""],
      },
    ]);

    // Active context -> userId and role bound as parameters
    calls.length = 0;
    await runWithRlsContext({ userId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", role: "staff" }, async () => {
      await applyRlsSession(fakeClient);
    });
    assert.deepEqual(calls, [
      { text: "SET LOCAL ROLE cloudstock_app", params: undefined },
      {
        text: "SELECT set_config('app.user_id', $1, true), set_config('app.user_role', $2, true)",
        params: ["cccccccc-cccc-4ccc-8ccc-cccccccccccc", "staff"],
      },
    ]);
  });
});
