"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/schemas";
import { signIn, signUp } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Loader2, Eye, EyeOff } from "lucide-react";

type LoginFormData = { email: string; password: string };

export function LoginForm() {
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const result = await signIn.email({
        email: data.email,
        password: data.password,
        callbackURL: "/dashboard",
      });

      if (result.error) {
        console.log(result.error);
        toast.error("Email atau password salah");
        return;
      }

      toast.success("Berhasil masuk!");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error("Terjadi kesalahan. Coba lagi.");
    }
  };
  // const onClickCreateDemoAccount = async () => {
  //   try {
  //     const { error } = await signUp.email({
  //       name: "Admin BengkelPro", // required
  //       email: "admin@bengkel.com", // required
  //       password: "admin123", // required
  //       role: "admin",
  //     });
  //     await signUp.email({
  //       name: "Kasir Utama",
  //       email: "kasir@bengkel.com",
  //       password: "kasir123", // required
  //       role: "cashier",
  //     });

  //     if (error) {
  //       toast.error("Error register");
  //       return;
  //     }

  //     toast.success("Berhasil create!");
  //     router.refresh();
  //   } catch (error) {
  //     toast.error("Terjadi kesalahan. Coba lagi.");
  //   }
  // };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          {...register("email")}
          placeholder="admin@bengkel.com"
          autoComplete="email"
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPw ? "text" : "password"}
            {...register("password")}
            placeholder="••••••••"
            autoComplete="current-password"
            className="pr-10"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowPw(!showPw)}
          >
            {showPw ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memproses...
          </>
        ) : (
          "Masuk"
        )}
      </Button>

      {/*<Button onClick={onClickCreateDemoAccount} className="w-full">
        Create Demo Account
      </Button>*/}

      <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground space-y-1">
        <p className="font-medium">Demo akun:</p>
        <p>Admin: admin@bengkel.com / admin123</p>
        <p>Kasir: kasir@bengkel.com / kasir123</p>
      </div>
    </form>
  );
}
