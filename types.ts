export type LeadStatus =
  | "new"
  | "contacted"
  | "replied"
  | "interested"
  | "meeting"
  | "proposal"
  | "closed"

export type MessageStatus = LeadStatus

export interface WebsiteAnalysis {
  score: number
  design: number
  mobile: number
  speed: number
  ux: number
  trust: number
  leadGen: number
  cta: number
  strengths: string[]
  weaknesses: string[]
  suggestions: string[]
  analyzedAt: string
}

export interface MessageRecord {
  id: string
  leadId: string
  variant: "warm" | "direct" | "authority"
  body: string
  createdAt: string
  sentAt?: string
}

export interface TimelineEvent {
  id: string
  at: string
  label: string
  note?: string
}

export interface Lead {
  id: string
  fullName: string
  businessName: string
  whatsapp: string
  website: string
  industry: string
  location: string
  notes: string
  status: LeadStatus
  createdAt: string
  lastContactAt?: string
  analysis?: WebsiteAnalysis
  messages: MessageRecord[]
  timeline: TimelineEvent[]
}

export const STATUS_META: Record<LeadStatus, { label: string; description: string; color: string; dot: string }> = {
  new:        { label: "New Lead",          description: "Just added",            color: "#9aa3b6", dot: "bg-slate-400" },
  contacted:  { label: "Contacted",         description: "Initial outreach sent", color: "#e6b84c", dot: "bg-amber-400" },
  replied:    { label: "Replied",           description: "They responded",        color: "#60a5fa", dot: "bg-sky-400" },
  interested: { label: "Interested",        description: "Qualified interest",    color: "#a78bfa", dot: "bg-violet-400" },
  meeting:    { label: "Meeting Scheduled", description: "Call booked",           color: "#34d399", dot: "bg-emerald-400" },
  proposal:   { label: "Proposal Sent",     description: "Proposal delivered",    color: "#fb923c", dot: "bg-orange-400" },
  closed:     { label: "Closed Client",     description: "Won & paid",            color: "#ff6b2c", dot: "bg-forge-500" },
}

export const STATUS_ORDER: LeadStatus[] = ["new","contacted","replied","interested","meeting","proposal","closed"]
