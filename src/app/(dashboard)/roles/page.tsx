"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckSquare2,
  KeyRound,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Shield,
  ShieldCheck,
  Square,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { useRoles, type Permission, type RoleWithPermissions } from "@/hooks/useRoles";
import { useUsers } from "@/hooks/useUsers";
import { PageHeader, ConfirmDialog } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const SYSTEM_ROLE_NAMES = new Set([
  "admin",
  "manager",
  "kasir",
  "gudang",
  "akuntan",
  "cashier",
  "warehouse",
  "accountant",
]);
const MODULE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  products: "Produk",
  categories: "Kategori",
  suppliers: "Supplier",
  customers: "Pelanggan",
  sales: "Penjualan",
  purchases: "Pembelian",
  stock: "Stok",
  reports: "Laporan",
  users: "Pengguna",
  roles: "Hak Akses",
  settings: "Pengaturan",
};
const ACTION_LABELS: Record<string, string> = {
  view: "Lihat", create: "Tambah", edit: "Ubah", delete: "Hapus", import: "Import",
  cancel: "Batalkan", draft: "Draft", receive: "Terima", adjust: "Adjust", opname: "Opname",
  sales: "Sales", purchases: "Purchases", stock: "Stock", profit: "Profit",
  receivables: "Piutang", expiry: "Expired", manage: "Kelola",
};
type RoleFormState = { name: string; displayName: string; description: string };
const normalizeRoleName = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
const getModuleLabel = (module: string) => MODULE_LABELS[module] ?? module;
const getActionLabel = (action: string) => ACTION_LABELS[action] ?? action;

