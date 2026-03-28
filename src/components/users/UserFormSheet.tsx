"use client";

import { useEffect, useMemo } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import type { RoleWithPermissions } from "@/hooks/useRoles";
import type { UserWithRoles } from "@/hooks/useUsers";
import { userFormSchema, optionalString } from "@/lib/utils/validation";
import { ImageUpload } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
  { value: "suspended", label: "Ditangguhkan" },
];

const baseUserSchema = userFormSchema.extend({
  avatar_url: optionalString(),
  status: z.enum(["active", "inactive", "suspended"]).optional(),
});

const createUserSchema = baseUserSchema.extend({
  password: z.string().min(8, "Password minimal 8 karakter"),
});

const editUserSchema = baseUserSchema.extend({
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .optional()
    .or(z.literal(""))
    .transform((value) => (value === "" ? undefined : value)),
});

export type UserFormValues = z.infer<typeof editUserSchema>;

interface UserFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  roles: RoleWithPermissions[];
  user?: UserWithRoles | null;
  onSubmit: (values: UserFormValues) => Promise<void>;
  isSubmitting?: boolean;
}

function toFormValues(user?: UserWithRoles | null): UserFormValues {
  return {
    full_name: user?.full_name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    employee_id: user?.employee_id ?? "",
    role_ids: user?.user_roles?.map((item) => item.role_id) ?? [],
    avatar_url: user?.avatar_url ?? "",
    status: user?.status ?? "active",
    password: "",
  };
}

export function UserFormSheet({
  open,
  onOpenChange,
  mode,
  roles,
  user,
  onSubmit,
  isSubmitting = false,
}: UserFormSheetProps) {
  const resolver = useMemo(
    () => zodResolver(mode === "create" ? createUserSchema : editUserSchema),
    [mode],
  );

  const form = useForm<UserFormValues>({
    resolver: resolver as Resolver<UserFormValues>,
    mode: "onBlur",
    defaultValues: toFormValues(),
  });

  const avatarUrl = useWatch({
    control: form.control,
    name: "avatar_url",
  }) ?? "";

  useEffect(() => {
    if (!open) return;
    form.reset(toFormValues(user));
  }, [open, user, form]);

  const roleOptions = useMemo(() => {
    return roles
      .slice()
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
  }, [roles]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 p-0 sm:max-w-3xl" side="right">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex h-full flex-col"
          >
            <SheetHeader className="border-b px-6 py-5 pr-14">
              <SheetTitle>
                {mode === "create" ? "Tambah Pengguna" : "Edit Pengguna"}
              </SheetTitle>
              <SheetDescription>
                {mode === "create"
                  ? "Buat akun baru untuk karyawan dan tetapkan hak aksesnya."
                  : "Perbarui data akun, peran, dan status pengguna."}
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Nama Lengkap <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Nama karyawan" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="employee_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID Karyawan</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Opsional" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Email <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="email@domain" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>No. Telepon</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="08xxxxxxxxxx" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {mode === "create" ? "Password" : "Password Baru"}
                        {mode === "create" && (
                          <span className="text-destructive"> *</span>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder={
                            mode === "create"
                              ? "Minimal 8 karakter"
                              : "Kosongkan jika tidak diganti"
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {mode === "edit" && (
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status Akun</FormLabel>
                        <Select
                          value={field.value ?? "active"}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {STATUS_OPTIONS.map((status) => (
                              <SelectItem key={status.value} value={status.value}>
                                {status.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <div className="space-y-2">
                <FormLabel>Foto Profil</FormLabel>
                <ImageUpload
                  value={avatarUrl ? [avatarUrl] : []}
                  onChange={(urls) => form.setValue("avatar_url", urls[0] ?? "")}
                  bucket="store-assets"
                  folder="avatars"
                  maxFiles={1}
                />
                <p className="text-xs text-muted-foreground">
                  Upload foto profil atau kosongkan untuk memakai inisial.
                </p>
              </div>

              <FormField
                control={form.control}
                name="role_ids"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Role Pengguna <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        {roleOptions.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            Belum ada role yang tersedia.
                          </p>
                        ) : (
                          <ScrollArea className="h-44 pr-3">
                            <div className="space-y-2">
                              {roleOptions.map((role) => {
                                const checked = field.value.includes(role.id);
                                return (
                                  <label
                                    key={role.id}
                                    className="flex items-start gap-3 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                                  >
                                    <Checkbox
                                      checked={checked}
                                      onCheckedChange={(value) => {
                                        const isChecked = Boolean(value);
                                        const next = isChecked
                                          ? Array.from(new Set([...field.value, role.id]))
                                          : field.value.filter((id) => id !== role.id);
                                        field.onChange(next);
                                      }}
                                    />
                                    <div className="space-y-0.5">
                                      <p className="font-medium">{role.display_name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {role.description || role.name}
                                      </p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {mode === "create" ? "Simpan" : "Simpan Perubahan"}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
