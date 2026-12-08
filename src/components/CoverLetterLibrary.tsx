import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CalendarDays, FilePlus, FileText, Loader2, Search } from 'lucide-react'
import type { SavedCoverLetter } from '../types'
import { coverLetterDatabase } from '../services/coverLetterDatabase'
import { formatCoverLetterDate, searchCoverLetters } from '../utils/coverLetterLibrary'
import ErrorBanner from './ErrorBanner'
import SavedLetterDetail from './SavedLetterDetail'

interface Props {
  onBack: () => void
  onGetStarted: () => void
}

export default function CoverLetterLibrary({ onBack, onGetStarted }: Props) {
  const [letters, setLetters] = useState<SavedCoverLetter[]>([])
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    coverLetterDatabase.getAll()
      .then((records) => {
        if (!cancelled) setLetters(records)
      })
      .catch(() => {
        if (!cancelled) setError('Could not open your saved letters. Make sure browser storage is available, then try again.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  const filteredLetters = useMemo(() => searchCoverLetters(letters, query), [letters, query])
  const selectedLetter = letters.find((letter) => letter.id === selectedId)

  async function handleDelete(id: string) {
    await coverLetterDatabase.delete(id)
    setLetters((current) => current.filter((letter) => letter.id !== id))
    setSelectedId(null)
  }

  async function handleUpdate(id: string, meta: { company: string; jobTitle: string }) {
    await coverLetterDatabase.updateMeta(id, meta)
    setLetters((current) =>
      current.map((letter) => (letter.id === id ? { ...letter, ...meta } : letter)),
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <header className="border-b border-purple-100 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="flex items-center gap-2 text-purple-600 hover:text-purple-800">
            <div className="w-7 h-7 bg-purple-500 rounded-md flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-sm">CoverCraft</span>
          </button>
          <button type="button" onClick={onGetStarted} className="flex items-center gap-1.5 text-sm font-medium text-purple-600 hover:text-purple-800">
            <FilePlus className="w-4 h-4" aria-hidden="true" />
            New letter
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {selectedLetter ? (
          <SavedLetterDetail letter={selectedLetter} onBack={() => setSelectedId(null)} onDelete={handleDelete} onUpdate={handleUpdate} />
        ) : (
          <>
            <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to home
            </button>
            <div className="mb-7">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">My letters</h1>
              <p className="text-sm text-gray-500">Your generated cover letters, stored privately in this browser.</p>
            </div>

            {error && <div className="mb-5"><ErrorBanner message={error} onDismiss={() => setError(null)} /></div>}

            {loading ? (
              <div className="flex items-center justify-center gap-3 py-20 text-purple-600" role="status">
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                Loading your letters…
              </div>
            ) : (
              letters.length === 0 ? (
                <div className="text-center bg-white border border-purple-100 rounded-2xl px-6 py-14 shadow-sm">
                  <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-6 h-6 text-purple-500" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-800 mb-2">No saved letters yet</h2>
                  <p className="text-sm text-gray-500 mb-6">Letters you generate will appear here automatically.</p>
                  <button type="button" onClick={onGetStarted} className="bg-purple-500 hover:bg-purple-600 text-white text-sm font-semibold px-5 py-3 rounded-xl">Create your first letter</button>
                </div>
              ) : (
                <>
                  <div className="relative mb-5">
                    <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search by job, company, date, or letter text…"
                      aria-label="Search saved cover letters"
                      className="w-full bg-white border border-purple-100 focus:border-purple-300 focus:ring-2 focus:ring-purple-100 rounded-xl pl-11 pr-4 py-3 text-sm outline-none"
                    />
                  </div>
                  <p className="text-xs text-gray-400 mb-3" role="status">
                    {filteredLetters.length} {filteredLetters.length === 1 ? 'letter' : 'letters'}{query && ` matching “${query}”`}
                  </p>
                  {filteredLetters.length === 0 ? (
                    <div className="text-center py-12 text-sm text-gray-500">No letters match your search.</div>
                  ) : (
                    <div className="space-y-3">
                      {filteredLetters.map((letter) => (
                        <button
                          type="button"
                          key={letter.id}
                          onClick={() => setSelectedId(letter.id)}
                          className="w-full text-left bg-white hover:bg-purple-50/40 border border-purple-100 hover:border-purple-300 rounded-2xl p-5 shadow-sm transition-colors"
                        >
                          <h2 className="font-semibold text-gray-800 mb-0.5">{letter.jobTitle || letter.title}</h2>
                          {letter.company && (
                            <p className="text-sm text-gray-500 mb-1.5">{letter.company}</p>
                          )}
                          <p className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                            <CalendarDays className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
                            Created: <time dateTime={letter.createdAt}>{formatCoverLetterDate(letter.createdAt)}</time>
                          </p>
                          <p className="text-sm text-gray-500 leading-relaxed line-clamp-2">{letter.coverLetter.replace(/\s+/g, ' ').slice(0, 240)}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )
            )}
          </>
        )}
      </main>
    </div>
  )
}
