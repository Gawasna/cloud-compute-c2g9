'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Plus,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import { apiRequest } from '@/lib/api/cloudstock';
import { useI18n } from '@/lib/i18n';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/ui';

type Role = 'admin' | 'staff' | 'viewer';
type UserRow = {
  id: string;
  email: string;
  display_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
};

const selectClassName =
  'h-9 rounded-md border border-[#CDD9DC] bg-white px-3 py-1 text-sm text-[#13262A] transition-colors duration-150 hover:border-[#A7BCC2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590] focus-visible:border-[#148590] disabled:cursor-not-allowed disabled:bg-[#E8EFF1] disabled:text-[#5E747A]';

export default function UserManagement({ ownId }: { ownId: string }) {
  const { t, formatDate, interpolate } = useI18n();
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    role: 'staff' as Role,
  });

  const roleLabels: Record<Role, string> = {
    admin: t.roles.admin,
    staff: t.roles.staff,
    viewer: t.roles.viewer,
  };

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await apiRequest<UserRow[]>('/users'));
    } catch (e) {
      setError(e instanceof Error ? e.message : t.userManagement.loadError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    apiRequest<UserRow[]>('/users')
      .then((data) => {
        if (!active) return;
        setRows(data);
        setLoading(false);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : t.userManagement.loadError);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.userManagement.loadError]);

  const action = async (fn: () => Promise<unknown>, success: string) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await fn();
      await reload();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.userManagement.actionError);
    } finally {
      setSaving(false);
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await action(async () => {
      await apiRequest('/users', { method: 'POST', body: JSON.stringify(form) });
      setShowCreate(false);
      setForm({ displayName: '', email: '', password: '', role: 'staff' });
    }, t.userManagement.createdSuccess);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b border-[#CDD9DC] sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{t.userManagement.title}</CardTitle>
            {!loading && (
              <Badge variant="secondary" className="font-mono tabular-nums">
                {interpolate(t.userManagement.totalCount, { count: rows.length })}
              </Badge>
            )}
          </div>
          <CardDescription>{t.userManagement.desc}</CardDescription>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => {
            setError('');
            setMessage('');
            setShowCreate(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.userManagement.addBtn}</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4 p-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3.5 py-2.5 text-sm text-[#B91C1C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-[#B4E3CE] bg-[#E8F7F0] px-3.5 py-2.5 text-sm text-[#0F6E4A]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={5} cols={5} hasAvatar={false} />
        ) : (
          <div className="overflow-hidden rounded-md border border-[#CDD9DC]">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-[#E8EFF1]">
                  <TableHead>{t.userManagement.memberCol}</TableHead>
                  <TableHead>{t.userManagement.roleCol}</TableHead>
                  <TableHead>{t.userManagement.statusCol}</TableHead>
                  <TableHead>{t.userManagement.createdAtCol}</TableHead>
                  <TableHead className="text-right">{t.userManagement.actionCol}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((u) => {
                  const isOwn = u.id === ownId;
                  const displayName = u.display_name || t.userManagement.notProvided;
                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#13262A]">{displayName}</span>
                            {isOwn && (
                              <Badge variant="default" className="text-[11px] font-medium">
                                {t.userManagement.currentUser}
                              </Badge>
                            )}
                          </div>
                          <span className="font-mono text-xs text-[#5E747A] tabular-nums">
                            {u.email || t.userManagement.noEmail}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <select
                          aria-label={interpolate(t.userManagement.roleAria, {
                            name: displayName,
                          })}
                          disabled={saving || isOwn}
                          title={isOwn ? t.userManagement.ownAccountHint : undefined}
                          value={u.role}
                          className={`${selectClassName} h-8 min-w-[160px] text-xs`}
                          onChange={(e) => {
                            const role = e.target.value as Role;
                            const confirmed = window.confirm(
                              interpolate(t.userManagement.confirmRoleChange, {
                                name: displayName,
                                role: roleLabels[role],
                              })
                            );
                            if (!confirmed) return;
                            void action(
                              () =>
                                apiRequest(`/users/${u.id}/role`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ role }),
                                }),
                              t.userManagement.roleUpdatedSuccess
                            );
                          }}
                        >
                          <option value="admin">{t.roles.admin}</option>
                          <option value="staff">{t.roles.staff}</option>
                          <option value="viewer">{t.roles.viewer}</option>
                        </select>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.is_active ? 'success' : 'destructive'}>
                          {u.is_active
                            ? t.userManagement.activeStatus
                            : t.userManagement.lockedStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[#3B5258] tabular-nums whitespace-nowrap">
                        {formatDate(u.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant={isOwn ? 'secondary' : u.is_active ? 'destructive' : 'outline'}
                          size="sm"
                          disabled={saving || isOwn}
                          title={isOwn ? t.userManagement.ownAccountHint : undefined}
                          onClick={() => {
                            const isActive = !u.is_active;
                            const confirmed = window.confirm(
                              interpolate(
                                isActive
                                  ? t.userManagement.confirmUnlock
                                  : t.userManagement.confirmLock,
                                { name: displayName }
                              )
                            );
                            if (!confirmed) return;
                            void action(
                              () =>
                                apiRequest(`/users/${u.id}/status`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ isActive }),
                                }),
                              isActive
                                ? t.userManagement.unlockedSuccess
                                : t.userManagement.lockedSuccess
                            );
                          }}
                        >
                          {isOwn ? (
                            <span>{t.userManagement.currentUser}</span>
                          ) : u.is_active ? (
                            <>
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.userManagement.lockBtn}</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.userManagement.unlockBtn}</span>
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!rows.length && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="py-10 text-center text-sm text-[#5E747A]">
                      {t.userManagement.empty}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <CardFooter className="border-t border-[#CDD9DC] bg-[#E8EFF1] px-5 py-3">
        <p className="flex items-center gap-2 text-xs text-[#5E747A]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#5E747A]" aria-hidden="true" />
          <span>{t.userManagement.footnote}</span>
        </p>
      </CardFooter>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.userManagement.createTitle}</DialogTitle>
            <DialogDescription>{t.userManagement.createDesc}</DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={create}>
            <div className="space-y-1.5">
              <Label htmlFor="user-display-name">{t.userManagement.fullNameLabel}</Label>
              <Input
                id="user-display-name"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                required
                maxLength={120}
                placeholder={t.userManagement.fullNamePlaceholder}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email">{t.userManagement.emailLabel}</Label>
              <Input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                placeholder={t.userManagement.emailPlaceholder}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-password">{t.userManagement.passwordLabel}</Label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                placeholder={t.userManagement.passwordPlaceholder}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-role">{t.userManagement.roleLabel}</Label>
              <select
                id="user-role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                className={`${selectClassName} w-full`}
              >
                <option value="staff">{t.roles.staff}</option>
                <option value="viewer">{t.roles.viewer}</option>
                <option value="admin">{t.roles.admin}</option>
              </select>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreate(false)}
                disabled={saving}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? t.common.saving : t.userManagement.createSubmit}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
