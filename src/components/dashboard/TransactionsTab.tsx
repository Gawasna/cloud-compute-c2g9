'use client';

import React from 'react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { MovementTx } from './types';

export interface TransactionsTabProps {
  transactions: MovementTx[];
  onCreateTicket?: () => void;
}

export default function TransactionsTab({
  transactions,
  onCreateTicket,
}: TransactionsTabProps) {
  const { t, formatNumber, formatDate } = useI18n();

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-[#CDD9DC] pb-4">
        <CardTitle>{t.transactionsTab.title}</CardTitle>
        <CardDescription>{t.transactionsTab.desc}</CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-[#E8EFF1]">
              <TableHead>{t.common.timestamp}</TableHead>
              <TableHead>{t.common.ticketId}</TableHead>
              <TableHead>{t.common.type}</TableHead>
              <TableHead>{t.common.sku}</TableHead>
              <TableHead className="text-right">{t.common.quantity}</TableHead>
              <TableHead>{t.common.performedBy}</TableHead>
              <TableHead>{t.common.note}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((tItem) => {
              const isInbound = tItem.type === 'IN';
              return (
                <TableRow key={tItem.id}>
                  <TableCell className="whitespace-nowrap tabular-nums text-[#5E747A]">
                    {formatDate(tItem.date)}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums text-xs font-medium text-[#3B5258] whitespace-nowrap">
                    {tItem.id.slice(0, 8)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge
                      variant={isInbound ? 'success' : 'warning'}
                      className={
                        isInbound
                          ? 'border-[#B4E3CE] bg-[#E8F7F0] text-[#0F6E4A]'
                          : 'border-[#F6DB9E] bg-[#FEF6E6] text-[#9A5508]'
                      }
                    >
                      {isInbound ? t.common.inbound : t.common.outbound}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums text-xs font-medium text-[#13262A] whitespace-nowrap">
                    {tItem.sku}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                      isInbound ? 'text-[#0F6E4A]' : 'text-[#9A5508]'
                    }`}
                  >
                    {isInbound ? '+' : '-'}
                    {formatNumber(tItem.quantity)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[#3B5258]">
                    {tItem.actor}
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate text-[#5E747A]">
                    {tItem.note || '—'}
                  </TableCell>
                </TableRow>
              );
            })}
            {transactions.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="p-0">
                  <EmptyState
                    message={t.transactionsTab.empty}
                    actionText={onCreateTicket ? t.transactionsTab.createFirst : undefined}
                    onAction={onCreateTicket}
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
