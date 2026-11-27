"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { localToday } from "@/lib/calendar";

// "Today" is the client's local date, so the server can't pick the default.
export default function TodayRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/?date=${localToday()}`);
  }, [router]);
  return null;
}
