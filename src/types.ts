export interface ExperienceRecommendation {
  id: string
  title: string
  skill: string
  explanation: string
}

export interface QuestionnaireAnswers {
  interest: string
  strengths: string
  accomplishmentImpact: string
  additionalInfo: string
}

export interface GenerateResult {
  coverLetter: string
  suggestions: string[]
}

export interface SavedCoverLetter {
  id: string
  title: string
  jobTitle: string
  company: string
  coverLetter: string
  jobDescription: string
  createdAt: string
  updatedAt: string
}

export interface NewSavedCoverLetter {
  title: string
  jobTitle: string
  company: string
  coverLetter: string
  jobDescription: string
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface ReviseResult {
  revisedLetter: string
}

export interface AppState {
  step: number
  resume: string
  jobDescription: string
  recommendations: ExperienceRecommendation[]
  selectedIds: Set<string>
  questionnaire: QuestionnaireAnswers
  coverLetter: string
  suggestions: string[]
  isDemo: boolean
}
