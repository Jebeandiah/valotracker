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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault() // Prevent page refresh
    
    // Grab the exact current DOM values directly from the form
    const formData = new FormData(e.currentTarget)
    const currentName = (formData.get('name') as string)?.trim() || name.trim()
    const currentTag = (formData.get('tag') as string)?.trim() || tag.trim()

    if (!currentName || !currentTag) {
      setError('Please enter both a name and tag')
      return
    }

    setLoading(true)
    setError('')

    try {
      const success = await tryUpdatePlayer(currentName, currentTag)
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

  return (
    <form 
      onSubmit={handleSubmit} 
      className="w-full max-w-md mx-auto p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-lg shadow-xl font-mono"
    >
      <div className="grid grid-cols-[1fr_auto_65px_auto] sm:flex sm:flex-row items-stretch gap-1.5 sm:gap-2">
        
        {/* Name Input */}
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="w-full px-2.5 sm:px-4 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-xs sm:text-sm font-medium transition-colors"
        />

        {/* Separator block */}
        <div className="flex items-center text-zinc-600 font-bold text-base sm:text-lg px-1 select-none">
          #
        </div>

        {/* Tag Input */}
        <input
          name="tag"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder="Tag"
          maxLength={5}
          className="w-full sm:w-20 px-2 sm:px-3 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-xs sm:text-sm font-medium transition-colors text-center sm:text-left"
        />

        {/* Action Button */}
        <button
          type="submit"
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
    </form>
  )
}