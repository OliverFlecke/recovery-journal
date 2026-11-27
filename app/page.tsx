import { Suspense } from "react";
import { getMonthSummary } from "@/app/actions";
import Calendar from "@/components/Calendar/Calendar";
import TodayRedirect from "@/components/Calendar/TodayRedirect";
import { isValidDate } from "@/lib/validation";

async function Journal({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { date } = await searchParams;
  if (!isValidDate(date)) return <TodayRedirect />;
  const [y, m] = date.split("-").map(Number);
  const summary = await getMonthSummary(y, m);
  return (
    <>
      <Calendar selected={date} initialSummary={summary} />
      {/* Step 5 replaces this with the entry panel. */}
      <div>Selected: {date}</div>
    </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main style={{ padding: "0.5rem" }}>
      <Suspense fallback={<p>Loading…</p>}>
        <Journal searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
