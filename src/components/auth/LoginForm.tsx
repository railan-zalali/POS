"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Leaf } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error, data: authData } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          toast.error("Email atau password salah");
        } else {
          toast.error(error.message);
        }
        return;
      }

      const user = authData?.user;
      if (!user) {
        toast.error("Login gagal. Silakan coba lagi.");
        return;
      }

      // Fetch roles through user_roles join (roles column doesn't exist on user_profiles directly)
      const { data: userRolesData } = await supabase
        .from("user_roles")
        .select("roles(name)")
        .eq("user_id", user.id);

      const roles = (userRolesData ?? [])
        .map((ur: { roles: { name: string } | null }) => ur.roles?.name)
        .filter(Boolean) as string[];

      // Determine redirect path based on role
      let redirectPath = "/dashboard";
      if (roles.includes("kasir")) {
        redirectPath = "/pos";
      } else if (roles.includes("gudang")) {
        redirectPath = "/products";
      } else if (roles.includes("akuntan")) {
        redirectPath = "/reports/sales";
      }

      toast.success("Login berhasil! Selamat datang.");
      router.push(redirectPath);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5"
      id="login-form"
    >
      {/* Email */}
      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-foreground"
        >
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="nama@tokotani.com"
          {...register("email")}
          className={`w-full px-4 py-3 rounded-xl border text-sm transition-all duration-200
            bg-input text-foreground placeholder:text-muted-foreground
            focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
            ${errors.email ? "border-destructive ring-1 ring-destructive" : "border-border"}`}
        />
        {errors.email && (
          <p className="text-xs text-destructive mt-1">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-foreground"
        >
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan password"
            {...register("password")}
            className={`w-full px-4 py-3 pr-12 rounded-xl border text-sm transition-all duration-200
              bg-input text-foreground placeholder:text-muted-foreground
              focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
              ${errors.password ? "border-destructive ring-1 ring-destructive" : "border-border"}`}
          />
          <button
            type="button"
            id="toggle-password"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-destructive mt-1">
            {errors.password.message}
          </p>
        )}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        id="login-submit"
        disabled={isLoading}
        className="w-full py-3 px-6 rounded-xl font-semibold text-sm
          bg-primary text-primary-foreground
          hover:opacity-90 active:scale-[0.98]
          disabled:opacity-60 disabled:cursor-not-allowed
          transition-all duration-200 shadow-sm
          flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sedang masuk...
          </>
        ) : (
          <>
            <Leaf className="h-4 w-4" />
            Masuk ke Sistem
          </>
        )}
      </button>

      {/* Hint */}
      <p className="text-center text-xs text-muted-foreground pt-2">
        Hubungi administrator jika mengalami masalah login
      </p>
    </form>
  );
}
