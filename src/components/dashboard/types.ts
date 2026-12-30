import type { ApiProduct, ApiMovement, ApiDashboard, ApiCategory, ApiUnit } from '@/lib/api/cloudstock';
import type { Locale } from '@/lib/i18n/types';

export interface Product {
  id: string;
  name: string;
  nameOriginal?: string;
  nameEn?: string;
  secondaryName?: string;
  sku: string;
  category: string;
  categoryId?: string;
  unit: string;
  unitId?: string;
  price: number;
  stock: number;
  minimum: number;
  imageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MovementTx {
  id: string;
  type: 'IN' | 'OUT';
  sku: string;
  quantity: number;
  actor: string;
  date: string;
  note: string;
}

export const formatMoney = (v: number): string =>
  new Intl.NumberFormat('en-US').format(v) + ' ₫';

export const formatDate = (v: string): string =>
  new Date(v).toLocaleString('en-US');

export const mapProductFromApi = (p: ApiProduct, locale: Locale = 'vi'): Product => {
  const viName = (p.name || '').trim();
  const enName = (p.name_en || '').trim();
  const primaryName = locale === 'vi' ? viName : (enName || viName);
  const counterpart = locale === 'vi' ? enName : viName;
  const secondaryName = counterpart && counterpart !== primaryName ? counterpart : undefined;

  return {
    id: p.id,
    name: primaryName,
    nameOriginal: p.name,
    nameEn: enName,
    secondaryName,
    sku: p.sku,
    category:
      locale === 'vi'
        ? p.category_name
        : (p.category_name_en?.trim() || p.category_name),
    categoryId: p.category_id,
    unit:
      locale === 'vi'
        ? p.unit_symbol
        : (p.unit_symbol_en?.trim() || p.unit_symbol),
    unitId: p.unit_id,
    price: Number(p.cost_price),
    stock: Number(p.stock_quantity),
    minimum: Number(p.minimum_stock),
    imageUrl: p.image_url || null,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
};

export const mapMovementFromApi = (
  t: ApiMovement,
  roleNames: Record<string, string>
): MovementTx => ({
  id: t.id,
  type: t.type,
  sku: t.sku,
  quantity: t.quantity,
  actor: t.actor_name?.trim() || (t.actor_role && roleNames[t.actor_role]) || 'Unknown',
  date: t.created_at,
  note: t.note || '',
});

export type { ApiProduct, ApiMovement, ApiDashboard, ApiCategory, ApiUnit };
