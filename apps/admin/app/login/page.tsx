"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import type { Profile } from "@lifeflow/api-contracts";
import { Button } from "../../components/ui/button";
import { AuthShell, inputClass } from "../../components/auth/auth-shell";
import { supabase, setLocalSession } from "../../lib/supabase";
import { api } from "../../lib/api";
import { useSession } from "../../lib/use-session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export default function LoginPage() {
  const router = useRouter();
  const { session, restored } = useSession();
  const [error, setError] = useState("");
  const [devToken, setDevToken] = useState("");
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (restored && session) router.replace("/console");
  }, [restored, session, router]);

  return (
    <AuthShell
      eyebrow="Operations Console"
      headline="Welcome back."
      subline
      description="Sign in to your operations workspace with your administrator credentials."
      footer={
        <div className="space-y-3">
          <p className="text-sm">
            New to LifeFlow?{" "}
            <Link href="/signup" className="atlas-text-btn ml-1">
              <span>Create an account</span>
            </Link>
          </p>
          <p>
            <Link href="/forgot-password" className="atlas-text-btn">
              <span>Forgot your password?</span>
            </Link>
          </p>
        </div>
      }
    >
      <form
        onSubmit={handleSubmit(async (values) => {
          setError("");
          const { error: authErr } = await supabase.auth.signInWithPassword(values);
          if (authErr) setError(authErr.message);
          else router.push("/console");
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
            placeholder="admin@lifeflow.ai"
          />
          {errors.email && (
            <p className="text-[var(--accent)] text-sm mt-2">Enter a valid email.</p>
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
            autoComplete="current-password"
            required
            className={inputClass}
            placeholder="At least 8 characters"
          />
          {errors.password && (
            <p className="text-[var(--accent)] text-sm mt-2">
              Use at least 8 characters.
            </p>
          )}
        </div>
        {error && (
          <div role="alert" className="editorial-alert text-sm">
            {error}
          </div>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Signing in..." : "Sign in"}
          <ArrowRight size={15} />
        </Button>
      </form>

      {process.env.NODE_ENV === "development" &&
        process.env.NEXT_PUBLIC_ENABLE_DEV_AUTH === "true" && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void (async () => {
                try {
                  const profile = await api<Profile>("/users/me", devToken);
                  if (!profile.development) {
                    throw new Error("Development authentication is unavailable.");
                  }
                  setLocalSession({
                    access_token: devToken,
                    refresh_token: "",
                    expires_in: 7200,
                    token_type: "bearer",
                    user: {
                      id: profile.id,
                      email: profile.email,
                      aud: "authenticated",
                      app_metadata: {},
                      user_metadata: {},
                      created_at: "",
                    },
                  });
                  router.push("/console");
                } catch (err) {
                  setError(String(err));
                }
              })();
            }}
            className="mt-6 pt-6 border-t border-[var(--line)] space-y-3"
          >
            <label htmlFor="dev-token" className="atlas-label block">
              Local dev token
            </label>
            <input
              id="dev-token"
              value={devToken}
              onChange={(event) => setDevToken(event.target.value)}
              type="password"
              className={inputClass}
              placeholder="Paste development JWT"
            />
            <Button type="submit" size="sm" variant="outline" className="w-full">
              Open local session
            </Button>
          </form>
        )}
    </AuthShell>
  );
}
