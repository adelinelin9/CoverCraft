import { useRef, useState } from 'react'
import { FileText, FolderOpen } from 'lucide-react'
import HomePage from './components/HomePage'
import ProgressBar from './components/ProgressBar'
import StepDetails from './components/StepDetails'
import StepRecommendations from './components/StepRecommendations'
import StepQuestionnaire from './components/StepQuestionnaire'
import StepCoverLetter from './components/StepCoverLetter'
import DemoSelect from './components/DemoSelect'
import CoverLetterLibrary from './components/CoverLetterLibrary'
import type { ExperienceRecommendation, GenerateResult, QuestionnaireAnswers, SaveStatus } from './types'
import { analyzeExperience, generateCoverLetter } from './services/api'
import { coverLetterDatabase } from './services/coverLetterDatabase'
import { buildLetterTitle, extractNaming } from './utils/coverLetterNaming'
import { DEMO_SCENARIOS } from './demo'

type NumericStep = 1 | 2 | 3 | 4
type Step = 'home' | 'demo-select' | 'library' | NumericStep

export default function App() {
  const [step, setStep] = useState<Step>('home')
  const [maxStep, setMaxStep] = useState<NumericStep>(1)

  const [resume, setResume] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [recommendations, setRecommendations] = useState<ExperienceRecommendation[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireAnswers>({
    interest: '',
    strengths: '',
    accomplishmentImpact: '',
    additionalInfo: '',
  })
  const [coverLetter, setCoverLetter] = useState('')
  const [activeLetterId, setActiveLetterId] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [storageError, setStorageError] = useState<string | null>(null)
  const saveOperation = useRef(0)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [isDemo, setIsDemo] = useState(false)
  const [demoScenarioId, setDemoScenarioId] = useState<string | null>(null)

  // Lifted out of StepCoverLetter so they survive step navigation
  const [aiVersion, setAiVersion] = useState('')
  const [draftVersion, setDraftVersion] = useState(1)
  const [appliedSuggestions, setAppliedSuggestions] = useState<Set<number>>(new Set())
  const [revisionInProgress, setRevisionInProgress] = useState(false)

  // True when inputs have changed after the cover letter was last generated.
  // Clears only on a fresh generate or regenerate — the letter is never changed silently.
  const [letterIsStale, setLetterIsStale] = useState(false)

  function goToStep(s: NumericStep) {
    setStep(s)
    if (s > maxStep) setMaxStep(s)
  }

  function markStaleIfLetterExists() {
    if (coverLetter) setLetterIsStale(true)
  }

  function handleFieldChange(field: 'resume' | 'jobDescription', value: string) {
    markStaleIfLetterExists()
    if (field === 'resume') setResume(value)
    else setJobDescription(value)
  }

  async function handleAnalyze() {
    if (isDemo) {
      // Recommendations are pre-filled from handleDemoSelect — skip the API entirely
      goToStep(2)
      return
    }
    const result = await analyzeExperience(resume, jobDescription)
    markStaleIfLetterExists()
    setRecommendations(result)
    setSelectedIds(new Set(result.slice(0, 3).map((recommendation) => recommendation.id)))
    goToStep(2)
  }

  function resetSavedLetterState() {
    saveOperation.current += 1
    setActiveLetterId(null)
    setSaveStatus('idle')
    setStorageError(null)
  }

  function handleGetStarted() {
    setResume('')
    setJobDescription('')
    setRecommendations([])
    setSelectedIds(new Set())
    setQuestionnaire({ interest: '', strengths: '', accomplishmentImpact: '', additionalInfo: '' })
    setCoverLetter('')
    resetSavedLetterState()
    setSuggestions([])
    setIsDemo(false)
    setDemoScenarioId(null)
    setLetterIsStale(false)
    setAiVersion('')
    setDraftVersion(1)
    setAppliedSuggestions(new Set())
    setMaxStep(1)
    goToStep(1)
  }

  function handleDemoSelect(scenarioId: string) {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId)
    if (!scenario) return
    setResume(scenario.resume)
    setJobDescription(scenario.jobDescription)
    setRecommendations(scenario.recommendations)
    setSelectedIds(new Set(scenario.recommendations.slice(0, 3).map((r) => r.id)))
    setQuestionnaire(scenario.questionnaire)
    setCoverLetter('')
    resetSavedLetterState()
    setSuggestions([])
    setIsDemo(true)
    setDemoScenarioId(scenarioId)
    setLetterIsStale(false)
    setAiVersion('')
    setDraftVersion(1)
    setAppliedSuggestions(new Set())
    setMaxStep(1)
    goToStep(1)
  }

  function handleToggle(id: string) {
    markStaleIfLetterExists()
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleQuestionnaireChange(field: keyof QuestionnaireAnswers, value: string) {
    markStaleIfLetterExists()
    setQuestionnaire((prev) => ({ ...prev, [field]: value }))
  }

  const selectedExperiences = recommendations.filter((r) => selectedIds.has(r.id))

  async function completeGeneration(result: GenerateResult, existingLetterId?: string | null) {
    // Demo letters are not persisted to the library
    if (isDemo) {
      setCoverLetter(result.coverLetter)
      setSuggestions(result.suggestions)
      setLetterIsStale(false)
      setAiVersion(result.coverLetter)
      setDraftVersion(1)
      setAppliedSuggestions(new Set())
      return
    }

    resetSavedLetterState()
    setSaveStatus('saving')

    try {
      if (existingLetterId) {
        // Regenerate: update the existing record instead of creating a duplicate
        await coverLetterDatabase.updateContent(existingLetterId, result.coverLetter)
        setActiveLetterId(existingLetterId)
      } else {
        const naming = extractNaming(jobDescription)
        const saved = await coverLetterDatabase.save({
          title: buildLetterTitle(naming),
          jobTitle: naming.jobTitle,
          company: naming.company,
          coverLetter: result.coverLetter,
          jobDescription,
        })
        setActiveLetterId(saved.id)
      }
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
      setStorageError('Your letter was generated, but this browser could not save it. Copy or download it before leaving this page.')
    }

    setCoverLetter(result.coverLetter)
    setSuggestions(result.suggestions)
    setLetterIsStale(false)
    setAiVersion(result.coverLetter)
    setDraftVersion(1)
    setAppliedSuggestions(new Set())
  }

  function handleCoverLetterChange(value: string) {
    setCoverLetter(value)
    if (!activeLetterId) return

    const operation = ++saveOperation.current
    const letterId = activeLetterId
    setSaveStatus('saving')
    setStorageError(null)
    void coverLetterDatabase.updateContent(letterId, value)
      .then(() => {
        if (saveOperation.current === operation) setSaveStatus('saved')
      })
      .catch(() => {
        if (saveOperation.current !== operation) return
        setSaveStatus('error')
        setStorageError('Your latest changes could not be saved. Copy or download the letter to avoid losing them.')
      })
  }

  async function handleGenerate() {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === demoScenarioId) ?? DEMO_SCENARIOS[0]
    const result: GenerateResult = isDemo
      ? { coverLetter: scenario.coverLetter, suggestions: scenario.suggestions }
      : await generateCoverLetter({
          resume,
          jobDescription,
          selectedRecommendations: selectedExperiences,
          questionnaire,
        })

    await completeGeneration(result)
    goToStep(4)
  }

  async function handleRegenerate(): Promise<string> {
    const prevLetterId = activeLetterId
    const scenario = DEMO_SCENARIOS.find((s) => s.id === demoScenarioId) ?? DEMO_SCENARIOS[0]
    const result: GenerateResult = isDemo
      ? { coverLetter: scenario.coverLetter, suggestions: scenario.suggestions }
      : await generateCoverLetter({
          resume,
          jobDescription,
          selectedRecommendations: selectedExperiences,
          questionnaire,
        })

    await completeGeneration(result, prevLetterId)
    return result.coverLetter
  }

  if (step === 'home') {
    return (
      <HomePage
        onGetStarted={handleGetStarted}
        onDemo={() => setStep('demo-select')}
        onViewLetters={() => setStep('library')}
      />
    )
  }

  if (step === 'library') {
    return <CoverLetterLibrary onBack={() => setStep('home')} onGetStarted={handleGetStarted} />
  }

  if (step === 'demo-select') {
    return (
      <DemoSelect
        scenarios={DEMO_SCENARIOS}
        onSelect={handleDemoSelect}
        onBack={() => setStep('home')}
      />
    )
  }

  const numericStep = step as NumericStep

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      {/* Top bar */}
      <header className="border-b border-purple-100 bg-white sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStep('home')}
            className="flex items-center gap-1.5 text-purple-600 hover:text-purple-800 transition-colors"
          >
            <div className="w-6 h-6 bg-purple-500 rounded-md flex items-center justify-center">
              <FileText className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold text-sm">CoverCraft</span>
          </button>
          <button
            type="button"
            onClick={() => setStep('library')}
            className="flex items-center gap-1.5 text-xs font-medium text-purple-600 hover:text-purple-800 px-2.5 py-1.5 rounded-lg hover:bg-purple-50 transition-colors"
          >
            <FolderOpen className="w-4 h-4" aria-hidden="true" />
            My letters
          </button>
        </div>
      </header>

      <ProgressBar
        currentStep={numericStep}
        onNavigate={revisionInProgress ? undefined : (s) => setStep(s as NumericStep)}
      />

      <main className="pt-2">
        {step === 1 && (
          <StepDetails
            resume={resume}
            jobDescription={jobDescription}
            onChange={handleFieldChange}
            onAnalyze={handleAnalyze}
            onFillDemo={() => setStep('demo-select')}
            isDemo={isDemo}
          />
        )}

        {step === 2 && (
          <StepRecommendations
            recommendations={recommendations}
            selectedIds={selectedIds}
            isDemo={isDemo}
            onToggle={handleToggle}
            onBack={() => setStep(1)}
            onContinue={() => goToStep(3)}
          />
        )}

        {step === 3 && (
          <StepQuestionnaire
            answers={questionnaire}
            selectedExperiences={selectedExperiences}
            onChange={handleQuestionnaireChange}
            onGenerate={handleGenerate}
            onBack={() => setStep(2)}
          />
        )}

        {step === 4 && (
          <StepCoverLetter
            coverLetter={coverLetter}
            suggestions={suggestions}
            isDemo={isDemo}
            isStale={!isDemo && letterIsStale}
            aiVersion={aiVersion}
            draftVersion={draftVersion}
            onDraftVersionChange={setDraftVersion}
            appliedSuggestions={appliedSuggestions}
            onAppliedSuggestionsChange={setAppliedSuggestions}
            onRevisionProgressChange={setRevisionInProgress}
            onChange={handleCoverLetterChange}
            saveStatus={saveStatus}
            storageError={storageError}
            onDismissStorageError={() => setStorageError(null)}
            onRegenerate={handleRegenerate}
            onBack={() => setStep(3)}
            onGetStarted={handleGetStarted}
            jobDescription={jobDescription}
            resume={resume}
          />
        )}
      </main>
    </div>
  )
}
