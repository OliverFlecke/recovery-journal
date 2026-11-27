"use client";

import { useActionState, useState } from "react";
import { saveEntry } from "@/app/actions";
import type { Entry } from "@/lib/db";
import { MAX_BODY } from "@/lib/validation";
import styles from "./EntryForm.module.css";
import MediaPicker from "./MediaPicker";
import ScoreInput from "./ScoreInput";
import shared from "./shared.module.css";

export default function EntryForm({
  date,
  entry,
  onDone,
  onCancel,
}: {
  date: string;
  entry: Entry | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  // Controlled, because React resets uncontrolled fields after every action (even failed ones).
  const [body, setBody] = useState(entry?.body ?? "");
  const [score, setScore] = useState<number | null>(entry?.score ?? null);
  const [uploading, setUploading] = useState(false);

  const [error, action, pending] = useActionState(
    async (_prev: string, formData: FormData) => {
      const res = await saveEntry(formData);
      if (res.ok) onDone();
      return res.ok ? "" : res.error;
    },
    "",
  );

  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="date" value={date} />
      <div>
        <label className={styles.label} htmlFor="entry-body">
          Notes
        </label>
        <textarea
          id="entry-body"
          name="body"
          className={styles.text}
          maxLength={MAX_BODY}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>
      <ScoreInput value={score} onChange={setScore} />
      <MediaPicker
        initial={
          entry?.media_key && entry.media_type
            ? { key: entry.media_key, type: entry.media_type }
            : null
        }
        onBusy={setUploading}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button
          type="submit"
          className={`${shared.button} ${shared.primary}`}
          disabled={pending || uploading}
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {onCancel && (
          <button
            type="button"
            className={shared.button}
            disabled={pending}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
