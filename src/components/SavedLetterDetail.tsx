import { useRef, useState } from 'react'
import { ArrowLeft, CalendarDays, Check, CheckCheck, Copy, FileDown, Loader2, Pencil, Trash2, X } from 'lucide-react'
import type { SavedCoverLetter } from '../types'
import { formatCoverLetterDate } from '../utils/coverLetterLibrary'
import { downloadCoverLetterPDF } from '../utils/downloadPdf'
import ErrorBanner from './ErrorBanner'

interface Props {
  letter: SavedCoverLetter
  onBack: () => void
  onDelete: (id: string) => Promise<void>
  onUpdate: (id: string, meta: { company: string; jobTitle: string }) => Promise<void>
}

export default function SavedLetterDetail({ letter, onBack, onDelete, onUpdate }: Props) {
  const [copied, setCopied] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Inline editing
  const [editingField, setEditingField] = useState<'jobTitle' | 'company' | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)
  const editInputRef = useRef<HTMLInputElement>(null)

  function startEdit(field: 'jobTitle' | 'company', current: string) {
    setEditingField(field)
    setEditValue(current)
    setTimeout(() => editInputRef.current?.focus(), 0)
  }

  function cancelEdit() {
    setEditingField(null)
    setEditValue('')
  }

  async function saveEdit() {
    if (!editingField) return
    setSaving(true)
    try {
      const meta = {
        jobTitle: editingField === 'jobTitle' ? editValue.trim() : letter.jobTitle,
        company: editingField === 'company' ? editValue.trim() : letter.company,
      }
      await onUpdate(letter.id, meta)
      setEditingField(null)
      setEditValue('')
    } catch {
      setError('Could not save the change. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(letter.coverLetter)
      setCopied(true)
      setTimeout(() => setCopied(false), 5000)
    } catch {
      setError('Could not access your clipboard. Select the letter and copy it manually.')
    }
  }

  async function handleDownload() {
    try {
      await downloadCoverLetterPDF(letter.coverLetter, {
        jobDescription: letter.jobDescription,
        company: letter.company || undefined,
        jobTitle: letter.jobTitle || undefined,
      })
    } catch {
      setError('Could not generate the PDF. Try copying the letter instead.')
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await onDelete(letter.id)
    } catch {
      setError('Could not delete this letter. Please try again.')
      setDeleting(false)
    }
  }

  const displayJobTitle = letter.jobTitle || letter.title

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-purple-600 hover:text-purple-800 font-medium mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to all letters
      </button>

      <div className="mb-5">
        {/* Job title with inline edit */}
        {editingField === 'jobTitle' ? (
          <div className="flex items-center gap-2 mb-1">
            <input
              ref={editInputRef}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void saveEdit(); if (e.key === 'Escape') cancelEdit() }}
              className="text-2xl sm:text-3xl font-bold text-gray-800 bg-purple-50 border border-purple-300 rounded-lg px-2 py-0.5 w-full focus:outline-none focus:ring-2 focus:ring-purple-200"
              aria-label="Edit job title"
            />
            <button
              type="button"
              onClick={() => void saveEdit()}
              disabled={saving}
              className="shrink-0 p-1.5 rounded-lg bg-purple-500 hover:bg-purple-600 text-white disabled:opacity-50"
              aria-label="Save job title"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="shrink-0 p-1.5 rounded-lg bg-white hover:bg-gray-50 text-gray-500 border border-gray-200"
              aria-label="Cancel edit"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 group mb-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">{displayJobTitle}</h2>
            <button
              type="button"
              onClick={() => startEdit('jobTitle', displayJobTitle)}
              className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-all"
              aria-label="Edit job title"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Company with inline edit */}
        {editingField === 'company' ? (
          <div className="flex items-center gap-2 mb-2">
            <input
              ref={editingField === 'company' ? editInputRef : undefined}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void saveEdit(); if (e.key === 'Escape') cancelEdit() }}
              placeholder="Company name"
              className="text-sm text-gray-500 bg-purple-50 border border-purple-300 rounded-lg px-2 py-0.5 w-full max-w-xs focus:outline-none focus:ring-2 focus:ring-purple-200"
              aria-label="Edit company name"
            />
            <button
              type="button"
              onClick={() => void saveEdit()}
              disabled={saving}
              className="shrink-0 p-1 rounded-lg bg-purple-500 hover:bg-purple-600 text-white disabled:opacity-50"
              aria-label="Save company name"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="shrink-0 p-1 rounded-lg bg-white hover:bg-gray-50 text-gray-500 border border-gray-200"
              aria-label="Cancel edit"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 group mb-2">
            <span className="text-sm text-gray-500">
              {letter.company || <span className="italic text-gray-400">Add company name</span>}
            </span>
            <button
              type="button"
              onClick={() => startEdit('company', letter.company)}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-all"
              aria-label="Edit company name"
            >
              <Pencil className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-1 text-sm text-gray-500">
          <p className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-purple-400" aria-hidden="true" />
            <span>Created: <time dateTime={letter.createdAt}>{formatCoverLetterDate(letter.createdAt)}</time></span>
          </p>
          {letter.updatedAt !== letter.createdAt && (
            <p className="pl-6 text-xs">Last edited: <time dateTime={letter.updatedAt}>{formatCoverLetterDate(letter.updatedAt)}</time></p>
          )}
        </div>
      </div>

      {error && <div className="mb-5"><ErrorBanner message={error} onDismiss={() => setError(null)} /></div>}

      <div className="flex flex-wrap gap-2 mb-5">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          {copied ? <CheckCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Copy letter'}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-2 bg-white hover:bg-purple-50 text-purple-600 text-sm font-medium px-4 py-2.5 rounded-xl border border-purple-200 transition-colors"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          Download PDF
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="flex items-center gap-2 bg-white hover:bg-red-50 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl border border-red-200 transition-colors"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          Delete
        </button>
      </div>

      {confirmDelete && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5">
          <p className="text-sm text-red-800 mb-3">Permanently delete this cover letter? This cannot be undone.</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg"
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} disabled={deleting} className="bg-white text-gray-600 text-sm px-4 py-2 rounded-lg border border-gray-200">Cancel</button>
          </div>
        </div>
      )}

      <article className="bg-white rounded-2xl border border-purple-100 shadow-sm p-5 sm:p-7">
        <div className="whitespace-pre-wrap text-sm sm:text-base text-gray-700 leading-relaxed" style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}>
          {letter.coverLetter}
        </div>
      </article>
    </div>
  )
}
