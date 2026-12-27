'use client';

import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@/components/ui';
import { renderCategoryIcon } from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import type { ApiCategory, Product } from './types';

export interface CategoriesTabProps {
  categories: ApiCategory[];
  products: Product[];
}

export default function CategoriesTab({
  categories,
  products,
}: CategoriesTabProps) {
  const { t, locale, formatNumber, interpolate } = useI18n();

  return (
    <Card>
      <CardHeader className="border-b border-[#D9DDE9] pb-4">
        <CardTitle>{t.categoriesTab.title}</CardTitle>
        <CardDescription>{t.categoriesTab.desc}</CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        {categories.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((item) => {
              const primaryName =
                locale === 'vi'
                  ? item.name
                  : item.name_en?.trim() || item.name;
              const secondaryName =
                locale === 'vi'
                  ? item.name_en?.trim()
                  : item.name;

              const count = products.filter(
                (p) =>
                  p.category === primaryName ||
                  p.category === item.name ||
                  p.category === item.name_en ||
                  p.categoryId === item.id
              ).length;

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3.5 rounded-lg border border-[#D9DDE9] bg-white p-4 transition-colors duration-150 hover:border-[#BAC1D6]"
                >
                  <div className="category-symbol flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#C7CCF4] bg-[#EEF0FC] text-[#4C3FB8]">
                    {renderCategoryIcon(primaryName, { size: 20 })}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[#181B2C]">
                      {primaryName}
                    </h3>
                    {secondaryName && secondaryName !== primaryName && (
                      <p className="mt-0.5 truncate text-xs text-[#68708A]">
                        {secondaryName}
                      </p>
                    )}
                    <p className="mt-2 font-mono text-xs font-medium tabular-nums text-[#474D66]">
                      {interpolate(t.categoriesTab.productsCount, {
                        count: formatNumber(count),
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-4 text-xs text-[#68708A]">
          {t.categoriesTab.hint}
        </p>
      </CardContent>
    </Card>
  );
}
