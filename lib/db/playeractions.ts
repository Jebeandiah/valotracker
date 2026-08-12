"use server"

import { after } from 'next/server'

import { db } from "@/lib/db/drizzle";
import { eq, and, sql, ilike, asc } from 'drizzle-orm'
import { players, matchPlayers,matches, aggregates } from "@/lib/db/schema";
import { Account, getAccount, getMatchlist, Match } from "../valorant";
import { AGENT_TO_ID, ID_TO_REGION, MAP_TO_ID, REGION_TO_ID , EPISODE_TO_ID} from "../valorantmappings";
import {  revalidateTag, updateTag } from 'next/cache';
import { getCachedStats } from '../playerstats/statscache';
// import "server-only";
// "server-only"

// lib/db/playerqueries.ts


export async function updateAllStalePlayers() {
  console.log("[Bulk Update] Fetching stale and interrupted players...");

  try {
    // 1a. Players interrupted mid-update: locked (pickup_index !== 0) but stuck for 5+ min
    const interruptedPlayers = await db
      .select({
        puuid: players.puuid,
        name: players.name,
        tag: players.tag,
      })
      .from(players)
      .where(
        and(
          sql`${players.last_updated} < NOW() - INTERVAL '5 minutes'`,
          sql`${players.pickup_index} != 0`
        )
      )
      .orderBy(asc(players.last_updated));

    // 1b. Normal stale players: untouched for 25+ days
    const stalePlayers = await db
      .select({
        puuid: players.puuid,
        name: players.name,
        tag: players.tag,
      })
      .from(players)
      .where(
        sql`${players.last_updated} < NOW() - INTERVAL '25 days'`
      )
      .orderBy(asc(players.last_updated));

    console.log(
      `[Bulk Update] Found ${interruptedPlayers.length} interrupted and ${stalePlayers.length} stale candidates.`
    );

    if (interruptedPlayers.length === 0 && stalePlayers.length === 0) {
      console.log("[Bulk Update] No candidates found matching the criteria.");
      return;
    }

    // Process interrupted players first (they're mid-flight, resuming them is cheap and unblocks pickup_index)
    const candidateSets = [
      { label: "interrupted", players: interruptedPlayers },
      { label: "stale", players: stalePlayers },
    ];

    let processedCount = 0;
    let totalCandidates = interruptedPlayers.length + stalePlayers.length;

    for (const { label, players: candidatePlayers } of candidateSets) {
      if (candidatePlayers.length === 0) continue;

      console.log(`[Bulk Update] Processing ${candidatePlayers.length} ${label} candidates...`);

      for (const candidate of candidatePlayers) {
        try {
          // Atomic lock, re-checking the same condition that qualified this candidate
          // so we don't race against another worker that already picked it up
          const lockCondition =
            label === "interrupted"
              ? and(
                  eq(players.puuid, candidate.puuid),
                  sql`${players.last_updated} < NOW() - INTERVAL '5 minutes'`,
                  sql`${players.pickup_index} != 0`
                )
              : and(
                  eq(players.puuid, candidate.puuid),
                  sql`${players.last_updated} < NOW() - INTERVAL '25 days'`
                );

          const [lockedPlayer] = await db
            .update(players)
            .set({
              is_updating: true,
              last_updated: new Date(), // Push timestamp forward immediately so other bulk/cron intervals don't target it
            })
            .where(lockCondition)
            .returning();

          if (!lockedPlayer) {
            console.log(`[Bulk Update] Skipping ${candidate.name}#${candidate.tag} (Row locked by another process).`);
            continue;
          }

          console.log(
            `[Bulk Update] Safely locked & processing (${label}): ${lockedPlayer.name}#${lockedPlayer.tag}`
          );

          await updateExistingPlayerMatches(lockedPlayer, new Date());
          processedCount++;

        } catch (playerErr) {
          console.error(`[Bulk Update] Processing error for ${candidate.name}#${candidate.tag}:`, playerErr);

          // RECOVERY: Unlock this single row if the core fetch process fails or errors out
        }
      }
    }

    console.log(`[Bulk Update] Batch sequence complete. Handled ${processedCount} out of ${totalCandidates} candidates.`);
  } catch (globalErr) {
    console.error("[Bulk Update] Batch loop runtime exception:", globalErr);
  }
}

