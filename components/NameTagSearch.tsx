"use client"

import { useState } from 'react'
import { tryUpdatePlayer } from '@/lib/db/playeractions'
import { useRouter } from 'next/navigation'

export function NameTagSearch() {
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSearch() {
    if (!name || !tag) {
      setError('Please enter both a name and tag')
      return
    }

    setLoading(true)
    setError('')

    try {
      const success = await tryUpdatePlayer(name, tag)
      if (!success) {
        setError('Player not found')
        setLoading(false)
      } else {
        router.push(`/player/${success.realName}/${success.realTag}`)
      }
    } catch (err) {
      console.error(err)
      setError('An unexpected error occurred')
      setLoading(false)
    }
  }

  // Allow triggering search when pressing the "Enter" key inside either input
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="w-full max-w-md mx-auto p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-lg shadow-xl font-mono">
      <div className="flex flex-col sm:flex-row items-stretch gap-2">
        {/* Name Input */}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Name"
          className="flex-1 px-4 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-sm font-medium transition-colors"
        />

        {/* Separator block */}
        <div className="hidden sm:flex items-center text-zinc-600 font-bold text-lg px-1 select-none">
          #
        </div>

        {/* Tag Input */}
        <input
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tag"
          maxLength={5}
          className="w-full sm:w-24 px-4 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-sm font-medium transition-colors"
        />

        {/* Action Button */}
        <button
          onClick={handleSearch}
          disabled={loading}
          className="px-5 py-2 bg-zinc-100 hover:bg-zinc-200 disabled:bg-zinc-800 text-zinc-950 disabled:text-zinc-600 rounded text-sm font-bold tracking-wide transition-all active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {/* Error Message Box */}
      {error && (
        <p className="mt-3 text-red-400 text-xs font-semibold bg-red-950/30 border border-red-900/50 rounded px-3 py-2 animate-fadeIn">
          ⚠ {error}
        </p>
      )}
    </div>
  )
}