import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  getTotalPages,
  clampPage,
  getDisplayRange,
  getPaginationRange,
  paginateArray,
  compareTimestampsNowFirst,
} from '../../src/lib/utils/pagination.ts';
import {
  PRODUCT_SORT_COLUMNS,
  ARCHIVED_PRODUCT_SORT_COLUMNS,
  CATEGORY_SORT_COLUMNS,
  USER_SORT_COLUMNS,
  normalizeSortDirection,
  resolveProductOrderBy,
  resolveMovementOrderBy,
  resolveArchivedProductOrderBy,
  resolveCategoryOrderBy,
  resolveUserOrderBy,
  normalizeStockStatusFilter,
  normalizeMovementTypeFilter,
} from '../../src/lib/utils/sql.ts';

describe('Unit: Pagination Utilities, SQL Sort Allowlist & Grid Contracts', () => {
  const cwd = process.cwd();

  it('should compute total pages and clamp page indices safely', () => {
    assert.strictEqual(DEFAULT_PAGE_SIZE, 20);
    assert.deepStrictEqual([...PAGE_SIZE_OPTIONS], [10, 20, 50, 100]);

    assert.strictEqual(getTotalPages(0, 20), 1);
    assert.strictEqual(getTotalPages(1, 20), 1);
    assert.strictEqual(getTotalPages(20, 20), 1);
    assert.strictEqual(getTotalPages(21, 20), 2);
    assert.strictEqual(getTotalPages(142, 20), 8);
    assert.strictEqual(getTotalPages(100, 0), 5);

    assert.strictEqual(clampPage(0, 5), 1);
    assert.strictEqual(clampPage(-3, 5), 1);
    assert.strictEqual(clampPage(3, 5), 3);
    assert.strictEqual(clampPage(99, 5), 5);
  });

  it('should compute accurate display ranges including empty datasets', () => {
    assert.deepStrictEqual(getDisplayRange(1, 20, 0), { start: 0, end: 0 });
    assert.deepStrictEqual(getDisplayRange(1, 20, 15), { start: 1, end: 15 });
    assert.deepStrictEqual(getDisplayRange(1, 20, 142), { start: 1, end: 20 });
    assert.deepStrictEqual(getDisplayRange(2, 20, 142), { start: 21, end: 40 });
    assert.deepStrictEqual(getDisplayRange(8, 20, 142), { start: 141, end: 142 });
    assert.deepStrictEqual(getDisplayRange(99, 20, 142), { start: 141, end: 142 });
  });

  it('should produce ellipsis pagination windows without duplicates', () => {
    assert.deepStrictEqual(getPaginationRange(1, 1), [1]);
    assert.deepStrictEqual(getPaginationRange(3, 7), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepStrictEqual(getPaginationRange(1, 10), [1, 2, 3, 4, 5, 'ellipsis', 10]);
    assert.deepStrictEqual(getPaginationRange(5, 10), [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
    assert.deepStrictEqual(getPaginationRange(10, 10), [1, 'ellipsis', 6, 7, 8, 9, 10]);
  });

  it('should slice arrays deterministically with paginateArray', () => {
    const items = Array.from({ length: 25 }, (_, i) => i + 1);
    const p1 = paginateArray(items, 1, 10);
    assert.strictEqual(p1.page, 1);
    assert.strictEqual(p1.totalPages, 3);
    assert.strictEqual(p1.total, 25);
    assert.deepStrictEqual(p1.items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    const p3 = paginateArray(items, 99, 10);
    assert.strictEqual(p3.page, 3);
    assert.deepStrictEqual(p3.items, [21, 22, 23, 24, 25]);

    const empty = paginateArray([], 2, 10);
    assert.strictEqual(empty.page, 1);
    assert.strictEqual(empty.totalPages, 1);
    assert.deepStrictEqual(empty.items, []);
  });

  it('should enforce strict SQL allowlist for product ORDER BY and reject injection', () => {
    assert.ok(Object.keys(PRODUCT_SORT_COLUMNS).includes('name'));
    assert.ok(Object.keys(PRODUCT_SORT_COLUMNS).includes('updated_at'));
    assert.strictEqual(resolveProductOrderBy('name', 'asc'), 'p.name asc, p.id desc');
    assert.strictEqual(resolveProductOrderBy('stock', 'DESC'), 'p.stock_quantity desc, p.id desc');
    assert.strictEqual(
      resolveProductOrderBy('updated_at', 'desc'),
      'case when p.updated_at <= now() then 0 else 1 end asc, p.updated_at desc, p.id desc'
    );
    assert.strictEqual(
      resolveProductOrderBy('updated_at', 'asc'),
      'case when p.updated_at <= now() then 0 else 1 end asc, p.updated_at asc, p.id desc'
    );
    assert.strictEqual(resolveProductOrderBy('sku', 'invalid'), 'p.sku desc, p.id desc');
    assert.strictEqual(
      resolveProductOrderBy('name; DROP TABLE products;--', 'asc'),
      'case when p.created_at <= now() then 0 else 1 end asc, p.created_at desc, p.id desc'
    );
    assert.strictEqual(
      resolveProductOrderBy('__proto__', 'asc'),
      'case when p.created_at <= now() then 0 else 1 end asc, p.created_at desc, p.id desc'
    );
    assert.strictEqual(
      resolveProductOrderBy(null, null),
      'case when p.created_at <= now() then 0 else 1 end asc, p.created_at desc, p.id desc'
    );
  });

  it('should resolve Latest/Oldest time sorting safely across movements, archived, categories, and users', () => {
    assert.strictEqual(normalizeSortDirection('latest'), 'desc');
    assert.strictEqual(normalizeSortDirection('DESC'), 'desc');
    assert.strictEqual(normalizeSortDirection('oldest'), 'asc');
    assert.strictEqual(normalizeSortDirection('ASC'), 'asc');
    assert.strictEqual(normalizeSortDirection('invalid', 'asc'), 'asc');

    assert.strictEqual(
      resolveMovementOrderBy(null),
      'case when m.created_at <= now() then 0 else 1 end asc, m.created_at desc, m.id desc'
    );
    assert.strictEqual(
      resolveMovementOrderBy('oldest'),
      'case when m.created_at <= now() then 0 else 1 end asc, m.created_at asc, m.id asc'
    );
    assert.strictEqual(
      resolveMovementOrderBy('latest'),
      'case when m.created_at <= now() then 0 else 1 end asc, m.created_at desc, m.id desc'
    );
    assert.strictEqual(
      resolveMovementOrderBy('asc; DROP TABLE stock_movements'),
      'case when m.created_at <= now() then 0 else 1 end asc, m.created_at desc, m.id desc'
    );

    assert.ok(Object.keys(ARCHIVED_PRODUCT_SORT_COLUMNS).includes('updated_at'));
    assert.strictEqual(
      resolveArchivedProductOrderBy(null, null),
      'case when p.deleted_at <= now() then 0 else 1 end asc, p.deleted_at desc, p.id desc'
    );
    assert.strictEqual(
      resolveArchivedProductOrderBy(null, 'asc'),
      'case when p.deleted_at <= now() then 0 else 1 end asc, p.deleted_at asc, p.id asc'
    );
    assert.strictEqual(
      resolveArchivedProductOrderBy('updated_at', 'oldest'),
      'case when p.updated_at <= now() then 0 else 1 end asc, p.updated_at asc, p.id asc'
    );
    assert.strictEqual(
      resolveArchivedProductOrderBy('name', 'asc'),
      'p.name asc, p.id asc'
    );
    assert.strictEqual(
      resolveArchivedProductOrderBy('__proto__', 'asc'),
      'case when p.deleted_at <= now() then 0 else 1 end asc, p.deleted_at asc, p.id asc'
    );

    assert.ok(Object.keys(CATEGORY_SORT_COLUMNS).includes('updated_at'));
    assert.strictEqual(resolveCategoryOrderBy(null, null), 'name asc, id asc');
    assert.strictEqual(
      resolveCategoryOrderBy('updated_at', 'latest'),
      'case when updated_at <= now() then 0 else 1 end asc, updated_at desc, id desc'
    );
    assert.strictEqual(
      resolveCategoryOrderBy('updated_at', 'oldest'),
      'case when updated_at <= now() then 0 else 1 end asc, updated_at asc, id asc'
    );
    assert.strictEqual(resolveCategoryOrderBy('name; --', 'desc'), 'name asc, id asc');

    assert.ok(Object.keys(USER_SORT_COLUMNS).includes('updated_at'));
    assert.strictEqual(
      resolveUserOrderBy(null, null),
      'case when created_at <= now() then 0 else 1 end asc, created_at desc, id desc'
    );
    assert.strictEqual(
      resolveUserOrderBy(null, 'oldest'),
      'case when created_at <= now() then 0 else 1 end asc, created_at asc, id asc'
    );
    assert.strictEqual(
      resolveUserOrderBy('updated_at', 'desc'),
      'case when updated_at <= now() then 0 else 1 end asc, updated_at desc, id desc'
    );
    assert.strictEqual(resolveUserOrderBy('display_name', null), 'display_name asc, id asc');
    assert.strictEqual(
      resolveUserOrderBy('__proto__', 'asc'),
      'case when created_at <= now() then 0 else 1 end asc, created_at asc, id asc'
    );
  });

  it('should prioritize timestamps <= now ahead of future and invalid timestamps on client sort', () => {
    const nowMs = Date.parse('2026-12-30T06:00:00.000Z');
    const samples = [
      '2027-01-11T17:00:00.000Z',
      null,
      '2026-12-20T00:00:00.000Z',
      '2026-12-30T05:00:00.000Z',
      'invalid-date',
      '2027-01-05T00:00:00.000Z',
    ];

    const descSorted = [...samples].sort((a, b) => compareTimestampsNowFirst(a, b, 'desc', nowMs));
    assert.deepStrictEqual(descSorted, [
      '2026-12-30T05:00:00.000Z',
      '2026-12-20T00:00:00.000Z',
      '2027-01-11T17:00:00.000Z',
      '2027-01-05T00:00:00.000Z',
      null,
      'invalid-date',
    ]);

    const ascSorted = [...samples].sort((a, b) => compareTimestampsNowFirst(a, b, 'asc', nowMs));
    assert.deepStrictEqual(ascSorted, [
      '2026-12-20T00:00:00.000Z',
      '2026-12-30T05:00:00.000Z',
      '2027-01-05T00:00:00.000Z',
      '2027-01-11T17:00:00.000Z',
      null,
      'invalid-date',
    ]);
  });

  it('should verify updated_at migration and route resolver contracts', () => {
    const migPath = resolve(cwd, 'supabase/migrations/20261230000000_add_updated_at_and_time_sort_indexes.sql');
    assert.strictEqual(existsSync(migPath), true, 'updated_at migration file must exist');
    const migSql = readFileSync(migPath, 'utf8');
    assert.strictEqual(migSql.includes('set_categories_updated_at'), true);
    assert.strictEqual(migSql.includes('set_profiles_updated_at'), true);
    assert.strictEqual(migSql.includes('products_active_updated_at_idx'), true);

    const archivedRoute = readFileSync(resolve(cwd, 'src/app/api/products/archived/route.ts'), 'utf8');
    assert.strictEqual(archivedRoute.includes('resolveArchivedProductOrderBy'), true);
    assert.strictEqual(archivedRoute.includes('p.updated_at'), true);

    const movementsRoute = readFileSync(resolve(cwd, 'src/app/api/movements/route.ts'), 'utf8');
    assert.strictEqual(movementsRoute.includes('resolveMovementOrderBy'), true);

    const categoriesRoute = readFileSync(resolve(cwd, 'src/app/api/categories/route.ts'), 'utf8');
    assert.strictEqual(categoriesRoute.includes('resolveCategoryOrderBy'), true);

    const usersRoute = readFileSync(resolve(cwd, 'src/app/api/users/route.ts'), 'utf8');
    assert.strictEqual(usersRoute.includes('resolveUserOrderBy'), true);
    assert.strictEqual(usersRoute.includes('row.updated_at ?? row.created_at'), true);
  });

  it('should normalize stock status and movement type filters safely', () => {
    assert.strictEqual(normalizeStockStatusFilter('in_stock'), 'in_stock');
    assert.strictEqual(normalizeStockStatusFilter('LOW_STOCK'), 'low_stock');
    assert.strictEqual(normalizeStockStatusFilter('out_of_stock'), 'out_of_stock');
    assert.strictEqual(normalizeStockStatusFilter('DROP TABLE'), 'all');

    assert.strictEqual(normalizeMovementTypeFilter('in'), 'IN');
    assert.strictEqual(normalizeMovementTypeFilter('OUT'), 'OUT');
    assert.strictEqual(normalizeMovementTypeFilter('ALL'), null);
    assert.strictEqual(normalizeMovementTypeFilter(''), null);
  });

  it('should enforce pure presentation boundaries and server-only API pagination contracts', () => {
    const paginationPath = resolve(cwd, 'src/components/ui/Pagination.tsx');
    assert.strictEqual(existsSync(paginationPath), true, 'Pagination.tsx must exist');
    const paginationSrc = readFileSync(paginationPath, 'utf8');
    assert.strictEqual(paginationSrc.includes('@/server'), false);
    assert.strictEqual(paginationSrc.includes('@/features'), false);
    assert.strictEqual(paginationSrc.includes('aria-current'), true);

    const productsRoute = readFileSync(resolve(cwd, 'src/app/api/products/route.ts'), 'utf8');
    assert.strictEqual(productsRoute.split(/\r?\n/)[0].trim(), 'import "server-only";');
    assert.strictEqual(productsRoute.includes('resolveProductOrderBy'), true);
    assert.strictEqual(productsRoute.includes('normalizeStockStatusFilter'), true);
    assert.strictEqual(productsRoute.includes('categoryId'), true);

    const movementsRoute = readFileSync(resolve(cwd, 'src/app/api/movements/route.ts'), 'utf8');
    assert.strictEqual(movementsRoute.split(/\r?\n/)[0].trim(), 'import "server-only";');
    assert.strictEqual(movementsRoute.includes('normalizeMovementTypeFilter'), true);
    assert.strictEqual(movementsRoute.includes('items: itemsResult.rows'), true);
    assert.strictEqual(movementsRoute.includes('total: countResult.rows[0]?.count || 0'), true);

    const openapiRoute = readFileSync(resolve(cwd, 'src/app/swagger/openapi.json/route.ts'), 'utf8');
    assert.strictEqual(openapiRoute.includes('"categoryId"'), true);
    assert.strictEqual(openapiRoute.includes('"sortBy"'), true);
    assert.strictEqual(openapiRoute.includes('"sortDir"'), true);
    assert.strictEqual(openapiRoute.includes('Paginated movement records'), true);

    const dashboardSrc = readFileSync(resolve(cwd, 'src/components/Dashboard.tsx'), 'utf8');
    assert.strictEqual(dashboardSrc.includes('Add pagination to view full catalog.'), false);
    assert.strictEqual(dashboardSrc.includes('/movements?limit=100'), false);

    const overviewSrc = readFileSync(resolve(cwd, 'src/components/dashboard/OverviewTab.tsx'), 'utf8');
    assert.strictEqual(overviewSrc.includes('dashboardStats.summary.total_products'), true);
    assert.strictEqual(overviewSrc.includes('dashboardStats.summary.total_units'), true);
    assert.strictEqual(overviewSrc.includes('dashboardStats.summary.low_stock'), true);
    assert.strictEqual(overviewSrc.includes('dashboardStats.summary.out_of_stock'), true);

    assert.strictEqual(existsSync(resolve(cwd, 'src/components/Phase6Reports.tsx')), false);
    const inventoryReportsSrc = readFileSync(resolve(cwd, 'src/components/InventoryReports.tsx'), 'utf8');
    assert.strictEqual(inventoryReportsSrc.includes('export default function InventoryReports'), true);
    assert.strictEqual(inventoryReportsSrc.includes('<Pagination'), true);

    const reportsTabSrc = readFileSync(resolve(cwd, 'src/components/dashboard/ReportsTab.tsx'), 'utf8');
    assert.strictEqual(reportsTabSrc.includes('InventoryReports'), true);
  });
});
