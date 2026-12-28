/** Escapes LIKE/ILIKE wildcards so user input is matched literally (use with `escape '\'`, the PostgreSQL default). 
 * xử lý và chuẩn hóa từ khóa tìm kiếm do người dùng nhập vào trước khi đưa vào câu truy vấn SQL PostgreSQL sử dụng LIKE/ILIKE.
*/
export function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Normalises a free-text search term: trims, caps length, escapes wildcards. */
export function toSearchPattern(raw: string | null | undefined, maxLength = 100): string {
  const term = String(raw ?? "").trim().slice(0, maxLength);
  return `%${escapeLike(term)}%`;
}

export const PRODUCT_SORT_COLUMNS = {
  name: "p.name",
  sku: "p.sku",
  category: "c.name",
  stock: "p.stock_quantity",
  minimum: "p.minimum_stock",
  price: "p.cost_price",
  created_at: "p.created_at",
} as const;

export type ProductSortKey = keyof typeof PRODUCT_SORT_COLUMNS;
export type SortDirection = "asc" | "desc";
export type StockStatusFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

/** Maps user-supplied sortBy/sortDir strictly through static allowlists for ORDER BY clauses. */
export function resolveProductOrderBy(
  sortBy?: string | null,
  sortDir?: string | null
): string {
  const key = String(sortBy ?? "").trim();
  if (!Object.prototype.hasOwnProperty.call(PRODUCT_SORT_COLUMNS, key)) {
    return "p.created_at desc, p.id desc";
  }
  const column = PRODUCT_SORT_COLUMNS[key as ProductSortKey];
  const dir: SortDirection =
    String(sortDir ?? "").trim().toLowerCase() === "asc" ? "asc" : "desc";
  return `${column} ${dir}, p.id desc`;
}

export function normalizeStockStatusFilter(raw?: string | null): StockStatusFilter {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value === "in_stock" || value === "low_stock" || value === "out_of_stock") {
    return value;
  }
  return "all";
}

export function normalizeMovementTypeFilter(raw?: string | null): "IN" | "OUT" | null {
  const value = String(raw ?? "").trim().toUpperCase();
  if (value === "IN" || value === "OUT") {
    return value;
  }
  return null;
}
