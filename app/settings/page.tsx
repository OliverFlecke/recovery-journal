import { getCloudflareContext } from "@opennextjs/cloudflare";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { unauthorized } from "next/navigation";
import Reminders from "@/components/Reminders/Reminders";
import { getAccessEmail } from "@/lib/access";
import styles from "./page.module.css";

export default async function Settings() {
	if (!(await getAccessEmail())) unauthorized();
	return (
		<main className={styles.page}>
			<header className={styles.header}>
				<Link
					href="/"
					prefetch={false}
					className={styles.back}
					aria-label="Back"
				>
					<ChevronLeft aria-hidden="true" />
				</Link>
				<h1 className={styles.title}>Settings</h1>
			</header>
			<Reminders publicKey={getCloudflareContext().env.VAPID_PUBLIC_KEY} />
		</main>
	);
}
