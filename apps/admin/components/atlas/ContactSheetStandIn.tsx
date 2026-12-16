"use client";

import { useEffect, useRef } from "react";
import { ACCENT } from "./data";
import { drawPlate } from "./painter";

/**
 * Without WebGL: one 2D canvas of 11 x 5 plates (150 px wide, gap 34 px, odd rows shifted, flat shadows, on paper)
 * inside a perspective box starting 44% from the top, tilted rotateX(58deg) and clipped to an ellipse dome.
 */
export function ContactSheetStandIn({ fontReady }: { fontReady: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const cols = 11;
    const rows = 5;
    const pw = 150;
    const ph = 187.5;
    const gap = 34;
    const pitchX = pw + gap;
    const pitchY = ph + gap;
    const padX = 48;
    const padY = 42;
    const totalW = Math.round(cols * pitchX + pitchX * 0.5 + padX * 2);
    const totalH = Math.round(rows * pitchY + padY * 2);
    canvas.width = totalW;
    canvas.height = totalH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#F4F0E8";
    ctx.fillRect(0, 0, totalW, totalH);

    // Subtle paper crop marks between cells
    ctx.strokeStyle = "rgba(14, 13, 11, 0.28)";
    ctx.lineWidth = 1;

    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (pitchX * 0.5);
      for (let c = 0; c < cols; c++) {
        const x = padX + c * pitchX + shift;
        const y = padY + r * pitchY;
        const id = (((c + 7 * r) % 48) + 48) % 48;

        // Crop marks around the cell
        const mx0 = x - 10;
        const my0 = y - 10;
        const mx1 = x + pw + 10;
        const my1 = y + ph + 10;
        ctx.beginPath();
        ctx.moveTo(mx0, my0 + 7);
        ctx.lineTo(mx0, my0);
        ctx.lineTo(mx0 + 7, my0);
        ctx.moveTo(mx1 - 7, my0);
        ctx.lineTo(mx1, my0);
        ctx.lineTo(mx1, my0 + 7);
        ctx.moveTo(mx0, my1 - 7);
        ctx.lineTo(mx0, my1);
        ctx.lineTo(mx0 + 7, my1);
        ctx.moveTo(mx1 - 7, my1);
        ctx.lineTo(mx1, my1);
        ctx.lineTo(mx1, my1 - 7);
        ctx.stroke();

        // Flat offset shadow
        ctx.fillStyle = "rgba(14, 13, 11, 0.2)";
        ctx.fillRect(x + 7, y + 10, pw, ph);

        drawPlate(ctx, Math.floor(id / 3), id % 3, x, y, pw, ACCENT);
      }
    }
  }, [fontReady]);

  return (
    <div className="standin-stage" aria-hidden="true">
      <canvas ref={ref} className="standin-canvas" />
    </div>
  );
}
