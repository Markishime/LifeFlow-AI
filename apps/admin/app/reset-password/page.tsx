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

const resetSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters"),
    confirm: z.string().min(8, "Use at least 8 characters"),
  })
  .refine((values) => values.password === values.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

export default function ResetPasswordPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const params = new URLSearchParams(window.location.search);
    const accessToken =
      fragment.get("access_token") ?? params.get("access_token");
    const refreshToken =
      fragment.get("refresh_token") ?? params.get("refresh_token");
    const code = fragment.get("code") ?? params.get("code");
    void (async () => {
      try {
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        } else if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          throw new Error(
            "Recovery link is missing or malformed. Request a new one.",
          );
        }
      } catch (err) {
        setLinkError(err instanceof Error ? err.message : String(err));
      } finally {
        setChecked(true);
      }
    })();
  }, []);

  if (done) {
    return (
      <main id="main" className="auth-status-screen">
        <div className="editorial-panel w-full max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 atlas-label text-[var(--accent)]">
            <Check size={15} />
            <span>Credentials updated</span>
          </div>
          <h1 className="atlas-section-title">
            Password <em>updated.</em>
          </h1>
          <p className="atlas-body text-[var(--muted)]">
            Your new password is active. Enter the operations console when ready.
          </p>
          <Button className="w-full" onClick={() => router.push("/console")}>
            Enter console <ArrowRight size={15} />
          </Button>
        </div>
      </main>
    );
  }

  return (
    <AuthShell
      eyebrow="Access Recovery"
      headline="Choose a new password."
      description="Choose a password with at least 8 characters. It will replace your previous password."
      footer={
        <Link href="/login" className="atlas-text-btn">
          <span>Back to sign in</span>
        </Link>
      }
    >
      {!checked ? (
        <p role="status" className="atlas-label atlas-muted py-6">
          Validating recovery link...
        </p>
      ) : linkError ? (
        <div className="space-y-4">
          <div role="alert" className="editorial-alert text-sm">
            {linkError}
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(async (values) => {
            const { error } = await supabase.auth.updateUser({
              password: values.password,
            });
            if (error) setLinkError(error.message);
            else setDone(true);
          })}
          className="space-y-5"
        >
          <div>
            <label htmlFor="password" className="atlas-label mb-2 block">
              New password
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
              <p className="text-[var(--accent)] text-sm mt-2">
                {errors.password.message}
              </p>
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
              <p className="text-[var(--accent)] text-sm mt-2">
                {errors.confirm.message}
              </p>
            )}
          </div>
          {linkError && (
            <div role="alert" className="editorial-alert text-sm">
              {linkError}
            </div>
          )}
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Saving password..." : "Update password"}
            <ArrowRight size={15} />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
