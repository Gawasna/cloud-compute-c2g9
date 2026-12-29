import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Request-scoped PostgreSQL RLS context propagated via AsyncLocalStorage.
 * Kept free of `server-only` so Node test runners can exercise it directly.
 */
export type RlsRole = "admin" | "staff" | "viewer" | "";

export interface RlsContext {
  userId?: string;
  role?: RlsRole;
}

export interface SessionQueryable {
  query(text: string, params?: unknown[]): Promise<unknown>;
}

export const rlsStorage = new AsyncLocalStorage<RlsContext>();

export function runWithRlsContext<T>(ctx: RlsContext, fn: () => T): T {
  return rlsStorage.run(ctx, fn);
}

export function getRlsContext(): RlsContext | undefined {
  return rlsStorage.getStore();
}

/**
 * Applies transaction-local role drop and RLS session settings.
 * MUST run inside an active BEGIN ... COMMIT/ROLLBACK block so settings are
 * strictly scoped to the current transaction and safe with Supavisor (:6543).
 */
export async function applyRlsSession(
  client: SessionQueryable,
  ctx?: RlsContext
): Promise<void> {
  const active = ctx ?? getRlsContext();
  const userId = active?.userId ?? "";
  const userRole = active?.role ?? "";

  await client.query("SET LOCAL ROLE cloudstock_app");
  await client.query(
    "SELECT set_config('app.user_id', $1, true), set_config('app.user_role', $2, true)",
    [userId, userRole]
  );
}
