"use client"
import { useState } from 'react'
import { tryUpdatePlayer } from '@/lib/db/playeractions'
import { useRouter } from 'next/navigation'
export function NameTagSearch() {
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router= useRouter()
  async function handleSearch() {
    if (!name || !tag) {
      setError('Enter a name and tag')
      return
    }

    setLoading(true)
    setError('')

    const success = await tryUpdatePlayer(name, tag)
    if (!success) {
      setError('Player not found')
      setLoading(false)
    }
    else {
         router.push(`/player/${success.realName}/${success.realTag}`)
    }

  }

  return (
    <div>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" />
      <input value={tag} onChange={e => setTag(e.target.value)} placeholder="Tag" />
      <button onClick={handleSearch} disabled={loading}>
        {loading ? 'Searching...' : 'Search'}
      </button>
      {error && <p>{error}</p>}
    </div>
  )
}
  