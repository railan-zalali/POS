'use client'

import { useEffect, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { format } from 'date-fns'
import {
  AlertTriangle,
  Copy,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCcw,
  Shield,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
  UserRoundX,
} from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader, ConfirmDialog, DataTable, FilterBar, StatusBadge } from '@/components/shared'
import { UserFormSheet, type UserFormValues } from '@/components/users/UserFormSheet'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { usePermissions } from '@/hooks/usePermissions'
import { useRoles } from '@/hooks/useRoles'
import {
  type CreateUserPayload,
  type UpdateUserPayload,
  type UserStatus,
  type UserWithRoles,
  useUsers,
} from '@/hooks/useUsers'

type UserFormMode = 'create' | 'edit'

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function getPrimaryRole(user: UserWithRoles): string {
  return user.user_roles[0]?.roles?.display_name ?? user.user_roles[0]?.roles?.name ?? 'Belum ada role'
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return format(date, 'dd MMM yyyy')
}

function UserRowActions({
  user,
  onEdit,
  onResetPassword,
  onToggleStatus,
  onDelete,
  canEdit,
  canDelete,
}: {
  user: UserWithRoles
  onEdit: (user: UserWithRoles) => void
  onResetPassword: (user: UserWithRoles) => void
  onToggleStatus: (user: UserWithRoles) => void
  onDelete: (user: UserWithRoles) => void
  canEdit: boolean
  canDelete: boolean
}) {
  const isActive = user.status === 'active'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Aksi pengguna</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {canEdit && (
          <DropdownMenuItem onClick={() => onEdit(user)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem onClick={() => onResetPassword(user)}>
            <KeyRound className="mr-2 h-4 w-4" />
            Reset Password
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem onClick={() => onToggleStatus(user)}>
            {isActive ? (
              <>
                <UserRoundX className="mr-2 h-4 w-4" />
                Nonaktifkan
              </>
            ) : (
              <>
                <UserRoundCheck className="mr-2 h-4 w-4" />
                Aktifkan
              </>
            )}
          </DropdownMenuItem>
        )}
        {canEdit && canDelete && <DropdownMenuSeparator />}
        {canDelete && (
          <DropdownMenuItem variant="destructive" onClick={() => onDelete(user)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Hapus
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function UsersPage() {
  const {
    users,
    activeUsers,
    inactiveUsers,
    suspendedUsers,
    isLoading,
    error,
    fetchUsers,
    createUser,
    updateUser,
    deleteUser,
    resetPassword,
    toggleUserStatus,
  } = useUsers()
  const { roles } = useRoles()
  const { canCreate, canEdit, canDelete } = usePermissions()

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [formState, setFormState] = useState<{
    open: boolean
    mode: UserFormMode
    user: UserWithRoles | null
  }>({
    open: false,
    mode: 'create',
    user: null,
  })
  const [deleteState, setDeleteState] = useState<{
    open: boolean
    user: UserWithRoles | null
  }>({ open: false, user: null })
  const [resetState, setResetState] = useState<{
    open: boolean
    user: UserWithRoles | null
  }>({ open: false, user: null })
  const [resetResult, setResetResult] = useState<{
    open: boolean
    user: UserWithRoles | null
    tempPassword: string
  }>({ open: false, user: null, tempPassword: '' })

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase())
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const roleOptions = useMemo(
    () =>
      roles.map((role) => ({
        value: role.id,
        label: role.display_name,
      })),
    [roles],
  )

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchMatch =
        !debouncedSearch ||
        [
          user.full_name,
          user.email ?? '',
          user.employee_id ?? '',
          user.phone ?? '',
          user.status ?? '',
          ...user.user_roles.map((item) => item.roles?.display_name ?? item.roles?.name ?? ''),
        ]
          .join(' ')
          .toLowerCase()
          .includes(debouncedSearch)

      const normalizedStatus = user.status ?? 'active'
      const statusMatch = !statusFilter || normalizedStatus === statusFilter
      const roleMatch =
        !roleFilter || user.user_roles.some((item) => item.role_id === roleFilter)

      return searchMatch && statusMatch && roleMatch
    })
  }, [users, debouncedSearch, statusFilter, roleFilter])

  const handleOpenCreate = () => {
    setFormState({ open: true, mode: 'create', user: null })
  }

  const handleEdit = (user: UserWithRoles) => {
    setFormState({ open: true, mode: 'edit', user })
  }

  const handleCloseForm = (open: boolean) => {
    setFormState((current) => ({ ...current, open }))
    if (!open) {
      window.setTimeout(() => setFormState({ open: false, mode: 'create', user: null }), 150)
    }
  }

  const handleSubmit = async (values: UserFormValues) => {
    const basePayload = {
      email: values.email.trim(),
      password: values.password?.trim() ?? '',
      full_name: values.full_name.trim(),
      roleIds: values.role_ids,
      phone: values.phone?.trim() || undefined,
      employeeId: values.employee_id?.trim() || undefined,
      avatarUrl: values.avatar_url?.trim() || undefined,
    }

    const ok =
      formState.mode === 'create'
        ? await createUser(basePayload as CreateUserPayload)
        : await updateUser(formState.user!.id, {
            email: basePayload.email,
            password: basePayload.password || undefined,
            full_name: basePayload.full_name,
            roleIds: basePayload.roleIds,
            phone: basePayload.phone ?? null,
            employee_id: basePayload.employeeId ?? null,
            avatar_url: basePayload.avatarUrl ?? null,
            status: values.status as UserStatus,
          } satisfies UpdateUserPayload)

    if (ok) {
      toast.success(formState.mode === 'create' ? 'Pengguna berhasil ditambahkan' : 'Pengguna berhasil diperbarui')
      setFormState({ open: false, mode: 'create', user: null })
    }
  }

  const confirmDelete = async () => {
    if (!deleteState.user) return
    let ok = await deleteUser(deleteState.user.id)
    if (!ok) {
      try {
        const response = await fetch(`/api/admin/users?user_id=${deleteState.user.id}`, {
          method: 'DELETE',
        })
        if (response.ok) {
          ok = true
          await fetchUsers()
        } else {
          const payload = (await response.json()) as { error?: string }
          if (payload?.error) toast.error(payload.error)
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Gagal menghapus user')
      }
    }
    if (ok) {
      toast.success('Pengguna berhasil dihapus')
      setDeleteState({ open: false, user: null })
    }
  }

  const confirmReset = async () => {
    if (!resetState.user) return
    const tempPassword = await resetPassword(resetState.user.id)
    if (tempPassword) {
      setResetState({ open: false, user: null })
      setResetResult({ open: true, user: resetState.user, tempPassword })
    }
  }

  const columns: ColumnDef<UserWithRoles>[] = [
    {
      id: 'user',
      header: 'Pengguna',
      accessorFn: (row) => row.full_name,
      cell: ({ row }) => {
        const user = row.original
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user.avatar_url ?? undefined} alt={user.full_name} />
              <AvatarFallback>{getInitials(user.full_name) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{user.full_name}</p>
              <p className="text-xs text-muted-foreground">{user.employee_id ?? 'Employee ID belum diisi'}</p>
            </div>
          </div>
        )
      },
    },
    {
      id: 'contact',
      header: 'Kontak',
      cell: ({ row }) => (
        <div className="space-y-1 text-sm">
          <p className="truncate text-foreground">{row.original.email ?? '-'}</p>
          <p className="truncate text-muted-foreground">{row.original.phone ?? '-'}</p>
        </div>
      ),
    },
    {
      id: 'roles',
      header: 'Role',
      cell: ({ row }) => {
        const labels = row.original.user_roles.map((item) => item.roles?.display_name ?? item.roles?.name ?? 'Role')
        return (
          <div className="flex flex-wrap gap-1.5">
            {labels.length > 0 ? (
              labels.slice(0, 3).map((label, index) => (
                <Badge key={`${row.original.id}-${label}-${index}`} variant="outline">
                  {label}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">Belum ada role</span>
            )}
            {labels.length > 3 && <Badge variant="secondary">+{labels.length - 3}</Badge>}
          </div>
        )
      },
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <div className="space-y-1">
          <StatusBadge status={row.original.status ?? 'active'} />
          <p className="text-xs text-muted-foreground">{getPrimaryRole(row.original)}</p>
        </div>
      ),
    },
    {
      id: 'updated',
      header: 'Diperbarui',
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">
          <p>{formatDate(row.original.updated_at ?? row.original.created_at)}</p>
        </div>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <UserRowActions
          user={row.original}
          onEdit={handleEdit}
          onResetPassword={(user) => setResetState({ open: true, user })}
          onToggleStatus={async (user) => {
            const wasActive = user.status === 'active'
            const ok = await toggleUserStatus(user.id)
            if (ok) {
              toast.success(wasActive ? 'Pengguna dinonaktifkan' : 'Pengguna diaktifkan')
            }
          }}
          onDelete={(user) => setDeleteState({ open: true, user })}
          canEdit={canEdit('users')}
          canDelete={canDelete('users')}
        />
      ),
    },
  ]

  const isSecretHint = error?.includes('SUPABASE_SERVICE_ROLE_KEY') ?? false

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengguna"
        description="Kelola akun pengguna, role, status, dan password akses."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => fetchUsers()}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Muat Ulang
            </Button>
            {canCreate('users') && (
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="mr-2 h-4 w-4" />
                Tambah Pengguna
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="mt-1 text-2xl font-bold">{users.length}</p>
              </div>
              <Shield className="h-5 w-5 text-primary" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Aktif</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">{activeUsers.length}</p>
              </div>
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Nonaktif</p>
                <p className="mt-1 text-2xl font-bold text-slate-600">{inactiveUsers.length}</p>
              </div>
              <UserRoundX className="h-5 w-5 text-slate-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Ditangguhkan</p>
                <p className="mt-1 text-2xl font-bold text-amber-600">{suspendedUsers.length}</p>
              </div>
              <UserRoundCheck className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Card className={cn('border-amber-200 bg-amber-50', isSecretHint && 'border-amber-300')}>
          <CardContent className="flex items-start gap-3 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">Data pengguna belum bisa dimuat penuh</p>
              <p>
                {isSecretHint
                  ? 'Tambahkan `SUPABASE_SERVICE_ROLE_KEY` ke `.env.local` agar CRUD user bisa berjalan.'
                  : error}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Cari nama, email, role, atau employee ID...',
        }}
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: [
              { value: 'active', label: 'Aktif' },
              { value: 'inactive', label: 'Nonaktif' },
              { value: 'suspended', label: 'Ditangguhkan' },
            ],
            onChange: setStatusFilter,
          },
          {
            key: 'role',
            label: 'Role',
            value: roleFilter,
            options: roleOptions,
            onChange: setRoleFilter,
          },
        ]}
        onClear={() => {
          setSearch('')
          setStatusFilter('')
          setRoleFilter('')
        }}
      />

      <DataTable
        columns={columns}
        data={filteredUsers}
        isLoading={isLoading}
        showSearch={false}
        emptyStateTitle="Tidak ada pengguna"
        emptyStateDescription="Tambahkan pengguna baru atau ubah filter pencarian."
      />

      <UserFormSheet
        open={formState.open}
        onOpenChange={handleCloseForm}
        mode={formState.mode}
        user={formState.user}
        roles={roles}
        isSubmitting={isLoading}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(open) => setDeleteState((current) => ({ ...current, open }))}
        title="Hapus pengguna"
        description={`Apakah Anda yakin ingin menghapus pengguna "${deleteState.user?.full_name ?? ''}"? Tindakan ini akan menghapus akun auth dan profile pengguna.`}
        confirmLabel="Hapus"
        variant="destructive"
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={resetState.open}
        onOpenChange={(open) => setResetState((current) => ({ ...current, open }))}
        title="Reset password"
        description={`Password sementara akan dibuat untuk pengguna "${resetState.user?.full_name ?? ''}". Beri tahu password baru ini hanya kepada pengguna yang bersangkutan.`}
        confirmLabel="Reset"
        variant="default"
        onConfirm={confirmReset}
      />

      <Dialog
        open={resetResult.open}
        onOpenChange={(open) =>
          setResetResult((current) => ({ ...current, open }))
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Password sementara dibuat</DialogTitle>
            <DialogDescription>
              Simpan password ini dan berikan ke pengguna yang bersangkutan.
              Password hanya ditampilkan sekali.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 font-mono text-sm">
            {resetResult.tempPassword}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(resetResult.tempPassword)
                  toast.success('Password disalin')
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Gagal menyalin password')
                }
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Salin
            </Button>
            <Button onClick={() => setResetResult({ open: false, user: null, tempPassword: '' })}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
