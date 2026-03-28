import { NextResponse } from "next/server";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

type UserProfileRow = Database["public"]["Tables"]["user_profiles"]["Row"];

type UserRecord = UserProfileRow & {
  email?: string;
  user_roles: Array<{
    id: string;
    role_id: string;
    roles: {
      id: string;
      name: string;
      display_name: string;
      is_system: boolean | null;
    } | null;
  }>;
};

async function ensureAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false as const, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select(
      `
      id,
      user_roles (
        roles (
          name
        )
      )
    `,
    )
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return { ok: false as const, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const roles = (profile.user_roles ?? []).flatMap((row) =>
    row.roles?.name ? [row.roles.name] : [],
  );

  if (!roles.includes("admin")) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true as const, userId: user.id };
}

async function listUsers(supabase: Awaited<ReturnType<typeof createAdminClient>>) {
  const [{ data: authUsers, error: authError }, { data: profiles, error: profileError }] =
    await Promise.all([
      supabase.auth.admin.listUsers(),
      supabase
        .from("user_profiles")
        .select(
          `
          id,
          full_name,
          phone,
          avatar_url,
          employee_id,
          status,
          created_at,
          updated_at,
          user_roles (
            id,
            role_id,
            roles (
              id,
              name,
              display_name,
              is_system
            )
          )
        `,
        )
        .order("full_name", { ascending: true }),
    ]);

  if (authError) throw new Error(authError.message);
  if (profileError) throw new Error(profileError.message);

  const authMap = new Map(
    (authUsers?.users ?? []).map((user) => [user.id, user.email ?? undefined]),
  );

  return ((profiles ?? []) as UserRecord[]).map((profile) => ({
    ...profile,
    email: authMap.get(profile.id),
  }));
}

export async function GET(request: Request) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const status = url.searchParams.get("status");
  const roleId = url.searchParams.get("roleId");

  try {
    const admin = createAdminClient();

    if (id) {
      const users = await listUsers(admin);
      const user = users.find((item) => item.id === id) ?? null;

      if (!user) {
        return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
      }

      return NextResponse.json({ data: user });
    }

    let users = await listUsers(admin);

    if (status) {
      users = users.filter((user) => user.status === status);
    }

    if (roleId) {
      users = users.filter((user) =>
        user.user_roles.some((ur) => ur.role_id === roleId),
      );
    }

    return NextResponse.json({ data: users });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data pengguna";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  let body: {
    email?: string;
    password?: string;
    full_name?: string;
    role_ids?: string[];
    phone?: string | null;
    employee_id?: string | null;
    avatar_url?: string | null;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  if (!body.email || !body.password || !body.full_name) {
    return NextResponse.json(
      { error: "Email, password, dan nama lengkap wajib diisi" },
      { status: 400 },
    );
  }

  const roleIds = Array.isArray(body.role_ids) ? body.role_ids.filter(Boolean) : [];
  if (roleIds.length === 0) {
    return NextResponse.json(
      { error: "Minimal satu role harus dipilih" },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();
    const { data: authUser, error: createError } = await admin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { full_name: body.full_name },
    });

    if (createError || !authUser.user) {
      return NextResponse.json(
        { error: createError?.message ?? "Gagal membuat akun auth" },
        { status: 400 },
      );
    }

    const profileInsert = await admin.from("user_profiles").insert({
      id: authUser.user.id,
      full_name: body.full_name,
      phone: body.phone ?? null,
      avatar_url: body.avatar_url ?? null,
      employee_id: body.employee_id ?? null,
      status: "active",
    });

    if (profileInsert.error) {
      await admin.auth.admin.deleteUser(authUser.user.id);
      return NextResponse.json(
        { error: profileInsert.error.message },
        { status: 400 },
      );
    }

    const roleInsert = await admin.from("user_roles").insert(
      roleIds.map((roleId) => ({
        user_id: authUser.user.id,
        role_id: roleId,
      })),
    );

    if (roleInsert.error) {
      await admin.auth.admin.deleteUser(authUser.user.id);
      return NextResponse.json(
        { error: roleInsert.error.message },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        id: authUser.user.id,
        email: body.email,
        tempPassword: body.password,
      },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal membuat user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  let body: {
    user_id?: string;
    email?: string | null;
    password?: string | null;
    full_name?: string | null;
    role_ids?: string[];
    phone?: string | null;
    employee_id?: string | null;
    avatar_url?: string | null;
    status?: UserProfileRow["status"] | null;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  if (!body.user_id) {
    return NextResponse.json({ error: "user_id wajib diisi" }, { status: 400 });
  }

  if (body.user_id === auth.userId && body.status !== undefined) {
    return NextResponse.json(
      { error: "Status akun yang sedang dipakai tidak dapat diubah dari API ini" },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();

    if (body.email || body.password) {
      const { error } = await admin.auth.admin.updateUserById(body.user_id, {
        email: body.email ?? undefined,
        password: body.password ?? undefined,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    const profileUpdate: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.full_name !== undefined) profileUpdate.full_name = body.full_name;
    if (body.phone !== undefined) profileUpdate.phone = body.phone;
    if (body.employee_id !== undefined) profileUpdate.employee_id = body.employee_id;
    if (body.avatar_url !== undefined) profileUpdate.avatar_url = body.avatar_url;
    if (body.status !== undefined && body.status !== null) {
      profileUpdate.status = body.status;
    }

    const { error: profileError } = await admin
      .from("user_profiles")
      .update(profileUpdate)
      .eq("id", body.user_id);

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 400 });
    }

    if (body.role_ids) {
      const filteredRoleIds = body.role_ids.filter(Boolean);
      if (filteredRoleIds.length === 0) {
        return NextResponse.json(
          { error: "Minimal satu role harus dipilih" },
          { status: 400 },
        );
      }

      const { error: deleteRolesError } = await admin
        .from("user_roles")
        .delete()
        .eq("user_id", body.user_id);

      if (deleteRolesError) {
        return NextResponse.json(
          { error: deleteRolesError.message },
          { status: 400 },
        );
      }

      const { error: insertRolesError } = await admin.from("user_roles").insert(
        filteredRoleIds.map((roleId) => ({
          user_id: body.user_id!,
          role_id: roleId,
        })),
      );

      if (insertRolesError) {
        return NextResponse.json(
          { error: insertRolesError.message },
          { status: 400 },
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  let body: { user_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  if (!body.user_id) {
    return NextResponse.json({ error: "user_id wajib diisi" }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const tempPassword = `Tmp${Math.random().toString(36).slice(2, 10)}!`;

    const { error } = await admin.auth.admin.updateUserById(body.user_id, {
      password: tempPassword,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, tempPassword });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal reset password";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const userId = url.searchParams.get("user_id");

  if (!userId) {
    return NextResponse.json({ error: "user_id wajib diisi" }, { status: 400 });
  }

  if (userId === auth.userId) {
    return NextResponse.json(
      { error: "Akun yang sedang dipakai tidak dapat dihapus" },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
