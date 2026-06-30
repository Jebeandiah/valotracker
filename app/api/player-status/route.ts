import { db } from "@/lib/db/drizzle";
import { players } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { tryUpdatePlayer } from "@/lib/db/playeractions";
import { after } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const puuid = searchParams.get("puuid");
  const isFirstPoll = searchParams.get("isFirstPoll") === "true";

  if (!puuid) {
    return Response.json({ error: "Missing puuid" }, { status: 400 });
  }

  const [player] = await db
    .select({
      name: players.name,
      tag: players.tag,
      newMatchesCount: players.new_matches_count,
      isUpdating: players.is_updating,
      lastUpdated: players.last_updated,
    })
    .from(players)
    .where(eq(players.puuid, puuid));

  if (!player) {
    return Response.json({ error: "Player not found" }, { status: 404 });
  }

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  
  // Condition A: It is updating, but started over 5 minutes ago (crashed/exited unexpectedly)
  const hasCrashed = player.isUpdating && player.lastUpdated < fiveMinutesAgo;
  
  // Condition B: It is the first poll from the client, and it isn't currently running an update
  const shouldTriggerFirstPoll = isFirstPoll && !player.isUpdating;

  if (hasCrashed || shouldTriggerFirstPoll) {
    after(async () => {
      try {
        console.log(`Triggering recovery/initial update for ${player.name}#${player.tag}`);
        await tryUpdatePlayer(player.name, player.tag);
      } catch (err) {
        console.error("Background update failed:", err);
      }
    });
  }

  return Response.json({
    newMatchesCount: player.newMatchesCount,
    isUpdating: player.isUpdating || isFirstPoll,
  });
}