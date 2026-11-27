"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getMonthSummary } from "@/app/actions";
import { buildMonthGrid, localToday } from "@/lib/calendar";
import styles from "./Calendar.module.css";

type Summary = { date: string; score: number }[];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const noopSubscribe = () => () => {};
const monthKey = (y: number, m: number) => `${y}-${m}`;

export default function Calendar({
  selected,
  initialSummary,
}: {
  selected: string;
  initialSummary: Summary;
}) {
  const [sy, sm] = selected.split("-").map(Number);
  const [view, setView] = useState({ year: sy, month: sm });
  // Fetched months, keyed by year-month; the selected month comes from the server.
  const [fetched, setFetched] = useState<Record<string, Summary>>({});
  // A new server summary (e.g. after a save) makes cached months stale: drop them.
  const [seen, setSeen] = useState(initialSummary);
  if (seen !== initialSummary) {
    setSeen(initialSummary);
    setFetched({});
  }
  // "" on the server/hydration so today's marker can't cause a mismatch.
  const today = useSyncExternalStore(noopSubscribe, localToday, () => "");

  const key = monthKey(view.year, view.month);
  const isSelectedMonth = key === monthKey(sy, sm);
  const summary = isSelectedMonth ? initialSummary : fetched[key];

  // biome-ignore lint/correctness/useExhaustiveDependencies: initialSummary re-triggers the fetch after the cache is dropped
  useEffect(() => {
    if (isSelectedMonth) return;
    let stale = false; // a faster month switch must not be overwritten by this response
    getMonthSummary(view.year, view.month).then((s) => {
      if (!stale) setFetched((f) => ({ ...f, [key]: s }));
    });
    return () => {
      stale = true;
    };
  }, [isSelectedMonth, key, view.year, view.month, initialSummary]);

  const scores = new Map(summary?.map((e) => [e.date, e.score]));
  const shift = (delta: number) =>
    setView(({ year, month }) => {
      const d = new Date(year, month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
  const title = new Date(view.year, view.month - 1, 1).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  return (
    <section className={styles.calendar} aria-label="Calendar">
      <header className={styles.header}>
        <button
          type="button"
          className={styles.nav}
          aria-label="Previous month"
          onClick={() => shift(-1)}
        >
          ‹
        </button>
        <h2 className={styles.title} aria-live="polite">
          {title}
        </h2>
        <button
          type="button"
          className={styles.nav}
          aria-label="Next month"
          onClick={() => shift(1)}
        >
          ›
        </button>
      </header>
      <div className={styles.grid}>
        {WEEKDAYS.map((w) => (
          <div key={w} className={styles.weekday}>
            {w}
          </div>
        ))}
        {buildMonthGrid(view.year, view.month).map((date, i) => {
          // biome-ignore lint/suspicious/noArrayIndexKey: leading blanks are static
          if (!date) return <div key={`blank-${i}`} />;
          const score = scores.get(date);
          const day = Number(date.slice(8));
          return (
            <Link
              key={date}
              href={`/?date=${date}`}
              scroll={false}
              prefetch={false}
              className={styles.day}
              aria-current={date === selected ? "date" : undefined}
              data-today={date === today || undefined}
              aria-label={
                score === undefined ? date : `${date}, score ${score}`
              }
            >
              {day}
              {score !== undefined && (
                <span
                  className={styles.dot}
                  style={{ "--score": score } as React.CSSProperties}
                />
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
