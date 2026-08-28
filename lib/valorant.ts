const BASE_URL = 'https://api.henrikdev.xyz'
const API_KEY = process.env.HENRIK_API_KEY!
interface HenrikResponse<T> {
  status: number
  data: T
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

let requestQueue: Promise<void> = Promise.resolve()

async function henrikFetch<T>(path: string, timeoutStart = new Date()): Promise<HenrikResponse<T>> {
  // Each call gets its own outcome slot. We chain a step onto the shared
  // queue that NEVER rejects (it catches internally and stores the error),
  // so one failing/404 request can never poison every request after it.
  let outcome: { ok: true; value: HenrikResponse<T> } | { ok: false; error: unknown }

  const thisStep = requestQueue.then(async () => {
    try {
      while (true) {
        if (Date.now() - timeoutStart.getTime() >= 4 * 60 * 1000) {
          throw new Error('Jeb: function timeout')
        }

        const res = await fetch(`${BASE_URL}${path}`, {
          headers: { Authorization: API_KEY },
          next: { revalidate: 0 }
        })

        if (res.status === 429) {
          console.log(`Rate limited, waiting `)
          await sleep(3000)
          continue
        }

        if (!res.ok) {
          throw new Error(`Henrik API error: ${res.status} on ${path}`)
        }

        outcome = { ok: true, value: await res.json() }
        return
      }
    } catch (error) {
      outcome = { ok: false, error }
    }
  })

  // requestQueue itself never becomes a rejected promise, so future calls
  // always get to run their own fetch, regardless of past failures.
  requestQueue = thisStep

  await thisStep

  if (!outcome!.ok) throw outcome!.error
  return outcome!.value
}

// ---- exports ----
export interface Account {
  puuid: string
  name: string
  tag: string
  region: string
}
export async function getAccount(name: string, tag: string) {
  try {
    return (await henrikFetch<Account>(`/valorant/v2/account/${name}/${tag}`)).data
  }
  catch (err) {
    console.error(`getAccount error for ${name}#${tag}:`, err)
    return null;
  }
}
export interface Match {
  metadata: {
    match_id: string
    map: { name: string }
    season: { short: string }
  }
  players: {
    puuid: string
    team_id: string
    agent: { name: string }
    stats: {
      kills: number
      deaths: number
      assists: number
    }
  }[]
  teams: {
    team_id: string
    won: boolean
    rounds: { won: number, lost: number } //prolly dont need
  }[]
  rounds: {
    id: number
    winning_team: string
  }[]
}
export async function getMatchlist(puuid: string, region: string, start: number, timeoutStart: Date, size: number = 10) {
  while (true) {
    try {
      const res = await henrikFetch<Match[]>(
        `/valorant/v4/by-puuid/matches/${region}/pc/${puuid}?mode=competitive&size=${size}&start=${start}`, timeoutStart
      )
      return res.data ?? []

    } catch (err: any) {
      if (err.message.includes('404')) {
        return []  // no more matches — return empty array
      }
      // any other error — wait and retry
      console.error(`getMatchlist error: ${err.message}, retrying...`)
      await sleep(3000)
      continue
    }
  }
}