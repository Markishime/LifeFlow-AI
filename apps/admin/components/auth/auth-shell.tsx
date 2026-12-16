"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GeistMono, GeistSans, instrumentSerif } from "../../app/fonts";
import { Brand } from "../brand";
import { ManilaClock } from "../atlas/ManilaClock";
import { PlateCanvas } from "../atlas/PlateCanvas";
import { loadFonts, setFonts } from "../atlas/painter";

export const inputClass = "field";

interface AuthShellProps {
  eyebrow: string;
  headline: string;
  subline?: boolean;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({
  eyebrow,
  headline,
  description,
  children,
  footer,
}: AuthShellProps) {
  const [fontReady, setFontReady] = useState(0);

  useEffect(() => {
    setFonts({
      serif: instrumentSerif.style.fontFamily,
      sans: GeistSans.style.fontFamily,
      mono: GeistMono.style.fontFamily,
    });
    void loadFonts().then(() => setFontReady((v) => v + 1));
  }, []);

  return (
    <main className="auth-layout" id="main">
      <aside className="auth-aside">
        <div className="flex items-center justify-between gap-4">
          <Brand />
          <ManilaClock withDot />
        </div>

        <div className="auth-editorial">
          <p className="eyebrow">01 — Operations desk</p>
          <h2>
            Make room
            <br />
            for what
            <br />
            <em>comes next.</em>
          </h2>
          <p>
            Documents, reviewable tasks and persistent reminders — traced end to end without invented obligations.
          </p>

          <div className="flex items-center gap-3 pt-2" aria-hidden="true">
            <div className="w-16">
              <PlateCanvas
                project={0}
                plate={0}
                width={160}
                fontReady={fontReady}
                label="Capture plate"
              />
            </div>
            <div className="w-16">
              <PlateCanvas
                project={4}
                plate={1}
                width={160}
                fontReady={fontReady}
                label="Orchestrate plate"
              />
            </div>
            <div className="w-16">
              <PlateCanvas
                project={2}
                plate={2}
                width={160}
                fontReady={fontReady}
                label="Observe plate"
              />
            </div>
          </div>
        </div>

        <div className="auth-aside-meta atlas-label">
          <span>LifeFlow AI — Manila</span>
          <span>Capture · Review · Trace</span>
        </div>
      </aside>

      <section className="auth-content">
        <div className="auth-top-bar">
          <Link href="/" className="dialog-bar-btn dialog-bar-back">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to the atlas</span>
          </Link>
          <span className="atlas-label atlas-muted">Operator access</span>
        </div>

        <div className="auth-form">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{headline}</h1>
          <p className="auth-description">{description}</p>
          {children}
          <p className="auth-assurance atlas-label atlas-muted">
            Encrypted channel · Audited access
          </p>
          {footer && <div className="auth-footer">{footer}</div>}
          <noscript>
            <p className="editorial-alert mt-4">
              Enable JavaScript to securely submit this form.
            </p>
          </noscript>
        </div>

        <p className="atlas-label atlas-muted">
          Set in Instrument Serif and Geist · © 2026 LifeFlow AI
        </p>
      </section>
    </main>
  );
}
