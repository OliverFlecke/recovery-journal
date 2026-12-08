import { getCloudflareContext } from "@opennextjs/cloudflare";
import { unauthorized } from "next/navigation";
import { Suspense } from "react";
import { getEntry, getMonthSummary } from "@/app/actions";
import Calendar from "@/components/Calendar/Calendar";
import TodayRedirect from "@/components/Calendar/TodayRedirect";
import EntryPanel from "@/components/EntryPanel/EntryPanel";
import Reminders from "@/components/Reminders/Reminders";
import { getAccessEmail } from "@/lib/access";
import { isValidDate } from "@/lib/validation";

async function Journal({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
	const { date } = await searchParams;
	if (!isValidDate(date)) return <TodayRedirect />;
	const [y, m] = date.split("-").map(Number);
	const [summary, entry] = await Promise.all([
		getMonthSummary(y, m),
		getEntry(date),
	]);
	return (
		<>
			<Calendar selected={date} initialSummary={summary} />
			<EntryPanel key={date} date={date} entry={entry} />
		</>
	);
}

// Checked here, outside <Suspense>, so a rejected request gets a real 401 status.
export default async function Home({ searchParams }: PageProps<"/">) {
	if (!(await getAccessEmail())) unauthorized();
	return (
		<main style={{ padding: "0.25rem" }}>
			<Suspense fallback={<p>Loading…</p>}>
				<Journal searchParams={searchParams} />
			</Suspense>
			<Reminders publicKey={getCloudflareContext().env.VAPID_PUBLIC_KEY} />
		</main>
	);
}
