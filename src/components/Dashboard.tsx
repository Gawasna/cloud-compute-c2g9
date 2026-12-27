'use client';

import React, { useEffect, useMemo, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { logout, type Identity } from '@/lib/auth/client';
import {
  apiRequest,
  type ApiProduct,
  type ApiCategory,
  type ApiUnit,
  type ApiMovement,
  type ApiDashboard,
} from '@/lib/api/cloudstock';

import { AppShell, type Page, type Role, ROLE_PERMISSIONS } from '@/components/layout';
import { Toast, SafeBoundary } from '@/components/ui';
import { withClientHandler } from '@/lib/api/client-handler';
import { captureLooseError } from '@/lib/observability';
import { useI18n } from '@/lib/i18n';
import UserManagement from '@/components/UserManagement';

import {
  type Product,
  type MovementTx,
  mapProductFromApi,
  mapMovementFromApi,
} from './dashboard/types';

import OverviewTab from './dashboard/OverviewTab';
import ProductsTab from './dashboard/ProductsTab';
import ArchivedProductsTab from './dashboard/ArchivedProductsTab';
import CategoriesTab from './dashboard/CategoriesTab';
import StockMovementTab from './dashboard/StockMovementTab';
import TransactionsTab from './dashboard/TransactionsTab';
import ReportsTab from './dashboard/ReportsTab';
import ProductModal from './dashboard/ProductModal';
import StockModal from './dashboard/StockModal';

export interface DashboardProps {
  identity: Identity;
}

const ROLE_DISPLAY_NAMES: Record<string, string> = {
  admin: 'Administrator',
  staff: 'Warehouse Staff',
  viewer: 'Report Viewer',
};

function DashboardContent({ identity }: DashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useI18n();

  const role: Role = identity.role;
  const allowedPages = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.viewer;

  // Single Source of Truth for active tab derived directly from URL searchParams
  const tabParam = searchParams.get('tab') as Page | null;
  const page: Page = (tabParam && allowedPages.includes(tabParam)) ? tabParam : 'dashboard';

  const handleSelectPage = (nextPage: Page) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage === 'dashboard') {
      params.delete('tab');
    } else {
      params.set('tab', nextPage);
    }
    const query = params.toString();
    router.replace(query ? `?${query}` : '/', { scroll: false });
  };

  const [rawProducts, setRawProducts] = useState<ApiProduct[]>([]);
  const products = useMemo(
    () => rawProducts.map((p) => mapProductFromApi(p, locale)),
    [rawProducts, locale]
  );
  const [transactions, setTransactions] = useState<MovementTx[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [units, setUnits] = useState<ApiUnit[]>([]);
  const [dashboardStats, setDashboardStats] = useState<ApiDashboard | null>(null);

  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [modalType, setModalType] = useState<'product' | 'stock' | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [stockInitialSku, setStockInitialSku] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    const timer = setTimeout(() => {
      setToastMessage('');
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

  const refreshData = useCallback(async () => {
    setDataError('');
    try {
      const [list, cats, measure, stats, moves] = await Promise.all([
        apiRequest<{ items: ApiProduct[]; total: number }>('/products?limit=100'),
        apiRequest<ApiCategory[]>('/categories'),
        apiRequest<ApiUnit[]>('/units'),
        apiRequest<ApiDashboard>('/dashboard'),
        role === 'viewer'
          ? Promise.resolve([] as ApiMovement[])
          : apiRequest<ApiMovement[]>('/movements?limit=100'),
      ]);

      setRawProducts(list.items);
      setCategories(cats);
      setUnits(measure);
      setDashboardStats(stats);
      setTransactions(
        moves.map((m) => mapMovementFromApi(m, ROLE_DISPLAY_NAMES))
      );

      if (list.total > list.items.length) {
        setDataError(
          `Showing ${list.items.length}/${list.total} products. Add pagination to view full catalog.`
        );
      }
    } catch (err) {
      try {
        captureLooseError(err, { source: 'dashboard.refreshData' });
      } catch {
        // resilient
      }
      setDataError(
        err instanceof Error
          ? err.message
          : 'Unable to load system data. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ items: ApiProduct[]; total: number }>('/products?limit=100'),
      apiRequest<ApiCategory[]>('/categories'),
      apiRequest<ApiUnit[]>('/units'),
      apiRequest<ApiDashboard>('/dashboard'),
      role === 'viewer'
        ? Promise.resolve([] as ApiMovement[])
        : apiRequest<ApiMovement[]>('/movements?limit=100'),
    ])
      .then(([list, cats, measure, stats, moves]) => {
        if (!active) return;
        setRawProducts(list.items);
        setCategories(cats);
        setUnits(measure);
        setDashboardStats(stats);
        setTransactions(
          moves.map((m) => mapMovementFromApi(m, ROLE_DISPLAY_NAMES))
        );
        if (list.total > list.items.length) {
          setDataError(
            `Showing ${list.items.length}/${list.total} products. Add pagination to view full catalog.`
          );
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        try {
          captureLooseError(err, { source: 'dashboard.initialLoad' });
        } catch {
          // resilient
        }
        setDataError(
          err instanceof Error
            ? err.message
            : 'Unable to load system data. Please try again.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  const lowStockCount = useMemo(() => {
    return products.filter((p) => p.stock < p.minimum).length;
  }, [products]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Ignored
    } finally {
      router.replace('/login');
    }
  };

  // Product CRUD
  const handleOpenAddProduct = () => {
    setEditProduct(null);
    setModalType('product');
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditProduct(prod);
    setModalType('product');
  };

  const handleDeleteProduct = withClientHandler(
    async (prod: Product) => {
      if (role !== 'admin') return;
      if (!window.confirm(`Are you sure you want to delete "${prod.name}" (${prod.sku})?`)) {
        return;
      }
      await apiRequest(`/products/${prod.id}`, { method: 'DELETE' });
      await refreshData();
      showToast('Product removed successfully.');
    },
    {
      source: 'dashboard.delete_product',
      showToast,
      onError: (err) => setDataError(err.message || 'Unable to delete selected product.'),
    }
  );

  const handleSaveProduct = withClientHandler(
    async (data: {
      name: string;
      nameEn?: string;
      sku: string;
      categoryId: string;
      unitId: string;
      costPrice: number;
      minimumStock: number;
      initialStock: number;
      editId?: string;
      imageUrl?: string | null;
    }) => {
      if (role !== 'admin') return;

      const isEdit = Boolean(data.editId);
      await apiRequest(`/products${isEdit ? `/${data.editId}` : ''}`, {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify({
          name: data.name,
          nameEn: data.nameEn,
          sku: data.sku,
          categoryId: data.categoryId,
          unitId: data.unitId,
          costPrice: data.costPrice,
          minimumStock: data.minimumStock,
          imageUrl: data.imageUrl,
        }),
      });

      await refreshData();
      showToast(isEdit ? 'Product updated successfully.' : 'Product added successfully.');
    },
    {
      source: 'dashboard.save_product',
      showToast,
      onError: (err) => setDataError(err.message || 'Unable to save product.'),
    }
  );

  // Stock Movement
  const handleOpenStockTicket = (sku?: string) => {
    setStockInitialSku(sku || products[0]?.sku || '');
    setModalType('stock');
  };

  const handleSaveStockTicket = withClientHandler(
    async (data: {
      productId: string;
      type: 'IN' | 'OUT';
      quantity: number;
      note: string;
    }) => {
      if (role === 'viewer') return;

      await apiRequest('/movements', {
        method: 'POST',
        body: JSON.stringify({
          productId: data.productId,
          type: data.type,
          quantity: data.quantity,
          note: data.note,
        }),
      });

      await refreshData();
      showToast('Stock movement recorded successfully.');
    },
    {
      source: 'dashboard.save_stock_ticket',
      showToast,
      onError: (err) => setDataError(err.message || 'Unable to record stock movement.'),
    }
  );

  return (
    <AppShell
      currentPage={page}
      onSelectPage={handleSelectPage}
      role={role}
      userEmail={identity.email}
      lowStockCount={lowStockCount}
      onLogout={handleLogout}
    >
      {dataError && (
        <div className="form-error" role="alert" style={{ marginBottom: 16 }}>
          {dataError}{' '}
          <button
            type="button"
            className="small-btn"
            onClick={() => void refreshData()}
          >
            Reload
          </button>
        </div>
      )}

      {page === 'dashboard' && (
        <SafeBoundary name="OverviewTab">
          <OverviewTab
            role={role}
            loading={loading}
            products={products}
            dashboardStats={dashboardStats}
            onNavigateTab={(tab) => handleSelectPage(tab)}
          />
        </SafeBoundary>
      )}

      {page === 'products' && (
        <SafeBoundary name="ProductsTab">
          <ProductsTab
            role={role}
            products={products}
            onAddProduct={handleOpenAddProduct}
            onEditProduct={handleOpenEditProduct}
            onDeleteProduct={handleDeleteProduct}
            onCreateStockTicket={handleOpenStockTicket}
          />
        </SafeBoundary>
      )}

      {page === 'archived' && role === 'admin' && (
        <SafeBoundary name="ArchivedProductsTab">
          <ArchivedProductsTab onRestored={refreshData} />
        </SafeBoundary>
      )}

      {page === 'categories' && (
        <SafeBoundary name="CategoriesTab">
          <CategoriesTab categories={categories} products={products} />
        </SafeBoundary>
      )}

      {page === 'stock' && (
        <SafeBoundary name="StockMovementTab">
          <StockMovementTab
            products={products}
            onCreateTicket={() => handleOpenStockTicket()}
          />
        </SafeBoundary>
      )}

      {page === 'transactions' && (
        <SafeBoundary name="TransactionsTab">
          <TransactionsTab
            transactions={transactions}
            onCreateTicket={role !== 'viewer' ? () => handleOpenStockTicket() : undefined}
          />
        </SafeBoundary>
      )}

      {page === 'reports' && (
        <SafeBoundary name="ReportsTab">
          <ReportsTab products={products} dashboardStats={dashboardStats} />
        </SafeBoundary>
      )}

      {page === 'users' && role === 'admin' && (
        <SafeBoundary name="UserManagement">
          <UserManagement ownId={identity.id} />
        </SafeBoundary>
      )}

      <ProductModal
        key={modalType === 'product' ? editProduct?.id || 'new-prod' : 'closed-prod'}
        isOpen={modalType === 'product'}
        onClose={() => setModalType(null)}
        onSave={handleSaveProduct}
        categories={categories}
        units={units}
        editProduct={editProduct}
      />

      <StockModal
        key={modalType === 'stock' ? stockInitialSku || 'default-stock' : 'closed-stock'}
        isOpen={modalType === 'stock'}
        onClose={() => setModalType(null)}
        onSave={handleSaveStockTicket}
        products={products}
        initialSku={stockInitialSku}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </AppShell>
  );
}

export default function Dashboard(props: DashboardProps) {
  return (
    <Suspense fallback={<div className="panel" style={{ padding: 24 }}>Loading workspace…</div>}>
      <DashboardContent {...props} />
    </Suspense>
  );
}
