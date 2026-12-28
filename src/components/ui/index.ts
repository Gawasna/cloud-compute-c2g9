import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export interface LegacyButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export interface CardProps extends ComponentPropsWithoutRef<'div'> {
  title?: string;
  children: ReactNode;
}

export interface InputProps extends ComponentPropsWithoutRef<'input'> {
  label?: string;
  error?: string;
}

/* Existing CloudStock UI components */
export { default as StockBadge, getStockStatus } from './StockBadge';
export type { StockBadgeProps } from './StockBadge';

export { default as MetricCard } from './MetricCard';
export type { MetricCardProps } from './MetricCard';

export {
  default as Skeleton,
  TableSkeleton,
  MetricCardSkeleton,
  ChartSkeleton,
} from './Skeleton';
export type {
  SkeletonProps,
  TableSkeletonProps,
  MetricCardSkeletonProps,
  ChartSkeletonProps,
} from './Skeleton';

export { default as EmptyState } from './EmptyState';
export type { EmptyStateProps } from './EmptyState';

export { default as Toast } from './Toast';
export type { ToastProps } from './Toast';

export { default as Modal } from './Modal';
export type { ModalProps } from './Modal';

export { SafeBoundary, withErrorBoundary } from './ErrorBoundary';
export type { SafeBoundaryProps } from './ErrorBoundary';

export { default as BrandSplashScreen } from './BrandSplashScreen';
export type { BrandSplashScreenProps } from './BrandSplashScreen';

export { default as ProductImage } from './ProductImage';
export type { ProductImageProps } from './ProductImage';

export { default as Pagination } from './Pagination';
export type { PaginationProps } from './Pagination';

/* shadcn/ui primitives (Calm Daylight Ledger) */
export { Button, buttonVariants } from './button';
export type { ButtonProps } from './button';

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
} from './card';

export { Badge, badgeVariants } from './badge';
export type { BadgeProps } from './badge';

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from './table';

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from './dialog';

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from './alert-dialog';

export { Input } from './input';
export { Label } from './label';

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
} from './select';

export { Tabs, TabsList, TabsTrigger, TabsContent } from './tabs';

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
} from './dropdown-menu';

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from './sheet';

export { Separator } from './separator';

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from './tooltip';
