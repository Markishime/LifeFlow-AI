"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "../../components/ui/button";
import { AuthShell, inputClass } from "../../components/auth/auth-shell";
import { supabase } from "../../lib/supabase";

const forgotSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export default function ForgotPasswordPage() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  if (sent) {
    return (
      <main id="main" className="auth-status-screen">
        <div className="editorial-panel w-full max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 atlas-label text-[var(--accent)]">
            <Check size={15} />
            <span>Recovery dispatched</span>
          </div>
          <h1 className="atlas-section-title">
            Recovery link <em>sent.</em>
          </h1>
          <p className="atlas-body text-[var(--muted)]">
            If this email has an account, a recovery link is on its way. Open it to choose a new password.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Return to sign in</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <AuthShell
      eyebrow="Access Recovery"
      headline="Forgot your password?"
      description="Enter your account email and we will send you a link to reset your password."
      footer={
        <p className="text-sm">
          Remembered it?{" "}
          <Link href="/login" className="atlas-text-btn ml-1">
            <span>Back to sign in</span>
          </Link>
        </p>
      }
    >
      <form
        onSubmit={handleSubmit(async (values) => {
          setError("");
          const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
            values.email,
            { redirectTo: `${window.location.origin}/reset-password` },
          );
          if (resetErr) setError(resetErr.message);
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
        {error && (
          <div role="alert" className="editorial-alert text-sm">
            {error}
          </div>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Sending link..." : "Send recovery link"}
          <ArrowRight size={15} />
        </Button>
      </form>
    </AuthShell>
  );
}
