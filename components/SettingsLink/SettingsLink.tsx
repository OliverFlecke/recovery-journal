import { Settings } from "lucide-react";
import Link from "next/link";
import styles from "./SettingsLink.module.css";

export default function SettingsLink() {
	return (
		<div className={styles.bar}>
			<Link
				href="/settings"
				prefetch={false}
				className={styles.link}
				aria-label="Settings"
			>
				<Settings aria-hidden="true" />
			</Link>
		</div>
	);
}
