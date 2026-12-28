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
} from '../../src/lib/utils/pagination.ts';
import {
  PRODUCT_SORT_COLUMNS,
  resolveProductOrderBy,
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
    assert.strictEqual(resolveProductOrderBy('name', 'asc'), 'p.name asc, p.id desc');
    assert.strictEqual(resolveProductOrderBy('stock', 'DESC'), 'p.stock_quantity desc, p.id desc');
    assert.strictEqual(resolveProductOrderBy('sku', 'invalid'), 'p.sku desc, p.id desc');
    assert.strictEqual(
      resolveProductOrderBy('name; DROP TABLE products;--', 'asc'),
      'p.created_at desc, p.id desc'
    );
    assert.strictEqual(resolveProductOrderBy('__proto__', 'asc'), 'p.created_at desc, p.id desc');
    assert.strictEqual(resolveProductOrderBy(null, null), 'p.created_at desc, p.id desc');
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
