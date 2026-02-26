'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { HiOutlineBriefcase, HiOutlineUsers, HiOutlineCalendar, HiOutlineMail, HiOutlineDocumentText, HiOutlineChartBar, HiOutlineCurrencyDollar, HiOutlineSearch, HiOutlinePlus, HiOutlineChevronDown, HiOutlineChevronRight, HiOutlineX, HiOutlineCheck, HiOutlineStar, HiOutlineFlag, HiOutlineExternalLink, HiOutlineClock, HiOutlineUser, HiOutlineAdjustments } from 'react-icons/hi'
import { HiOutlineBuildingOffice2, HiOutlineClipboardDocumentList, HiOutlineSparkles } from 'react-icons/hi2'

// ─── Agent IDs ──────────────────────────────────────────────
const AGENT_IDS = {
  SOURCING: '699fec0c60c6ee660b2b0cc8',
  MATCHING: '699fec82612ef60afacf4fdc',
  EVALUATION: '699fec82510416af3e2a7c31',
  SCHEDULER: '699fec4310134bfe58ea5ff5',
  ANALYSIS: '699fec82510416af3e2a7c33',
  COMPENSATION: '699fec0ea0304b41c4a9b1ac',
  OFFER: '699fec437bf6b85220238380',
} as const

// ─── Types ──────────────────────────────────────────────────
interface Candidate {
  name: string
  current_role: string
  experience_years: number
  key_skills: string[]
  experience_summary: string
  source: string
  profile_link: string
  match_indicator: string
}

interface RankedCandidate {
  name: string
  match_score: number
  matching_skills: string[]
  skill_gaps: string[]
  ranking_justification: string
  recommendation: string
}

interface AssessmentQuestion {
  question_number: number
  question: string
  category: string
  expected_competency: string
}

interface CandidateEvaluation {
  name: string
  suitability_score: number
  strengths: string[]
  weaknesses: string[]
  recommendation: string
  evaluation_notes: string
}

interface ScheduledInterview {
  candidate_name: string
  interview_date: string
  interview_time: string
  duration: string
  interviewers: string[]
  meeting_link: string
  status: string
  confirmation_sent: boolean
}

interface EvaluationDimension {
  dimension: string
  score: number
  evidence: string
  notes: string
}

interface InterviewAnalysis {
  candidate_name: string
  evaluation_dimensions: EvaluationDimension[]
  overall_score: number
  recommendation: string
  green_flags: string[]
  red_flags: string[]
  follow_up_questions: string[]
  analysis_summary: string
}

interface CompensationProposal {
  base_salary: number
  bonus_percentage: number
  equity_value: string
  signing_bonus: number
  benefits_summary: string
  total_compensation: number
}

interface MarketComparison {
  percentile_25: number
  percentile_50: number
  percentile_75: number
  offer_percentile: string
  market_data_source: string
}

interface OfferLetter {
  candidate_name: string
  position_title: string
  department: string
  start_date: string
  compensation_summary: string
  letter_body: string
  acceptance_deadline: string
}

interface EmailStatus {
  sent_to: string
  cc: string
  sent_at: string
  status: string
}

interface JobRequisition {
  id: string
  title: string
  department: string
  requirements: string
  experienceLevel: string
  salaryMin: string
  salaryMax: string
  location: string
  status: 'open' | 'closed' | 'on-hold'
  createdAt: string
}

interface PipelineCandidate {
  id: string
  name: string
  current_role: string
  experience_years: number
  key_skills: string[]
  experience_summary: string
  source: string
  profile_link: string
  match_indicator: string
  stage: 'sourced' | 'matched' | 'evaluated' | 'interview' | 'analyzed' | 'offer'
  match_score?: number
  matching_skills?: string[]
  skill_gaps?: string[]
  ranking_justification?: string
  matchRecommendation?: string
  suitability_score?: number
  strengths?: string[]
  weaknesses?: string[]
  evalRecommendation?: string
  evaluation_notes?: string
  interview?: ScheduledInterview
  analysis?: InterviewAnalysis
  compensationProposal?: CompensationProposal
  marketComparison?: MarketComparison
  negotiation_points?: string[]
  flexibility_areas?: string[]
  compensation_summary?: string
  offerLetter?: OfferLetter
  emailStatus?: EmailStatus
  selected?: boolean
}

interface ActivityEntry {
  id: string
  text: string
  time: string
  type: 'sourcing' | 'matching' | 'evaluation' | 'interview' | 'analysis' | 'compensation' | 'offer'
}

// ─── Agent Info ─────────────────────────────────────────────
const AGENT_INFO = [
  { id: AGENT_IDS.SOURCING, name: 'Candidate Sourcing', desc: 'Searches job boards for candidates' },
  { id: AGENT_IDS.MATCHING, name: 'Candidate Matching', desc: 'Ranks candidates against requirements' },
  { id: AGENT_IDS.EVALUATION, name: 'Candidate Evaluation', desc: 'Generates assessments and scores' },
  { id: AGENT_IDS.SCHEDULER, name: 'Interview Scheduler', desc: 'Schedules via Google Calendar & Gmail' },
  { id: AGENT_IDS.ANALYSIS, name: 'Interview Analysis', desc: 'Evaluates interview performance' },
  { id: AGENT_IDS.COMPENSATION, name: 'Compensation Negotiation', desc: 'Market benchmarks & proposals' },
  { id: AGENT_IDS.OFFER, name: 'Offer Letter', desc: 'Drafts and sends offer letters' },
]

// ─── Theme ──────────────────────────────────────────────────
const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--accent-foreground': '222 47% 11%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--destructive': '0 84% 60%',
  '--ring': '222 47% 11%',
  '--radius': '0.875rem',
} as React.CSSProperties

// ─── Helpers ────────────────────────────────────────────────
const parseAgentResponse = (result: any) => {
  if (!result?.success || !result?.response) return null
  let data = result.response.result
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      const jsonMatch = data.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try { data = JSON.parse(jsonMatch[0]) } catch { return null }
      } else {
        return null
      }
    }
  }
  return data
}

function generateId() {
  return Math.random().toString(36).substring(2, 11)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function formatCurrency(val: number | undefined | null): string {
  if (val == null || isNaN(val)) return '$0'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
}

// ─── Sample Data ────────────────────────────────────────────
const SAMPLE_REQUISITIONS: JobRequisition[] = [
  { id: 'req-1', title: 'Senior Frontend Engineer', department: 'Engineering', requirements: 'React, TypeScript, 5+ years experience, system design, performance optimization', experienceLevel: 'Senior', salaryMin: '150000', salaryMax: '200000', location: 'San Francisco, CA', status: 'open', createdAt: '2026-02-20' },
  { id: 'req-2', title: 'Product Manager', department: 'Product', requirements: 'B2B SaaS experience, data analysis, roadmap planning, 3+ years PM experience', experienceLevel: 'Mid-Senior', salaryMin: '130000', salaryMax: '170000', location: 'New York, NY', status: 'open', createdAt: '2026-02-18' },
  { id: 'req-3', title: 'Data Scientist', department: 'Data', requirements: 'Python, ML/AI, statistics, SQL, 4+ years experience, production ML systems', experienceLevel: 'Senior', salaryMin: '160000', salaryMax: '210000', location: 'Remote', status: 'open', createdAt: '2026-02-15' },
]

const SAMPLE_CANDIDATES: PipelineCandidate[] = [
  { id: 'c1', name: 'Sarah Chen', current_role: 'Staff Engineer at Meta', experience_years: 8, key_skills: ['React', 'TypeScript', 'GraphQL', 'System Design'], experience_summary: 'Led frontend architecture for Facebook Marketplace. Built design system used by 200+ engineers.', source: 'LinkedIn', profile_link: 'https://linkedin.com/in/sarah-chen', match_indicator: 'Strong', stage: 'sourced', match_score: 92, matching_skills: ['React', 'TypeScript', 'System Design'], skill_gaps: [], selected: false },
  { id: 'c2', name: 'James Rodriguez', current_role: 'Senior Engineer at Stripe', experience_years: 6, key_skills: ['React', 'Node.js', 'Performance', 'Testing'], experience_summary: 'Optimized checkout flow reducing load time by 40%. Strong testing culture advocate.', source: 'Indeed', profile_link: 'https://linkedin.com/in/james-rodriguez', match_indicator: 'Good', stage: 'sourced', match_score: 85, matching_skills: ['React', 'Performance'], skill_gaps: ['TypeScript'], selected: false },
  { id: 'c3', name: 'Priya Sharma', current_role: 'Frontend Lead at Shopify', experience_years: 7, key_skills: ['React', 'TypeScript', 'Vue.js', 'Accessibility'], experience_summary: 'Built accessible component library adopted across Shopify. Expert in web performance.', source: 'Referral', profile_link: 'https://linkedin.com/in/priya-sharma', match_indicator: 'Strong', stage: 'sourced', match_score: 88, matching_skills: ['React', 'TypeScript', 'Accessibility'], skill_gaps: ['System Design'], selected: false },
  { id: 'c4', name: 'Alex Kim', current_role: 'Engineer at Google', experience_years: 5, key_skills: ['Angular', 'TypeScript', 'CI/CD', 'Testing'], experience_summary: 'Core contributor to Angular CDK. Strong in build tooling and developer experience.', source: 'LinkedIn', profile_link: 'https://linkedin.com/in/alex-kim', match_indicator: 'Moderate', stage: 'sourced', match_score: 74, matching_skills: ['TypeScript'], skill_gaps: ['React', 'System Design'], selected: false },
]

// ─── Error Boundary ─────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white text-slate-900">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-500 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-slate-900 text-white rounded-[14px] text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Score Bar ──────────────────────────────────────────────
function ScoreBar({ score, max = 100, label }: { score: number; max?: number; label?: string }) {
  const pct = Math.min(100, Math.max(0, (score / max) * 100))
  const color = pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-400'
  return (
    <div className="space-y-1">
      {label && <div className="flex justify-between text-xs"><span className="text-slate-600">{label}</span><span className="font-medium text-slate-900">{score}/{max}</span></div>}
      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// ─── Glass Card ─────────────────────────────────────────────
function GlassCard({ children, className: cls, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cn('backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md rounded-[14px] p-4 transition-all duration-300', onClick ? 'cursor-pointer hover:shadow-lg hover:bg-white/90' : '', cls)}>
      {children}
    </div>
  )
}

// ─── Stat Card ──────────────────────────────────────────────
function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string | number; accent: string }) {
  return (
    <GlassCard className="flex items-center gap-4">
      <div className={cn('w-12 h-12 rounded-[14px] flex items-center justify-center text-white', accent)}>{icon}</div>
      <div>
        <p className="text-xs text-slate-500 font-medium tracking-tight">{label}</p>
        <p className="text-2xl font-semibold text-slate-900 tracking-tight">{value}</p>
      </div>
    </GlassCard>
  )
}

