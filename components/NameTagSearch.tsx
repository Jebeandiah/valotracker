"use client"

import { useLayoutEffect, useState } from 'react'
import { tryUpdatePlayer } from '@/lib/db/playeractions'
import { useRouter } from 'next/navigation'

export function NameTagSearch() {
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
   useLayoutEffect(() => {
    return () => {
      setLoading(false);
    }
  }, [])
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="w-full max-w-md mx-auto p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-lg shadow-xl font-mono">
      {/* Unified Responsive Layout Container: 
        - Mobile: Uses an explicit grid to lock everything cleanly on one line.
        - Desktop (sm+): Adjusts into a flexible flex row layout.
      */}
      <div className="grid grid-cols-[1fr_auto_65px_auto] sm:flex sm:flex-row items-stretch gap-1.5 sm:gap-2">
        
        {/* Name Input */}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Name"
          className="w-full px-2.5 sm:px-4 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-xs sm:text-sm font-medium transition-colors"
        />

        {/* Separator block (# symbol) - padded uniformly across viewports */}
        <div className="flex items-center text-zinc-600 font-bold text-base sm:text-lg px-1 select-none">
          #
        </div>

        {/* Tag Input */}
        <input
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tag"
          maxLength={5}
          className="w-full sm:w-20 px-2 sm:px-3 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-xs sm:text-sm font-medium transition-colors text-center sm:text-left"
        />

        {/* Action Button - Always locked inside the row */}
        <button
          onClick={handleSearch}
          disabled={loading}
          className="px-3 sm:px-5 py-2 bg-zinc-100 hover:bg-zinc-200 disabled:bg-zinc-800 text-zinc-950 disabled:text-zinc-600 rounded text-xs sm:text-sm font-bold tracking-wide transition-all active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
        >
          {loading ? '...' : 'Search'}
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