export async function tryUpdatePlayer(name: string, tag: string) {
  // console.error("what")
  const p = await db.select().from(players).where(and(ilike(players.name, name),ilike(players.tag, tag))).limit(1);
  let realName =''
  let realTag =''
  let timeoutStart = new Date()
  // console.error(p)

  if(p.length>0) {

    realName = p[0].name
    realTag = p[0].tag
    const [player] = await db
  .update(players)
  .set({
    is_updating: true,
    last_updated: new Date(),
  })
  .where(
    and(
      eq(players.puuid, p[0].puuid),
      sql`(
        ${players.is_updating} = false OR
        ${players.last_updated} < NOW() - INTERVAL '5 minutes'
      )`
    )
  )
  .returning();
    // console.error("tried to start updating real player 1")

    if(!player) {
      return {realName, realTag,};
    }
    // console.error("tried to start updating real player")
      await updateExistingPlayerMatches(player, timeoutStart)


         return {realName, realTag,};

  }

  const account = await getAccount(name, tag);

  if(!account) {

    return false

  }
  realName = account.name
    realTag = account.tag
  const newPlayer = await addNewPlayer(account);

  if(!newPlayer) return {realName, realTag};
    

  const player = await updatePlayerMatches(newPlayer.puuid, account.region, newPlayer.front_match_id, newPlayer.lower_match_id, newPlayer.pickup_index,timeoutStart, 10);
  await updateExistingPlayerMatches(player, timeoutStart)
 
      return {realName, realTag,};
  }

export async function updateExistingPlayerMatches(player: any, timeoutStart:Date) {
  after(async () => {
  await updatePlayerMatches(
    player.puuid,
    ID_TO_REGION[player.region_id],
    player.front_match_id,
    player.lower_match_id,
    player.pickup_index,
    timeoutStart// ✅ picks up where first call left off
  )
  // console.error(player.pickup_index)
  await db.update(players)
    .set({ is_updating: false })
    .where(eq(players.puuid, player.puuid))
})
}
  

export async function addNewPlayer(account:Account) {
  const [player] = await db.insert(players).values({
            puuid: account.puuid,
            name: account.name,
            tag: account.tag,
            region_id: REGION_TO_ID[account.region],
            front_match_id: null,
            lower_match_id: null,
            pickup_index: 0,
            new_matches_count: 0,
            is_updating: true,
         last_updated: new Date(), 
          }).onConflictDoNothing({ target: players.puuid }).returning()
  return player ?? null;
}
async function updatePlayerMatches(puuid: string, region: string, frontMatchId:string|null, lowerMatchId:string|null, pickupIndex:number, timeoutStart:Date ,count:number = 0 )  {
  // let newPickupID = pickupMatchId;
  // let newLowerId = lowerMatchId;
  // let newMatchesCount =0;
  let index = pickupIndex;
  let matchesToReq = 10;
  let updatedPlayer =null;
  let newMatchesCount =0;
  async function updatePlayer() {
  

    // revalidateTag(puuid, 'max');

    [updatedPlayer] = await db.update(players)
    .set({ front_match_id: frontMatchId, lower_match_id: lowerMatchId, pickup_index: index, 
      new_matches_count: newMatchesCount
      })
    .where(eq(players.puuid, puuid)).returning();
    // console.log("BUSTING WITH:", JSON.stringify(puuid))    
    revalidateTag(puuid, {expire:0}) 
    // await getCachedStats(puuid);
    // revalidateTag(puuid, { expire: 0 })
    // revalidateTag(puuid, 'max')
    // console.error(updatedPlayer.pickup_index)
  }
  async function isFinished() {  
    lowerMatchId = frontMatchId;
    index=0;
    await updatePlayer();
    if (pickupIndex===0) return true;
    pickupIndex=0;
    return false;
  }

while (count >index || count===0) {
  // console.error(index)

  let matchlist:Match[] =[];
  try {
  matchlist  = await getMatchlist(puuid, region, index, timeoutStart, matchesToReq);
  } catch (err) {
    await updatePlayer();
    return updatedPlayer;
  }
  if(matchlist.length===0) {
    if(await isFinished()) return updatedPlayer;
    continue;
  }  
  for (const match of matchlist) {
    if(match.metadata.match_id === lowerMatchId) {
      if (await isFinished()) return updatedPlayer;
      break;
    }
    await updateMatch(match);
    // updateTag(puuid);
    newMatchesCount++;
    // await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/cache/clear`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ puuid }),
    // }).catch(err => console.error("Cache purge failed:", err));
    // revalidateTag(puuid, {expire:0})
    // console.error("updateing tag")
    index++;

    if (index ===1) {
      frontMatchId = match.metadata.match_id;
    }

  }
  await updatePlayer()

}
return updatedPlayer;
}

