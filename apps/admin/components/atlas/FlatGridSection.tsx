"use client";

import { PLATE_NAMES, STAGES, WORKFLOWS, pad } from "./data";
import { PlateCanvas } from "./PlateCanvas";

export function FlatGridSection({
  fontReady,
  onSelect,
}: {
  fontReady: number;
  onSelect: (project: number) => void;
}) {
  return (
    <section id="work" className="atlas-section flat-work-section" aria-labelledby="work-flat-title">
      <div className="atlas-grid">
        <div className="col-span-full">
          <p className="atlas-label atlas-muted">02 — Selected workflows</p>
          <h2 id="work-flat-title" className="atlas-section-title flat-work-heading">
            Sixteen workflows, laid <em>flat.</em>
          </h2>
        </div>
      </div>

      <div className="flat-cards-grid">
        {WORKFLOWS.map((w, idx) => (
          <button
            key={w.n}
            type="button"
            className="flat-card"
            onClick={() => onSelect(idx)}
            aria-label={`Open ${w.title}, ${w.area}, ${w.cadence}`}
          >
            <div className="flat-card-plate">
              <PlateCanvas
                project={idx}
                plate={0}
                width={480}
                fontReady={fontReady}
                label={`Plate ${pad(w.n)}.1 — ${STAGES[0]} · ${PLATE_NAMES[w.plates[0]]} for ${w.title}`}
              />
            </div>
            <div className="flat-card-meta">
              <span className="atlas-label atlas-muted tabular-nums">{pad(w.n)}</span>
              <span className="flat-card-title">{w.title}</span>
              <span className="atlas-label atlas-muted">{w.cadence}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
