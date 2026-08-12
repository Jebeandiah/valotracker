"use client"

import { useLayoutEffect, useRef, useState } from 'react'
import { tryUpdatePlayer } from '@/lib/db/playeractions'
import { useRouter } from 'next/navigation'

export function NameTagSearch() {
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const tagInputRef = useRef<HTMLInputElement>(null)

  useLayoutEffect(() => {
    return () => {
      setLoading(false);
    }
  }, [])

  function handleNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault() // Don't submit the form yet — move to tag field instead
      tagInputRef.current?.focus()
    }
  }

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
    <div className="w-full max-w-md mx-auto border border-zinc-800/60 rounded-lg bg-zinc-950 overflow-hidden shadow-sm font-mono">
      <div className="border-b border-zinc-800 px-4 sm:px-5 pt-3 sm:pt-4 pb-3 sm:pb-4 bg-black/40">
        <h2 className="text-zinc-50 text-base sm:text-lg font-semibold tracking-tight">
          Find Your Stats
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="px-4 sm:px-5 py-3 sm:py-4">
        <div className="grid grid-cols-[1fr_auto_65px_auto] sm:flex sm:flex-row items-stretch gap-1.5 sm:gap-2">

          {/* Name column: label + input share the same wrapper so they always line up */}
          <div className="flex flex-col gap-1 min-w-0 sm:flex-1">
            <label
              htmlFor="name-input"
              className="text-zinc-500 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold"
            >
              Name
            </label>
            <input
              id="name-input"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleNameKeyDown}
              placeholder="Name"
              autoComplete="on"
              className="w-full px-2.5 sm:px-4 py-2 bg-zinc-800 border border-zinc-700 rounded text-zinc-50 placeholder-zinc-400 focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 text-xs sm:text-sm font-medium transition-colors"
            />
          </div>

          {/* Separator column: invisible spacer keeps the "#" level with the labels above */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] sm:text-[10px] opacity-0 select-none" aria-hidden="true">#</span>
            <div className="flex-1 flex items-center justify-center text-zinc-600 font-bold text-base sm:text-lg px-1 select-none" aria-hidden="true">
              #
            </div>
          </div>

          {/* Tag column: label + input share the same wrapper so they always line up */}
          <div className="flex flex-col gap-1 sm:w-20">
            <label
              htmlFor="tag-input"
              className="text-zinc-500 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-center sm:text-left"
            >
              Tag
            </label>
            <input
              id="tag-input"
              ref={tagInputRef}
              name="tag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Tag"
              maxLength={5}
              autoComplete="on"
              className="w-full px-2 sm:px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-zinc-50 placeholder-zinc-400 focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 text-xs sm:text-sm font-medium transition-colors text-center sm:text-left"
            />
          </div>

          {/* Button column: invisible spacer keeps the button level with the labels above */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] sm:text-[10px] opacity-0 select-none" aria-hidden="true">Search</span>
            <button
              type="submit"
              disabled={loading}
              className="px-3 sm:px-5 py-2 bg-red-500 hover:bg-red-400 disabled:bg-zinc-800 text-zinc-50 disabled:text-zinc-600 rounded text-xs sm:text-sm font-bold tracking-wide transition-all active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
            >
              {loading ? '...' : 'Search'}
            </button>
          </div>
        </div>

        {/* Error Message Box */}
        {error && (
          <p className="mt-3 text-red-400 text-xs font-semibold bg-red-950/30 border border-red-900/50 rounded px-3 py-2 animate-fadeIn">
            ⚠ {error}
          </p>
        )}
      </form>
    </div>
  )
}