async function updateMatch(match:Match) {
 let red_a_wins =0;
        let red_d_wins =0;
        let blue_a_wins =0;
        let blue_d_wins =0;
        // console.log(`agent name ${match.metadata.map.name}`)  // does this show?

      for (const round of match.rounds) {
        if(round.id<12 || (round.id>23 && round.id%2===0)) {
            if(round.winning_team === "Red") {
            red_a_wins++;
            } else {
            blue_d_wins++;
            }
         }
         else{
            if(round.winning_team === "Red") {
            red_d_wins++;
            } else {
            blue_a_wins++;
            }
         }
            
      }
      // console.error(`tried to add map ${match.metadata.map.name}`)
      // console.error(`adding match from episode ${match.metadata.season.short} to ${EPISODE_TO_ID(match.metadata.season.short)}`)
      const [row] = await db.insert(matches).values({
            match_id: match.metadata.match_id,
            season_id: EPISODE_TO_ID(match.metadata.season.short),
            map_id:MAP_TO_ID[match.metadata.map.name] ,
            red_a_wins,
            red_d_wins,
            blue_a_wins,
            blue_d_wins,
          })
          .onConflictDoNothing().returning({insertedIndex: matches.match_index })  // skip if match already exists
        
      if(!row) {
        return
      }

      for (const player of match.players) {

        // map Henrik fields to your schema
        const result = await db.insert(matchPlayers)
          .values({
            puuid:    player.puuid,
            match_index: row.insertedIndex,
            team_id:  player.team_id==="Red",
            agent_id: AGENT_TO_ID[player.agent.name],
            kills:    player.stats.kills,
            deaths:   player.stats.deaths,
            assists:  player.stats.assists,
          })
          .onConflictDoNothing()  // skip if match+player already exists
          .returning()            // returns the inserted row, or empty if skipped
        if(result.length) {
          const inserted = await db
  .insert(aggregates)
  .values({
    season_id: EPISODE_TO_ID(match.metadata.season.short),
    agent_id: AGENT_TO_ID[player.agent.name],
    map_id: MAP_TO_ID[match.metadata.map.name],
    d_wins: player.team_id==="Red" ? red_d_wins : blue_d_wins,
    a_wins: player.team_id==="Red" ? red_a_wins : blue_a_wins,
    d_played: player.team_id==="Red" ? red_d_wins+blue_a_wins : blue_d_wins+red_a_wins,
    a_played: player.team_id==="Red" ? red_a_wins+blue_d_wins : blue_a_wins+red_d_wins,
  })
  .onConflictDoNothing().returning()  // skip if aggregate already exists
  if(inserted.length===0) {
  
 await db
    .update(aggregates)
    .set({
      d_wins: sql`${aggregates.d_wins} + ${player.team_id==="Red" ? red_d_wins : blue_d_wins}`,
      a_wins: sql`${aggregates.a_wins} + ${player.team_id==="Red" ? red_a_wins : blue_a_wins}`,
      d_played: sql`${aggregates.d_played} + ${player.team_id==="Red" ? red_d_wins+blue_a_wins : blue_d_wins+red_a_wins}`,
      a_played: sql`${aggregates.a_played} + ${player.team_id==="Red" ? red_a_wins+blue_d_wins : blue_a_wins+red_d_wins}`,
    }
  ).where(and(
      eq(aggregates.season_id, EPISODE_TO_ID(match.metadata.season.short)),
      eq(aggregates.agent_id, AGENT_TO_ID[player.agent.name]),
      eq(aggregates.map_id, MAP_TO_ID[match.metadata.map.name]),))
      // revalidateTag('aggregates', {expire:0}) 

        }
        else {
          revalidateTag('aggregates', {expire:0}) 
        }
      }


}
}
