import styles from "./ScoreInput.module.css";

const SCORES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Unselected until chosen (and required), so a score is never saved by accident.
export default function ScoreInput({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (n: number) => void;
}) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>Score (0-10)</legend>
      <div className={styles.grid}>
        {SCORES.map((n) => (
          <label key={n} className={styles.option}>
            <input
              type="radio"
              name="score"
              value={n}
              required
              checked={value === n}
              onChange={() => onChange(n)}
              className={styles.radio}
            />
            <span className={styles.face}>{n}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
