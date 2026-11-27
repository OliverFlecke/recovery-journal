import type { Entry } from "@/lib/db";
import styles from "./EntryView.module.css";
import MediaDisplay from "./MediaDisplay";
import shared from "./shared.module.css";

export default function EntryView({
  entry,
  onEdit,
}: {
  entry: Entry;
  onEdit: () => void;
}) {
  return (
    <div className={styles.view}>
      <p className={styles.score}>Score: {entry.score} / 10</p>
      {entry.body && <p className={styles.body}>{entry.body}</p>}
      {entry.media_key && entry.media_type && (
        <MediaDisplay mediaKey={entry.media_key} type={entry.media_type} />
      )}
      <button type="button" className={shared.button} onClick={onEdit}>
        Edit
      </button>
    </div>
  );
}
