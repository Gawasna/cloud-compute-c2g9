import "server-only";
import { createApiHandler, ApiError } from "@/lib/auth/server";
import { query } from "@/lib/db/client";
import { encodeCsv } from "@/lib/utils/csv";
import { resolveMovementOrderBy } from "@/lib/utils/sql";

// Bound memory/response size on serverless (Vercel limits execution time and response size).
const MOVEMENT_EXPORT_LIMIT = 50_000;

export const GET = createApiHandler(
  async (request, { searchParams }) => {
    const kind = searchParams.get("kind") || "inventory";
    const locale = searchParams.get("locale") === "vi" ? "vi" : "en";

    if (!["inventory", "low-stock", "movements"].includes(kind)) {
      throw new ApiError(400, "Invalid report type");
    }

    const productNameExpr =
      locale === "vi" ? "p.name" : "coalesce(nullif(p.name_en, ''), p.name)";
    const categoryNameExpr =
      locale === "vi" ? "c.name" : "coalesce(nullif(c.name_en, ''), c.name)";
    const unitSymbolExpr =
      locale === "vi" ? "u.symbol" : "coalesce(nullif(u.symbol_en, ''), u.symbol)";

    let columns: string[] = [];
    let rows: unknown[][] = [];
    let truncated = false;

    if (kind === "inventory") {
      const res = await query(
        `select p.sku,
          ${productNameExpr} as name,
          ${categoryNameExpr} as category,
          ${unitSymbolExpr} as unit,
          p.stock_quantity, p.minimum_stock, p.cost_price, (p.stock_quantity * p.cost_price) as inventory_value, p.updated_at
        from public.products p
        join public.categories c on c.id = p.category_id
        join public.units u on u.id = p.unit_id
        where p.deleted_at is null
        order by p.sku`
      );
      columns = [
        "SKU",
        "Product Name",
        "Category",
        "Unit",
        "Stock Quantity",
        "Minimum Stock",
        "Cost Price (VND)",
        "Inventory Value (VND)",
        "Updated At (UTC)",
      ];
      rows = res.rows.map((x) => [
        x.sku,
        x.name,
        x.category,
        x.unit,
        x.stock_quantity,
        x.minimum_stock,
        x.cost_price,
        x.inventory_value,
        x.updated_at ? new Date(x.updated_at).toISOString() : "",
      ]);
    } else if (kind === "low-stock") {
      const res = await query(
        `select p.sku,
          ${productNameExpr} as name,
          p.stock_quantity, p.minimum_stock,
          greatest(p.minimum_stock - p.stock_quantity, 0) as shortage,
          case when p.stock_quantity = 0 then 'Out of Stock' else 'Low Stock' end as status,
          p.updated_at
        from public.products p
        where p.deleted_at is null and (p.stock_quantity = 0 or p.stock_quantity < p.minimum_stock)
        order by p.stock_quantity, p.sku`
      );
      columns = [
        "SKU",
        "Product Name",
        "Stock Quantity",
        "Minimum Stock",
        "Shortage",
        "Status",
        "Updated At (UTC)",
      ];
      rows = res.rows.map((x) => [
        x.sku,
        x.name,
        x.stock_quantity,
        x.minimum_stock,
        x.shortage,
        x.status,
        x.updated_at ? new Date(x.updated_at).toISOString() : "",
      ]);
    } else {
      const res = await query(
        `select m.created_at, p.sku,
          ${productNameExpr} as name,
          m.type, m.quantity, m.balance_after,
          coalesce(pr.display_name, '') as actor, coalesce(m.note, '') as note
        from public.stock_movements m
        join public.products p on p.id = m.product_id
        left join public.profiles pr on pr.id = m.performed_by
        order by ${resolveMovementOrderBy("desc")}
        limit ${MOVEMENT_EXPORT_LIMIT + 1}`
      );
      truncated = res.rows.length > MOVEMENT_EXPORT_LIMIT;
      if (truncated) res.rows.length = MOVEMENT_EXPORT_LIMIT;
      columns = [
        "Timestamp (UTC)",
        "SKU",
        "Product Name",
        "Type",
        "Quantity",
        "Balance After",
        "Performed By",
        "Note",
      ];
      rows = res.rows.map((x) => [
        new Date(x.created_at).toISOString(),
        x.sku,
        x.name,
        x.type,
        x.quantity,
        x.balance_after,
        x.actor,
        x.note,
      ]);
    }

    const csvContent = encodeCsv(columns, rows);
    const dateStr = new Date().toISOString().slice(0, 10);

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cloudstock-${kind}-${dateStr}.csv"`,
        "Cache-Control": "no-store",
        ...(truncated ? { "X-Export-Truncated": "true" } : {}),
      },
    });
  },
  { roles: ["admin", "viewer"] }
);
