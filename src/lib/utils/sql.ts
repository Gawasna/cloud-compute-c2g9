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
  updated_at: "p.updated_at",
} as const;

export const ARCHIVED_PRODUCT_SORT_COLUMNS = {
  deleted_at: "p.deleted_at",
  updated_at: "p.updated_at",
  created_at: "p.created_at",
  name: "p.name",
  sku: "p.sku",
} as const;

export const CATEGORY_SORT_COLUMNS = {
  name: "name",
  updated_at: "updated_at",
  created_at: "created_at",
} as const;

export const USER_SORT_COLUMNS = {
  created_at: "created_at",
  updated_at: "updated_at",
  display_name: "display_name",
} as const;

export type ProductSortKey = keyof typeof PRODUCT_SORT_COLUMNS;
export type ArchivedProductSortKey = keyof typeof ARCHIVED_PRODUCT_SORT_COLUMNS;
export type CategorySortKey = keyof typeof CATEGORY_SORT_COLUMNS;
export type UserSortKey = keyof typeof USER_SORT_COLUMNS;
export type SortDirection = "asc" | "desc";
export type StockStatusFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

/** Normalizes sort direction strings including 'latest'/'oldest' aliases. */
export function normalizeSortDirection(
  raw?: string | null,
  fallback: SortDirection = "desc"
): SortDirection {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value === "asc" || value === "oldest") return "asc";
  if (value === "desc" || value === "latest") return "desc";
  return fallback;
}

/** Orders records <= now() first, pushing future or null timestamps to the end. */
function buildTimePriorityOrderBy(
  column: string,
  dir: SortDirection,
  tieBreaker: string
): string {
  return `case when ${column} <= now() then 0 else 1 end asc, ${column} ${dir}, ${tieBreaker}`;
}

/** Maps user-supplied sortBy/sortDir strictly through static allowlists for ORDER BY clauses. */
export function resolveProductOrderBy(
  sortBy?: string | null,
  sortDir?: string | null
): string {
  const key = String(sortBy ?? "").trim();
  if (!Object.prototype.hasOwnProperty.call(PRODUCT_SORT_COLUMNS, key)) {
    return buildTimePriorityOrderBy("p.created_at", "desc", "p.id desc");
  }
  const column = PRODUCT_SORT_COLUMNS[key as ProductSortKey];
  const dir: SortDirection =
    String(sortDir ?? "").trim().toLowerCase() === "asc" ? "asc" : "desc";
  if (key === "updated_at" || key === "created_at") {
    return buildTimePriorityOrderBy(column, dir, "p.id desc");
  }
  return `${column} ${dir}, p.id desc`;
}

/** Resolves ORDER BY clause for append-only stock_movements (created_at only). */
export function resolveMovementOrderBy(sortDir?: string | null): string {
  const dir = normalizeSortDirection(sortDir, "desc");
  return buildTimePriorityOrderBy("m.created_at", dir, `m.id ${dir}`);
}

/** Resolves ORDER BY clause for archived products with allowlist and direction aliases. */
export function resolveArchivedProductOrderBy(
  sortBy?: string | null,
  sortDir?: string | null
): string {
  const key = String(sortBy ?? "").trim();
  const dir = normalizeSortDirection(sortDir, "desc");
  if (!Object.prototype.hasOwnProperty.call(ARCHIVED_PRODUCT_SORT_COLUMNS, key)) {
    return buildTimePriorityOrderBy("p.deleted_at", dir, `p.id ${dir}`);
  }
  const column = ARCHIVED_PRODUCT_SORT_COLUMNS[key as ArchivedProductSortKey];
  if (key === "deleted_at" || key === "updated_at" || key === "created_at") {
    return buildTimePriorityOrderBy(column, dir, `p.id ${dir}`);
  }
  return `${column} ${dir}, p.id ${dir}`;
}

/** Resolves ORDER BY clause for categories; defaults to name asc for dropdown compatibility. */
export function resolveCategoryOrderBy(
  sortBy?: string | null,
  sortDir?: string | null
): string {
  const key = String(sortBy ?? "").trim();
  if (!Object.prototype.hasOwnProperty.call(CATEGORY_SORT_COLUMNS, key)) {
    return "name asc, id asc";
  }
  const column = CATEGORY_SORT_COLUMNS[key as CategorySortKey];
  const fallbackDir: SortDirection = key === "name" ? "asc" : "desc";
  const dir = normalizeSortDirection(sortDir, fallbackDir);
  if (key === "updated_at" || key === "created_at") {
    return buildTimePriorityOrderBy(column, dir, `id ${dir}`);
  }
  return `${column} ${dir}, id ${dir}`;
}

/** Resolves ORDER BY clause for profiles/users with allowlist and direction aliases. */
export function resolveUserOrderBy(
  sortBy?: string | null,
  sortDir?: string | null
): string {
  const key = String(sortBy ?? "").trim();
  if (!Object.prototype.hasOwnProperty.call(USER_SORT_COLUMNS, key)) {
    const dir = normalizeSortDirection(sortDir, "desc");
    return buildTimePriorityOrderBy("created_at", dir, `id ${dir}`);
  }
  const column = USER_SORT_COLUMNS[key as UserSortKey];
  const fallbackDir: SortDirection = key === "display_name" ? "asc" : "desc";
  const dir = normalizeSortDirection(sortDir, fallbackDir);
  if (key === "created_at" || key === "updated_at") {
    return buildTimePriorityOrderBy(column, dir, `id ${dir}`);
  }
  return `${column} ${dir}, id ${dir}`;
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
