"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getMonthSummary } from "@/app/actions";
import SettingsLink from "@/components/SettingsLink/SettingsLink";
import { buildMonthWeeks, buildWeek, localToday } from "@/lib/calendar";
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

	const [open, setOpen] = useState(false);
	const week = buildWeek(selected);

	// Full weeks (edges spill into neighbouring months, shown muted). Collapsed
	// always follows the selected month so the selected week is always a row.
	const v = open ? view : { year: sy, month: sm };
	const rows = buildMonthWeeks(v.year, v.month);
	const show = (row: string[]) => open || row.includes(selected);

	// Months on screen, including neighbours spilling into the first/last week.
	const need = [
		...new Set([
			monthKey(v.year, v.month),
			...(open ? rows.flat() : week).map((d) =>
				monthKey(+d.slice(0, 4), +d.slice(5, 7)),
			),
		]),
	].map((k) => k.split("-").map(Number));
	const selectedKey = monthKey(sy, sm);
	const needKey = need.map(([y, m]) => monthKey(y, m)).join(",");

	// biome-ignore lint/correctness/useExhaustiveDependencies: needKey encodes `need`; initialSummary re-triggers the fetch after the cache is dropped
	useEffect(() => {
		let stale = false; // a faster month switch must not be overwritten by this response
		for (const [y, m] of need) {
			const k = monthKey(y, m);
			if (k === selectedKey) continue;
			getMonthSummary(y, m).then((s) => {
				if (!stale) setFetched((f) => ({ ...f, [k]: s }));
			});
		}
		return () => {
			stale = true;
		};
	}, [needKey, selectedKey, initialSummary]);

	const scores = new Map<string, number>();
	for (const [y, m] of need) {
		const k = monthKey(y, m);
		for (const e of (k === selectedKey ? initialSummary : fetched[k]) ?? [])
			scores.set(e.date, e.score);
	}
	const toggle = () => {
		setView({ year: sy, month: sm });
		setOpen((o) => !o);
	};
	const shift = (delta: number) =>
		setView(({ year, month }) => {
			const d = new Date(year, month - 1 + delta, 1);
			return { year: d.getFullYear(), month: d.getMonth() + 1 };
		});
	const title = new Date(v.year, v.month - 1, 1).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
	});

	return (
		<section className={styles.calendar} aria-label="Calendar">
			<header className={styles.header}>
				<SettingsLink />
				<div className={styles.month}>
					<button
						type="button"
						className={styles.nav}
						aria-label="Previous month"
						hidden={!open}
						onClick={() => shift(-1)}
					>
						<ChevronLeft aria-hidden="true" />
					</button>
					<h2 className={styles.title} aria-live="polite">
						{title}
					</h2>
					<button
						type="button"
						className={styles.nav}
						aria-label="Next month"
						hidden={!open}
						onClick={() => shift(1)}
					>
						<ChevronRight aria-hidden="true" />
					</button>
				</div>
			</header>
			<div className={styles.weekdays}>
				{WEEKDAYS.map((w) => (
					<div key={w} className={styles.weekday}>
						{w}
					</div>
				))}
			</div>
			{rows.map((row) => (
				<div
					key={row[0]}
					className={styles.row}
					data-show={show(row) || undefined}
					aria-hidden={!show(row)}
				>
					<div className={styles.rowInner}>
						{row.map((date) => {
							const score = scores.get(date);
							return (
								<Link
									key={date}
									href={`/?date=${date}`}
									scroll={false}
									prefetch={false}
									className={styles.day}
									aria-current={date === selected ? "date" : undefined}
									data-today={date === today || undefined}
									data-outside={+date.slice(5, 7) !== v.month || undefined}
									tabIndex={show(row) ? undefined : -1}
									aria-label={
										score === undefined ? date : `${date}, score ${score}`
									}
								>
									{Number(date.slice(8))}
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
				</div>
			))}
			<button
				type="button"
				className={styles.toggle}
				aria-label={open ? "Show week" : "Show month"}
				aria-expanded={open}
				onClick={toggle}
			>
				<ChevronDown aria-hidden="true" className={styles.chevron} />
			</button>
		</section>
	);
}
