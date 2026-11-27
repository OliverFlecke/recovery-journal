"use server";

import { revalidatePath } from "next/cache";
import * as db from "@/lib/entries";
import { isValidDate, isValidMonth, parseEntryForm } from "@/lib/validation";

// No auth yet (single user, see plan); add checks here before public deploy.
export async function getEntry(date: string) {
  return isValidDate(date) ? db.getEntry(date) : null;
}

export async function getMonthSummary(year: number, month: number) {
  return isValidMonth(year, month) ? db.getMonthSummary(year, month) : [];
}

export async function saveEntry(
  formData: FormData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = parseEntryForm((k) => formData.get(k) ?? undefined);
  if (!parsed.ok) return parsed;
  try {
    await db.saveEntryWithMedia(parsed.value);
  } catch {
    return { ok: false, error: "Could not save entry" };
  }
  revalidatePath("/");
  return { ok: true };
}
