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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const alertItems = useMemo(() => {
    return products
      .filter((p) => p.stock < p.minimum)
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        stock: p.stock,
        minimum: p.minimum,
      }));
  }, [products]);

  const lowStockCount = alertItems.length;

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

  const handleDeleteProduct = (prod: Product) => {
    if (role !== 'admin') return;
    setPendingDeleteProduct(prod);
  };

  const confirmDeleteProduct = withClientHandler(
    async () => {
      if (role !== 'admin' || !pendingDeleteProduct) return;
      setDeleting(true);
      try {
        await apiRequest(`/products/${pendingDeleteProduct.id}`, { method: 'DELETE' });
        setPendingDeleteProduct(null);
        await refreshData();
        showToast('Product removed successfully.');
      } finally {
        setDeleting(false);
      }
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
      alertItems={alertItems}
      onLogout={handleLogout}
    >
      {dataError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F8C9C9] bg-[#FEEEEE] px-4 py-3 text-sm text-[#B91C1C]"
        >
          <span>{dataError}</span>
          <button
            type="button"
            className="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-md border border-[#F8C9C9] bg-white px-2.5 text-xs font-medium text-[#B91C1C] transition-colors duration-150 hover:bg-[#FEEEEE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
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

      <AlertDialog
        open={Boolean(pendingDeleteProduct)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setPendingDeleteProduct(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDeleteProduct ? (
                <>
                  This will remove{' '}
                  <span className="font-medium text-[#181B2C]">
                    {pendingDeleteProduct.name}
                  </span>{' '}
                  (<span className="font-mono tabular-nums">{pendingDeleteProduct.sku}</span>)
                  from the active catalog.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void confirmDeleteProduct();
              }}
              className="border border-[#F8C9C9] bg-[#FEEEEE] text-[#B91C1C] hover:bg-[#F8C9C9]"
            >
              {deleting ? 'Deleting…' : 'Delete product'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </AppShell>
  );
}

export default function Dashboard(props: DashboardProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F5F8] p-6">
          <div className="mx-auto max-w-[1440px] rounded-lg border border-[#D9DDE9] bg-white p-6 text-sm text-[#68708A]">
            Loading workspace…
          </div>
        </div>
      }
    >
      <DashboardContent {...props} />
    </Suspense>
  );
}
