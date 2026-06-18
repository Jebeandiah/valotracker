import { pgTable, text, timestamp , primaryKey, integer} from "drizzle-orm/pg-core"

export const players = pgTable('players', {
  puuid:      text('puuid').primaryKey(),  // internal ID, never changes
  name:       text('name').notNull(),      // display name
  tag:        text('tag').notNull(), 
  region:        text('region').notNull(),
  currentMatch: text('currentMatch'),        // e.g. "NA1"
  lastUpdated: timestamp('last_updated'),    // for your staleness check
})

export const matchPlayers = pgTable('player_matches', {
  puuid: text('puuid'),
  match_id: text('match_id'),
  team_id: text('team_id').notNull(),
  agent: text('agent').notNull(),
  kills: integer('kills').notNull(),
  deaths: integer('deaths').notNull(),
  assists: integer('assists').notNull(),
}
, (table) => [primaryKey({ columns: [table.puuid, table.match_id] })]);

export const matches = pgTable('matches', {
  match_id: text('match_id').primaryKey(),
  red_d_wins: integer('red_d_wins').notNull(),
  blue_d_wins: integer('blue_d_wins').notNull(),
  red_a_wins: integer('red_a_wins').notNull(),
  blue_a_wins: integer('blue_a_wins').notNull(),
})