import { db } from "@/lib/db/drizzle";
import { eq, and, sql, ilike } from 'drizzle-orm'
import { players, matchPlayers,matches } from "@/lib/db/schema";
import {  cacheLife } from 'next/cache';


export async function getPlayer(name: string, tag: string) {
  "use cache"
  cacheLife('seconds')
  const [player] = await db
    .select()
    .from(players)
    .where(and(ilike(players.name, name), ilike(players.tag, tag)))
    .limit(1)

  return player ?? null  // returns player if found, null if not
}