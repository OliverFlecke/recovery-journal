"use client";

import { useState } from "react";
import MediaDisplay from "./MediaDisplay";
import styles from "./MediaPicker.module.css";
import shared from "./shared.module.css";

type Media = { key: string; type: string } | null;

// XHR rather than fetch: fetch cannot report upload progress.
function upload(file: File, onProgress: (pct: number) => void) {
  return new Promise<{ key: string; type: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/media");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) =>
      e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () =>
      xhr.status === 200
        ? resolve(xhr.response)
        : reject(new Error(xhr.response?.error ?? "Upload failed"));
    xhr.onerror = () => reject(new Error("Upload failed"));
    const body = new FormData();
    body.set("file", file);
    xhr.send(body);
  });
}

export default function MediaPicker({
  initial,
  onBusy,
}: {
  initial: Media;
  onBusy: (busy: boolean) => void;
}) {
  const [media, setMedia] = useState<Media>(initial);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [inputKey, setInputKey] = useState(0); // remounting clears the file input

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    setProgress(0);
    onBusy(true);
    try {
      setMedia(await upload(file, setProgress));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setProgress(null);
      onBusy(false);
      setInputKey((k) => k + 1);
    }
  }

  const uploading = progress !== null;
  return (
    <div className={styles.picker}>
      <label className={styles.label} htmlFor="media-file">
        Photo or video
      </label>
      {media && <MediaDisplay mediaKey={media.key} type={media.type} />}
      <input type="hidden" name="media_key" value={media?.key ?? ""} />
      <input type="hidden" name="media_type" value={media?.type ?? ""} />
      <input
        key={inputKey}
        id="media-file"
        className={styles.file}
        type="file"
        accept="image/*,video/*"
        disabled={uploading}
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {uploading && (
        <progress
          className={styles.progress}
          max={100}
          value={progress}
          aria-label="Upload progress"
        />
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {media && (
        <button
          type="button"
          className={shared.button}
          disabled={uploading}
          onClick={() => setMedia(null)}
        >
          Remove
        </button>
      )}
    </div>
  );
}
