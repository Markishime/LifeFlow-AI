"use client";

import { useEffect, useRef } from "react";
import { paintPlate } from "./painter";

interface PlateCanvasProps {
  project: number;
  plate: number;
  width: number;
  label: string;
  fontReady?: number;
  className?: string;
}

export function PlateCanvas({
  project,
  plate,
  width,
  label,
  fontReady = 0,
  className,
}: PlateCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    paintPlate(canvas, project, plate, width);
  }, [project, plate, width, fontReady]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className={className ? `plate-canvas ${className}` : "plate-canvas"}
    />
  );
}
