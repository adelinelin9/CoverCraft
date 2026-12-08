import { useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import {
  REFINEMENT_OPTIONS,
  TONE_LABELS,
  TONE_DESCRIPTIONS,
  buildRefinementSuggestion,
  buildRefinementLabel,
} from '../utils/refinementSuggestions'
import type { RefinementOption, ToneOption } from '../utils/refinementSuggestions'

interface Props {
  isDemo: boolean
  /** True while the /revise request is in-flight */
  isLoading: boolean
  onRefine: (suggestion: string, label: string) => void
  onCancel: () => void
  /** Allows nudging demo users toward the live workflow */
  onGetStarted: () => void
}

export default function RefinePanel({
  isDemo,
  isLoading,
  onRefine,
  onCancel,
  onGetStarted,
}: Props) {
  const [selected, setSelected] = useState<RefinementOption | null>(null)
  const [tone, setTone] = useState<ToneOption | null>(null)
  const [custom, setCustom] = useState('')

  const canSubmit =
    !isLoading &&
    !isDemo &&
    selected !== null &&
    (selected !== 'tone' || tone !== null) &&
    (selected !== 'custom' || custom.trim().length > 0)

  function handleSubmit() {
    if (!canSubmit || !selected) return
    const suggestion = buildRefinementSuggestion(selected, tone ?? undefined, custom)
    const label = buildRefinementLabel(selected, tone ?? undefined)
    onRefine(suggestion, label)
  }

  function handleSelectOption(id: RefinementOption) {
    setSelected(id)
    if (id !== 'tone') setTone(null)
  }

  return (
    <div
      role="region"
      aria-label="Refine letter panel"
      className="bg-purple-50 border border-purple-200 rounded-2xl p-5 mb-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Sparkles className="w-4 h-4 text-purple-500 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-purple-800">
              Let's refine your cover letter
            </h3>
          </div>
          <p className="text-xs text-purple-600 ml-6">
            I can help you refine your draft one step at a time. Choose one improvement below to
            get started.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-purple-400 hover:text-purple-600 transition-colors shrink-0 ml-3 p-0.5 rounded"
          aria-label="Close refinement panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Option list */}
      <div className="space-y-2 mb-4" role="radiogroup" aria-label="Refinement direction">
        {REFINEMENT_OPTIONS.map((opt) => {
          const isSelected = selected === opt.id
          return (
            <div key={opt.id}>
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectOption(opt.id)}
                className={`w-full text-left rounded-xl border px-4 py-3 transition-all duration-150 ${
                  isSelected
                    ? 'border-purple-400 bg-white shadow-sm'
                    : 'border-purple-100 bg-white/60 hover:border-purple-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {/* Radio indicator */}
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-colors ${
                      isSelected
                        ? 'border-purple-500 bg-purple-500'
                        : 'border-purple-200 bg-white'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-sm font-medium ${
                      isSelected ? 'text-purple-800' : 'text-gray-700'
                    }`}
                  >
                    {opt.title}
                  </span>
                </div>
                {!isSelected && (
                  <p className="text-xs text-gray-500 mt-1 ml-6">{opt.desc}</p>
                )}
              </button>

              {/* Tone sub-options */}
              {isSelected && opt.id === 'tone' && (
                <div
                  className="mt-2 ml-6 flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="Tone selection"
                >
                  {(['professional', 'confident', 'conversational'] as ToneOption[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={tone === t}
                      onClick={() => setTone(t)}
                      className={`flex items-baseline gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        tone === t
                          ? 'bg-purple-500 text-white border-purple-500'
                          : 'bg-white text-purple-700 border-purple-200 hover:border-purple-400'
                      }`}
                    >
                      <span className="font-semibold">{TONE_LABELS[t]}</span>
                      <span
                        className={`font-normal ${
                          tone === t ? 'text-purple-200' : 'text-gray-400'
                        }`}
                      >
                        — {TONE_DESCRIPTIONS[t]}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Custom instructions textarea */}
              {isSelected && opt.id === 'custom' && (
                <div className="mt-2 ml-6">
                  <textarea
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    placeholder="Describe what you'd like to change — e.g. 'Make the opening paragraph more specific to the company.'"
                    rows={3}
                    maxLength={500}
                    aria-label="Custom refinement instructions"
                    className="w-full text-sm text-gray-700 border border-purple-200 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-purple-200 bg-white placeholder:text-gray-400"
                  />
                  <p className="text-xs text-gray-400 mt-1 text-right">{custom.length} / 500</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Demo notice */}
      {isDemo && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 mb-4 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-xs text-amber-800 leading-relaxed">
            Letter refinement requires the live AI workflow.{' '}
            <button
              type="button"
              onClick={onGetStarted}
              className="font-semibold underline underline-offset-2 hover:no-underline transition-colors"
            >
              Get Started
            </button>{' '}
            to try it with your own resume.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 flex-wrap items-center">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          aria-disabled={!canSubmit}
          className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-200 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm hover:shadow disabled:shadow-none"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Generate Refined Draft
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="bg-white hover:bg-gray-50 text-gray-600 text-sm font-medium px-4 py-2.5 rounded-xl border border-gray-200 transition-colors"
        >
          Cancel
        </button>
        <p className="text-xs text-gray-400 ml-1">
          You can refine your letter again after reviewing your changes.
        </p>
      </div>
    </div>
  )
}
