const BASE_URL = 'https://api.henrikdev.xyz'
const API_KEY = process.env.HENRIK_API_KEY!
interface HenrikResponse<T> {
  status: number
  data: T
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

let requestQueue = Promise.resolve()

async function henrikFetch<T>(path: string): Promise<HenrikResponse<T>> {
  // chain onto the existing queue — waits for previous request to finish
  const result = await (requestQueue = requestQueue.then(async () => {
    while (true) {
// inside henrikFetch:
      const res = await fetch(`${BASE_URL}${path}`, {
        headers: { Authorization: API_KEY },
        next: { revalidate: 0 }
      })

      if (res.status === 429) {
        
        console.log(`Rate limited, waiting `)
        await sleep(2000)
        continue
      }

      if (!res.ok) {
        throw new Error(`Henrik API error: ${res.status} on ${path}`)
      }

      return res.json()
    }
  }))

  return result
}

// ---- exports ----
interface Account {
  puuid: string
  name: string
  tag: string
  region: string
}
export async function getAccount(name: string, tag: string) {
  return henrikFetch<Account>(`/valorant/v2/account/${name}/${tag}`)
}
interface Match {
  metadata: {
    match_id: string
    map: { name: string }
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
export async function getMatchlist(puuid: string, region: string, start: number) {
  return henrikFetch<Match[]>(`/valorant/v4/by-puuid/matches/${region}/pc/${puuid}?mode=competitive&size=10&start=${start}`)
}