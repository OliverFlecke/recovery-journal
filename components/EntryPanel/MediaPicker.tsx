"use client";

import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import type { Media } from "@/lib/db";
import { MAX_CAPTION } from "@/lib/validation";
import MediaDisplay from "./MediaDisplay";
import styles from "./MediaPicker.module.css";
import shared from "./shared.module.css";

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
	media,
	onChange,
	onBusy,
}: {
	media: Media[];
	onChange: Dispatch<SetStateAction<Media[]>>;
	onBusy: (busy: boolean) => void;
}) {
	const [progress, setProgress] = useState<number | null>(null);
	const [error, setError] = useState("");
	const [inputKey, setInputKey] = useState(0); // remounting clears the file input

	// Uploads one file at a time; each finished upload is appended to the list.
	async function pick(files: FileList | null) {
		if (!files?.length) return;
		setError("");
		onBusy(true);
		try {
			for (const file of Array.from(files)) {
				setProgress(0);
				const { key, type } = await upload(file, setProgress);
				onChange((m) => [
					...m,
					{ media_key: key, media_type: type, caption: "" },
				]);
			}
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
				Photos or videos
			</label>
			{media.map((m, i) => (
				<div key={m.media_key} className={styles.item}>
					<MediaDisplay mediaKey={m.media_key} type={m.media_type} />
					<label className={styles.caption}>
						Caption
						<input
							type="text"
							maxLength={MAX_CAPTION}
							value={m.caption}
							onChange={(e) =>
								onChange((list) =>
									list.map((x, j) =>
										j === i ? { ...x, caption: e.target.value } : x,
									),
								)
							}
						/>
					</label>
					<button
						type="button"
						className={shared.button}
						disabled={uploading}
						onClick={() => onChange((list) => list.filter((_, j) => j !== i))}
					>
						Remove
					</button>
				</div>
			))}
			<input
				key={inputKey}
				id="media-file"
				className={styles.file}
				type="file"
				accept="image/*,video/*"
				multiple
				disabled={uploading}
				onChange={(e) => pick(e.target.files)}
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
		</div>
	);
}
