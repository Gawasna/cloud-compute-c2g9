'use client';

import React from 'react';
import type { ApiDashboard } from '@/lib/api/cloudstock';
import InventoryReports from '@/components/InventoryReports';
import type { Product } from './types';

export interface ReportsTabProps {
  products?: Product[];
  dashboardStats?: ApiDashboard | null;
}

// Prepend UTF-8 BOM ('\uFEFF') for Vietnamese Excel compatibility in reports
export const CSV_UTF8_BOM = '\uFEFF';

export default function ReportsTab(_props?: ReportsTabProps) {
  void _props;
  return <InventoryReports />;
}
