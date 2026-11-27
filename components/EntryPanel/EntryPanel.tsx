"use client";

import { useState } from "react";
import type { Entry } from "@/lib/db";
import EntryForm from "./EntryForm";
import styles from "./EntryPanel.module.css";
import EntryView from "./EntryView";

export default function EntryPanel({
  date,
  entry,
}: {
  date: string;
  entry: Entry | null;
}) {
  const [editing, setEditing] = useState(!entry);
  const [y, m, d] = date.split("-").map(Number);
  const title = new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <section className={styles.panel} aria-label="Entry">
      <h2 className={styles.heading}>{title}</h2>
      {editing || !entry ? (
        <EntryForm
          date={date}
          entry={entry}
          onDone={() => setEditing(false)}
          onCancel={entry ? () => setEditing(false) : undefined}
        />
      ) : (
        <EntryView entry={entry} onEdit={() => setEditing(true)} />
      )}
    </section>
  );
}
