"use server";
import { db } from "@/lib/db/drizzle";
import { eq } from 'drizzle-orm'
import { players, matchPlayers } from "@/lib/db/schema";
import { getAccount, getMatchlist } from "../valorant";

// export async function getPlayers () {
//     const allPlayers = await db.select().from(players);
//     return allPlayers;
// }

export async function updatePlayer (name: string, tag : string) {
      console.log('updatePlayer called', name, tag)  // does this show?

    const account = (await getAccount(name, tag)).data;
 const mostRecentMatchId = await updatePlayerMatches(account.puuid, account.region);
    await db.insert(players).values({ ...account, lastUpdated: new Date(), currentMatch: mostRecentMatchId }).onConflictDoUpdate({
        target: players.puuid,
        set: {
            name: account.name,
            tag: account.tag,
            region: account.region,
            lastUpdated: new Date(),
            currentMatch: mostRecentMatchId,
        }
    });
    return account;
}
async function updatePlayerMatches(puuid: string, region: string) {
  let start = 0;
  let mostRecentMatchId: string | null = null;
 const [player] = await db
  .select()
  .from(players)
  .where(eq(players.puuid, puuid))
  .limit(1)

const currentMatch = player?.currentMatch
  while (true) {
    console.log(`Fetching matches for ${puuid} starting at ${start}...`)
    try {
      const { data: matches } = await getMatchlist(puuid, region, start);
      
      if (!matches || matches.length === 0) break;
        if (start === 0) {
      mostRecentMatchId = matches[0].metadata.match_id
    }
      for (const match of matches) {
        if(match.metadata.match_id === currentMatch) {
            return    mostRecentMatchId;
        }
      for (const player of match.players) {

        // map Henrik fields to your schema
        const result = await db.insert(matchPlayers)
          .values({
            puuid:    player.puuid,
            match_id: match.metadata.match_id,
            team_id:  player.team_id,
            agent:    player.agent.name,
            kills:    player.stats.kills,
            deaths:   player.stats.deaths,
            assists:  player.stats.assists,
          })
          .onConflictDoNothing()  // skip if match+player already exists
          .returning()            // returns the inserted row, or empty if skipped

        }
      }


      start += 10;

    } catch (err: any) {
      if (err.message.includes('404')) break;
      throw err;
    }
  }
    return    mostRecentMatchId;

}