// ─── Pipeline Column ────────────────────────────────────────
function PipelineColumn({
  title, icon, candidates, loading, loadingText, actionLabel, onAction, actionDisabled,
  selectedIds, onToggleSelect, onViewCandidate, stageColor,
}: {
  title: string; icon: React.ReactNode; candidates: PipelineCandidate[]; loading: boolean; loadingText: string;
  actionLabel?: string; onAction?: () => void; actionDisabled?: boolean;
  selectedIds: Set<string>; onToggleSelect: (id: string) => void; onViewCandidate: (c: PipelineCandidate) => void; stageColor: string;
}) {
  return (
    <div className="flex-1 min-w-[220px] max-w-[280px]">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={cn('w-2 h-2 rounded-full', stageColor)} />
          <span className="text-sm font-semibold text-slate-900 tracking-tight">{title}</span>
          <Badge variant="secondary" className="text-xs">{candidates.length}</Badge>
        </div>
      </div>
      {actionLabel && onAction && (
        <Button size="sm" variant="outline" className="w-full mb-3 text-xs rounded-[14px]" onClick={onAction} disabled={actionDisabled || loading}>
          {loading ? <span className="flex items-center gap-1"><span className="animate-spin h-3 w-3 border-2 border-slate-400 border-t-slate-900 rounded-full" />{loadingText}</span> : <span className="flex items-center gap-1"><HiOutlineSparkles className="w-3 h-3" />{actionLabel}</span>}
        </Button>
      )}
      <ScrollArea className="h-[calc(100vh-380px)]">
        <div className="space-y-2 pr-2">
          {loading && candidates.length === 0 && (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full rounded-[14px]" />)}
              <p className="text-xs text-center text-slate-400 mt-2">{loadingText}</p>
            </div>
          )}
          {!loading && candidates.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              <HiOutlineUsers className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs">No candidates yet</p>
            </div>
          )}
          {candidates.map(c => (
            <GlassCard key={c.id} className="p-3 space-y-2 hover:shadow-lg">
              <div className="flex items-start gap-2">
                <Checkbox checked={selectedIds.has(c.id)} onCheckedChange={() => onToggleSelect(c.id)} className="mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{c.name}</p>
                  <p className="text-xs text-slate-500 truncate">{c.current_role}</p>
                </div>
              </div>
              {(c.match_score != null && c.match_score > 0) && <ScoreBar score={c.match_score} label="Match" />}
              {(c.suitability_score != null && c.suitability_score > 0) && <ScoreBar score={c.suitability_score} label="Suitability" />}
              <div className="flex flex-wrap gap-1">
                {Array.isArray(c.key_skills) && c.key_skills.slice(0, 3).map((s, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">{s}</Badge>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-[10px]">{c.source}</Badge>
                <Button size="sm" variant="ghost" className="text-xs h-6 px-2" onClick={() => onViewCandidate(c)}>View</Button>
              </div>
            </GlassCard>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

// ─── Candidate Detail Sheet ─────────────────────────────────
function CandidateDetailSheet({
  candidate, open, onClose, job,
  onAnalyze, onNegotiate, onSendOffer,
  loadingStates, interviewNotes, setInterviewNotes,
  compForm, setCompForm, offerForm, setOfferForm,
  assessmentQuestions,
}: {
  candidate: PipelineCandidate | null; open: boolean; onClose: () => void; job: JobRequisition | null;
  onAnalyze: () => void; onNegotiate: () => void; onSendOffer: () => void;
  loadingStates: Record<string, boolean>;
  interviewNotes: string; setInterviewNotes: (v: string) => void;
  compForm: { budgetMin: string; budgetMax: string; expectedSalary: string; bonusPercent: string };
  setCompForm: React.Dispatch<React.SetStateAction<{ budgetMin: string; budgetMax: string; expectedSalary: string; bonusPercent: string }>>;
  offerForm: { candidateEmail: string; ccEmail: string; startDate: string; baseSalary: string; bonusPercent: string; equity: string; signingBonus: string };
  setOfferForm: React.Dispatch<React.SetStateAction<{ candidateEmail: string; ccEmail: string; startDate: string; baseSalary: string; bonusPercent: string; equity: string; signingBonus: string }>>;
  assessmentQuestions: AssessmentQuestion[];
}) {
  if (!candidate) return null
  return (
    <Sheet open={open} onOpenChange={v => { if (!v) onClose() }}>
      <SheetContent className="w-full sm:max-w-[540px] overflow-y-auto bg-white">
        <SheetHeader>
          <SheetTitle className="text-lg font-semibold text-slate-900">{candidate.name}</SheetTitle>
          <SheetDescription className="text-sm text-slate-500">{candidate.current_role} | {candidate.experience_years} years exp</SheetDescription>
        </SheetHeader>
        <Tabs defaultValue="profile" className="mt-4">
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="profile" className="text-xs">Profile</TabsTrigger>
            <TabsTrigger value="match" className="text-xs">Match</TabsTrigger>
            <TabsTrigger value="assessment" className="text-xs">Assess</TabsTrigger>
            <TabsTrigger value="interview" className="text-xs">Interview</TabsTrigger>
            <TabsTrigger value="offer" className="text-xs">Offer</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-4 mt-4">
            <div>
              <Label className="text-xs text-slate-500 font-medium">Experience Summary</Label>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">{candidate.experience_summary || 'No summary available'}</p>
            </div>
            <div>
              <Label className="text-xs text-slate-500 font-medium">Skills</Label>
              <div className="flex flex-wrap gap-1 mt-1">
                {Array.isArray(candidate.key_skills) && candidate.key_skills.map((s, i) => <Badge key={i} variant="secondary">{s}</Badge>)}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div><Label className="text-xs text-slate-500">Source</Label><p className="text-sm font-medium">{candidate.source}</p></div>
              <div><Label className="text-xs text-slate-500">Match</Label><p className="text-sm font-medium">{candidate.match_indicator}</p></div>
            </div>
            {candidate.profile_link && (
              <a href={candidate.profile_link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                <HiOutlineExternalLink className="w-4 h-4" />View Profile
              </a>
            )}
          </TabsContent>

          <TabsContent value="match" className="space-y-4 mt-4">
            {candidate.match_score != null ? (
              <>
                <ScoreBar score={candidate.match_score} label="Overall Match Score" />
                <div>
                  <Label className="text-xs text-slate-500 font-medium">Matching Skills</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Array.isArray(candidate.matching_skills) && candidate.matching_skills.map((s, i) => <Badge key={i} className="bg-emerald-100 text-emerald-800 text-xs">{s}</Badge>)}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 font-medium">Skill Gaps</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Array.isArray(candidate.skill_gaps) && candidate.skill_gaps.length > 0
                      ? candidate.skill_gaps.map((s, i) => <Badge key={i} variant="destructive" className="text-xs">{s}</Badge>)
                      : <p className="text-xs text-slate-400">No gaps identified</p>}
                  </div>
                </div>
                {candidate.ranking_justification && (
                  <div><Label className="text-xs text-slate-500 font-medium">Justification</Label>{renderMarkdown(candidate.ranking_justification)}</div>
                )}
                {candidate.matchRecommendation && (
                  <div><Label className="text-xs text-slate-500 font-medium">Recommendation</Label>{renderMarkdown(candidate.matchRecommendation)}</div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-400 text-center py-8">Run "Match & Rank" to see match analysis</p>
            )}
          </TabsContent>

          <TabsContent value="assessment" className="space-y-4 mt-4">
            {candidate.suitability_score != null ? (
              <>
                <ScoreBar score={candidate.suitability_score} label="Suitability Score" />
                <div>
                  <Label className="text-xs text-slate-500 font-medium">Strengths</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Array.isArray(candidate.strengths) && candidate.strengths.map((s, i) => (
                      <Badge key={i} className="bg-emerald-100 text-emerald-800 text-xs">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 font-medium">Weaknesses</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Array.isArray(candidate.weaknesses) && candidate.weaknesses.length > 0
                      ? candidate.weaknesses.map((s, i) => <Badge key={i} variant="destructive" className="text-xs">{s}</Badge>)
                      : <p className="text-xs text-slate-400">None identified</p>}
                  </div>
                </div>
                {candidate.evalRecommendation && (
                  <div><Label className="text-xs text-slate-500 font-medium">Recommendation</Label>{renderMarkdown(candidate.evalRecommendation)}</div>
                )}
                {candidate.evaluation_notes && (
                  <div><Label className="text-xs text-slate-500 font-medium">Notes</Label>{renderMarkdown(candidate.evaluation_notes)}</div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-400 text-center py-8">Run "Evaluate" to see assessment results</p>
            )}
            {Array.isArray(assessmentQuestions) && assessmentQuestions.length > 0 && (
              <div className="space-y-3 mt-4">
                <Label className="text-xs text-slate-500 font-medium">Assessment Questions</Label>
                {assessmentQuestions.map((q, i) => (
                  <GlassCard key={i} className="p-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">Q{q.question_number ?? i + 1}</Badge>
                      <Badge variant="secondary" className="text-[10px]">{q.category}</Badge>
                    </div>
                    <p className="text-sm text-slate-800">{q.question}</p>
                    <p className="text-xs text-slate-400">Expected: {q.expected_competency}</p>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="interview" className="space-y-4 mt-4">
            {candidate.interview && (
              <GlassCard className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Scheduled Interview</span>
                  <Badge className={candidate.interview.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}>{candidate.interview.status}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="text-slate-500">Date:</span> <span className="font-medium">{candidate.interview.interview_date}</span></div>
                  <div><span className="text-slate-500">Time:</span> <span className="font-medium">{candidate.interview.interview_time}</span></div>
                  <div><span className="text-slate-500">Duration:</span> <span className="font-medium">{candidate.interview.duration}</span></div>
                  <div><span className="text-slate-500">Confirmed:</span> <span className="font-medium">{candidate.interview.confirmation_sent ? 'Yes' : 'No'}</span></div>
                </div>
                {candidate.interview.meeting_link && (
                  <a href={candidate.interview.meeting_link} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1"><HiOutlineExternalLink className="w-3 h-3" />Join Meeting</a>
                )}
              </GlassCard>
            )}
            {candidate.analysis ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Interview Analysis</span>
                  <Badge className="bg-slate-900 text-white">{candidate.analysis.overall_score}/100</Badge>
                </div>
                {Array.isArray(candidate.analysis.evaluation_dimensions) && candidate.analysis.evaluation_dimensions.map((dim, i) => (
                  <ScoreBar key={i} score={dim.score} label={dim.dimension} />
                ))}
                <div>
                  <Label className="text-xs text-slate-500 font-medium">Green Flags</Label>
                  <div className="space-y-1 mt-1">
                    {Array.isArray(candidate.analysis.green_flags) && candidate.analysis.green_flags.map((f, i) => (
                      <div key={i} className="flex items-center gap-1 text-xs text-emerald-700"><HiOutlineCheck className="w-3 h-3" />{f}</div>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 font-medium">Red Flags</Label>
                  <div className="space-y-1 mt-1">
                    {Array.isArray(candidate.analysis.red_flags) && candidate.analysis.red_flags.length > 0
                      ? candidate.analysis.red_flags.map((f, i) => (
                        <div key={i} className="flex items-center gap-1 text-xs text-red-600"><HiOutlineFlag className="w-3 h-3" />{f}</div>
                      ))
                      : <p className="text-xs text-slate-400">None identified</p>}
                  </div>
                </div>
                {candidate.analysis.recommendation && (
                  <div><Label className="text-xs text-slate-500 font-medium">Recommendation</Label>{renderMarkdown(candidate.analysis.recommendation)}</div>
                )}
                {candidate.analysis.analysis_summary && (
                  <div><Label className="text-xs text-slate-500 font-medium">Summary</Label>{renderMarkdown(candidate.analysis.analysis_summary)}</div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <Label className="text-xs text-slate-500 font-medium">Interview Notes</Label>
                <Textarea placeholder="Paste interview notes or transcript here for AI analysis..." value={interviewNotes} onChange={e => setInterviewNotes(e.target.value)} rows={6} className="rounded-[14px]" />
                <Button size="sm" className="w-full rounded-[14px]" onClick={onAnalyze} disabled={!interviewNotes.trim() || loadingStates['analysis']}>
                  {loadingStates['analysis'] ? <span className="flex items-center gap-1"><span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />Analyzing...</span> : <span className="flex items-center gap-1"><HiOutlineChartBar className="w-4 h-4" />Analyze Interview</span>}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="offer" className="space-y-4 mt-4">
            {candidate.compensationProposal ? (
              <>
                <GlassCard className="space-y-3">
                  <span className="text-sm font-semibold">Compensation Proposal</span>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div><span className="text-slate-500">Base Salary</span><p className="font-semibold text-lg text-slate-900">{formatCurrency(candidate.compensationProposal.base_salary)}</p></div>
                    <div><span className="text-slate-500">Total Comp</span><p className="font-semibold text-lg text-emerald-700">{formatCurrency(candidate.compensationProposal.total_compensation)}</p></div>
                    <div><span className="text-slate-500">Bonus</span><p className="font-medium">{candidate.compensationProposal.bonus_percentage}%</p></div>
                    <div><span className="text-slate-500">Signing Bonus</span><p className="font-medium">{formatCurrency(candidate.compensationProposal.signing_bonus)}</p></div>
                  </div>
                  {candidate.compensationProposal.equity_value && (
                    <div className="text-xs"><span className="text-slate-500">Equity: </span><span className="font-medium">{candidate.compensationProposal.equity_value}</span></div>
                  )}
                  {candidate.compensationProposal.benefits_summary && (
                    <div className="text-xs"><span className="text-slate-500">Benefits: </span>{renderMarkdown(candidate.compensationProposal.benefits_summary)}</div>
                  )}
                </GlassCard>
                {candidate.marketComparison && (
                  <GlassCard className="space-y-2">
                    <span className="text-sm font-semibold">Market Comparison</span>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between"><span className="text-slate-500">25th Percentile</span><span>{formatCurrency(candidate.marketComparison.percentile_25)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">50th Percentile</span><span>{formatCurrency(candidate.marketComparison.percentile_50)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">75th Percentile</span><span>{formatCurrency(candidate.marketComparison.percentile_75)}</span></div>
                      <div className="flex justify-between font-medium"><span>Offer Percentile</span><span>{candidate.marketComparison.offer_percentile}</span></div>
                      {candidate.marketComparison.market_data_source && <p className="text-slate-400 text-[10px]">Source: {candidate.marketComparison.market_data_source}</p>}
                    </div>
                  </GlassCard>
                )}
                {Array.isArray(candidate.negotiation_points) && candidate.negotiation_points.length > 0 && (
                  <div>
                    <Label className="text-xs text-slate-500 font-medium">Negotiation Points</Label>
                    <ul className="mt-1 space-y-1">{candidate.negotiation_points.map((p, i) => <li key={i} className="text-xs text-slate-700 flex items-start gap-1"><HiOutlineChevronRight className="w-3 h-3 mt-0.5 text-slate-400 shrink-0" />{p}</li>)}</ul>
                  </div>
                )}
                {candidate.compensation_summary && (
                  <div><Label className="text-xs text-slate-500 font-medium">Summary</Label>{renderMarkdown(candidate.compensation_summary)}</div>
                )}
                <Separator />
                <div className="space-y-3">
                  <span className="text-sm font-semibold">Send Offer Letter</span>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">Candidate Email *</Label><Input type="email" placeholder="candidate@email.com" value={offerForm.candidateEmail} onChange={e => setOfferForm(prev => ({ ...prev, candidateEmail: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                    <div><Label className="text-xs">CC Email</Label><Input type="email" placeholder="hr@company.com" value={offerForm.ccEmail} onChange={e => setOfferForm(prev => ({ ...prev, ccEmail: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                    <div><Label className="text-xs">Start Date *</Label><Input type="date" value={offerForm.startDate} onChange={e => setOfferForm(prev => ({ ...prev, startDate: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                    <div><Label className="text-xs">Equity</Label><Input placeholder="e.g., $50,000 RSU" value={offerForm.equity} onChange={e => setOfferForm(prev => ({ ...prev, equity: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                  </div>
                  <Button className="w-full rounded-[14px]" onClick={onSendOffer} disabled={!offerForm.candidateEmail || !offerForm.startDate || loadingStates['offer']}>
                    {loadingStates['offer'] ? <span className="flex items-center gap-1"><span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />Sending...</span> : <span className="flex items-center gap-1"><HiOutlineMail className="w-4 h-4" />Send Offer Letter</span>}
                  </Button>
                </div>
                {candidate.offerLetter && (
                  <GlassCard className="space-y-2 mt-2">
                    <span className="text-sm font-semibold">Offer Letter Sent</span>
                    <div className="text-xs space-y-1">
                      <p><span className="text-slate-500">Position:</span> {candidate.offerLetter.position_title}</p>
                      <p><span className="text-slate-500">Start Date:</span> {candidate.offerLetter.start_date}</p>
                      <p><span className="text-slate-500">Deadline:</span> {candidate.offerLetter.acceptance_deadline}</p>
                    </div>
                    {candidate.offerLetter.letter_body && renderMarkdown(candidate.offerLetter.letter_body)}
                    {candidate.emailStatus && (
                      <div className="mt-2 text-xs">
                        <Badge className={candidate.emailStatus.status === 'sent' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}>{candidate.emailStatus.status}</Badge>
                        <span className="ml-2 text-slate-500">To: {candidate.emailStatus.sent_to}</span>
                      </div>
                    )}
                  </GlassCard>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <span className="text-sm font-semibold">Compensation Negotiation</span>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Budget Min ($) *</Label><Input type="number" placeholder="150000" value={compForm.budgetMin} onChange={e => setCompForm(prev => ({ ...prev, budgetMin: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                  <div><Label className="text-xs">Budget Max ($) *</Label><Input type="number" placeholder="200000" value={compForm.budgetMax} onChange={e => setCompForm(prev => ({ ...prev, budgetMax: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                  <div><Label className="text-xs">Expected Salary ($)</Label><Input type="number" placeholder="180000" value={compForm.expectedSalary} onChange={e => setCompForm(prev => ({ ...prev, expectedSalary: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                  <div><Label className="text-xs">Bonus (%)</Label><Input type="number" placeholder="15" value={compForm.bonusPercent} onChange={e => setCompForm(prev => ({ ...prev, bonusPercent: e.target.value }))} className="rounded-[14px] text-sm" /></div>
                </div>
                <Button className="w-full rounded-[14px]" onClick={onNegotiate} disabled={!compForm.budgetMin || !compForm.budgetMax || loadingStates['compensation']}>
                  {loadingStates['compensation'] ? <span className="flex items-center gap-1"><span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />Analyzing...</span> : <span className="flex items-center gap-1"><HiOutlineCurrencyDollar className="w-4 h-4" />Generate Proposal</span>}
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}

// ─── Interview Scheduler Dialog ─────────────────────────────
function InterviewSchedulerDialog({
  open, onClose, candidates, job, onSchedule, loading,
}: {
  open: boolean; onClose: () => void; candidates: PipelineCandidate[]; job: JobRequisition | null;
  onSchedule: (form: { interviewerEmails: string; dateStart: string; dateEnd: string; timeWindow: string; duration: string }) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState({ interviewerEmails: '', dateStart: '', dateEnd: '', timeWindow: '9:00 AM - 5:00 PM', duration: '60' })
  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-[520px] bg-white rounded-[14px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-slate-900">Schedule Interviews</DialogTitle>
          <DialogDescription className="text-sm text-slate-500">Schedule interviews for selected candidates via Google Calendar</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="text-xs text-slate-500 font-medium">Candidates</Label>
            <div className="flex flex-wrap gap-1 mt-1">
              {candidates.map(c => <Badge key={c.id} variant="secondary" className="text-xs">{c.name}</Badge>)}
            </div>
          </div>
          <div>
            <Label className="text-xs">Interviewer Email(s) *</Label>
            <Input placeholder="interviewer@company.com, hiring-mgr@company.com" value={form.interviewerEmails} onChange={e => setForm(prev => ({ ...prev, interviewerEmails: e.target.value }))} className="rounded-[14px] text-sm" />
            <p className="text-[10px] text-slate-400 mt-1">Separate multiple emails with commas</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Start Date *</Label><Input type="date" value={form.dateStart} onChange={e => setForm(prev => ({ ...prev, dateStart: e.target.value }))} className="rounded-[14px] text-sm" /></div>
            <div><Label className="text-xs">End Date *</Label><Input type="date" value={form.dateEnd} onChange={e => setForm(prev => ({ ...prev, dateEnd: e.target.value }))} className="rounded-[14px] text-sm" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Time Window</Label>
              <Select value={form.timeWindow} onValueChange={v => setForm(prev => ({ ...prev, timeWindow: v }))}>
                <SelectTrigger className="rounded-[14px] text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="9:00 AM - 12:00 PM">Morning (9-12)</SelectItem>
                  <SelectItem value="1:00 PM - 5:00 PM">Afternoon (1-5)</SelectItem>
                  <SelectItem value="9:00 AM - 5:00 PM">Full Day (9-5)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Duration</Label>
              <Select value={form.duration} onValueChange={v => setForm(prev => ({ ...prev, duration: v }))}>
                <SelectTrigger className="rounded-[14px] text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="rounded-[14px]">Cancel</Button>
          <Button onClick={() => onSchedule(form)} disabled={!form.interviewerEmails || !form.dateStart || !form.dateEnd || loading} className="rounded-[14px]">
            {loading ? <span className="flex items-center gap-1"><span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />Scheduling...</span> : <span className="flex items-center gap-1"><HiOutlineCalendar className="w-4 h-4" />Schedule</span>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── New Requisition Dialog ─────────────────────────────────
function NewRequisitionDialog({
  open, onClose, onSave,
}: {
  open: boolean; onClose: () => void; onSave: (r: Omit<JobRequisition, 'id' | 'createdAt' | 'status'>) => void;
}) {
  const [form, setForm] = useState({ title: '', department: '', requirements: '', experienceLevel: '', salaryMin: '', salaryMax: '', location: '' })
  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-[560px] bg-white rounded-[14px]">
        <DialogHeader>
          <DialogTitle>New Job Requisition</DialogTitle>
          <DialogDescription>Define the role and requirements for AI-powered sourcing</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Job Title *</Label><Input placeholder="Senior Frontend Engineer" value={form.title} onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))} className="rounded-[14px] text-sm" /></div>
            <div><Label className="text-xs">Department *</Label><Input placeholder="Engineering" value={form.department} onChange={e => setForm(prev => ({ ...prev, department: e.target.value }))} className="rounded-[14px] text-sm" /></div>
          </div>
          <div><Label className="text-xs">Requirements *</Label><Textarea placeholder="React, TypeScript, 5+ years experience, system design..." value={form.requirements} onChange={e => setForm(prev => ({ ...prev, requirements: e.target.value }))} rows={3} className="rounded-[14px] text-sm" /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label className="text-xs">Experience Level</Label><Input placeholder="Senior" value={form.experienceLevel} onChange={e => setForm(prev => ({ ...prev, experienceLevel: e.target.value }))} className="rounded-[14px] text-sm" /></div>
            <div><Label className="text-xs">Salary Min ($)</Label><Input type="number" placeholder="150000" value={form.salaryMin} onChange={e => setForm(prev => ({ ...prev, salaryMin: e.target.value }))} className="rounded-[14px] text-sm" /></div>
            <div><Label className="text-xs">Salary Max ($)</Label><Input type="number" placeholder="200000" value={form.salaryMax} onChange={e => setForm(prev => ({ ...prev, salaryMax: e.target.value }))} className="rounded-[14px] text-sm" /></div>
          </div>
          <div><Label className="text-xs">Location</Label><Input placeholder="San Francisco, CA / Remote" value={form.location} onChange={e => setForm(prev => ({ ...prev, location: e.target.value }))} className="rounded-[14px] text-sm" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="rounded-[14px]">Cancel</Button>
          <Button onClick={() => { onSave(form); setForm({ title: '', department: '', requirements: '', experienceLevel: '', salaryMin: '', salaryMax: '', location: '' }) }} disabled={!form.title || !form.department || !form.requirements} className="rounded-[14px]">
            <span className="flex items-center gap-1"><HiOutlinePlus className="w-4 h-4" />Create Requisition</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ═══════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════
export default function Page() {
  // ─── Core State ─────────────────────────────────────────
  const [activeView, setActiveView] = useState<'dashboard' | 'pipeline' | 'interviews' | 'offers'>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleData, setSampleData] = useState(false)

  // ─── Data State ─────────────────────────────────────────
  const [requisitions, setRequisitions] = useState<JobRequisition[]>([])
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null)
  const [pipelineCandidates, setPipelineCandidates] = useState<Record<string, PipelineCandidate[]>>({})
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Set<string>>(new Set())
  const [detailCandidate, setDetailCandidate] = useState<PipelineCandidate | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [assessmentQuestions, setAssessmentQuestions] = useState<Record<string, AssessmentQuestion[]>>({})

  // ─── UI State ───────────────────────────────────────────
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [newReqOpen, setNewReqOpen] = useState(false)
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)
  const [activities, setActivities] = useState<ActivityEntry[]>([])

  // ─── Form State ─────────────────────────────────────────
  const [interviewNotes, setInterviewNotes] = useState('')
  const [compForm, setCompForm] = useState({ budgetMin: '', budgetMax: '', expectedSalary: '', bonusPercent: '' })
  const [offerForm, setOfferForm] = useState({ candidateEmail: '', ccEmail: '', startDate: '', baseSalary: '', bonusPercent: '', equity: '', signingBonus: '' })

  // ─── Date for IDs ───────────────────────────────────────
  const idRef = useRef(0)
  const genId = useCallback(() => { idRef.current++; return `id-${idRef.current}-${Date.now()}` }, [])

  // ─── Computed ───────────────────────────────────────────
  const selectedReq = requisitions.find(r => r.id === selectedReqId) ?? null
  const currentCandidates = selectedReqId ? (pipelineCandidates[selectedReqId] ?? []) : []
  const currentQuestions = selectedReqId ? (assessmentQuestions[selectedReqId] ?? []) : []

  const byStageFn = useCallback((stage: PipelineCandidate['stage']) => currentCandidates.filter(c => c.stage === stage), [currentCandidates])

  const totalCandidates = Object.values(pipelineCandidates).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0)
  const totalInterviews = Object.values(pipelineCandidates).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.filter(c => c.stage === 'interview' || c.stage === 'analyzed').length : 0), 0)
  const totalOffers = Object.values(pipelineCandidates).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.filter(c => c.stage === 'offer').length : 0), 0)

  // ─── Sample Data Effect ─────────────────────────────────
  useEffect(() => {
    if (sampleData) {
      setRequisitions(SAMPLE_REQUISITIONS)
      if (!selectedReqId) setSelectedReqId('req-1')
      setPipelineCandidates(prev => ({
        ...prev,
        'req-1': SAMPLE_CANDIDATES.map(c => ({ ...c })),
      }))
      setActivities([
        { id: 'a1', text: 'Sourced 4 candidates for Senior Frontend Engineer', time: '2 hours ago', type: 'sourcing' },
        { id: 'a2', text: 'New requisition created: Product Manager', time: '1 day ago', type: 'sourcing' },
        { id: 'a3', text: 'New requisition created: Data Scientist', time: '3 days ago', type: 'sourcing' },
      ])
    } else {
      setRequisitions([])
      setSelectedReqId(null)
      setPipelineCandidates({})
      setActivities([])
    }
  }, [sampleData])

  // ─── Helpers ────────────────────────────────────────────
  const setLoading = useCallback((key: string, val: boolean) => {
    setLoadingStates(prev => ({ ...prev, [key]: val }))
  }, [])

  const addActivity = useCallback((text: string, type: ActivityEntry['type']) => {
    setActivities(prev => [{ id: genId(), text, time: 'Just now', type }, ...prev.slice(0, 19)])
  }, [genId])

  const updateCandidates = useCallback((reqId: string, updater: (prev: PipelineCandidate[]) => PipelineCandidate[]) => {
    setPipelineCandidates(prev => ({ ...prev, [reqId]: updater(prev[reqId] ?? []) }))
  }, [])

  const toggleCandidateSelect = useCallback((id: string) => {
    setSelectedCandidateIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const getSelectedCandidatesInStage = useCallback((stage: PipelineCandidate['stage']) => {
    return currentCandidates.filter(c => c.stage === stage && selectedCandidateIds.has(c.id))
  }, [currentCandidates, selectedCandidateIds])

  // ─── Agent Calls ────────────────────────────────────────
  const handleSource = useCallback(async () => {
    if (!selectedReq) return
    setLoading('sourcing', true)
    setActiveAgentId(AGENT_IDS.SOURCING)
    setStatusMessage('Sourcing candidates from job boards...')
    setErrorMessage('')
    try {
      const msg = `Search for candidates matching this job description:\n\nJob Title: ${selectedReq.title}\nDepartment: ${selectedReq.department}\nRequirements: ${selectedReq.requirements}\nExperience Level: ${selectedReq.experienceLevel}\nLocation: ${selectedReq.location}\n\nFind 5-10 qualified candidates from LinkedIn, Indeed, and other job boards.`
      const result = await callAIAgent(msg, AGENT_IDS.SOURCING)
      const data = parseAgentResponse(result)
      if (data) {
        const candidates = Array.isArray(data?.candidates) ? data.candidates : []
        const newCandidates: PipelineCandidate[] = candidates.map((c: Candidate) => ({
          id: genId(),
          name: c?.name ?? 'Unknown',
          current_role: c?.current_role ?? '',
          experience_years: c?.experience_years ?? 0,
          key_skills: Array.isArray(c?.key_skills) ? c.key_skills : [],
          experience_summary: c?.experience_summary ?? '',
          source: c?.source ?? 'Unknown',
          profile_link: c?.profile_link ?? '',
          match_indicator: c?.match_indicator ?? '',
          stage: 'sourced' as const,
          selected: false,
        }))
        updateCandidates(selectedReq.id, prev => [...prev, ...newCandidates])
        addActivity(`Sourced ${newCandidates.length} candidates for ${selectedReq.title}`, 'sourcing')
        setStatusMessage(`Found ${newCandidates.length} candidates. ${data?.search_summary ?? ''}`)
      } else {
        setErrorMessage('Could not parse sourcing results. Try again.')
      }
    } catch (err: any) {
      setErrorMessage(`Sourcing failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('sourcing', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, genId, updateCandidates, addActivity, setLoading])

  const handleMatch = useCallback(async () => {
    if (!selectedReq) return
    const toMatch = getSelectedCandidatesInStage('sourced')
    if (toMatch.length === 0) {
      setErrorMessage('Select candidates in Sourced column first')
      return
    }
    setLoading('matching', true)
    setActiveAgentId(AGENT_IDS.MATCHING)
    setStatusMessage('Matching candidates against requirements...')
    setErrorMessage('')
    try {
      const candidateData = toMatch.map(c => ({ name: c.name, current_role: c.current_role, experience_years: c.experience_years, key_skills: c.key_skills, experience_summary: c.experience_summary }))
      const msg = `Analyze and rank these candidates against the job requirements:\n\nJob Requirements:\n${selectedReq.requirements}\n\nCandidates:\n${JSON.stringify(candidateData)}\n\nProvide match scores and skill gap analysis for each candidate.`
      const result = await callAIAgent(msg, AGENT_IDS.MATCHING)
      const data = parseAgentResponse(result)
      if (data) {
        const ranked = Array.isArray(data?.ranked_candidates) ? data.ranked_candidates : []
        updateCandidates(selectedReq.id, prev => {
          return prev.map(c => {
            if (!toMatch.find(tc => tc.id === c.id)) return c
            const matchData = ranked.find((r: RankedCandidate) => r?.name?.toLowerCase() === c.name?.toLowerCase())
            return {
              ...c,
              stage: 'matched' as const,
              match_score: matchData?.match_score ?? 0,
              matching_skills: Array.isArray(matchData?.matching_skills) ? matchData.matching_skills : [],
              skill_gaps: Array.isArray(matchData?.skill_gaps) ? matchData.skill_gaps : [],
              ranking_justification: matchData?.ranking_justification ?? '',
              matchRecommendation: matchData?.recommendation ?? '',
            }
          })
        })
        setSelectedCandidateIds(new Set())
        addActivity(`Matched ${toMatch.length} candidates for ${selectedReq.title}`, 'matching')
        setStatusMessage(data?.analysis_summary ?? `Matched ${toMatch.length} candidates`)
      } else {
        setErrorMessage('Could not parse matching results')
      }
    } catch (err: any) {
      setErrorMessage(`Matching failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('matching', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, getSelectedCandidatesInStage, updateCandidates, addActivity, setLoading])

  const handleEvaluate = useCallback(async () => {
    if (!selectedReq) return
    const toEval = getSelectedCandidatesInStage('matched')
    if (toEval.length === 0) {
      setErrorMessage('Select candidates in Matched column first')
      return
    }
    setLoading('evaluation', true)
    setActiveAgentId(AGENT_IDS.EVALUATION)
    setStatusMessage('Generating assessments and evaluating candidates...')
    setErrorMessage('')
    try {
      const candidateData = toEval.map(c => ({ name: c.name, current_role: c.current_role, key_skills: c.key_skills, match_score: c.match_score }))
      const msg = `Generate screening assessment for this role and evaluate these candidates:\n\nRole: ${selectedReq.title}\nRequirements: ${selectedReq.requirements}\n\nCandidates to evaluate:\n${JSON.stringify(candidateData)}\n\nGenerate assessment questions and evaluate each candidate.`
      const result = await callAIAgent(msg, AGENT_IDS.EVALUATION)
      const data = parseAgentResponse(result)
      if (data) {
        const evaluations = Array.isArray(data?.candidate_evaluations) ? data.candidate_evaluations : []
        const questions = Array.isArray(data?.assessment_questions) ? data.assessment_questions : []
        if (questions.length > 0) {
          setAssessmentQuestions(prev => ({ ...prev, [selectedReq.id]: questions }))
        }
        updateCandidates(selectedReq.id, prev => {
          return prev.map(c => {
            if (!toEval.find(tc => tc.id === c.id)) return c
            const evalData = evaluations.find((e: CandidateEvaluation) => e?.name?.toLowerCase() === c.name?.toLowerCase())
            return {
              ...c,
              stage: 'evaluated' as const,
              suitability_score: evalData?.suitability_score ?? 0,
              strengths: Array.isArray(evalData?.strengths) ? evalData.strengths : [],
              weaknesses: Array.isArray(evalData?.weaknesses) ? evalData.weaknesses : [],
              evalRecommendation: evalData?.recommendation ?? '',
              evaluation_notes: evalData?.evaluation_notes ?? '',
            }
          })
        })
        setSelectedCandidateIds(new Set())
        addActivity(`Evaluated ${toEval.length} candidates for ${selectedReq.title}`, 'evaluation')
        setStatusMessage(data?.evaluation_summary ?? `Evaluated ${toEval.length} candidates`)
      } else {
        setErrorMessage('Could not parse evaluation results')
      }
    } catch (err: any) {
      setErrorMessage(`Evaluation failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('evaluation', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, getSelectedCandidatesInStage, updateCandidates, addActivity, setLoading])

  const handleScheduleInterviews = useCallback(async (form: { interviewerEmails: string; dateStart: string; dateEnd: string; timeWindow: string; duration: string }) => {
    if (!selectedReq) return
    const toSchedule = getSelectedCandidatesInStage('evaluated')
    if (toSchedule.length === 0) {
      setErrorMessage('Select candidates in Evaluated column first')
      return
    }
    setLoading('scheduler', true)
    setActiveAgentId(AGENT_IDS.SCHEDULER)
    setStatusMessage('Scheduling interviews via Google Calendar...')
    setErrorMessage('')
    try {
      const candidateNames = toSchedule.map(c => c.name).join(', ')
      const msg = `Schedule interviews for the following candidates:\n\nCandidates: ${candidateNames}\nInterviewer emails: ${form.interviewerEmails}\nPreferred dates: ${form.dateStart} to ${form.dateEnd}\nTime window: ${form.timeWindow}\nDuration: ${form.duration} minutes\n\nFind available slots, create calendar events, and send confirmation emails.`
      const result = await callAIAgent(msg, AGENT_IDS.SCHEDULER)
      const data = parseAgentResponse(result)
      if (data) {
        const scheduled = Array.isArray(data?.scheduled_interviews) ? data.scheduled_interviews : []
        updateCandidates(selectedReq.id, prev => {
          return prev.map(c => {
            if (!toSchedule.find(tc => tc.id === c.id)) return c
            const intData = scheduled.find((s: ScheduledInterview) => s?.candidate_name?.toLowerCase() === c.name?.toLowerCase())
            return {
              ...c,
              stage: 'interview' as const,
              interview: intData ? {
                candidate_name: intData.candidate_name ?? c.name,
                interview_date: intData.interview_date ?? '',
                interview_time: intData.interview_time ?? '',
                duration: intData.duration ?? `${form.duration} min`,
                interviewers: Array.isArray(intData.interviewers) ? intData.interviewers : [form.interviewerEmails],
                meeting_link: intData.meeting_link ?? '',
                status: intData.status ?? 'scheduled',
                confirmation_sent: intData.confirmation_sent ?? false,
              } : undefined,
            }
          })
        })
        setSelectedCandidateIds(new Set())
        setScheduleDialogOpen(false)
        addActivity(`Scheduled interviews for ${toSchedule.length} candidates`, 'interview')
        setStatusMessage(data?.scheduling_summary ?? `Scheduled ${toSchedule.length} interviews`)
      } else {
        setErrorMessage('Could not parse scheduling results')
      }
    } catch (err: any) {
      setErrorMessage(`Scheduling failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('scheduler', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, getSelectedCandidatesInStage, updateCandidates, addActivity, setLoading])

  const handleAnalyzeInterview = useCallback(async () => {
    if (!selectedReq || !detailCandidate) return
    setLoading('analysis', true)
    setActiveAgentId(AGENT_IDS.ANALYSIS)
    setStatusMessage(`Analyzing interview for ${detailCandidate.name}...`)
    setErrorMessage('')
    try {
      const msg = `Analyze the following interview notes for ${detailCandidate.name}:\n\nPosition: ${selectedReq.title}\n\nInterview Notes:\n${interviewNotes}\n\nProvide structured evaluation across Technical Competency, Cultural Fit, Communication Skills, Problem Solving, and Leadership Potential.`
      const result = await callAIAgent(msg, AGENT_IDS.ANALYSIS)
      const data = parseAgentResponse(result)
      if (data) {
        const analysis: InterviewAnalysis = {
          candidate_name: data?.candidate_name ?? detailCandidate.name,
          evaluation_dimensions: Array.isArray(data?.evaluation_dimensions) ? data.evaluation_dimensions : [],
          overall_score: data?.overall_score ?? 0,
          recommendation: data?.recommendation ?? '',
          green_flags: Array.isArray(data?.green_flags) ? data.green_flags : [],
          red_flags: Array.isArray(data?.red_flags) ? data.red_flags : [],
          follow_up_questions: Array.isArray(data?.follow_up_questions) ? data.follow_up_questions : [],
          analysis_summary: data?.analysis_summary ?? '',
        }
        updateCandidates(selectedReq.id, prev => prev.map(c => c.id === detailCandidate.id ? { ...c, stage: 'analyzed' as const, analysis } : c))
        setDetailCandidate(prev => prev ? { ...prev, stage: 'analyzed', analysis } : null)
        setInterviewNotes('')
        addActivity(`Analyzed interview for ${detailCandidate.name}`, 'analysis')
        setStatusMessage(`Interview analysis complete for ${detailCandidate.name}`)
      } else {
        setErrorMessage('Could not parse analysis results')
      }
    } catch (err: any) {
      setErrorMessage(`Analysis failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('analysis', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, detailCandidate, interviewNotes, updateCandidates, addActivity, setLoading])

  const handleNegotiate = useCallback(async () => {
    if (!selectedReq || !detailCandidate) return
    setLoading('compensation', true)
    setActiveAgentId(AGENT_IDS.COMPENSATION)
    setStatusMessage(`Generating compensation proposal for ${detailCandidate.name}...`)
    setErrorMessage('')
    try {
      const msg = `Generate a compensation proposal for:\n\nPosition: ${selectedReq.title}\nDepartment: ${selectedReq.department}\nCandidate: ${detailCandidate.name}\nBudget Range: $${compForm.budgetMin || selectedReq.salaryMin} - $${compForm.budgetMax || selectedReq.salaryMax}\nCandidate Expected Salary: $${compForm.expectedSalary || 'Not specified'}\nBonus Budget: ${compForm.bonusPercent || '15'}%\nLocation: ${selectedReq.location}\n\nProvide market benchmarks and negotiation strategy.`
      const result = await callAIAgent(msg, AGENT_IDS.COMPENSATION)
      const data = parseAgentResponse(result)
      if (data) {
        const proposal: CompensationProposal = {
          base_salary: data?.compensation_proposal?.base_salary ?? 0,
          bonus_percentage: data?.compensation_proposal?.bonus_percentage ?? 0,
          equity_value: data?.compensation_proposal?.equity_value ?? '',
          signing_bonus: data?.compensation_proposal?.signing_bonus ?? 0,
          benefits_summary: data?.compensation_proposal?.benefits_summary ?? '',
          total_compensation: data?.compensation_proposal?.total_compensation ?? 0,
        }
        const market: MarketComparison = {
          percentile_25: data?.market_comparison?.percentile_25 ?? 0,
          percentile_50: data?.market_comparison?.percentile_50 ?? 0,
          percentile_75: data?.market_comparison?.percentile_75 ?? 0,
          offer_percentile: data?.market_comparison?.offer_percentile ?? '',
          market_data_source: data?.market_comparison?.market_data_source ?? '',
        }
        const updates: Partial<PipelineCandidate> = {
          stage: 'offer' as const,
          compensationProposal: proposal,
          marketComparison: market,
          negotiation_points: Array.isArray(data?.negotiation_points) ? data.negotiation_points : [],
          flexibility_areas: Array.isArray(data?.flexibility_areas) ? data.flexibility_areas : [],
          compensation_summary: data?.recommendation_summary ?? '',
        }
        updateCandidates(selectedReq.id, prev => prev.map(c => c.id === detailCandidate.id ? { ...c, ...updates } : c))
        setDetailCandidate(prev => prev ? { ...prev, ...updates } : null)
        addActivity(`Generated compensation proposal for ${detailCandidate.name}`, 'compensation')
        setStatusMessage(`Compensation proposal ready for ${detailCandidate.name}`)
      } else {
        setErrorMessage('Could not parse compensation results')
      }
    } catch (err: any) {
      setErrorMessage(`Compensation analysis failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('compensation', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, detailCandidate, compForm, updateCandidates, addActivity, setLoading])

  const handleSendOffer = useCallback(async () => {
    if (!selectedReq || !detailCandidate) return
    setLoading('offer', true)
    setActiveAgentId(AGENT_IDS.OFFER)
    setStatusMessage(`Drafting and sending offer letter to ${detailCandidate.name}...`)
    setErrorMessage('')
    try {
      const cp = detailCandidate.compensationProposal
      const msg = `Draft and send an offer letter with these details:\n\nCandidate Name: ${detailCandidate.name}\nCandidate Email: ${offerForm.candidateEmail}\nCC: ${offerForm.ccEmail || 'None'}\nPosition: ${selectedReq.title}\nDepartment: ${selectedReq.department}\nStart Date: ${offerForm.startDate}\nBase Salary: $${cp?.base_salary ?? offerForm.baseSalary}\nBonus: ${cp?.bonus_percentage ?? offerForm.bonusPercent}%\nEquity: ${offerForm.equity || cp?.equity_value || 'N/A'}\nSigning Bonus: $${cp?.signing_bonus ?? offerForm.signingBonus}\n\nDraft a professional offer letter and send it via email.`
      const result = await callAIAgent(msg, AGENT_IDS.OFFER)
      const data = parseAgentResponse(result)
      if (data) {
        const letter: OfferLetter = {
          candidate_name: data?.offer_letter?.candidate_name ?? detailCandidate.name,
          position_title: data?.offer_letter?.position_title ?? selectedReq.title,
          department: data?.offer_letter?.department ?? selectedReq.department,
          start_date: data?.offer_letter?.start_date ?? offerForm.startDate,
          compensation_summary: data?.offer_letter?.compensation_summary ?? '',
          letter_body: data?.offer_letter?.letter_body ?? '',
          acceptance_deadline: data?.offer_letter?.acceptance_deadline ?? '',
        }
        const email: EmailStatus = {
          sent_to: data?.email_status?.sent_to ?? offerForm.candidateEmail,
          cc: data?.email_status?.cc ?? offerForm.ccEmail,
          sent_at: data?.email_status?.sent_at ?? 'Now',
          status: data?.email_status?.status ?? 'sent',
        }
        updateCandidates(selectedReq.id, prev => prev.map(c => c.id === detailCandidate.id ? { ...c, offerLetter: letter, emailStatus: email } : c))
        setDetailCandidate(prev => prev ? { ...prev, offerLetter: letter, emailStatus: email } : null)
        addActivity(`Sent offer letter to ${detailCandidate.name}`, 'offer')
        setStatusMessage(data?.delivery_summary ?? `Offer letter sent to ${detailCandidate.name}`)
      } else {
        setErrorMessage('Could not parse offer results')
      }
    } catch (err: any) {
      setErrorMessage(`Offer sending failed: ${err?.message ?? 'Unknown error'}`)
    } finally {
      setLoading('offer', false)
      setActiveAgentId(null)
    }
  }, [selectedReq, detailCandidate, offerForm, updateCandidates, addActivity, setLoading])

  // ─── Create Requisition ─────────────────────────────────
  const handleCreateReq = useCallback((form: Omit<JobRequisition, 'id' | 'createdAt' | 'status'>) => {
    const newReq: JobRequisition = {
      ...form,
      id: genId(),
      status: 'open',
      createdAt: new Date().toISOString().split('T')[0],
    }
    setRequisitions(prev => [newReq, ...prev])
    setSelectedReqId(newReq.id)
    setNewReqOpen(false)
    setActiveView('pipeline')
    addActivity(`Created requisition: ${form.title}`, 'sourcing')
  }, [genId, addActivity])

  // ─── Nav Items ──────────────────────────────────────────
  const navItems = [
    { key: 'dashboard' as const, label: 'Dashboard', icon: <HiOutlineChartBar className="w-5 h-5" /> },
    { key: 'pipeline' as const, label: 'Pipeline', icon: <HiOutlineUsers className="w-5 h-5" /> },
    { key: 'interviews' as const, label: 'Interviews', icon: <HiOutlineCalendar className="w-5 h-5" /> },
    { key: 'offers' as const, label: 'Offers', icon: <HiOutlineDocumentText className="w-5 h-5" /> },
  ]

  // ─── Render ─────────────────────────────────────────────
  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 text-slate-900 font-sans tracking-tight leading-relaxed">
        <div className="flex min-h-screen">
          {/* ═══ SIDEBAR ═══ */}
          <aside className={cn('shrink-0 bg-white/60 backdrop-blur-[16px] border-r border-slate-200 flex flex-col transition-all duration-300', sidebarCollapsed ? 'w-16' : 'w-[260px]')}>
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-[14px] bg-slate-900 text-white flex items-center justify-center shrink-0">
                <HiOutlineBriefcase className="w-5 h-5" />
              </div>
              {!sidebarCollapsed && <span className="font-semibold text-sm truncate">Talent Command</span>}
            </div>
            <Separator />
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map(item => (
                <button key={item.key} onClick={() => setActiveView(item.key)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-sm transition-all duration-200', activeView === item.key ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100')}>
                  {item.icon}
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              ))}
            </nav>
            <Separator />
            {/* Agent Info */}
            {!sidebarCollapsed && (
              <div className="p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2 px-1">AI Agents</p>
                <ScrollArea className="h-[200px]">
                  <div className="space-y-1">
                    {AGENT_INFO.map(agent => (
                      <div key={agent.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs">
                        <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300')} />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-700 truncate">{agent.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{agent.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
            <button onClick={() => setSidebarCollapsed(prev => !prev)} className="p-3 text-slate-400 hover:text-slate-600 transition-colors border-t border-slate-200">
              {sidebarCollapsed ? <HiOutlineChevronRight className="w-5 h-5 mx-auto" /> : <div className="flex items-center gap-2 text-xs"><HiOutlineAdjustments className="w-4 h-4" />Collapse</div>}
            </button>
          </aside>

          {/* ═══ MAIN ═══ */}
          <main className="flex-1 flex flex-col min-w-0">
            {/* Header */}
            <header className="h-14 border-b border-slate-200 bg-white/60 backdrop-blur-[16px] flex items-center justify-between px-6 shrink-0">
              <h1 className="text-base font-semibold text-slate-900">Talent Acquisition Command Center</h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-slate-500">Sample Data</Label>
                  <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
                </div>
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                  <HiOutlineUser className="w-4 h-4 text-slate-500" />
                </div>
              </div>
            </header>

            {/* Status Bar */}
            {(statusMessage || errorMessage) && (
              <div className={cn('px-6 py-2 text-xs flex items-center gap-2 border-b', errorMessage ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200')}>
                {activeAgentId && <span className="animate-spin h-3 w-3 border-2 border-current border-t-transparent rounded-full shrink-0" />}
                <span className="truncate">{errorMessage || statusMessage}</span>
                <button onClick={() => { setStatusMessage(''); setErrorMessage('') }} className="ml-auto shrink-0"><HiOutlineX className="w-3 h-3" /></button>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* ═══ DASHBOARD ═══ */}
              {activeView === 'dashboard' && (
                <div className="space-y-6 max-w-6xl mx-auto">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-semibold">Dashboard</h2>
                      <p className="text-sm text-slate-500">Overview of your recruitment pipeline</p>
                    </div>
                    <Button onClick={() => setNewReqOpen(true)} className="rounded-[14px]">
                      <HiOutlinePlus className="w-4 h-4 mr-1" />New Requisition
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard icon={<HiOutlineBriefcase className="w-6 h-6" />} label="Active Roles" value={requisitions.filter(r => r.status === 'open').length} accent="bg-slate-900" />
                    <StatCard icon={<HiOutlineUsers className="w-6 h-6" />} label="Candidates" value={totalCandidates} accent="bg-teal-600" />
                    <StatCard icon={<HiOutlineCalendar className="w-6 h-6" />} label="Interviews" value={totalInterviews} accent="bg-blue-800" />
                    <StatCard icon={<HiOutlineDocumentText className="w-6 h-6" />} label="Offers" value={totalOffers} accent="bg-amber-500" />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Requisitions List */}
                    <div className="lg:col-span-3 space-y-3">
                      <h3 className="text-sm font-semibold text-slate-700">Active Requisitions</h3>
                      {requisitions.length === 0 ? (
                        <GlassCard className="text-center py-12">
                          <HiOutlineBriefcase className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                          <p className="text-sm text-slate-500 mb-3">No job requisitions yet</p>
                          <Button size="sm" onClick={() => setNewReqOpen(true)} className="rounded-[14px]"><HiOutlinePlus className="w-4 h-4 mr-1" />Create First Requisition</Button>
                        </GlassCard>
                      ) : (
                        <div className="space-y-2">
                          {requisitions.map(req => {
                            const candidates = pipelineCandidates[req.id] ?? []
                            const stages = ['sourced', 'matched', 'evaluated', 'interview', 'analyzed', 'offer']
                            return (
                              <GlassCard key={req.id} className="flex items-center gap-4 hover:shadow-lg" onClick={() => { setSelectedReqId(req.id); setActiveView('pipeline') }}>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-semibold text-slate-900 truncate">{req.title}</p>
                                    <Badge variant="outline" className="text-[10px] shrink-0">{req.department}</Badge>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-1">{req.location} | {req.experienceLevel}</p>
                                  {candidates.length > 0 && (
                                    <div className="flex items-center gap-1 mt-2">
                                      {stages.map(s => {
                                        const count = candidates.filter(c => c.stage === s).length
                                        return (
                                          <div key={s} className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                            <div className={cn('h-full rounded-full transition-all', count > 0 ? 'bg-slate-900' : 'bg-transparent')} style={{ width: count > 0 ? '100%' : '0%' }} />
                                          </div>
                                        )
                                      })}
                                    </div>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-lg font-semibold text-slate-900">{candidates.length}</p>
                                  <p className="text-[10px] text-slate-500">candidates</p>
                                </div>
                                <HiOutlineChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                              </GlassCard>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    {/* Activity Feed */}
                    <div className="lg:col-span-2 space-y-3">
                      <h3 className="text-sm font-semibold text-slate-700">Recent Activity</h3>
                      {activities.length === 0 ? (
                        <GlassCard className="text-center py-8">
                          <HiOutlineClock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="text-xs text-slate-400">No activity yet. Create a requisition to get started.</p>
                        </GlassCard>
                      ) : (
                        <ScrollArea className="h-[320px]">
                          <div className="space-y-2 pr-2">
                            {activities.map(a => (
                              <GlassCard key={a.id} className="p-3 flex items-start gap-3">
                                <span className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', a.type === 'sourcing' ? 'bg-blue-500' : a.type === 'matching' ? 'bg-teal-500' : a.type === 'evaluation' ? 'bg-amber-500' : a.type === 'interview' ? 'bg-purple-500' : a.type === 'compensation' ? 'bg-emerald-500' : 'bg-slate-500')} />
                                <div className="min-w-0">
                                  <p className="text-xs text-slate-700">{a.text}</p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">{a.time}</p>
                                </div>
                              </GlassCard>
                            ))}
                          </div>
                        </ScrollArea>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ═══ PIPELINE ═══ */}
              {activeView === 'pipeline' && (
                <div className="space-y-4">
                  {/* Requisition Selector */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Select value={selectedReqId ?? ''} onValueChange={v => setSelectedReqId(v)}>
                        <SelectTrigger className="w-[300px] rounded-[14px]"><SelectValue placeholder="Select a requisition" /></SelectTrigger>
                        <SelectContent>
                          {requisitions.map(r => <SelectItem key={r.id} value={r.id}>{r.title} - {r.department}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" onClick={() => setNewReqOpen(true)} className="rounded-[14px]"><HiOutlinePlus className="w-4 h-4" /></Button>
                    </div>
                  </div>

                  {!selectedReq ? (
                    <GlassCard className="text-center py-16">
                      <HiOutlineClipboardDocumentList className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p className="text-sm text-slate-500 mb-3">Select or create a job requisition to view the pipeline</p>
                      <Button onClick={() => setNewReqOpen(true)} className="rounded-[14px]"><HiOutlinePlus className="w-4 h-4 mr-1" />Create Requisition</Button>
                    </GlassCard>
                  ) : (
                    <>
                      {/* Job Details */}
                      <GlassCard className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-semibold">{selectedReq.title}</h3>
                            <p className="text-xs text-slate-500">{selectedReq.department} | {selectedReq.location} | {selectedReq.experienceLevel}</p>
                          </div>
                          <div className="text-right text-xs text-slate-500">
                            <p>Salary: {formatCurrency(Number(selectedReq.salaryMin) || 0)} - {formatCurrency(Number(selectedReq.salaryMax) || 0)}</p>
                            <p>Created: {selectedReq.createdAt}</p>
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">{selectedReq.requirements}</p>
                      </GlassCard>

                      {/* Pipeline Board */}
                      <div className="flex gap-4 overflow-x-auto pb-4">
                        <PipelineColumn
                          title="Sourced" icon={<HiOutlineSearch />}
                          candidates={byStageFn('sourced')}
                          loading={!!loadingStates['sourcing']}
                          loadingText="Sourcing..."
                          actionLabel="Source Candidates"
                          onAction={handleSource}
                          selectedIds={selectedCandidateIds}
                          onToggleSelect={toggleCandidateSelect}
                          onViewCandidate={c => { setDetailCandidate(c); setDetailOpen(true) }}
                          stageColor="bg-blue-500"
                        />
                        <PipelineColumn
                          title="Matched" icon={<HiOutlineStar />}
                          candidates={byStageFn('matched')}
                          loading={!!loadingStates['matching']}
                          loadingText="Matching..."
                          actionLabel="Match & Rank"
                          onAction={handleMatch}
                          actionDisabled={getSelectedCandidatesInStage('sourced').length === 0}
                          selectedIds={selectedCandidateIds}
                          onToggleSelect={toggleCandidateSelect}
                          onViewCandidate={c => { setDetailCandidate(c); setDetailOpen(true) }}
                          stageColor="bg-teal-500"
                        />
                        <PipelineColumn
                          title="Evaluated" icon={<HiOutlineClipboardDocumentList />}
                          candidates={byStageFn('evaluated')}
                          loading={!!loadingStates['evaluation']}
                          loadingText="Evaluating..."
                          actionLabel="Evaluate"
                          onAction={handleEvaluate}
                          actionDisabled={getSelectedCandidatesInStage('matched').length === 0}
                          selectedIds={selectedCandidateIds}
                          onToggleSelect={toggleCandidateSelect}
                          onViewCandidate={c => { setDetailCandidate(c); setDetailOpen(true) }}
                          stageColor="bg-amber-500"
                        />
                        <PipelineColumn
                          title="Interview" icon={<HiOutlineCalendar />}
                          candidates={byStageFn('interview')}
                          loading={!!loadingStates['scheduler']}
                          loadingText="Scheduling..."
                          actionLabel="Schedule"
                          onAction={() => setScheduleDialogOpen(true)}
                          actionDisabled={getSelectedCandidatesInStage('evaluated').length === 0}
                          selectedIds={selectedCandidateIds}
                          onToggleSelect={toggleCandidateSelect}
                          onViewCandidate={c => { setDetailCandidate(c); setDetailOpen(true) }}
                          stageColor="bg-purple-500"
                        />
                        <PipelineColumn
                          title="Analyzed" icon={<HiOutlineChartBar />}
                          candidates={byStageFn('analyzed')}
                          loading={false}
                          loadingText=""
                          selectedIds={selectedCandidateIds}
                          onToggleSelect={toggleCandidateSelect}
                          onViewCandidate={c => { setDetailCandidate(c); setDetailOpen(true) }}
                          stageColor="bg-indigo-500"
                        />
                        <PipelineColumn
                          title="Offer" icon={<HiOutlineDocumentText />}
                          candidates={byStageFn('offer')}
                          loading={false}
                          loadingText=""
                          selectedIds={selectedCandidateIds}
                          onToggleSelect={toggleCandidateSelect}
                          onViewCandidate={c => { setDetailCandidate(c); setDetailOpen(true) }}
                          stageColor="bg-emerald-500"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ═══ INTERVIEWS ═══ */}
              {activeView === 'interviews' && (
                <div className="space-y-6 max-w-5xl mx-auto">
                  <div>
                    <h2 className="text-xl font-semibold">Interviews</h2>
                    <p className="text-sm text-slate-500">View all scheduled and completed interviews</p>
                  </div>
                  {(() => {
                    const allInterviewCandidates = Object.entries(pipelineCandidates).flatMap(([reqId, candidates]) => {
                      if (!Array.isArray(candidates)) return []
                      const req = requisitions.find(r => r.id === reqId)
                      return candidates.filter(c => c.stage === 'interview' || c.stage === 'analyzed').map(c => ({ ...c, jobTitle: req?.title ?? 'Unknown Role' }))
                    })
                    if (allInterviewCandidates.length === 0) {
                      return (
                        <GlassCard className="text-center py-16">
                          <HiOutlineCalendar className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                          <p className="text-sm text-slate-500">No interviews scheduled yet</p>
                          <p className="text-xs text-slate-400 mt-1">Go to a pipeline and schedule interviews for evaluated candidates</p>
                        </GlassCard>
                      )
                    }
                    return (
                      <div className="space-y-3">
                        {allInterviewCandidates.map(c => (
                          <GlassCard key={c.id} className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                              <HiOutlineUser className="w-5 h-5 text-slate-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate">{c.name}</p>
                              <p className="text-xs text-slate-500">{c.jobTitle}</p>
                            </div>
                            {c.interview && (
                              <div className="text-right text-xs shrink-0">
                                <p className="font-medium">{c.interview.interview_date}</p>
                                <p className="text-slate-500">{c.interview.interview_time} ({c.interview.duration})</p>
                              </div>
                            )}
                            <Badge className={cn('shrink-0 text-xs', c.stage === 'analyzed' ? 'bg-emerald-100 text-emerald-800' : c.interview?.status === 'confirmed' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800')}>
                              {c.stage === 'analyzed' ? 'Analyzed' : c.interview?.status ?? 'Scheduled'}
                            </Badge>
                            {c.analysis && (
                              <Badge variant="outline" className="text-xs shrink-0">{c.analysis.overall_score}/100</Badge>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => { setDetailCandidate(c); setDetailOpen(true); const reqId = Object.entries(pipelineCandidates).find(([, cs]) => Array.isArray(cs) && cs.some(pc => pc.id === c.id))?.[0]; if (reqId) setSelectedReqId(reqId); }} className="text-xs shrink-0">
                              View
                            </Button>
                          </GlassCard>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* ═══ OFFERS ═══ */}
              {activeView === 'offers' && (
                <div className="space-y-6 max-w-5xl mx-auto">
                  <div>
                    <h2 className="text-xl font-semibold">Offers</h2>
                    <p className="text-sm text-slate-500">Track compensation proposals and offer letters</p>
                  </div>
                  {(() => {
                    const allOfferCandidates = Object.entries(pipelineCandidates).flatMap(([reqId, candidates]) => {
                      if (!Array.isArray(candidates)) return []
                      const req = requisitions.find(r => r.id === reqId)
                      return candidates.filter(c => c.stage === 'offer').map(c => ({ ...c, jobTitle: req?.title ?? 'Unknown Role' }))
                    })
                    if (allOfferCandidates.length === 0) {
                      return (
                        <GlassCard className="text-center py-16">
                          <HiOutlineCurrencyDollar className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                          <p className="text-sm text-slate-500">No offers generated yet</p>
                          <p className="text-xs text-slate-400 mt-1">Complete the pipeline stages to generate compensation proposals</p>
                        </GlassCard>
                      )
                    }
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {allOfferCandidates.map(c => (
                          <GlassCard key={c.id} className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-semibold">{c.name}</p>
                                <p className="text-xs text-slate-500">{c.jobTitle}</p>
                              </div>
                              {c.emailStatus ? (
                                <Badge className="bg-emerald-100 text-emerald-800 text-xs">Sent</Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs">Draft</Badge>
                              )}
                            </div>
                            {c.compensationProposal && (
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div><span className="text-slate-500">Base</span><p className="font-semibold text-base">{formatCurrency(c.compensationProposal.base_salary)}</p></div>
                                <div><span className="text-slate-500">Total</span><p className="font-semibold text-base text-emerald-700">{formatCurrency(c.compensationProposal.total_compensation)}</p></div>
                              </div>
                            )}
                            {c.marketComparison && (
                              <div className="text-xs text-slate-500">
                                Offer at {c.marketComparison.offer_percentile} market percentile
                              </div>
                            )}
                            <Button size="sm" variant="outline" className="w-full rounded-[14px] text-xs" onClick={() => { setDetailCandidate(c); setDetailOpen(true); const reqId = Object.entries(pipelineCandidates).find(([, cs]) => Array.isArray(cs) && cs.some(pc => pc.id === c.id))?.[0]; if (reqId) setSelectedReqId(reqId); }}>
                              {c.offerLetter ? 'View Offer Details' : 'Send Offer Letter'}
                            </Button>
                          </GlassCard>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>
          </main>
        </div>

        {/* ═══ DIALOGS & SHEETS ═══ */}
        <CandidateDetailSheet
          candidate={detailCandidate}
          open={detailOpen}
          onClose={() => { setDetailOpen(false); setDetailCandidate(null) }}
          job={selectedReq}
          onAnalyze={handleAnalyzeInterview}
          onNegotiate={handleNegotiate}
          onSendOffer={handleSendOffer}
          loadingStates={loadingStates}
          interviewNotes={interviewNotes}
          setInterviewNotes={setInterviewNotes}
          compForm={compForm}
          setCompForm={setCompForm}
          offerForm={offerForm}
          setOfferForm={setOfferForm}
          assessmentQuestions={currentQuestions}
        />

        <InterviewSchedulerDialog
          open={scheduleDialogOpen}
          onClose={() => setScheduleDialogOpen(false)}
          candidates={getSelectedCandidatesInStage('evaluated')}
          job={selectedReq}
          onSchedule={handleScheduleInterviews}
          loading={!!loadingStates['scheduler']}
        />

        <NewRequisitionDialog
          open={newReqOpen}
          onClose={() => setNewReqOpen(false)}
          onSave={handleCreateReq}
        />
      </div>
    </ErrorBoundary>
  )
}