export default function RolesPage() {
  const {
    roles,
    systemRoles,
    customRoles,
    permissionGroups,
    allPermissions,
    error,
    createRole,
    updateRole,
    deleteRole,
    updateRolePermissions,
    getRolePermissionIds,
  } = useRoles();
  const { users, assignRole, fetchUsers } = useUsers();

  const [search, setSearch] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [roleForm, setRoleForm] = useState<RoleFormState>({ name: "", displayName: "", description: "" });
  const [permissionDraft, setPermissionDraft] = useState<string[]>([]);
  const [savingRole, setSavingRole] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [assigningRole, setAssigningRole] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedAssignRoleId, setSelectedAssignRoleId] = useState("");
  const [deleteState, setDeleteState] = useState<{ open: boolean; role: RoleWithPermissions | null }>({ open: false, role: null });

  useEffect(() => { if (error) toast.error(error); }, [error]);
  useEffect(() => {
    if (roles.length === 0) { setSelectedRoleId(null); return; }
    if (selectedRoleId && roles.some((r) => r.id === selectedRoleId)) return;
    setSelectedRoleId((customRoles[0] ?? roles[0])?.id ?? null);
  }, [roles, customRoles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );
  const selectedRoleIsSystem = !!selectedRole && (selectedRole.is_system || SYSTEM_ROLE_NAMES.has(selectedRole.name));
  const selectedRolePermissionIds = useMemo(
    () => (selectedRole ? getRolePermissionIds(selectedRole.id) : []),
    [selectedRole, getRolePermissionIds],
  );
  const permissionSummary = useMemo(() => {
    if (!selectedRole) return [] as Array<{ module: string; permissions: Permission[] }>;
    const map = new Map<string, Permission[]>();
    selectedRole.role_permissions.forEach((rp) => {
      if (!rp.permissions) return;
      const list = map.get(rp.permissions.module) ?? [];
      list.push(rp.permissions);
      map.set(rp.permissions.module, list);
    });
    return Array.from(map.entries())
      .map(([module, permissions]) => ({ module, permissions: permissions.sort((a, b) => a.action.localeCompare(b.action)) }))
      .sort((a, b) => a.module.localeCompare(b.module));
  }, [selectedRole]);
  const filteredRoles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return roles.filter((role) =>
      !term ||
      [role.name, role.display_name, role.description ?? "", role.is_system ? "system" : "custom"]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [roles, search]);
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) =>
      !term ||
      [user.full_name, user.employee_id ?? "", ...user.user_roles.map((r) => r.roles?.display_name ?? r.roles?.name ?? "")]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [users, search]);
  const currentRoleUsers = useMemo(
    () => (selectedRole ? users.filter((user) => user.user_roles.some((r) => r.role_id === selectedRole.id)) : []),
    [selectedRole, users],
  );

  useEffect(() => {
    if (!selectedRole) {
      setRoleForm({ name: "", displayName: "", description: "" });
      setPermissionDraft([]);
      return;
    }
    setRoleForm({
      name: selectedRole.name,
      displayName: selectedRole.display_name,
      description: selectedRole.description ?? "",
    });
    setPermissionDraft(selectedRolePermissionIds);
  }, [selectedRole, selectedRolePermissionIds]);

  useEffect(() => {
    if (!selectedAssignRoleId && selectedRoleId) setSelectedAssignRoleId(selectedRoleId);
  }, [selectedAssignRoleId, selectedRoleId]);

  const handleNewRole = () => {
    setSelectedRoleId(null);
    setRoleForm({ name: "", displayName: "", description: "" });
    setPermissionDraft([]);
  };

  const handleSaveRole = async () => {
    const name = normalizeRoleName(roleForm.name);
    const displayName = roleForm.displayName.trim();
    const description = roleForm.description.trim();

    if (selectedRole) {
      if (selectedRoleIsSystem) return toast.error("Role sistem dikunci");
      if (!displayName) return toast.error("Nama tampilan role wajib diisi");
      setSavingRole(true);
      try {
        const ok = await updateRole(selectedRole.id, { displayName, description: description || undefined });
        if (ok) toast.success("Role berhasil diperbarui");
      } finally { setSavingRole(false); }
      return;
    }

    if (!name) return toast.error("Nama internal role wajib diisi");
    if (!displayName) return toast.error("Nama tampilan role wajib diisi");

    setSavingRole(true);
    try {
      const newRoleId = await createRole({ name, displayName, description: description || undefined });
      if (!newRoleId) return;
      toast.success("Role berhasil dibuat");
      setSelectedRoleId(newRoleId);
      if (permissionDraft.length > 0) {
        setSavingPermissions(true);
        const ok = await updateRolePermissions(newRoleId, permissionDraft);
        if (ok) toast.success("Izin awal role berhasil disimpan");
        setSavingPermissions(false);
      }
    } finally { setSavingRole(false); }
  };

  const togglePermission = (permissionId: string) => {
    setPermissionDraft((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId],
    );
  };

  const toggleModule = (modulePermissions: Permission[]) => {
    const ids = modulePermissions.map((p) => p.id);
    const allSelected = ids.every((id) => permissionDraft.includes(id));
    setPermissionDraft((current) =>
      allSelected ? current.filter((id) => !ids.includes(id)) : Array.from(new Set([...current, ...ids])),
    );
  };

  const handleSavePermissions = async () => {
    if (!selectedRole) return toast.error("Pilih role terlebih dahulu");
    if (selectedRoleIsSystem) return toast.error("Permission role sistem tidak dapat diubah");
    setSavingPermissions(true);
    try {
      const ok = await updateRolePermissions(selectedRole.id, permissionDraft);
      if (ok) toast.success("Permission role berhasil diperbarui");
    } finally { setSavingPermissions(false); }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteState.role) return;
    const role = deleteState.role;
    if (role.is_system || SYSTEM_ROLE_NAMES.has(role.name)) {
      toast.error("Role sistem tidak dapat dihapus");
      setDeleteState({ open: false, role: null });
      return;
    }
    const ok = await deleteRole(role.id);
    if (ok) {
      toast.success("Role berhasil dihapus");
      if (selectedRoleId === role.id) setSelectedRoleId(null);
      setDeleteState({ open: false, role: null });
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserId) return toast.error("Pilih pengguna terlebih dahulu");
    if (!selectedAssignRoleId) return toast.error("Pilih role yang akan diberikan");
    setAssigningRole(true);
    try {
      const ok = await assignRole(selectedUserId, selectedAssignRoleId);
      if (ok) {
        await fetchUsers();
        toast.success("Role berhasil ditambahkan ke pengguna");
      }
    } finally { setAssigningRole(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Hak Akses"
        description="Kelola role, permission matrix, dan penugasan role ke pengguna."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleNewRole}>
              <Plus className="mr-2 h-4 w-4" /> Role Baru
            </Button>
            <Button variant="ghost" onClick={() => fetchUsers()}>
              <RefreshCcw className="mr-2 h-4 w-4" /> Muat Ulang
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardContent className="flex items-center gap-3 p-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Shield className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Total Role</p><p className="text-2xl font-bold">{roles.length}</p></div></CardContent></Card>
            <Card><CardContent className="flex items-center gap-3 p-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600"><ShieldCheck className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Role Sistem</p><p className="text-2xl font-bold">{systemRoles.length}</p></div></CardContent></Card>
            <Card><CardContent className="flex items-center gap-3 p-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600"><KeyRound className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Permission</p><p className="text-2xl font-bold">{allPermissions.length}</p></div></CardContent></Card>
          </div>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-base font-semibold">Daftar Role</h2><p className="text-sm text-muted-foreground">Klik role untuk melihat ringkasan izin.</p></div>
                <div className="relative min-w-[280px] max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari role..." className="pl-9" />
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-border">
                <ScrollArea className="h-[420px]">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead className="bg-muted/40">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Role</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tipe</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Permission</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Deskripsi</th>
                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {filteredRoles.map((role) => {
                        const isSelected = selectedRoleId === role.id;
                        const isSystem = role.is_system || SYSTEM_ROLE_NAMES.has(role.name);
                        const permissionCount = role.role_permissions.filter((rp) => rp.permissions).length;
                        return (
                          <tr key={role.id} className={cn(isSelected && "bg-primary/5")}>
                            <td className="px-4 py-3">
                              <button type="button" onClick={() => setSelectedRoleId(role.id)} className="flex flex-col items-start text-left">
                                <span className="font-semibold">{role.display_name}</span>
                                <span className="font-mono text-xs text-muted-foreground">{role.name}</span>
                              </button>
                            </td>
                            <td className="px-4 py-3"><Badge variant={isSystem ? "default" : "outline"}>{isSystem ? "Sistem" : "Custom"}</Badge></td>
                            <td className="px-4 py-3"><span className="font-semibold tabular-nums">{permissionCount}</span><span className="ml-1 text-xs text-muted-foreground">izin</span></td>
                            <td className="px-4 py-3"><p className="max-w-md truncate text-muted-foreground">{role.description || "Tidak ada deskripsi"}</p></td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedRoleId(role.id)}><Pencil className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteState({ open: true, role })} disabled={isSystem}><Trash2 className="h-4 w-4" /></Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredRoles.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">Tidak ada role yang cocok.</td></tr>}
                    </tbody>
                  </table>
                </ScrollArea>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="text-base font-semibold">Permission Matrix</h3><p className="text-sm text-muted-foreground">Pilih permission untuk role terpilih.</p></div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{permissionDraft.length} selected</Badge>
                  <Badge variant="outline">{new Set(permissionDraft.map((id) => allPermissions.find((p) => p.id === id)?.module || "")).size} modules</Badge>
                </div>
              </div>
              {!selectedRole ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-sm text-muted-foreground">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" /> Pilih role terlebih dahulu untuk mengatur permission.
                </div>
              ) : (
                <ScrollArea className="h-[520px] pr-3">
                  <div className="space-y-4">
                    {permissionGroups.map((group) => {
                      const ids = group.permissions.map((p) => p.id);
                      const allSelected = ids.every((id) => permissionDraft.includes(id));
                      return (
                        <div key={group.module} className="rounded-xl border border-border bg-card p-4">
                          <div className="mb-4 flex items-center justify-between gap-3">
                            <div><h4 className="font-semibold">{getModuleLabel(group.module)}</h4><p className="text-xs text-muted-foreground">{group.permissions.length} permission</p></div>
                            <Button type="button" variant="outline" size="sm" onClick={() => toggleModule(group.permissions)}>{allSelected ? (<><Square className="mr-2 h-4 w-4" />Kosongkan</>) : (<><CheckSquare2 className="mr-2 h-4 w-4" />Pilih Semua</>)}</Button>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {group.permissions.map((permission) => {
                              const checked = permissionDraft.includes(permission.id);
                              return (
                                <label key={permission.id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3", checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30")}>
                                  <Checkbox checked={checked} onCheckedChange={() => togglePermission(permission.id)} className="mt-0.5" />
                                  <div><p className="font-medium">{getActionLabel(permission.action)}</p><p className="text-xs text-muted-foreground">{permission.description ?? permission.action}</p></div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setPermissionDraft([])} disabled={!selectedRole || selectedRoleIsSystem}>Reset</Button>
                <Button type="button" onClick={handleSavePermissions} disabled={!selectedRole || selectedRoleIsSystem || savingPermissions}>{savingPermissions ? "Menyimpan..." : "Simpan Permission"}</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="text-base font-semibold">Assign Role ke User</h3><p className="text-sm text-muted-foreground">Tambahkan role ke pengguna yang dipilih.</p></div>
                <Badge variant="outline">{currentRoleUsers.length} pengguna</Badge>
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-2"><label className="text-sm font-medium">Cari User</label><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama / NIK / employee id" className="pl-9" /></div></div>
                <div className="space-y-2"><label className="text-sm font-medium">Pilih User</label><Select value={selectedUserId} onValueChange={setSelectedUserId}><SelectTrigger><SelectValue placeholder="Pilih pengguna..." /></SelectTrigger><SelectContent>{filteredUsers.map((user) => <SelectItem key={user.id} value={user.id}>{user.full_name}{user.employee_id ? ` (${user.employee_id})` : ""}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-2"><label className="text-sm font-medium">Role</label><Select value={selectedAssignRoleId} onValueChange={setSelectedAssignRoleId}><SelectTrigger><SelectValue placeholder="Pilih role..." /></SelectTrigger><SelectContent>{roles.map((role) => <SelectItem key={role.id} value={role.id}>{role.display_name}</SelectItem>)}</SelectContent></Select></div>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="text-sm font-semibold">Preview User</p>
                {selectedUserId ? (
                  (() => {
                    const user = users.find((item) => item.id === selectedUserId);
                    return user ? (
                      <div className="mt-3 space-y-2">
                        <p className="font-medium">{user.full_name}</p>
                        <div className="flex flex-wrap gap-2">
                          {user.user_roles.map((item) => <Badge key={item.id} variant="outline">{item.roles?.display_name ?? item.roles?.name ?? "Role"}</Badge>)}
                          {user.user_roles.length === 0 && <span className="text-sm text-muted-foreground">Belum punya role</span>}
                        </div>
                      </div>
                    ) : null;
                  })()
                ) : <p className="mt-2 text-sm text-muted-foreground">Pilih user untuk melihat role yang sudah dimiliki.</p>}
              </div>
              <div className="flex justify-end">
                <Button type="button" onClick={handleAssignRole} disabled={assigningRole || !selectedUserId || !selectedAssignRoleId}><UserPlus className="mr-2 h-4 w-4" />{assigningRole ? "Menyimpan..." : "Assign Role"}</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="text-base font-semibold">{selectedRole ? "Edit Role" : "Role Baru"}</h3><p className="text-sm text-muted-foreground">{selectedRole ? "Ubah nama tampilan dan deskripsi role." : "Buat role baru lalu atur permission."}</p></div>
                {selectedRole && <Badge variant={selectedRoleIsSystem ? "default" : "outline"}>{selectedRoleIsSystem ? "Sistem" : "Custom"}</Badge>}
              </div>
              <div className="space-y-4">
                <div className="space-y-2"><label className="text-sm font-medium">Nama Internal</label><Input value={roleForm.name} onChange={(e) => setRoleForm((c) => ({ ...c, name: normalizeRoleName(e.target.value) }))} placeholder="contoh: kasir_siang" disabled={Boolean(selectedRole)} /><p className="text-xs text-muted-foreground">Huruf kecil, angka, underscore. Tidak bisa diubah setelah dibuat.</p></div>
                <div className="space-y-2"><label className="text-sm font-medium">Nama Tampilan</label><Input value={roleForm.displayName} onChange={(e) => setRoleForm((c) => ({ ...c, displayName: e.target.value }))} placeholder="Contoh: Kasir Siang" /></div>
                <div className="space-y-2"><label className="text-sm font-medium">Deskripsi</label><Textarea value={roleForm.description} onChange={(e) => setRoleForm((c) => ({ ...c, description: e.target.value }))} placeholder="Deskripsi singkat role..." rows={4} /></div>
                {selectedRoleIsSystem && <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />Role sistem dikunci. Penamaan dan permission-nya tidak dapat diubah.</div>}
                <div className="flex justify-end gap-2">
                  {selectedRole && !selectedRoleIsSystem && <Button type="button" variant="outline" onClick={handleNewRole}><Plus className="mr-2 h-4 w-4" />Role Baru</Button>}
                  <Button type="button" onClick={handleSaveRole} disabled={savingRole || selectedRoleIsSystem}>{savingRole ? "Menyimpan..." : selectedRole ? "Simpan Perubahan" : "Buat Role"}</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="text-base font-semibold">Preview Permission</h3><p className="text-sm text-muted-foreground">Ringkasan permission untuk role yang dipilih.</p></div>
                <Badge variant="outline">{selectedRole?.name ?? "Belum dipilih"}</Badge>
              </div>
              {!selectedRole ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">Pilih role untuk melihat ringkasan permission.</div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-border bg-muted/20 p-4">
                    <p className="text-sm font-semibold">{selectedRole.display_name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{selectedRole.role_permissions.filter((rp) => rp.permissions).length} izin terpasang pada role ini</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="outline">{permissionDraft.length} selected</Badge>
                      <Badge variant="outline">{permissionSummary.length} modules</Badge>
                      <Badge variant={selectedRoleIsSystem ? "default" : "secondary"}>{selectedRoleIsSystem ? "Locked" : "Editable"}</Badge>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {permissionSummary.length > 0 ? permissionSummary.map((group) => (
                      <div key={group.module} className="rounded-xl border border-border bg-card p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium">{getModuleLabel(group.module)}</p>
                          <Badge variant="outline">{group.permissions.length}</Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">{group.permissions.map((permission) => <Badge key={permission.id} variant="secondary">{getActionLabel(permission.action)}</Badge>)}</div>
                      </div>
                    )) : <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">Role ini belum memiliki permission.</div>}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(open) => setDeleteState((current) => ({ ...current, open }))}
        title="Hapus Role"
        description={`Apakah Anda yakin ingin menghapus role "${deleteState.role?.display_name ?? ""}"? Role sistem tidak dapat dihapus.`}
        confirmLabel="Hapus"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
