export const DEFAULT_PAGE_SIZE = 20;

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export type PageToken = number | 'ellipsis';

export function getTotalPages(total: number, pageSize: number): number {
  const safeSize = Math.max(1, Math.floor(Number(pageSize) || DEFAULT_PAGE_SIZE));
  const safeTotal = Math.max(0, Math.floor(Number(total) || 0));
  return Math.max(1, Math.ceil(safeTotal / safeSize));
}

export function clampPage(page: number, totalPages: number): number {
  const safeTotalPages = Math.max(1, Math.floor(Number(totalPages) || 1));
  const safePage = Math.floor(Number(page) || 1);
  return Math.min(safeTotalPages, Math.max(1, safePage));
}

export function getDisplayRange(
  page: number,
  pageSize: number,
  total: number
): { start: number; end: number } {
  const safeTotal = Math.max(0, Math.floor(Number(total) || 0));
  if (safeTotal === 0) {
    return { start: 0, end: 0 };
  }
  const safeSize = Math.max(1, Math.floor(Number(pageSize) || DEFAULT_PAGE_SIZE));
  const totalPages = getTotalPages(safeTotal, safeSize);
  const safePage = clampPage(page, totalPages);
  const start = (safePage - 1) * safeSize + 1;
  const end = Math.min(safeTotal, safePage * safeSize);
  return { start, end };
}

export function getPaginationRange(
  currentPage: number,
  totalPages: number,
  siblingCount = 1
): PageToken[] {
  const safeTotalPages = Math.max(1, Math.floor(Number(totalPages) || 1));
  const safeSiblings = Math.max(0, Math.floor(siblingCount));
  const safeCurrent = clampPage(currentPage, safeTotalPages);

  // Total page numbers shown without ellipsis: first + last + current + 2*siblings + 2*ellipsis slots
  const totalSlots = 5 + safeSiblings * 2;
  if (safeTotalPages <= totalSlots) {
    return Array.from({ length: safeTotalPages }, (_, idx) => idx + 1);
  }

  const leftSiblingIndex = Math.max(safeCurrent - safeSiblings, 1);
  const rightSiblingIndex = Math.min(safeCurrent + safeSiblings, safeTotalPages);

  const showLeftEllipsis = leftSiblingIndex > 2;
  const showRightEllipsis = rightSiblingIndex < safeTotalPages - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + 2 * safeSiblings;
    const leftRange = Array.from({ length: leftCount }, (_, idx) => idx + 1);
    return [...leftRange, 'ellipsis', safeTotalPages];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + 2 * safeSiblings;
    const startPage = safeTotalPages - rightCount + 1;
    const rightRange = Array.from({ length: rightCount }, (_, idx) => startPage + idx);
    return [1, 'ellipsis', ...rightRange];
  }

  const middleRange = Array.from(
    { length: rightSiblingIndex - leftSiblingIndex + 1 },
    (_, idx) => leftSiblingIndex + idx
  );
  return [1, 'ellipsis', ...middleRange, 'ellipsis', safeTotalPages];
}

export function paginateArray<T>(
  items: readonly T[],
  page: number,
  pageSize: number
): { items: T[]; page: number; totalPages: number; total: number } {
  const safeSize = Math.max(1, Math.floor(Number(pageSize) || DEFAULT_PAGE_SIZE));
  const total = items.length;
  const totalPages = getTotalPages(total, safeSize);
  const safePage = clampPage(page, totalPages);
  const startIndex = (safePage - 1) * safeSize;
  return {
    items: items.slice(startIndex, startIndex + safeSize),
    page: safePage,
    totalPages,
    total,
  };
}

/** Compares ISO timestamps, placing valid values <= nowMs ahead of future or invalid values. */
export function compareTimestampsNowFirst(
  rawA?: string | null,
  rawB?: string | null,
  dir: 'asc' | 'desc' = 'desc',
  nowMs: number = Date.now()
): number {
  const parsedA = rawA ? Date.parse(rawA) : Number.NaN;
  const parsedB = rawB ? Date.parse(rawB) : Number.NaN;
  const validA = Number.isFinite(parsedA);
  const validB = Number.isFinite(parsedB);

  const rankA = validA && parsedA <= nowMs ? 0 : 1;
  const rankB = validB && parsedB <= nowMs ? 0 : 1;
  if (rankA !== rankB) {
    return rankA - rankB;
  }

  if (!validA && !validB) return 0;
  if (!validA) return 1;
  if (!validB) return -1;

  return dir === 'desc' ? parsedB - parsedA : parsedA - parsedB;
}
