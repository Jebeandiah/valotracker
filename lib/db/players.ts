"use server";
import { after } from 'next/server'

import { db } from "@/lib/db/drizzle";
import { eq, and, sql, ilike } from 'drizzle-orm'
import { players, matchPlayers,matches } from "@/lib/db/schema";
import { Account, getAccount, getMatchlist, Match } from "../valorant";
import { AGENT_TO_ID, ID_TO_REGION, MAP_TO_ID, REGION_TO_ID , EPISODE_TO_ID} from "../valorantmappings";

export async function getPlayer(name: string, tag: string) {
  const [player] = await db
    .select()
    .from(players)
    .where(and(ilike(players.name, name), ilike(players.tag, tag)))
    .limit(1)

  return player ?? null  // returns player if found, null if not
}


export async function tryUpdatePlayer(name: string, tag: string) {
  // console.error("what")
  const p = await db.select().from(players).where(and(ilike(players.name, name),ilike(players.tag, tag))).limit(1);
  let realName =''
  let realTag =''
  let timeoutStart = new Date()
  console.error(p)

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
    console.error("tried to start updating real player 1")

    if(!player) {
      return {realName, realTag,};
    }
    console.error("tried to start updating real player")
    after(async () => {
      await updateExistingPlayerMatches(player, timeoutStart)

  })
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
after(async () => {
  await updateExistingPlayerMatches(player, timeoutStart)
 } )
      return {realName, realTag,};
  }

async function updateExistingPlayerMatches(player: any, timeoutStart:Date) {
  

  await updatePlayerMatches(
    player.puuid,
    ID_TO_REGION[player.region_id],
    player.front_match_id,
    player.lower_match_id,
    player.pickup_index,
    timeoutStart// ✅ picks up where first call left off
  )
  console.error(player.pickup_index)
  await db.update(players)
    .set({ is_updating: false })
    .where(eq(players.puuid, player.puuid))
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
            update_count: 0,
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
  async function updatePlayer() {

    [updatedPlayer] = await db.update(players)
    .set({ front_match_id: frontMatchId, lower_match_id: lowerMatchId, pickup_index: index, update_count: sql`${players.update_count} + 1`})
    .where(eq(players.puuid, puuid)).returning();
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
  console.error(index)

  let matchlist:Match[] =[];
  try {
  matchlist  = await getMatchlist(puuid, region, index, timeoutStart, matchesToReq);
  } catch (err) {
    updatePlayer();
    return updatedPlayer;
  }
  if(matchlist.length===0) {
    if(await isFinished()) return updatePlayer;
    continue;
  }  
  for (const match of matchlist) {
    if(match.metadata.match_id === lowerMatchId) {
      if (await isFinished()) return updatePlayer;
      break;
    }
    await updateMatch(match);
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
      await db.insert(matches).values({
            match_id: match.metadata.match_id,
            season_id: EPISODE_TO_ID(match.metadata.season.short),
            map_id:MAP_TO_ID[match.metadata.map.name] ,
            red_a_wins,
            red_d_wins,
            blue_a_wins,
            blue_d_wins,
          })
          .onConflictDoNothing()  // skip if match already exists
          
      for (const player of match.players) {

        // map Henrik fields to your schema
        const result = await db.insert(matchPlayers)
          .values({
            puuid:    player.puuid,
            match_id: match.metadata.match_id,
            team_id:  player.team_id==="Red",
            agent_id: AGENT_TO_ID[player.agent.name],
            kills:    player.stats.kills,
            deaths:   player.stats.deaths,
            assists:  player.stats.assists,
          })
          .onConflictDoNothing()  // skip if match+player already exists
          .returning()            // returns the inserted row, or empty if skipped

        }

}
