import { useState, useRef, useEffect } from 'react'
import {
  Copy, CheckCheck, Sparkles, Lightbulb, ChevronDown, ChevronUp,
  RefreshCw, Pencil, Loader2, Check, X, Info, FileDown, FilePlus, Wand2,
} from 'lucide-react'
import LoadingSpinner from './LoadingSpinner'
import ErrorBanner from './ErrorBanner'
import RefinePanel from './RefinePanel'
import { reviseCoverLetter } from '../services/api'
import { downloadCoverLetterPDF } from '../utils/downloadPdf'
import type { SaveStatus } from '../types'

type RevisionState = 'idle' | 'loading' | 'preview'
type RevisionSource = 'suggestion' | 'refinement'

interface Props {
  coverLetter: string
  suggestions: string[]
  isDemo: boolean
  /** True when the user changed their selections or questionnaire after generating */
  isStale: boolean
  /** The last AI-generated version — lifted to App so it survives step navigation */
  aiVersion: string
  /** Draft counter — lifted to App so it survives step navigation */
  draftVersion: number
  onDraftVersionChange: (v: number) => void
  /** Applied suggestion indices — lifted to App so they survive step navigation */
  appliedSuggestions: Set<number>
  onAppliedSuggestionsChange: (s: Set<number>) => void
  onChange: (value: string) => void
  saveStatus: SaveStatus
  storageError: string | null
  onDismissStorageError: () => void
  /** Used by the stale-letter banner to regenerate from scratch */
  onRegenerate: () => Promise<string>
  onBack: () => void
  /** Called when revision preview is entered or exited so App can guard ProgressBar navigation */
  onRevisionProgressChange: (inProgress: boolean) => void
  /** Resets all state and starts the real Get Started workflow from Step 1 */
  onGetStarted: () => void
  /** Used to generate a meaningful PDF filename */
  jobDescription: string
  /** Passed to /revise so the AI can verify accomplishments and tailor to the role */
  resume: string
}

