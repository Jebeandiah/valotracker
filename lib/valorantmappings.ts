// lib/agents.ts
// lib/agents.ts
export function EPISODE_TO_ID(short: string) {
  const nums = short.match(/\d+/g)?.map(Number) ?? [];
  return ((nums[0]-1)*6+(nums[1]-1))
}
export function ID_TO_SEASON(id: number) {
  const season = Math.floor(id/6)+16;
  const act = id%6+1
  return `V${season}:A${act}`
}
// export function ID_TO_EPISODE(id: number) {

// }

export const MAP_TO_ID: Record<string, number> = {
  'Ascent':     1,
  'Bind':    2,
  'Breeze': 3,
  'Abyss':   4,
  'Fracture':     5,
  'Pearl':    6,
  'Lotus':  7,
  'Corrode': 8,
  'Icebox':   9,
  'Sunset':     10,
  'Split':    11,
  'Haven': 12,
  'Summit':13
}

// reverse map — generated automatically so you don't maintain two lists
export const ID_TO_MAP: Record<number, string> = Object.fromEntries(
  Object.entries(MAP_TO_ID).map(([name, id]) => [id, name])
)
export const REGION_TO_ID: Record<string, number> = {
  'na':    1,
  'eu':    2,
  'ap':    3,
  'kr':    4,
  'latam': 5,
  'br':    6,
}

// reverse map — generated automatically so you don't maintain two lists
export const ID_TO_REGION: Record<number, string> = Object.fromEntries(
  Object.entries(REGION_TO_ID).map(([name, id]) => [id, name])
)
export const AGENT_TO_ID: Record<string, number> = {
  'Astra':     1,
  'Breach':    2,
  'Brimstone': 3,
  'Chamber':   4,
  'Clove':     5,
  'Cypher':    6,
  'Deadlock':  7,
  'Fade':      8,
  'Gekko':     9,
  'Harbor':    10,
  'Iso':       11,
  'Jett':      12,
  'KAY/O':     13,
  'Killjoy':   14,
  'Neon':      15,
  'Omen':      16,
  'Phoenix':   17,
  'Raze':      18,
  'Reyna':     19,
  'Sage':      20,
  'Skye':      21,
  'Sova':      22,
  'Tejo':      23,
  'Viper':     24,
  'Vyse':      25,
  'Yoru':      26,
  'Miks':      27,
  'Waylay':     28,
  'Veto':       29,
  'Hush':     30
}

// reverse map — generated automatically so you don't maintain two lists
export const ID_TO_AGENT: Record<number, string> = Object.fromEntries(
  Object.entries(AGENT_TO_ID).map(([name, id]) => [id, name])
)
