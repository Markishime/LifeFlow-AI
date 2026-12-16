"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "../../components/ui/button";
import { AuthShell, inputClass } from "../../components/auth/auth-shell";
import { supabase } from "../../lib/supabase";
import { useSession } from "../../lib/use-session";

const signupSchema = z
  .object({
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Use at least 8 characters"),
    confirm: z.string().min(8, "Use at least 8 characters"),
  })
  .refine((values) => values.password === values.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

export default function SignupPage() {
  const router = useRouter();
  const { session, restored } = useSession();
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
  });

  useEffect(() => {
    if (restored && session) router.replace("/console");
  }, [restored, session, router]);

  if (sent) {
    return (
      <main id="main" className="auth-status-screen">
        <div className="editorial-panel w-full max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 atlas-label text-[var(--accent)]">
            <Check size={15} />
            <span>Verification dispatched</span>
          </div>
          <h1 className="atlas-section-title">
            Check your <em>inbox.</em>
          </h1>
          <p className="atlas-body text-[var(--muted)]">
            Open the verification link in your inbox to activate your account, then sign in to enter the operations console.
          </p>
          <Button asChild className="w-full">
            <Link href="/login">
              Continue to sign in <ArrowRight size={15} />
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <AuthShell
      eyebrow="Operator Provisioning"
      headline="Create your account."
      description="Create your account, then verify your email. Console metrics require an administrator role."
      footer={
        <p className="text-sm">
          Already have an account?{" "}
          <Link href="/login" className="atlas-text-btn ml-1">
            <span>Sign in instead</span>
          </Link>
        </p>
      }
    >
      <form
        onSubmit={handleSubmit(async (values) => {
          setError("");
          const { data, error: signErr } = await supabase.auth.signUp({
            email: values.email,
            password: values.password,
            options: { emailRedirectTo: `${window.location.origin}/login` },
          });
          if (signErr) setError(signErr.message);
          else if (data.session) router.push("/console");
          else setSent(true);
        })}
        className="space-y-5"
      >
        <div>
          <label htmlFor="email" className="atlas-label mb-2 block">
            Email address
          </label>
          <input
            {...register("email")}
            id="email"
            type="email"
            autoComplete="username"
            required
            className={inputClass}
            placeholder="operator@lifeflow.ai"
          />
          {errors.email && (
            <p className="text-[var(--accent)] text-sm mt-2">{errors.email.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="password" className="atlas-label mb-2 block">
            Password
          </label>
          <input
            {...register("password")}
            id="password"
            type="password"
            autoComplete="new-password"
            required
            className={inputClass}
            placeholder="At least 8 characters"
          />
          {errors.password && (
            <p className="text-[var(--accent)] text-sm mt-2">{errors.password.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="confirm" className="atlas-label mb-2 block">
            Confirm password
          </label>
          <input
            {...register("confirm")}
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            className={inputClass}
            placeholder="Repeat password"
          />
          {errors.confirm && (
            <p className="text-[var(--accent)] text-sm mt-2">{errors.confirm.message}</p>
          )}
        </div>
        {error && (
          <div role="alert" className="editorial-alert text-sm">
            {error}
          </div>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Creating account..." : "Create account"}
          <ArrowRight size={15} />
        </Button>
      </form>
    </AuthShell>
  );
}