export default function StepCoverLetter({
  coverLetter,
  suggestions,
  isDemo,
  isStale,
  aiVersion,
  draftVersion,
  onDraftVersionChange,
  appliedSuggestions,
  onAppliedSuggestionsChange,
  onChange,
  saveStatus,
  storageError,
  onDismissStorageError,
  onRegenerate,
  onBack,
  onRevisionProgressChange,
  onGetStarted,
  jobDescription,
  resume,
}: Props) {
  const [copied, setCopied] = useState(false)
  const [pdfDownloaded, setPdfDownloaded] = useState(false)
  const [regenLoading, setRegenLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [suggestionsOpen, setSuggestionsOpen] = useState(true)
  const [showNewLetterConfirm, setShowNewLetterConfirm] = useState(false)
  const [refineOpen, setRefineOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Derived: true when the current letter differs from the last AI-generated version
  const isEdited = coverLetter !== aiVersion

  // Revision state machine — shared by both AI suggestions and Refine Letter
  const [revisionState, setRevisionState] = useState<RevisionState>('idle')
  const [revisionSource, setRevisionSource] = useState<RevisionSource | null>(null)
  const [pendingRefinementLabel, setPendingRefinementLabel] = useState('')
  const [applyingIndex, setApplyingIndex] = useState<number | null>(null)
  const [pendingRevision, setPendingRevision] = useState('')
  const [preRevisionSnapshot, setPreRevisionSnapshot] = useState('')
  const [previewTab, setPreviewTab] = useState<'before' | 'after'>('after')
  const [confirmNav, setConfirmNav] = useState(false)

  // Keep App in sync so ProgressBar navigation can be disabled during preview.
  // The cleanup fires on unmount (e.g. logo → home), preventing stale `true` in App.
  useEffect(() => {
    onRevisionProgressChange(revisionState === 'preview')
    return () => onRevisionProgressChange(false)
  }, [revisionState, onRevisionProgressChange])

  function handleBack() {
    if (revisionState === 'preview') {
      setConfirmNav(true)
      return
    }
    onBack()
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(coverLetter)
      setCopied(true)
      setPdfDownloaded(false)
      setTimeout(() => setCopied(false), 5000)
    } catch {
      setError('Could not access your clipboard. Select the letter and copy it manually.')
    }
  }

  async function handleDownloadPDF() {
    try {
      await downloadCoverLetterPDF(coverLetter, { jobDescription })
      setPdfDownloaded(true)
      setCopied(false)
      setTimeout(() => setPdfDownloaded(false), 5000)
    } catch {
      setError('Could not generate the PDF. Try copying the letter instead.')
    }
  }

  function handleStartNewLetter() {
    setShowNewLetterConfirm(true)
  }

  // ── AI Suggestions ──────────────────────────────────────────────────────────

  async function handleApplySuggestion(suggestion: string, index: number) {
    setApplyingIndex(index)
    setRevisionSource('suggestion')
    setRevisionState('loading')
    setPreRevisionSnapshot(coverLetter)
    setError(null)
    setInfoMessage(null)
    setPendingRefinementLabel('')

    try {
      const { revisedLetter } = await reviseCoverLetter({ coverLetter, suggestion, resume, jobDescription })

      if (revisedLetter.trim() === coverLetter.trim()) {
        setInfoMessage(
          "This suggestion didn't result in a change to your current draft. You can try another suggestion or make an edit yourself.",
        )
        setRevisionState('idle')
        setRevisionSource(null)
        setApplyingIndex(null)
        return
      }

      setPendingRevision(revisedLetter)
      setPreviewTab('after')
      setRevisionState('preview')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not apply the suggestion. Please try again.')
      setRevisionState('idle')
      setRevisionSource(null)
      setApplyingIndex(null)
    }
  }

  // ── Refine Letter ───────────────────────────────────────────────────────────

  async function handleRefine(suggestion: string, label: string) {
    setRefineOpen(false)
    setRevisionSource('refinement')
    setRevisionState('loading')
    setPendingRefinementLabel(label)
    setPreRevisionSnapshot(coverLetter)
    setError(null)
    setInfoMessage(null)
    setApplyingIndex(null)

    try {
      const { revisedLetter } = await reviseCoverLetter({ coverLetter, suggestion, resume, jobDescription })

      if (revisedLetter.trim() === coverLetter.trim()) {
        setInfoMessage(
          "This refinement didn't result in a change to your current draft. Try a different direction or make an edit yourself.",
        )
        setRevisionState('idle')
        setRevisionSource(null)
        setPendingRefinementLabel('')
        return
      }

      setPendingRevision(revisedLetter)
      setPreviewTab('after')
      setRevisionState('preview')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not refine the letter. Please try again.')
      setRevisionState('idle')
      setRevisionSource(null)
      setPendingRefinementLabel('')
    }
  }

  // ── Accept / Undo ───────────────────────────────────────────────────────────

  function handleAcceptRevision() {
    onChange(pendingRevision)
    // Only mark a suggestion as applied when the source was actually a suggestion button
    if (revisionSource === 'suggestion' && applyingIndex !== null) {
      onAppliedSuggestionsChange(new Set(appliedSuggestions).add(applyingIndex))
    }
    onDraftVersionChange(draftVersion + 1)
    setRevisionState('idle')
    setRevisionSource(null)
    setApplyingIndex(null)
    setPendingRevision('')
    setPreRevisionSnapshot('')
    setPendingRefinementLabel('')
  }

  function handleUndoRevision() {
    // App state (coverLetter) was never changed during preview — just clear local state
    setRevisionState('idle')
    setRevisionSource(null)
    setApplyingIndex(null)
    setPendingRevision('')
    setPreRevisionSnapshot('')
    setPendingRefinementLabel('')
  }

  // ── Regenerate from scratch (stale-letter fallback only) ────────────────────

  async function handleRegenerateFromScratch() {
    if (revisionState === 'preview') {
      setConfirmNav(true)
      return
    }
    setRegenLoading(true)
    setError(null)
    try {
      await onRegenerate()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setRegenLoading(false)
    }
  }

  const revisionInFlight = revisionState === 'loading'

  return (
    <div className="max-w-2xl mx-auto w-full px-4 pb-12">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Your cover letter</h2>
        <p className="text-gray-500 text-sm">
          Review your draft, refine it with AI, and make any final edits before downloading or
          copying your letter.
        </p>
        {isDemo && (
          <div className="inline-flex items-center gap-1.5 mt-3 bg-amber-50 border border-amber-200 rounded-full px-3 py-1 text-amber-700 text-xs font-medium">
            <Sparkles className="w-3 h-3" />
            Demo mode — sample cover letter
          </div>
        )}
      </div>

      {/* Stale-letter notice */}
      {isStale && !regenLoading && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-5">
          <RefreshCw className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-amber-800 mb-1.5">
              Your selections or answers changed since this letter was generated. Your current
              letter is preserved — use{' '}
              <span className="font-medium">Refine Letter</span> to improve it, or regenerate to
              start fresh with your updated selections.
            </p>
            <button
              type="button"
              onClick={handleRegenerateFromScratch}
              disabled={revisionState !== 'idle'}
              className="text-xs text-amber-700 font-medium underline underline-offset-2 hover:no-underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Regenerate from scratch →
            </button>
          </div>
        </div>
      )}

      {storageError && (
        <div className="mb-5">
          <ErrorBanner message={storageError} onDismiss={onDismissStorageError} />
        </div>
      )}

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {infoMessage && (
        <div className="flex items-start gap-3 bg-purple-50 border border-purple-200 rounded-xl px-4 py-3 mb-5">
          <Info className="w-4 h-4 text-purple-500 mt-0.5 shrink-0" aria-hidden="true" />
          <p className="flex-1 text-sm text-purple-800">{infoMessage}</p>
          <button
            type="button"
            onClick={() => setInfoMessage(null)}
            className="text-purple-400 hover:text-purple-600 transition-colors shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Letter editor */}
      <div className="bg-white rounded-2xl border border-purple-100 shadow-sm mb-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-purple-50 bg-purple-50/50">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-purple-600 uppercase tracking-wide">
              Cover Letter · Draft {draftVersion}
            </span>
            {saveStatus !== 'idle' && (
              <span className={`text-[10px] ${saveStatus === 'error' ? 'text-red-500' : 'text-gray-400'}`} role="status">
                {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : 'Not saved'}
              </span>
            )}
          </div>
          {revisionState === 'preview' ? (
            <div className="flex gap-1" role="tablist" aria-label="Compare drafts">
              {(['before', 'after'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={previewTab === tab}
                  onClick={() => setPreviewTab(tab)}
                  className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors capitalize ${
                    previewTab === tab
                      ? 'bg-purple-100 text-purple-700'
                      : 'text-gray-400 hover:text-purple-600'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          ) : isEdited ? (
            <span className="text-xs text-gray-400 italic">Edited</span>
          ) : (
            <button
              type="button"
              onClick={() => textareaRef.current?.focus()}
              className="flex items-center gap-1.5 text-xs text-purple-500 hover:text-purple-700 font-medium transition-colors py-1.5 px-2.5 -mr-2 rounded-lg hover:bg-purple-100/60"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Edit Letter
            </button>
          )}
        </div>
        <textarea
          ref={textareaRef}
          value={
            revisionState === 'preview'
              ? previewTab === 'after'
                ? pendingRevision
                : preRevisionSnapshot
              : coverLetter
          }
          onChange={(e) => revisionState === 'idle' && onChange(e.target.value)}
          readOnly={revisionState !== 'idle'}
          aria-label="Cover letter editor"
          aria-readonly={revisionState !== 'idle'}
          className={`w-full px-5 py-4 text-sm text-gray-700 leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-purple-200 min-h-[16rem] sm:min-h-[28rem] transition-colors ${
            revisionState !== 'idle' ? 'cursor-default bg-gray-50/40' : 'cursor-text'
          }`}
          style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
        />
      </div>

      {/* Revision preview banner */}
      {revisionState === 'preview' && (
        <div className="mb-5 bg-purple-50 border border-purple-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-purple-500 shrink-0" aria-hidden="true" />
            <p className="text-sm text-purple-800 font-medium truncate">
              {pendingRefinementLabel
                ? `Reviewing: ${pendingRefinementLabel}`
                : 'Review the revision'}
              {' '}— toggle Before / After above to compare.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUndoRevision}
              className="flex items-center gap-1.5 bg-white hover:bg-gray-50 text-gray-600 text-sm font-medium px-3 py-1.5 rounded-lg border border-gray-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleAcceptRevision}
              className="flex items-center gap-1.5 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Save Draft
            </button>
          </div>
        </div>
      )}

      {/* Refinement in-progress indicator */}
      {revisionInFlight && revisionSource === 'refinement' && (
        <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-xl px-4 py-3 mb-5">
          <Loader2 className="w-4 h-4 text-purple-500 animate-spin shrink-0" aria-hidden="true" />
          <p className="text-sm text-purple-700">
            Refining your letter
            {pendingRefinementLabel ? ` — ${pendingRefinementLabel}` : ''}…
          </p>
        </div>
      )}

      {/* AI Suggestions — collapsible */}
      {suggestions.length > 0 && (
        <div className="bg-purple-50 border border-purple-100 rounded-2xl mb-5 overflow-hidden">
          <button
            type="button"
            onClick={() => setSuggestionsOpen((o) => !o)}
            aria-expanded={suggestionsOpen}
            className="w-full flex items-center justify-between px-5 py-3 hover:bg-purple-100/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-purple-500" aria-hidden="true" />
              <span className="text-sm font-semibold text-purple-700">
                AI Suggestions ({suggestions.length})
              </span>
            </div>
            {suggestionsOpen ? (
              <ChevronUp className="w-4 h-4 text-purple-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-purple-400" aria-hidden="true" />
            )}
          </button>
          {suggestionsOpen && (
            <div className="border-t border-purple-100">
              <p className="px-5 pt-3 pb-1 text-xs text-purple-500 italic">
                Want to make your letter even stronger? Here are a few ways I can help.
              </p>
              <ul className="px-5 pb-4 space-y-3">
                {suggestions.map((s, i) => {
                  const isApplied = appliedSuggestions.has(i)
                  const isCurrentlyApplying =
                    applyingIndex === i && revisionState === 'loading'
                  const applyDisabled =
                    revisionState !== 'idle' || regenLoading || isApplied || isDemo

                  return (
                    <li key={i} className="pt-3">
                      <button
                        type="button"
                        onClick={() => !applyDisabled && handleApplySuggestion(s, i)}
                        disabled={applyDisabled}
                        className={`w-full flex items-start gap-2 text-sm text-left rounded-xl border px-3 py-2.5 transition-colors ${
                          isCurrentlyApplying
                            ? 'bg-purple-50 border-purple-200 text-purple-600 cursor-wait'
                            : isApplied
                              ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-default'
                              : applyDisabled
                                ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
                                : 'bg-white hover:bg-purple-50 border-purple-200 text-purple-800 hover:border-purple-300'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0 text-purple-400 font-bold">
                          {i + 1}.
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="leading-relaxed block">{s}</span>
                          <span className="mt-1.5 text-xs font-medium inline-flex items-center gap-1.5">
                            {isCurrentlyApplying ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                                Creating draft…
                              </>
                            ) : isApplied ? (
                              <>
                                <Check className="w-3 h-3" aria-hidden="true" />
                                Draft created
                              </>
                            ) : isDemo ? (
                              'Available outside demo mode'
                            ) : (
                              'Try this improvement'
                            )}
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Demo nudge toward real workflow */}
      {isDemo && suggestions.length > 0 && (
        <p className="text-xs text-center text-purple-400 mb-5 leading-relaxed">
          <Sparkles className="inline w-3 h-3 mr-0.5 -mt-px" aria-hidden="true" />
          Want to apply AI suggestions to your own cover letter?{' '}
          <button
            type="button"
            onClick={onGetStarted}
            className="font-semibold text-purple-500 hover:text-purple-700 underline underline-offset-2 transition-colors"
          >
            Get Started
          </button>
          {' '}to personalize your experience.
        </p>
      )}

      {/* Navigation guard — shown when user tries to leave during revision preview */}
      {confirmNav && (
        <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm text-amber-800 mb-3">
            You have an unsaved AI revision. What would you like to do?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { handleAcceptRevision(); onBack() }}
              className="flex items-center gap-1.5 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Save &amp; Leave
            </button>
            <button
              type="button"
              onClick={() => { handleUndoRevision(); onBack() }}
              className="bg-white hover:bg-amber-50 text-amber-700 text-sm font-medium px-4 py-2 rounded-lg border border-amber-200 transition-colors"
            >
              Discard &amp; Leave
            </button>
            <button
              type="button"
              onClick={() => setConfirmNav(false)}
              className="bg-white hover:bg-gray-50 text-gray-600 text-sm font-medium px-4 py-2 rounded-lg border border-gray-200 transition-colors"
            >
              Keep Reviewing
            </button>
          </div>
        </div>
      )}

      {/* Refine Letter panel */}
      {refineOpen && (
        <RefinePanel
          isDemo={isDemo}
          isLoading={revisionInFlight}
          onRefine={handleRefine}
          onCancel={() => setRefineOpen(false)}
          onGetStarted={onGetStarted}
        />
      )}

      {regenLoading ? (
        <LoadingSpinner message="Regenerating your cover letter…" />
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="bg-white hover:bg-gray-50 text-gray-600 font-medium py-3 px-5 rounded-xl border border-gray-200 transition-colors text-sm"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => {
                setRefineOpen((o) => !o)
                setError(null)
              }}
              disabled={revisionState !== 'idle'}
              aria-expanded={refineOpen}
              aria-controls="refine-panel"
              title={
                revisionState === 'preview'
                  ? 'Accept or discard the current revision before refining'
                  : undefined
              }
              className="flex items-center gap-2 bg-white hover:bg-purple-50 disabled:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed text-purple-600 font-medium py-3 px-5 rounded-xl border border-purple-200 transition-colors text-sm"
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              Refine Letter
            </button>
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={revisionState !== 'idle'}
              title={
                revisionState === 'preview'
                  ? 'Accept or discard the revision before downloading'
                  : undefined
              }
              className="flex items-center gap-2 bg-white hover:bg-purple-50 disabled:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed text-purple-600 font-medium py-3 px-5 rounded-xl border border-purple-200 transition-colors text-sm"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg hover:-translate-y-0.5 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <CheckCheck className="w-4 h-4" aria-hidden="true" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  Copy to Clipboard
                </>
              )}
            </button>
          </div>

          {/* Export confirmation messages */}
          {copied && (
            <p className="text-center text-sm text-green-600 font-medium mt-3">
              Your cover letter has been copied! You can now paste it into your preferred document
              editor or job application.
            </p>
          )}
          {pdfDownloaded && (
            <p className="text-center text-sm text-green-600 font-medium mt-3">
              Your cover letter PDF is ready!
            </p>
          )}

          {/* Next steps */}
          <div className="mt-6 bg-purple-50 border border-purple-100 rounded-2xl px-5 py-4">
            <h3 className="text-sm font-semibold text-purple-700 mb-1">
              Ready for your next step?
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              Download your letter, copy it into your application, or create another cover letter
              for a different opportunity.
            </p>
            <button
              type="button"
              onClick={handleStartNewLetter}
              className="inline-flex items-center gap-1.5 text-sm text-purple-600 hover:text-purple-800 font-medium transition-colors"
            >
              <FilePlus className="w-4 h-4" aria-hidden="true" />
              Start another cover letter
            </button>
          </div>

          {/* Confirmation before discarding current work */}
          {showNewLetterConfirm && (
            <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-sm text-amber-800 mb-3">
                {revisionState === 'preview'
                  ? 'You have an unsaved AI revision. Starting over will discard both the revision and your current letter.'
                  : saveStatus === 'saved'
                      ? 'Your current letter is saved in My letters. Starting over will clear this editing session.'
                      : "Starting a new letter will clear your current work. Make sure you've downloaded or copied it first."}
              </p>
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => { setShowNewLetterConfirm(false); onGetStarted() }}
                  className="bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  Yes, start over
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewLetterConfirm(false)}
                  className="bg-white hover:bg-gray-50 text-gray-600 text-sm font-medium px-4 py-2 rounded-lg border border-gray-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
