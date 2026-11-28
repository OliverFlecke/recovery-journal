import { Suspense } from "react";
import { getEntry, getMonthSummary } from "@/app/actions";
import Calendar from "@/components/Calendar/Calendar";
import TodayRedirect from "@/components/Calendar/TodayRedirect";
import EntryPanel from "@/components/EntryPanel/EntryPanel";
import { requireAccess } from "@/lib/access";
import { isValidDate } from "@/lib/validation";

async function Journal({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  await requireAccess();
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

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main style={{ padding: "0.25rem" }}>
      <Suspense fallback={<p>Loading…</p>}>
        <Journal searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
