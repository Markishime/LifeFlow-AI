"use client";

import { useEffect, useState } from "react";
import { CITY, TIMEZONE } from "./data";

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function ManilaClock({ withDot = false }: { withDot?: boolean }) {
  const [time, setTime] = useState<string>("00:00:00");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const tick = () => setTime(formatter.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className="atlas-clock">
      {withDot && <span className="atlas-clock-dot" aria-hidden="true" />}
      <span className="tabular-nums">
        {CITY} {mounted ? time : "—:—:—"}
      </span>
    </span>
  );
}
