import styles from "./MediaDisplay.module.css";

export default function MediaDisplay({
  mediaKey,
  type,
}: {
  mediaKey: string;
  type: string;
}) {
  // mediaKey is "media/<uuid.ext>", matching /api/media/[name].
  const src = `/api/${mediaKey}`;
  return type.startsWith("video/") ? (
    // biome-ignore lint/a11y/useMediaCaption: user-recorded personal clips, no captions available
    <video
      className={styles.media}
      src={src}
      controls
      playsInline
      preload="metadata"
    />
  ) : (
    // biome-ignore lint/performance/noImgElement: served from R2 via our own route
    <img className={styles.media} src={src} alt="Attached" />
  );
}
