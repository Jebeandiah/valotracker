import { pgTable, text, serial, boolean, integer, timestamp ,smallint, uuid,primaryKey} from "drizzle-orm/pg-core"

export const players = pgTable('players', {
  puuid:      uuid('puuid').primaryKey(),  // internal ID, never changes
  name:       text('name').notNull(),      // display name
  tag:        text('tag').notNull(), 
  region_id:        smallint('region_id').notNull(),
  front_match_id: uuid('front_match_id'),        // e.g. "NA1"
  lower_match_id: uuid('lower_match_id'),        // e.g. "NA1"
  pickup_index: smallint('pickup_index').notNull(), 
  new_matches_count: smallint('new_matches_count').notNull(),
  is_updating: boolean('is_updating').notNull(),// for tracking which matches have been picked up
  last_updated: timestamp('last_updated').notNull(),    // for your staleness check
})

export const matchPlayers = pgTable('player_matches', {
  puuid: uuid('puuid'),
  match_index: integer('match_index'),
  team_id: boolean('team_id').notNull(),
  agent_id: smallint('agent_id').notNull(),
  kills: smallint('kills').notNull(),
  deaths: smallint('deaths').notNull(),
  assists: smallint('assists').notNull(),
}
, (table) => [primaryKey({ columns: [table.puuid, table.match_index] })]);

export const matches = pgTable('matches', {
  match_id: uuid('match_id').unique(),
  match_index: serial('match_index').primaryKey(),
  season_id: smallint('season_id').notNull(),
  map_id: smallint('map_id').notNull(),
  red_d_wins: smallint('red_d_wins').notNull(),
  blue_d_wins: smallint('blue_d_wins').notNull(),
  red_a_wins: smallint('red_a_wins').notNull(),
  blue_a_wins: smallint('blue_a_wins').notNull(),
})
export const aggregates = pgTable('aggregates', {
  season_id: smallint('season_id').notNull(),
  agent_id: smallint('agent_id').notNull(),
  map_id: smallint('map_id').notNull(),
  d_wins: integer('d_wins').notNull(),
  d_played: integer('d_played').notNull(),
  a_wins: integer('a_wins').notNull(),
  a_played: integer('a_played').notNull(),

}, (table) => [primaryKey({ columns: [table.season_id, table.agent_id, table.map_id] })]);
  