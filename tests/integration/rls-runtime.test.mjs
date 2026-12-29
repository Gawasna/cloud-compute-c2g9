/**
 * Runtime PostgreSQL RLS verification suite for Option A (cloudstock_app).
 *
 *   TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:5432/cloudstock_test npm run test:integration
 *
 * Skipped automatically when TEST_DATABASE_URL is not set.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import pg from "pg";

const URL_ = process.env.TEST_DATABASE_URL;
const skip = URL_ ? false : "TEST_DATABASE_URL not set (runtime PostgreSQL RLS tests skipped)";

describe("Integration (real PostgreSQL): Option A RLS enforcement (cloudstock_app)", { skip }, () => {
  let admin, query, withTransaction, getDbPool, runWithRlsContext, applyStockMovement;

  const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
  const STAFF_ID = "22222222-2222-4222-8222-222222222222";
  const VIEWER_ID = "33333333-3333-4333-8333-333333333333";
  let categoryId, unitId, activeProductId, archivedProductId;

  before(async () => {
    const dbName = new URL(URL_).pathname.slice(1);
    assert.ok(/test/i.test(dbName), `Refusing destructive bootstrap on "${dbName}"`);

    admin = new pg.Client({ connectionString: URL_ });
    await admin.connect();
    await admin.query(readFileSync("tests/integration/helpers/supabase-stub.sql", "utf8"));
    for (const f of readdirSync("supabase/migrations").filter((n) => n.endsWith(".sql")).sort()) {
      await admin.query(readFileSync(`supabase/migrations/${f}`, "utf8"));
    }

    await admin.query(
      "insert into auth.users(id, email) values ($1, 'admin@example.com'), ($2, 'staff@example.com'), ($3, 'viewer@example.com')",
      [ADMIN_ID, STAFF_ID, VIEWER_ID]
    );
    await admin.query(
      "insert into public.profiles(id, display_name, role) values ($1, 'Admin', 'admin'), ($2, 'Staff', 'staff'), ($3, 'Viewer', 'viewer')",
      [ADMIN_ID, STAFF_ID, VIEWER_ID]
    );

    categoryId = (await admin.query("select id from public.categories limit 1")).rows[0].id;
    unitId = (await admin.query("select id from public.units limit 1")).rows[0].id;

    activeProductId = (
      await admin.query(
        "insert into public.products(name, sku, category_id, unit_id, cost_price, stock_quantity, minimum_stock) values ('Active SP', '20000001', $1, $2, 100000, 10, 5) returning id",
        [categoryId, unitId]
      )
    ).rows[0].id;

    archivedProductId = (
      await admin.query(
        "insert into public.products(name, sku, category_id, unit_id, cost_price, stock_quantity, minimum_stock, deleted_at) values ('Archived SP', '20000002', $1, $2, 50000, 0, 5, now()) returning id",
        [categoryId, unitId]
      )
    ).rows[0].id;

    process.env.DATABASE_URL = URL_;
    process.env.DATABASE_SSL_CA_PATH = "/nonexistent-ca.crt";
    process.env.DATABASE_POOL_SIZE = "10";
    ({ query, withTransaction, getDbPool, runWithRlsContext } = await import("../../src/lib/db/client.ts"));
    ({ applyStockMovement } = await import("../../src/server/services/stock.ts"));
  });

  after(async () => {
    await getDbPool?.().end();
    await admin?.end();
  });

  it("cloudstock_app role is NOLOGIN and NOBYPASSRLS", async () => {
    const res = await admin.query(
      "select rolcanlogin, rolbypassrls, rolsuper from pg_roles where rolname = 'cloudstock_app'"
    );
    assert.equal(res.rowCount, 1);
    assert.deepEqual(res.rows[0], {
      rolcanlogin: false,
      rolbypassrls: false,
      rolsuper: false,
    });
  });

  it("anon and authenticated have zero grants on inventory tables and system_meta", async () => {
    const res = await admin.query(`
      select table_name, grantee, privilege_type
      from information_schema.role_table_grants
      where table_schema = 'public'
        and table_name in ('categories', 'units', 'products', 'stock_movements', 'system_meta')
        and grantee in ('anon', 'authenticated')
    `);
    assert.equal(res.rowCount, 0);
  });

  it("fail-closed: missing RLS context returns 0 rows and rejects writes", async () => {
    const readRes = await query("select id from public.products");
    assert.equal(readRes.rowCount, 0);

    await assert.rejects(
      query(
        "insert into public.products(name, sku, category_id, unit_id) values ('Ghost', '20000099', $1, $2)",
        [categoryId, unitId]
      ),
      (e) => e.code === "42501"
    );
  });

  it("viewer: reads active products and self profile only; cannot read archived or mutate", async () => {
    await runWithRlsContext({ userId: VIEWER_ID, role: "viewer" }, async () => {
      const prods = await query("select id from public.products order by id");
      assert.deepEqual(prods.rows.map((r) => r.id), [activeProductId]);

      const profs = await query("select id from public.profiles");
      assert.deepEqual(prods.rowCount, 1);
      assert.deepEqual(profs.rows.map((r) => r.id), [VIEWER_ID]);

      const meta = await query("select key from public.system_meta");
      assert.equal(meta.rowCount, 0);

      await assert.rejects(
        query("insert into public.categories(name) values ('Blocked Cat')"),
        (e) => e.code === "42501"
      );
      const updBlocked = await query(
        "update public.products set stock_quantity = 999 where id = $1",
        [activeProductId]
      );
      assert.equal(updBlocked.rowCount, 0, "viewer UPDATE on products must affect 0 rows under RLS");
    });
  });

  it("staff: can execute stock movement and read profiles directory, but cannot modify protected product columns or forge performed_by", async () => {
    await runWithRlsContext({ userId: STAFF_ID, role: "staff" }, async () => {
      const prods = await query("select id from public.products");
      assert.deepEqual(prods.rows.map((r) => r.id), [activeProductId]);

      const profs = await query("select id from public.profiles");
      assert.equal(profs.rowCount, 3);

      const mov = await withTransaction((c) =>
        applyStockMovement(c, { productId: activeProductId, type: "IN", quantity: 5, note: "RLS test" }, STAFF_ID)
      );
      assert.equal(mov.balance_after, 15);

      await assert.rejects(
        query(
          "insert into public.stock_movements(product_id, type, quantity, balance_after, performed_by) values ($1, 'IN', 1, 16, $2)",
          [activeProductId, ADMIN_ID]
        ),
        (e) => e.code === "42501"
      );

      for (const stmt of [
        ["update public.products set cost_price = 1 where id = $1", [activeProductId]],
        ["update public.products set sku = '29999999' where id = $1", [activeProductId]],
        ["update public.products set name = 'Hacked' where id = $1", [activeProductId]],
        ["update public.products set deleted_at = now() where id = $1", [activeProductId]],
      ]) {
        await assert.rejects(query(stmt[0], stmt[1]), (e) => e.code === "42501");
      }

      await assert.rejects(
        query(
          "insert into public.products(name, sku, category_id, unit_id) values ('Staff SP', '20000088', $1, $2)",
          [categoryId, unitId]
        ),
        (e) => e.code === "42501"
      );
    });
  });

  it("admin: full business access including archived products and system_meta, but still cannot hard-DELETE products or mutate stock_movements", async () => {
    await runWithRlsContext({ userId: ADMIN_ID, role: "admin" }, async () => {
      const prods = await query("select id from public.products order by sku");
      assert.deepEqual(prods.rows.map((r) => r.id), [activeProductId, archivedProductId]);

      const meta = await query("select key from public.system_meta where key = 'schema_version'");
      assert.equal(meta.rowCount, 1);

      await assert.rejects(
        query("delete from public.products where id = $1", [archivedProductId]),
        (e) => e.code === "42501"
      );
      await assert.rejects(
        query("update public.stock_movements set quantity = 999"),
        /append-only|permission denied/i
      );
    });
  });

  it("pool isolation: session role and app.user_role do not leak after transaction ends", async () => {
    await runWithRlsContext({ userId: ADMIN_ID, role: "admin" }, () =>
      query("select id from public.products limit 1")
    );
    const leaked = await getDbPool().query(
      "select current_user as role_name, nullif(current_setting('app.user_role', true), '') as app_role"
    );
    assert.notEqual(leaked.rows[0].role_name, "cloudstock_app");
    assert.equal(leaked.rows[0].app_role, null);
  });
});
