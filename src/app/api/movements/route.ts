import "server-only";
import { NextResponse } from "next/server";
import { createApiHandler } from "@/lib/auth/server";
import { query, withTransaction } from "@/lib/db/client";
import { applyStockMovement, parseMovementInput } from "@/server/services/stock";
import { invalidateInventoryCaches } from "@/lib/cache/redis";
import {
  normalizeMovementTypeFilter,
  resolveMovementOrderBy,
  toSearchPattern,
} from "@/lib/utils/sql";

export const GET = createApiHandler(
  async (request, { searchParams }) => {
    const page = Math.max(1, Math.floor(Number(searchParams.get("page")) || 1));
    const limit = Math.min(100, Math.max(1, Math.floor(Number(searchParams.get("limit")) || 20)));
    const offset = (page - 1) * limit;

    const typeFilter = normalizeMovementTypeFilter(searchParams.get("type"));
    const searchRaw = (searchParams.get("search") || "").trim();
    const orderBy = resolveMovementOrderBy(searchParams.get("sortDir"));

    const whereClauses: string[] = [];
    const params: unknown[] = [];

    if (typeFilter) {
      params.push(typeFilter);
      whereClauses.push(`m.type = $${params.length}`);
    }

    if (searchRaw) {
      params.push(toSearchPattern(searchRaw));
      const idx = params.length;
      whereClauses.push(`(
        p.sku ilike $${idx} or
        p.name ilike $${idx} or
        coalesce(p.name_en, '') ilike $${idx} or
        coalesce(m.note, '') ilike $${idx} or
        coalesce(pr.display_name, '') ilike $${idx} or
        m.id::text ilike $${idx}
      )`);
    }

    const whereSql = whereClauses.length > 0 ? `where ${whereClauses.join(" and ")}` : "";
    const baseQuery = `from public.stock_movements m
      join public.products p on p.id = m.product_id
      left join public.profiles pr on pr.id = m.performed_by
      ${whereSql}`;

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const [itemsResult, countResult] = await Promise.all([
      query(
        `select m.*, p.name as product_name, p.sku, pr.role as actor_role, pr.display_name as actor_name
         ${baseQuery}
         order by ${orderBy} limit $${limitIdx} offset $${offsetIdx}`,
        [...params, limit, offset]
      ),
      query<{ count: number }>(`select count(*)::int as count ${baseQuery}`, params),
    ]);

    return NextResponse.json({
      items: itemsResult.rows,
      total: countResult.rows[0]?.count || 0,
      page,
      limit,
    });
  },
  { roles: ["admin", "staff"] }
);

export const POST = createApiHandler(
  async (request, { user }) => {
    const body = await request.json().catch(() => ({}));
    const input = parseMovementInput(body);

    const movement = await withTransaction((client) => applyStockMovement(client, input, user!.id));

    // Proactive Invalidation: Evict cached dashboard metrics and trends on stock mutation
    invalidateInventoryCaches().catch((err) => {
      console.warn("[Cache Invalidation] Error evicting inventory cache on movement:", err);
    });

    return NextResponse.json(movement, { status: 201 });
  },
  { roles: ["admin", "staff"] }
);
