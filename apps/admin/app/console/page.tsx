"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type {
  Activity as Audit,
  Metrics,
  Page,
  Profile,
  Template,
} from "@lifeflow/api-contracts";
import { Button } from "../../components/ui/button";
import { Brand } from "../../components/brand";
import { ManilaClock } from "../../components/atlas/ManilaClock";
import { supabase, setLocalSession } from "../../lib/supabase";
import { api } from "../../lib/api";
import { useSession } from "../../lib/use-session";

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
});

function Console({ session }: { session: Session }) {
  const [view, setView] = useState<
    "overview" | "failures" | "audit" | "templates"
  >("overview");
  const query = useQueryClient();
  const token = session.access_token;

  const profile = useQuery({
    queryKey: ["profile", session.user.id],
    queryFn: () => api<Profile>("/users/me", token),
  });
  const isAdmin = profile.data?.role === "admin";

  const metrics = useQuery({
    queryKey: ["metrics", session.user.id],
    queryFn: () => api<Metrics>("/admin/metrics", token),
    enabled: isAdmin,
    refetchInterval: 30000,
  });

  const audit = useQuery({
    queryKey: ["audit", session.user.id],
    queryFn: () =>
      api<Page<Audit & { owner_id: string; resource_id: string | null }>>(
        "/admin/audit",
        token,
      ),
    enabled: isAdmin && view === "audit",
  });

  const templates = useQuery({
    queryKey: ["templates"],
    queryFn: () => api<Page<Template>>("/workflow-templates", token),
    enabled: isAdmin && view === "templates",
  });

  const retry = useMutation({
    mutationFn: (id: string) => api(`/admin/jobs/${id}/retry`, token, "POST"),
    onSuccess: () => query.invalidateQueries({ queryKey: ["metrics"] }),
  });

  const data = metrics.data;

  function download() {
    if (!data) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "lifeflow-operations.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const views = [
    ["overview", "01", "Overview"],
    ["failures", "02", "Job failures"],
    ["audit", "03", "Audit trail"],
    ["templates", "04", "Templates"],
  ] as const;

  const activeErr =
    profile.error ||
    metrics.error ||
    audit.error ||
    templates.error ||
    retry.error;

  return (
    <div className="console-shell">
      <div className="console-columns">
        <aside className="console-sidebar">
          <div className="flex flex-col gap-3">
            <Brand />
            <ManilaClock withDot />
          </div>

          <nav className="flex flex-col" aria-label="Console sections">
            {views.map(([id, num, title]) => (
              <button
                key={id}
                type="button"
                aria-label={title}
                aria-current={view === id ? "page" : undefined}
                className="console-nav-button"
                onClick={() => setView(id)}
              >
                <span className="flex items-center gap-3">
                  <span className="tabular-nums opacity-60">{num}</span>
                  <span>{title}</span>
                </span>
                <span className="console-nav-dot" aria-hidden="true" />
              </button>
            ))}

            <Link href="/" className="console-nav-button">
              <span className="flex items-center gap-3">
                <ArrowLeft size={13} />
                <span>Back to the atlas</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setLocalSession(null);
                void supabase.auth.signOut();
              }}
              aria-label="Sign out"
              className="console-nav-button text-[#F0421C]"
            >
              <span>Sign out</span>
              <ArrowUpRight size={13} />
            </button>
          </nav>

          <footer className="mt-auto space-y-2 pt-6 border-t border-white/15">
            <p className="atlas-label text-[#E9E4D8]">Administrator workspace</p>
            <p className="atlas-label text-[#8C867A]">
              Restricted operational access · Private content excluded
            </p>
          </footer>
        </aside>

        <main id="main" className="console-main">
          <header className="pb-8 mb-8 border-b border-[var(--line)]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <p className="atlas-label atlas-muted">
                Operations Desk — Workspace
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="console-pill console-pill-ink">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F0421C]" />
                  <span>{data?.environment || "Connecting"}</span>
                </span>
                {metrics.dataUpdatedAt > 0 && (
                  <span className="console-pill tabular-nums">
                    Sync {new Date(metrics.dataUpdatedAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h1 className="console-title">
                  {views.find((v) => v[0] === view)?.[2] || "Overview"}
                </h1>
                <p className="atlas-lede text-[var(--muted)] mt-3">
                  Your workflows, resources and recent activity, traced in one place.
                </p>
              </div>

              {isAdmin && (
                <Button
                  variant="outline"
                  onClick={() => void metrics.refetch()}
                  disabled={metrics.isFetching}
                >
                  <RefreshCw
                    size={14}
                    className={metrics.isFetching ? "animate-spin" : ""}
                  />
                  {metrics.isFetching ? "Refreshing..." : "Refresh data"}
                </Button>
              )}
            </div>
          </header>

          {activeErr && (
            <div role="alert" className="editorial-alert mb-8 text-sm">
              {activeErr.message}
            </div>
          )}

          {profile.data && !isAdmin && (
            <div className="editorial-panel mb-8">
              <p className="atlas-label text-[var(--accent)] mb-2">
                Access restricted
              </p>
              <p className="atlas-body">
                Administrator access is required to view operational telemetry. Contact your system operator.
              </p>
            </div>
          )}

          {profile.isLoading && (
            <p role="status" className="atlas-label atlas-muted py-8">
              Loading your profile...
            </p>
          )}

          {isAdmin && (
            <>
              {metrics.isLoading && (
                <div className="editorial-panel mb-8">
                  <p role="status" className="atlas-label atlas-muted">
                    Loading operational metrics...
                  </p>
                </div>
              )}

              {data && view === "overview" && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {[
                      ["01", "Registered Users", data.totals.users ?? 0],
                      ["02", "Documents", data.totals.documents ?? 0],
                      ["03", "Tasks Created", data.totals.tasks ?? 0],
                      ["04", "Active Subscriptions", data.active_subscriptions],
                    ].map(([num, label, count]) => (
                      <div key={String(label)} className="editorial-panel flex flex-col justify-between gap-6">
                        <div className="flex items-center justify-between">
                          <span className="atlas-label atlas-muted">{label}</span>
                          <span className="atlas-label atlas-muted tabular-nums">({num})</span>
                        </div>
                        <p className="console-stat-value tabular-nums">
                          {Number(count).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <div className="editorial-panel">
                      <div className="mb-6">
                        <p className="atlas-label atlas-muted mb-2">
                          05 — Record distribution
                        </p>
                        <h2 className="font-serif text-3xl tracking-tight">
                          Application <em>records</em>
                        </h2>
                        <p className="text-sm text-[var(--muted)] mt-1">
                          Persisted records across domain tables
                        </p>
                      </div>

                      <div className="h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={Object.entries(data.totals).map(
                              ([name, count]) => ({
                                name: name
                                  .replace("notification_", "")
                                  .toUpperCase(),
                                count,
                              }),
                            )}
                            margin={{ left: -20, top: 10, right: 10, bottom: 10 }}
                          >
                            <XAxis
                              dataKey="name"
                              fontSize={10}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: "#6F695D" }}
                            />
                            <YAxis
                              allowDecimals={false}
                              fontSize={10}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: "#6F695D" }}
                            />
                            <Tooltip
                              cursor={{ fill: "#E6E0D3" }}
                              contentStyle={{
                                background: "#0E0D0B",
                                border: "0",
                                borderRadius: "0",
                                color: "#E6E0D3",
                              }}
                            />
                            <Bar
                              dataKey="count"
                              fill="#0E0D0B"
                              isAnimationActive={false}
                              maxBarSize={36}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="editorial-panel flex flex-col justify-between gap-6">
                      <div>
                        <p className="atlas-label atlas-muted mb-2">
                          06 — AI economy
                        </p>
                        <h2 className="font-serif text-3xl tracking-tight">
                          Resource <em>usage</em>
                        </h2>
                        <p className="text-sm text-[var(--muted)] mt-1">
                          Token ledger and estimated provider cost
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="pt-4 border-t border-[var(--line)] flex items-baseline justify-between gap-4">
                          <span className="atlas-label atlas-muted">
                            Tokens Processed
                          </span>
                          <span className="console-stat-value tabular-nums">
                            {data.ai_tokens.toLocaleString()}
                          </span>
                        </div>

                        <div className="pt-4 border-t border-[var(--line)] flex items-baseline justify-between gap-4">
                          <div>
                            <span className="atlas-label atlas-muted block">
                              Estimated Cost
                            </span>
                            <span className="text-xs text-[var(--muted)]">
                              Provider billing may differ
                            </span>
                          </div>
                          <span className="console-stat-value tabular-nums">
                            ${data.ai_estimated_cost.toFixed(4)}
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="secondary"
                        onClick={download}
                        className="w-full"
                      >
                        Export metrics JSON
                        <ArrowUpRight size={14} />
                      </Button>
                    </div>
                  </div>

                  <div className="editorial-panel flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="atlas-label atlas-muted mb-1">
                        07 — Background queues
                      </p>
                      <h2 className="font-serif text-2xl">
                        Background Processes
                      </h2>
                      <p className="text-sm text-[var(--muted)] mt-1">
                        {data.job_failures.length === 0
                          ? "All background operations nominal."
                          : `${data.job_failures.length} job anomalies require operator review.`}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setView("failures")}
                    >
                      Review jobs
                      <ArrowRight size={14} />
                    </Button>
                  </div>

                  <p className="atlas-label atlas-muted">
                    Auto-refresh 30s · Telemetry sourced from application database. Push receipts do not confirm user visibility.
                  </p>
                </div>
              )}

              {data && view === "failures" && (
                <div className="editorial-panel">
                  <div className="mb-6">
                    <p className="atlas-label text-[var(--accent)] mb-2">
                      Needs attention
                    </p>
                    <h2 className="font-serif text-3xl">
                      Jobs Requiring <em>Intervention</em>
                    </h2>
                  </div>

                  <div
                    className="overflow-x-auto"
                    tabIndex={0}
                    aria-label="Scrollable job failures table"
                  >
                    <table className="console-table">
                      <thead>
                        <tr>
                          <th>Job ID</th>
                          <th>Type</th>
                          <th>Status</th>
                          <th>Attempts</th>
                          <th>Error</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.job_failures.map((job) => (
                          <tr key={job.id}>
                            <td>
                              <code className="atlas-label tabular-nums">
                                {job.id.slice(0, 8)}
                              </code>
                            </td>
                            <td>{job.kind}</td>
                            <td>
                              <span className="console-pill console-pill-accent">
                                {job.status}
                              </span>
                            </td>
                            <td className="tabular-nums">{job.attempts}</td>
                            <td className="text-sm text-[var(--muted)]">
                              {job.error_code || "Inspect provider state"}
                            </td>
                            <td>
                              {job.status === "failed" &&
                              job.kind !== "notification" ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={retry.isPending}
                                  onClick={() => retry.mutate(job.id)}
                                >
                                  {retry.isPending ? "Retrying..." : "Requeue"}
                                </Button>
                              ) : (
                                <span className="atlas-label atlas-muted">
                                  Operator review
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {data.job_failures.length === 0 && (
                    <div className="py-10 flex items-center gap-3 text-[var(--muted)]">
                      <Check size={16} className="text-[var(--accent)]" />
                      <p className="atlas-label">
                        No anomalies detected. System nominal.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {view === "audit" && (
                <div className="editorial-panel">
                  <div className="mb-6">
                    <p className="atlas-label atlas-muted mb-2">Audit trail</p>
                    <h2 className="font-serif text-3xl">
                      Recent <em>activity</em>
                    </h2>
                  </div>

                  <div
                    className="overflow-x-auto"
                    tabIndex={0}
                    aria-label="Scrollable audit trail table"
                  >
                    <table className="console-table">
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Action</th>
                          <th>Actor</th>
                          <th>Resource</th>
                        </tr>
                      </thead>
                      <tbody>
                        {audit.data?.items.map((row) => (
                          <tr key={row.id}>
                            <td className="text-sm tabular-nums">
                              {new Date(row.created_at).toLocaleString()}
                            </td>
                            <td>
                              <span className="console-pill">{row.action}</span>
                            </td>
                            <td>
                              <code className="atlas-label tabular-nums">
                                {row.owner_id.slice(0, 8)}
                              </code>
                            </td>
                            <td>
                              <code className="atlas-label atlas-muted tabular-nums">
                                {row.resource_id?.slice(0, 8) || "—"}
                              </code>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {audit.isLoading && (
                    <p role="status" className="py-6 atlas-label atlas-muted">
                      Loading activity...
                    </p>
                  )}
                  {audit.data?.items.length === 0 && (
                    <p className="py-6 atlas-label atlas-muted">
                      No activity recorded yet.
                    </p>
                  )}
                </div>
              )}

              {view === "templates" && (
                <div className="editorial-panel">
                  <div className="mb-6">
                    <p className="atlas-label atlas-muted mb-2">
                      Template library
                    </p>
                    <h2 className="font-serif text-3xl">
                      Workflow <em>templates</em>
                    </h2>
                    <p className="text-sm text-[var(--muted)] mt-1">
                      Versioned workflow definitions with verification status
                    </p>
                  </div>

                  <div
                    className="overflow-x-auto"
                    tabIndex={0}
                    aria-label="Scrollable templates table"
                  >
                    <table className="console-table">
                      <thead>
                        <tr>
                          <th>Template</th>
                          <th>Verification</th>
                          <th>Guidance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {templates.data?.items.map((row) => (
                          <tr key={row.id}>
                            <td className="font-medium">{row.title}</td>
                            <td>
                              <span
                                className={`console-pill ${row.verified_at ? "console-pill-ink" : ""}`}
                              >
                                {row.verified_at ? "Verified" : "Unverified"}
                              </span>
                            </td>
                            <td className="text-sm text-[var(--muted)]">
                              {row.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {templates.isLoading && (
                    <p role="status" className="py-6 atlas-label atlas-muted">
                      Loading templates...
                    </p>
                  )}
                  {templates.data?.items.length === 0 && (
                    <p className="py-6 atlas-label atlas-muted">
                      No workflow templates available yet.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function ConsoleGate() {
  const router = useRouter();
  const { session, restored } = useSession();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => {
      client.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (restored && !session) router.replace("/login");
  }, [restored, session, router]);

  if (!restored || !session) {
    return (
      <main id="main" className="auth-status-screen">
        <div className="editorial-panel">
          <p className="atlas-label atlas-muted">Checking operator session...</p>
        </div>
        <noscript>
          <p className="editorial-alert ml-4">
            Enable JavaScript to sign in to your workspace.{" "}
            <a href="/login" className="underline">
              Go to sign in
            </a>
          </p>
        </noscript>
      </main>
    );
  }
  return <Console session={session} />;
}

export default function ConsolePage() {
  return (
    <QueryClientProvider client={client}>
      <ConsoleGate />
    </QueryClientProvider>
  );
}
