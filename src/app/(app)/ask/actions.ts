"use server";

import { readyReply, type ReadyReply } from "@/lib/shop/answers";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

/** Answers one of the ready-made questions from the seller's own data, for when Claude isn't switched on. */
export async function answerReady(question: string): Promise<ReadyReply | null> {
  const { supabase, user } = await requireUser();
  return readyReply(String(question), await loadShop(supabase, user), todayInIndia());
}
