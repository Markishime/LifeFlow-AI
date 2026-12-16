"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, type RefObject } from "react";
import { PLATE_NAMES, STAGES, WORKFLOWS, pad } from "./data";
import { PlateCanvas } from "./PlateCanvas";

interface ProjectDialogProps {
  project: number | null;
  fontReady: number;
  dialogRef: RefObject<HTMLDivElement | null>;
  firstPlateRef: RefObject<HTMLDivElement | null>;
  backBtnRef: RefObject<HTMLButtonElement | null>;
  destination: string;
  hasSession: boolean;
  onClose: () => void;
  onNavigate: (delta: -1 | 1) => void;
}

export function ProjectDialog({
  project,
  fontReady,
  dialogRef,
  firstPlateRef,
  backBtnRef,
  destination,
  hasSession,
  onClose,
  onNavigate,
}: ProjectDialogProps) {
  useEffect(() => {
    if (project === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        onNavigate(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        onNavigate(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [project, onClose, onNavigate]);

  if (project === null) return null;

  const w = WORKFLOWS[project];
  const nextIdx = (project + 1) % WORKFLOWS.length;
  const next = WORKFLOWS[nextIdx];

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-dialog-title"
      data-ui="true"
      data-lenis-prevent
      className="project-dialog"
    >
      <header className="project-dialog-bar">
        <button
          ref={backBtnRef}
          type="button"
          onClick={onClose}
          className="dialog-bar-btn dialog-bar-back"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to the atlas</span>
        </button>

        <span className="atlas-label dialog-bar-count tabular-nums">
          No. {pad(w.n)} / {pad(WORKFLOWS.length)}
        </span>

        <button
          type="button"
          onClick={() => onNavigate(1)}
          className="dialog-bar-btn dialog-bar-next"
        >
          <span>Next workflow</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </header>

      <div className="project-dialog-hero atlas-grid">
        <div className="project-hero-plate-col">
          <div ref={firstPlateRef} data-dialog-step className="project-hero-plate">
            <PlateCanvas
              project={project}
              plate={0}
              width={960}
              fontReady={fontReady}
              label={`Plate ${pad(w.n)}.1 — ${STAGES[0]} · ${PLATE_NAMES[w.plates[0]]} for ${w.title}`}
            />
          </div>
        </div>

        <div className="project-hero-copy-col">
          <p data-dialog-text data-dialog-step className="atlas-label dialog-muted">
            {w.area} · {w.kind} · {w.cadence}
          </p>
          <h2
            id="project-dialog-title"
            data-dialog-text
            data-dialog-step
            className="project-dialog-title"
          >
            {w.title}
          </h2>
          <p data-dialog-text data-dialog-step className="atlas-lede project-dialog-lede">
            {w.lede}
          </p>

          <dl data-dialog-text data-dialog-step className="project-meta-list">
            <div className="project-meta-row">
              <dt className="atlas-label dialog-muted">Source</dt>
              <dd>{w.source}</dd>
            </div>
            <div className="project-meta-row">
              <dt className="atlas-label dialog-muted">Scope</dt>
              <dd>{w.steps.join(" · ")}</dd>
            </div>
            <div className="project-meta-row">
              <dt className="atlas-label dialog-muted">Flow</dt>
              <dd>Capture · Review · Remind · Trace</dd>
            </div>
          </dl>

          <div data-dialog-text data-dialog-step className="project-dialog-cta">
            <Link href={destination} className="atlas-text-btn dialog-console-btn">
              <span>{hasSession ? "Open operations console" : "Automate in LifeFlow"}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div className="project-dialog-pair atlas-grid">
        {([1, 2] as const).map((plateIdx) => (
          <figure key={plateIdx} data-dialog-step className="project-pair-item">
            <div className="project-pair-plate">
              <PlateCanvas
                project={project}
                plate={plateIdx}
                width={960}
                fontReady={fontReady}
                label={`Plate ${pad(w.n)}.${plateIdx + 1} — ${STAGES[plateIdx]} · ${PLATE_NAMES[w.plates[plateIdx]]}`}
              />
            </div>
            <figcaption className="atlas-label dialog-muted project-pair-caption">
              Plate {pad(w.n)}.{plateIdx + 1} — {PLATE_NAMES[w.plates[plateIdx]]} ({STAGES[plateIdx]})
            </figcaption>
          </figure>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onNavigate(1)}
        className="project-next-banner"
        aria-label={`Next workflow: No. ${pad(next.n)} ${next.title}`}
      >
        <span className="atlas-label dialog-muted tabular-nums">
          Next — No. {pad(next.n)}
        </span>
        <span className="project-next-title">{next.title}</span>
      </button>
    </div>
  );
}
