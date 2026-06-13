import { useEffect, useMemo, useState } from "react"
import { 
  LayoutDashboard, Users, KanbanSquare, MessageCircle,
  Sparkles, Search, Plus, ChevronRight, ExternalLink, Send, Copy,
  X, Check, Trash2, Edit3,
  Globe, Smartphone, Zap, ShieldCheck, MousePointerClick, TrendingUp,
  Filter, MessageSquareText, ArrowUpRight, ChevronDown
} from "lucide-react"
import { Toaster, toast } from "sonner"
import { cn } from "./utils/cn"
import type { Lead, LeadStatus, MessageRecord, WebsiteAnalysis } from "./lib/types"
import { STATUS_META, STATUS_ORDER } from "./lib/types"
import { seedLeads, analyzeWebsite, generateMessagesForLead, STORAGE_KEY, inferLeadFromWebsite } from "./lib/forge"

type View = "dashboard" | "leads" | "pipeline" | "outreach" | "analyzer"

const OWNER = {
  name: "Elisha Boaz Magembe",
  title: "Founder & AI Business Systems Developer",
  whatsapp: "+255760629881",
}

function waLink(number: string, text: string) {
  const clean = number.replace(/[^\d]/g, "")
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`
}

function initials(name: string) {
  return name.split(" ").map(s=>s[0]).slice(0,2).join("").toUpperCase()
}

function ScoreRing({ value, size=70, label }:{ value:number, size?:number, label?:string }) {
  const r = (size-12)/2
  const c = 2*Math.PI*r
  const off = c*(1-value/100)
  const color = value >= 78 ? "#34d399" : value >= 60 ? "#eab308" : "#ff6b2c"
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} stroke="#232337" strokeWidth="8" fill="none"/>
        <circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth="8" fill="none"
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 700ms ease" }}/>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[18px] font-[600] tracking-tight">{value}</span>
        {label && <span className="text-[10px] text-zinc-400 -mt-0.5">{label}</span>}
      </div>
    </div>
  )
}

export default function App() {
  const [view, setView] = useState<View>("dashboard")
  const [leads, setLeads] = useState<Lead[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) { try { return JSON.parse(raw) } catch {} }
    return seedLeads()
  })
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all")
  const [industryFilter, setIndustryFilter] = useState<string>("all")
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)
  const [leadEditorOpen, setLeadEditorOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [outreachLeadId, setOutreachLeadId] = useState<string | null>(null)

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(leads)) }, [leads])

  const selectedLead = useMemo(() => leads.find(l=>l.id===selectedLeadId) || null, [selectedLeadId, leads])
  const outreachLead = useMemo(() => leads.find(l=>l.id===outreachLeadId) || leads[0] || null, [outreachLeadId, leads])

  const industries = useMemo(() => Array.from(new Set(leads.map(l=>l.industry))).sort(), [leads])

  const filteredLeads = useMemo(() => {
    return leads.filter(l => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false
      if (industryFilter !== "all" && l.industry !== industryFilter) return false
      if (!query) return true
      const q = query.toLowerCase()
      return [l.fullName, l.businessName, l.website, l.location, l.industry].some(v => v.toLowerCase().includes(q))
    })
  }, [leads, query, statusFilter, industryFilter])

  // Stats
  const stats = useMemo(() => {
    const total = leads.length
    const messagesSent = leads.reduce((a,l)=> a + l.messages.filter(m=>m.sentAt).length, 0)
    const replied = leads.filter(l=> ["replied","interested","meeting","proposal","closed"].includes(l.status)).length
    const interested = leads.filter(l=> ["interested","meeting","proposal","closed"].includes(l.status)).length
    const meetings = leads.filter(l=> ["meeting","proposal","closed"].includes(l.status)).length
    const closed = leads.filter(l=> l.status === "closed").length
    const conversion = total ? Math.round((closed/total)*1000)/10 : 0
    return { total, messagesSent, replied, interested, meetings, closed, conversion }
  }, [leads])

  const updateLead = (id: string, patch: Partial<Lead>, pushTimeline?: {label:string; note?:string}) => {
    setLeads(prev => prev.map(l => {
      if (l.id !== id) return l
      const next = { ...l, ...patch }
      if (pushTimeline) {
        next.timeline = [...l.timeline, { id: Math.random().toString(36).slice(2), at: new Date().toISOString(), label: pushTimeline.label, note: pushTimeline.note }]
      }
      return next
    }))
  }

  const deleteLead = (id: string) => {
    setLeads(prev => prev.filter(l=>l.id!==id))
    if (selectedLeadId === id) setSelectedLeadId(null)
    toast("Lead removed")
  }

  const moveLeadStatus = (id: string, dir: 1|-1) => {
    const lead = leads.find(l=>l.id===id); if (!lead) return
    const idx = STATUS_ORDER.indexOf(lead.status)
    const nextIdx = Math.min(STATUS_ORDER.length-1, Math.max(0, idx+dir))
    const nextStatus = STATUS_ORDER[nextIdx]
    if (nextStatus === lead.status) return
    updateLead(id, { status: nextStatus }, { label: STATUS_META[nextStatus].label })
    toast.success(`Moved to ${STATUS_META[nextStatus].label}`)
  }

  const openNewLead = () => { setEditingLead(null); setLeadEditorOpen(true) }
  const openEditLead = (l: Lead) => { setEditingLead(l); setLeadEditorOpen(true) }

  return (
    <div className="min-h-screen bg-[#0d0d13] text-zinc-200 relative overflow-x-hidden">
      <Toaster richColors theme="dark" position="top-right" />
      {/* Background accents */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 right-0 w-[1040px] h-[640px] opacity-[.17]"
          style={{background:"radial-gradient(60% 80% at 70% 20%, rgba(255,107,44,.57) 0%, rgba(255,107,44,.10) 38%, rgba(17,16,24,0) 72%)"}}/>
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-zinc-700/40 to-transparent"/>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.028)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.020)_1px,transparent_1px)] bg-[size:74px_74px] [mask-image:radial-gradient(ellipse_82%_58%_at_50%_-10%,#000_35%,transparent_78%)]"/>
      </div>

      <div className="relative mx-auto max-w-[1240px] px-5 lg:px-10 py-7 lg:py-10">
        {/* Header */}
        <header className="flex flex-wrap items-center gap-5 justify-between">
          <div className="flex items-center gap-4">
            <div className="h-11 w-11 rounded-[16px] bg-[#161622] ring-1 ring-white/[0.10] shadow-[inset_0_1px_0_rgba(255,255,255,.06),0_12px_30px_rgba(0,0,0,.45)] flex items-center justify-center">
              <span className="text-[18px] font-display font-700 tracking-tight text-forge-400">LF</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <div className="text-[20px] font-[650] tracking-tight text-zinc-100">LeadForge AI</div>
                <div className="hidden sm:block text-[11.5px] text-zinc-500">v2.1 • East Africa</div>
              </div>
              <div className="text-[12.7px] text-zinc-400 -mt-0.5">Turn Cold Businesses Into Paying Clients</div>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-1 justify-end">
            <div className="hidden md:flex items-center gap-2 w-[360px] max-w-full px-3.5 h-11 rounded-full bg-[#15151e]/80 backdrop-blur-md ring-1 ring-white/[0.07]">
              <Search className="w-4 h-4 text-zinc-500"/>
              <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search leads, businesses, domains…" className="bg-transparent outline-none text-[13.5px] w-full placeholder-zinc-500"/>
              <div className="text-[10.6px] text-zinc-500 font-mono">⌘K</div>
            </div>
            <a href={waLink(OWNER.whatsapp, "Hi Elisha, I'm testing LeadForge AI — love it.")}
               target="_blank"
               className="text-[12.3px] text-zinc-300 hover:text-white transition px-3 h-9 rounded-full bg-white/[0.035] ring-1 ring-white/[0.08] flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-forge-400"/>WhatsApp Support
            </a>
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-forge-500 to-[#e34b16] flex items-center justify-center text-[12px] font-[650] text-white shadow">EB</div>
          </div>
        </header>

        {/* Top nav pills */}
        <nav className="mt-7 flex flex-wrap items-center gap-2 text-[13.1px]">
          {([
            ["dashboard", "Dashboard", LayoutDashboard],
            ["leads", "Leads", Users],
            ["pipeline", "Pipeline", KanbanSquare],
            ["outreach", "Outreach", MessageSquareText],
            ["analyzer", "AI Analyzer", Sparkles],
          ] as const).map(([key,label,Icon])=>(
            <button key={key}
              onClick={()=>setView(key as View)}
              className={cn(
                "px-3.5 h-9 rounded-full ring-1 transition flex items-center gap-2",
                view===key
                  ? "bg-[#ff6b2c]/13 text-[#ffc2a6] ring-[#ff6830]/35"
                  : "bg-white/[0.025] text-zinc-400 ring-white/[0.07] hover:text-zinc-200 hover:bg-white/[0.045]"
              )}>
              <Icon className="w-3.5 h-3.5"/>{label}
            </button>
          ))}
          <div className="flex-1"/>
          <button onClick={openNewLead} className="px-3.5 h-9 rounded-full bg-white text-[#14141d] font-[600] text-[13px] flex items-center gap-1.5 hover:bg-zinc-200 transition">
            <Plus className="w-4 h-4"/> New Lead
          </button>
        </nav>

        {/* Main content */}
        <main className="mt-7">
          {view === "dashboard" && (
            <DashboardView stats={stats} leads={leads} setView={setView} openLead={setSelectedLeadId} />
          )}

          {view === "leads" && (
            <LeadsView
              leads={filteredLeads}
              query={query} setQuery={setQuery}
              statusFilter={statusFilter} setStatusFilter={setStatusFilter}
              industryFilter={industryFilter} setIndustryFilter={setIndustryFilter}
              industries={industries}
              onOpen={(id:string)=>setSelectedLeadId(id)}
              onEdit={openEditLead}
              onDelete={deleteLead}
              onNew={openNewLead}
            />
          )}

          {view === "pipeline" && (
            <PipelineView leads={leads} onOpen={setSelectedLeadId} onMove={moveLeadStatus}/>
          )}

          {view === "outreach" && outreachLead && (
            <OutreachView
              leads={leads}
              lead={outreachLead}
              onSelectLead={setOutreachLeadId}
              onUpdateLead={updateLead}
              onOpenProfile={setSelectedLeadId}
            />
          )}

          {view === "analyzer" && (
            <AnalyzerView onSaveAnalysis={(leadId, analysis)=>{
              updateLead(leadId, { analysis }, { label: "Website re-analyzed" })
              toast.success("Analysis saved to lead")
            }} leads={leads}/>
          )}
        </main>

        <footer className="mt-16 pt-7 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-[12.2px] text-zinc-500">
          <div>© {new Date().getFullYear()} LeadForge AI • Built by <span className="text-zinc-300">{OWNER.name}</span> — {OWNER.title}</div>
          <div className="flex items-center gap-5">
            <span>Tanzania • Kenya • Uganda</span>
            <a href={waLink(OWNER.whatsapp, "Hey Elisha, interested in LeadForge AI")} target="_blank" className="text-zinc-300 hover:text-white flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-forge-400"/> {OWNER.whatsapp}</a>
          </div>
        </footer>
      </div>

      {selectedLead && (
        <LeadDrawer lead={selectedLead} onClose={()=>setSelectedLeadId(null)} onChange={(patch)=>updateLead(selectedLead.id, patch)} />
      )}

      {leadEditorOpen && (
        <LeadEditor
          lead={editingLead}
          industries={industries}
          onClose={()=>setLeadEditorOpen(false)}
          onSave={(leadData)=>{
            if (editingLead) {
              updateLead(editingLead.id, leadData, { label: "Lead updated"})
              toast.success("Lead updated")
            } else {
              const newLead: Lead = {
                id: Math.random().toString(36).slice(2,10),
                fullName: leadData.fullName!,
                businessName: leadData.businessName!,
                whatsapp: leadData.whatsapp!,
                website: leadData.website!,
                industry: leadData.industry!,
                location: leadData.location || "",
                notes: leadData.notes || "",
                status: "new",
                createdAt: new Date().toISOString(),
                messages: [],
                timeline: [{ id: Math.random().toString(36).slice(2), at: new Date().toISOString(), label: "Lead added" }],
                analysis: leadData.analysis as any
              }
              setLeads(p=>[newLead, ...p])
              toast.success("Lead added • analysis saved")
            }
            setLeadEditorOpen(false)
          }}
          onDelete={editingLead ? ()=> { deleteLead(editingLead.id); setLeadEditorOpen(false)} : undefined }
        />
      )}
    </div>
  )
}

function KpiCard({ label, value, sub }: { label:string; value:string; sub:string }) {
  return (
    <div className="rounded-[22px] bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.017))] ring-1 ring-white/[0.08] px-5 pt-4 pb-4 shadow-[0_14px_40px_rgba(0,0,0,.42)]">
      <div className="text-[11.6px] text-zinc-400">{label}</div>
      <div className="text-[30px] tracking-tight font-[650] text-zinc-100">{value}</div>
      <div className="text-[11.4px] text-zinc-500">{sub}</div>
    </div>
  )
}

function DashboardView({ stats, leads, setView, openLead }:{stats:any; leads:Lead[]; setView:(v:View)=>void; openLead:(id:string)=>void}) {
  const recent = [...leads].sort((a,b)=> +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0,6)
  const pipelineCounts = STATUS_ORDER.map(s => ({ s, c: leads.filter(l=>l.status===s).length }))
  const maxC = Math.max(1, ...pipelineCounts.map(p=>p.c))
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3.5">
        <KpiCard label="Total Leads" value={stats.total.toString()} sub="+6 this week"/>
        <KpiCard label="Messages Sent" value={stats.messagesSent.toString()} sub={`${Math.round(stats.messagesSent/Math.max(1,stats.total)*10)/10} / lead`}/>
        <KpiCard label="Replies Received" value={stats.replied.toString()} sub={`${Math.round(stats.replied/Math.max(1,stats.total)*100)}% reply rate`}/>
        <KpiCard label="Interested" value={stats.interested.toString()} sub="Qualified prospects"/>
        <KpiCard label="Meetings" value={stats.meetings.toString()} sub="Booked calls"/>
        <KpiCard label="Closed Clients" value={stats.closed.toString()} sub="Won • TZ & KE"/>
        <KpiCard label="Conversion" value={`${stats.conversion}%`} sub="Lead → Client"/>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] p-5 shadow-[0_28px_80px_rgba(0,0,0,.53)]">
          <div className="flex items-center justify-between">
            <div className="text-[15.5px] font-[600]">Pipeline health</div>
            <button onClick={()=>setView("pipeline")} className="text-[12.4px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1">Open pipeline <ChevronRight className="w-3.5 h-3.5"/></button>
          </div>
          <div className="mt-5 grid grid-cols-7 gap-3 text-center">
            {pipelineCounts.map(({s,c})=>(
              <div key={s}>
                <div className="h-[132px] bg-[#13131d] rounded-[14px] ring-1 ring-white/[0.05] flex items-end justify-center pb-2">
                  <div className="w-7 rounded-md bg-gradient-to-t from-forge-600/90 to-forge-400/90" style={{ height: `${26 + (c/maxC)*84}px` }} />
                </div>
                <div className="text-[20px] font-[640] mt-2">{c}</div>
                <div className="text-[10.8px] text-zinc-500 leading-tight">{STATUS_META[s].label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] p-5 shadow-[0_28px_80px_rgba(0,0,0,.53)]">
          <div className="text-[15.5px] font-[600]">WhatsApp Outreach Center</div>
          <div className="mt-3 text-[13.3px] text-zinc-400">AI-personalized messages using live website analysis. 3 distinct tones per lead.</div>
          <div className="mt-4 rounded-[16px] bg-[#11111d]/80 ring-1 ring-white/[0.06] px-4 py-3 text-[12.9px] leading-relaxed text-zinc-300">
            “Hi Neema — this is Elisha from LeadForge AI. I audited Serenity Spa … biggest quick win is no sticky WhatsApp CTA … built 2 similar sites last month …”
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={()=>setView("outreach")} className="px-3 py-1.5 rounded-full bg-forge-500 text-white text-[12.4px] font-[600]">Generate message</button>
            <button onClick={()=>setView("analyzer")} className="px-3 py-1.5 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] text-[12.4px]">Run AI analysis</button>
          </div>
        </div>
      </div>

      <div className="rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] shadow-[0_28px_80px_rgba(0,0,0,.53)]">
        <div className="px-5 pt-4 pb-3 flex items-center justify-between">
          <div className="text-[15.5px] font-[600]">Recent leads</div>
          <button onClick={()=>setView("leads")} className="text-[12.4px] text-zinc-400 hover:text-zinc-200">View all</button>
        </div>
        <div className="px-2 pb-2 overflow-x-auto scrollbar-thin">
          <table className="w-full text-[13.2px]">
            <thead className="text-zinc-500">
              <tr className="[&>th]:text-left [&>th]:font-[500] [&>th]:px-3 [&>th]:py-2">
                <th>Business</th><th>Contact</th><th>Industry</th><th>Score</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {recent.map(l=>(
                <tr key={l.id} className="border-t border-white/[0.065] hover:bg-white/[0.022]">
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="font-[550] text-zinc-200">{l.businessName}</div>
                    <div className="text-zinc-500 text-[12.2px]">{new URL(l.website).hostname}</div>
                  </td>
                  <td className="px-3 py-3 text-zinc-300">
                    {l.fullName}<div className="text-zinc-500 text-[12.2px]">{l.location}</div>
                  </td>
                  <td className="px-3 py-3 text-zinc-400">{l.industry}</td>
                  <td className="px-3 py-3"><span className={cn("font-[600]", (l.analysis?.score ?? 0) >= 70 ? "text-emerald-400" : (l.analysis?.score ?? 0) >= 55 ? "text-amber-400" : "text-orange-400")}>{l.analysis?.score ?? "—"}</span></td>
                  <td className="px-3 py-3"><StatusBadge status={l.status}/></td>
                  <td className="px-3 py-3 text-right"><button onClick={()=>openLead(l.id)} className="text-[12.3px] text-zinc-400 hover:text-zinc-100">Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }:{ status: LeadStatus }) {
  const m = STATUS_META[status]
  return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.045] ring-1 ring-white/[0.09] text-[11.5px] text-zinc-300">
    <span className={cn("w-1.5 h-1.5 rounded-full", m.dot)} />{m.label}
  </span>
}

function LeadsView({
  leads, query, setQuery, statusFilter, setStatusFilter, industryFilter, setIndustryFilter, industries,
  onOpen, onEdit, onDelete, onNew
}: any) {
  return (
    <div className="rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] shadow-[0_28px_80px_rgba(0,0,0,.53)]">
      <div className="px-4 sm:px-5 pt-4 pb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-full bg-[#13131d] ring-1 ring-white/[0.07] px-3 h-10 w-full sm:w-[370px]">
          <Search className="w-4 h-4 text-zinc-500"/>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search leads…" className="bg-transparent outline-none text-[13.4px] w-full placeholder-zinc-500"/>
        </div>
        <div className="flex items-center gap-2 text-[12.6px] ml-auto">
          <Filter className="w-3.5 h-3.5 text-zinc-500"/>
          <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value as any)}
            className="bg-[#13131d] ring-1 ring-white/[0.08] rounded-full px-3 h-9 outline-none text-zinc-300">
            <option value="all">All statuses</option>
            {STATUS_ORDER.map(s=> <option key={s} value={s}>{STATUS_META[s].label}</option>)}
          </select>
          <select value={industryFilter} onChange={e=>setIndustryFilter(e.target.value)}
            className="bg-[#13131d] ring-1 ring-white/[0.08] rounded-full px-3 h-9 outline-none text-zinc-300">
            <option value="all">All industries</option>
            {industries.map((i:string)=> <option key={i} value={i}>{i}</option>)}
          </select>
          <button onClick={onNew} className="ml-2 px-3 h-9 rounded-full bg-white text-[#15151d] text-[12.8px] font-[600]">Add lead</button>
        </div>
      </div>

      <div className="px-2 pb-2 overflow-x-auto scrollbar-thin">
        <table className="w-full text-[13.4px]">
          <thead className="text-zinc-500">
            <tr className="[&>th]:text-left [&>th]:font-[500] [&>th]:px-3 [&>th]:py-2.5">
              <th>Lead</th><th>Business / Site</th><th>WhatsApp</th><th>Industry</th><th>Score</th><th>Status</th><th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l:Lead)=>(
              <tr key={l.id} className="border-t border-white/[0.07] hover:bg-white/[0.023]">
                <td className="px-3 py-[14px]">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#1d1d2a] ring-1 ring-white/[0.08] flex items-center justify-center text-[11.5px] font-[600] text-zinc-300">{initials(l.fullName)}</div>
                    <div>
                      <div className="font-[560] text-zinc-200">{l.fullName}</div>
                      <div className="text-zinc-500 text-[12.1px]">{l.location}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-[14px]">
                  <div className="text-zinc-200">{l.businessName}</div>
                  <a className="text-zinc-500 text-[12.1px] hover:text-zinc-300 inline-flex items-center gap-1" href={l.website} target="_blank">{new URL(l.website).hostname} <ExternalLink className="w-3 h-3"/></a>
                </td>
                <td className="px-3 py-[14px] text-zinc-300">{l.whatsapp}</td>
                <td className="px-3 py-[14px] text-zinc-400">{l.industry}</td>
                <td className="px-3 py-[14px] font-[620]">{l.analysis ? <span className={l.analysis.score >= 70 ? "text-emerald-400" : l.analysis.score >= 55 ? "text-amber-300":"text-orange-400"}>{l.analysis.score}</span> : <span className="text-zinc-500">—</span>}</td>
                <td className="px-3 py-[14px]"><StatusBadge status={l.status}/></td>
                <td className="px-3 py-[14px]">
                  <div className="flex justify-end gap-1.5">
                    <button onClick={()=>onOpen(l.id)} className="px-2.5 py-1.5 rounded-full bg-white/[0.045] ring-1 ring-white/[0.09] text-[11.7px] text-zinc-300 hover:text-white">Open</button>
                    <button onClick={()=>onEdit(l)} className="px-2.5 py-1.5 rounded-full bg-white/[0.045] ring-1 ring-white/[0.09] text-zinc-400 hover:text-zinc-200"><Edit3 className="w-3.5 h-3.5"/></button>
                    <button onClick={()=>onDelete(l.id)} className="px-2.5 py-1.5 rounded-full bg-white/[0.045] ring-1 ring-white/[0.09] text-zinc-500 hover:text-red-300"><Trash2 className="w-3.5 h-3.5"/></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.length===0 && (
          <div className="px-5 py-16 text-center text-zinc-500">No leads match your filters.</div>
        )}
      </div>
    </div>
  )
}

function PipelineView({ leads, onOpen, onMove }:{ leads:Lead[]; onOpen:(id:string)=>void; onMove:(id:string, dir:1|-1)=>void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4">
      {STATUS_ORDER.map(status=>{
        const columnLeads = leads.filter(l=>l.status===status)
        return (
          <div key={status} className="rounded-[22px] bg-[rgba(255,255,255,0.019)] ring-1 ring-white/[0.075] p-[13px] min-h-[420px]">
            <div className="px-1 pb-2 flex items-center justify-between">
              <div className="text-[12.7px] font-[600] text-zinc-300">{STATUS_META[status].label}</div>
              <div className="text-[11.2px] text-zinc-500">{columnLeads.length}</div>
            </div>
            <div className="space-y-2.5">
              {columnLeads.map(l=>(
                <div key={l.id} className="rounded-[16px] bg-[#15151f] ring-1 ring-white/[0.07] p-3 hover:ring-white/[0.15] transition">
                  <div className="text-[13.65px] font-[580] text-zinc-200">{l.businessName}</div>
                  <div className="text-[12.2px] text-zinc-400">{l.fullName} • {l.industry}</div>
                  <div className="flex items-center justify-between mt-2 text-[11.7px] text-zinc-500">
                    <span>{l.analysis ? `Score ${l.analysis.score}` : "Not analyzed"}</span>
                    <button onClick={()=>onOpen(l.id)} className="text-zinc-300 hover:text-white">Open</button>
                  </div>
                  <div className="flex justify-between mt-2 text-[11.2px] text-zinc-500">
                    <button onClick={()=>onMove(l.id,-1)} className="hover:text-zinc-300">← Prev</button>
                    <button onClick={()=>onMove(l.id,1)} className="hover:text-zinc-300">Next →</button>
                  </div>
                </div>
              ))}
              {columnLeads.length===0 && <div className="text-[12.2px] text-zinc-500 px-1 py-3">No leads here.</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function OutreachView({ leads, lead, onSelectLead, onUpdateLead, onOpenProfile }:{
  leads:Lead[]; lead:Lead; onSelectLead:(id:string)=>void; onUpdateLead:(id:string, patch:any, timeline?:any)=>void; onOpenProfile:(id:string)=>void
}) {
  const [variants, setVariants] = useState(()=>generateMessagesForLead(lead))
  const [activeVariant, setActiveVariant] = useState<"warm"|"direct"|"authority">("warm")
  const [body, setBody] = useState(variants.find(v=>v.variant==="warm")?.body || "")
  const [sending, setSending] = useState(false)

  useEffect(()=>{
    const v = generateMessagesForLead(lead)
    setVariants(v)
    setActiveVariant("warm")
    setBody(v[0].body)
  }, [lead.id])

  const switchVariant = (v: "warm"|"direct"|"authority") => {
    setActiveVariant(v)
    setBody(variants.find(x=>x.variant===v)?.body ?? "")
  }

  const doSend = () => {
    setSending(true)
    const rec: MessageRecord = { id: Math.random().toString(36).slice(2), leadId: lead.id, variant: activeVariant, body, createdAt: new Date().toISOString(), sentAt: new Date().toISOString() }
    const nextMessages = [rec, ...lead.messages]
    const nextStatus: LeadStatus = lead.status === "new" ? "contacted" : lead.status
    onUpdateLead(lead.id, { messages: nextMessages, status: nextStatus, lastContactAt: rec.sentAt }, { label: "WhatsApp outreach sent", note: `Variant: ${activeVariant}`})
    toast.success("Message logged • opening WhatsApp")
    setTimeout(()=> {
      window.open(waLink(lead.whatsapp, body), "_blank")
      setSending(false)
    }, 400)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 rounded-[24px] bg-[linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] p-4">
        <div className="text-[13.8px] font-[600] mb-2 text-zinc-300">Select prospect</div>
        <div className="space-y-2 max-h-[680px] overflow-auto pr-1 scrollbar-thin">
          {leads.map(l=>(
            <button key={l.id} onClick={()=>onSelectLead(l.id)}
              className={cn("w-full text-left rounded-[14px] px-3 py-2.5 ring-1 transition",
                l.id===lead.id ? "bg-white/[0.052] ring-white/[0.14]" : "bg-white/[0.02] ring-white/[0.07] hover:bg-white/[0.04]")}>
              <div className="text-[13.6px] font-[560] text-zinc-200">{l.businessName}</div>
              <div className="text-[11.9px] text-zinc-500">{l.fullName} • {l.industry} • Score {l.analysis?.score ?? "—"}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8 rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] shadow-[0_28px_80px_rgba(0,0,0,.53)] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11.8px] text-zinc-500">Outreach • {lead.industry}</div>
            <div className="text-[20px] font-[660] tracking-tight text-zinc-100">{lead.businessName} — {lead.fullName}</div>
            <div className="text-[12.8px] text-zinc-400">{lead.website} • {lead.whatsapp}</div>
          </div>
          <div className="flex gap-2">
            <button onClick={()=>onOpenProfile(lead.id)} className="text-[12.4px] px-3 py-1.5 rounded-full bg-white/[0.045] ring-1 ring-white/[0.09]">Profile</button>
            <a href={lead.website} target="_blank" className="text-[12.4px] px-3 py-1.5 rounded-full bg-white/[0.045] ring-1 ring-white/[0.09] inline-flex items-center gap-1">Site <ExternalLink className="w-3 h-3"/></a>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-[12.6px]">
          {(["warm","direct","authority"] as const).map(v=>(
            <button key={v} onClick={()=>switchVariant(v)}
              className={cn("px-3 py-1.5 rounded-full ring-1",
                activeVariant===v ? "bg-forge-500/15 text-forge-300 ring-forge-500/30" : "bg-white/[0.04] text-zinc-400 ring-white/[0.08] hover:text-zinc-200")}>
              {v==="warm" ? "Warm intro" : v==="direct" ? "Direct value" : "Authority audit"}
            </button>
          ))}
          <button onClick={()=>{
              const v = generateMessagesForLead(lead)
              setVariants(v)
              setBody(v.find(x=>x.variant===activeVariant)?.body ?? v[0].body)
              toast("Regenerated variations")
            }}
            className="px-3 py-1.5 rounded-full bg-white/[0.04] ring-1 ring-white/[0.08] text-zinc-300 hover:text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5"/> Regenerate
          </button>
        </div>

        <div className="mt-3 rounded-[18px] bg-[#0f1018] ring-1 ring-white/[0.085] p-1.5">
          <textarea value={body} onChange={e=>setBody(e.target.value)}
            className="w-full h-[248px] bg-transparent outline-none text-[13.7px] leading-relaxed px-3 py-2 text-zinc-200"/>
          <div className="flex items-center justify-between px-2 pb-2 pt-1 text-[11.5px] text-zinc-500">
            <span>{body.length} chars • ~{Math.ceil(body.split(/\s+/).length/45)} WA bubbles</span>
            <button onClick={()=>{navigator.clipboard.writeText(body); toast.success("Copied")}} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.045] ring-1 ring-white/[0.08] text-zinc-300 hover:text-white">
              <Copy className="w-3.5 h-3.5"/> Copy
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={sending} onClick={doSend}
            className="px-4 py-2.5 rounded-full bg-[#19bf5b] text-[#062611] font-[680] text-[13.3px] inline-flex items-center gap-2 hover:brightness-[1.05] disabled:opacity-60">
            <Send className="w-4 h-4"/> {sending ? "Sending…" : "Send via WhatsApp"}
          </button>
          <button onClick={()=>{navigator.clipboard.writeText(body); toast.success("Copied")}} className="px-3.5 py-2.5 rounded-full bg-white/[0.05] ring-1 ring-white/[0.09] text-[13px]">Copy message</button>
          <div className="text-[12.4px] text-zinc-500 flex items-center pl-2">Sends with wa.me • logs to CRM automatically</div>
        </div>

        <div className="mt-6 border-t border-white/[0.07] pt-4">
          <div className="text-[12.8px] text-zinc-400 font-[550] mb-2">Message history</div>
          {lead.messages.length===0 && <div className="text-zinc-500 text-[13px]">No messages yet for this lead.</div>}
          <div className="space-y-2.5">
            {lead.messages.map(m=>(
              <div key={m.id} className="rounded-[14px] bg-white/[0.032] ring-1 ring-white/[0.07] px-3 py-2.5 text-[12.9px] text-zinc-300">
                <div className="flex items-center justify-between text-[11.4px] text-zinc-500 mb-1">
                  <span>{m.variant} • {new Date(m.createdAt).toLocaleString()}</span>
                  {m.sentAt && <span className="text-emerald-400/85">Sent</span>}
                </div>
                <div className="whitespace-pre-wrap">{m.body.slice(0, 240)}{m.body.length>240 ? "…" : ""}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function AnalyzerView({ leads, onSaveAnalysis }:{ leads:Lead[]; onSaveAnalysis:(leadId:string, analysis:WebsiteAnalysis)=>void }) {
  const [url, setUrl] = useState("https://example-business.co.tz")
  const [industry, setIndustry] = useState("Dental Clinic")
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<WebsiteAnalysis | null>(null)
  const [attachLeadId, setAttachLeadId] = useState<string>(leads[0]?.id ?? "")

  const run = async () => {
    setLoading(true)
    const a = await analyzeWebsite(url, industry)
    setAnalysis(a)
    setLoading(false)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] p-5 shadow-[0_28px_80px_rgba(0,0,0,.53)]">
        <div className="text-[16.5px] font-[650]">AI Website Analysis Engine</div>
        <p className="text-[13.2px] text-zinc-400 mt-1">Realistic multi-factor audit. Great for opening outreach conversations.</p>

        <label className="block mt-5 text-[12.2px] text-zinc-400">Website URL</label>
        <input value={url} onChange={e=>setUrl(e.target.value)}
          className="mt-1 w-full bg-[#12121b] ring-1 ring-white/[0.09] rounded-[12px] px-3.5 h-11 outline-none text-[13.6px]"/>

        <label className="block mt-4 text-[12.2px] text-zinc-400">Industry</label>
        <input value={industry} onChange={e=>setIndustry(e.target.value)}
          className="mt-1 w-full bg-[#12121b] ring-1 ring-white/[0.09] rounded-[12px] px-3.5 h-11 outline-none text-[13.6px]"/>

        <button onClick={run} disabled={loading}
          className="mt-4 w-full h-11 rounded-[12px] bg-white text-[#141420] font-[660] text-[13.7px] flex items-center justify-center gap-2 disabled:opacity-70">
          <Sparkles className="w-[16px] h-[16px]"/> {loading ? "Analyzing… 1.3s" : "Run AI Analysis"}
        </button>

        <div className="mt-4 text-[12.2px] text-zinc-500">Analyzes: Design, Mobile, Speed, UX, Trust, Lead Gen, CTA effectiveness.</div>

        {analysis && (
          <div className="mt-4 text-[12.6px] text-zinc-400">
            Attach to lead:{" "}
            <select value={attachLeadId} onChange={e=>setAttachLeadId(e.target.value)} className="bg-[#12121b] ring-1 ring-white/[0.1] rounded-full px-2 py-1 text-zinc-300 outline-none">
              {leads.map(l=> <option key={l.id} value={l.id}>{l.businessName}</option>)}
            </select>
            <button className="ml-2 px-2.5 py-1 rounded-full bg-white/[0.06] ring-1 ring-white/[0.1] text-zinc-200"
              onClick={()=> onSaveAnalysis(attachLeadId, analysis)}>Save</button>
          </div>
        )}
      </div>

      <div className="lg:col-span-7 rounded-[26px] bg-[linear-gradient(180deg,rgba(255,255,255,.032),rgba(255,255,255,.018))] ring-1 ring-white/[0.08] p-5 shadow-[0_28px_80px_rgba(0,0,0,.53)] min-h-[420px]">
        {!analysis && !loading && (
          <div className="h-full flex items-center justify-center text-zinc-500">Run an analysis to see results</div>
        )}
        {loading && (
          <div className="h-full flex flex-col items-center justify-center text-zinc-400 gap-3">
            <div className="w-7 h-7 rounded-full border-2 border-zinc-700 border-t-forge-500 animate-spin"/>
            Auditing site… Checking mobile, LCP, trust, CTA…
          </div>
        )}
        {analysis && (
          <div>
            <div className="flex flex-wrap items-center gap-6">
              <ScoreRing value={analysis.score} size={104} />
              <div>
                <div className="text-[13.4px] text-zinc-400">Overall Forge Score</div>
                <div className="text-[27px] font-[700] tracking-tight">Website health: {analysis.score}/100</div>
                <div className="text-[12.7px] text-zinc-400 mt-1">
                  {analysis.score < 60 ? "High-impact conversion leaks detected." : analysis.score < 78 ? "Solid base, clear quick wins." : "Strong — polish CTAs & speed."}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mt-6">
              {[
                ["Design", analysis.design, Globe],
                ["Mobile", analysis.mobile, Smartphone],
                ["Speed", analysis.speed, Zap],
                ["UX", analysis.ux, MousePointerClick],
                ["Trust", analysis.trust, ShieldCheck],
                ["Lead Gen", analysis.leadGen, TrendingUp],
                ["CTA", analysis.cta, ArrowUpRight],
              ].map(([label, val, Icon]:any)=>(
                <div key={label as string} className="rounded-[16px] bg-[#11111a] ring-1 ring-white/[0.07] px-3 py-3">
                  <div className="flex items-center gap-1.5 text-[11.6px] text-zinc-400"><Icon className="w-3.5 h-3.5"/>{label}</div>
                  <div className="text-[18px] font-[650] mt-0.5">{val as number}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 text-[13.1px]">
              <div>
                <div className="text-[12.2px] text-zinc-400 font-[600] mb-1.5">Strengths</div>
                <ul className="space-y-1.5 text-zinc-300">{analysis.strengths.map(s=><li key={s} className="flex gap-2"><Check className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"/>{s}</li>)}</ul>
              </div>
              <div>
                <div className="text-[12.2px] text-zinc-400 font-[600] mb-1.5">Weaknesses</div>
                <ul className="space-y-1.5 text-zinc-300">{analysis.weaknesses.map(s=><li key={s} className="flex gap-2"><span className="text-amber-400">•</span>{s}</li>)}</ul>
              </div>
              <div>
                <div className="text-[12.2px] text-zinc-400 font-[600] mb-1.5">Improvements</div>
                <ul className="space-y-1.5 text-zinc-300">{analysis.suggestions.slice(0,3).map(s=><li key={s} className="flex gap-2"><span className="text-forge-400">→</span>{s}</li>)}</ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function LeadDrawer({ lead, onClose, onChange }:{ lead:Lead; onClose:()=>void; onChange:(patch:Partial<Lead>)=>void }) {
  const [note, setNote] = useState(lead.notes)
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onClose}/>
      <div className="absolute right-0 top-0 h-full w-full max-w-[880px] bg-[#111119]/95 backdrop-blur-2xl ring-1 ring-white/[0.08] shadow-[ -40px_0_120px_rgba(0,0,0,.65)] overflow-auto">
        <div className="px-6 sm:px-8 py-6 border-b border-white/[0.07] flex items-start justify-between sticky top-0 bg-[#12121b]/90 backdrop-blur-xl z-10">
          <div>
            <div className="text-[12.2px] text-zinc-500">{lead.industry} • {lead.location}</div>
            <div className="text-[23px] font-[700] tracking-tight">{lead.businessName}</div>
            <div className="text-[13.5px] text-zinc-400">{lead.fullName} • {lead.whatsapp} • <a className="underline decoration-zinc-600 hover:decoration-zinc-400" href={lead.website} target="_blank">{lead.website}</a></div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1]"><X className="w-4 h-4"/></button>
        </div>

        <div className="px-6 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-7">
          <div className="lg:col-span-7 space-y-7">
            {/* Analysis */}
            <div>
              <div className="text-[13.5px] font-[620] text-zinc-300 mb-3">Website Analysis Report</div>
              {lead.analysis ? (
                <div className="rounded-[18px] bg-white/[0.028] ring-1 ring-white/[0.075] p-4">
                  <div className="flex items-center gap-5">
                    <ScoreRing value={lead.analysis.score}/>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-x-5 gap-y-1 text-[12.7px] text-zinc-400">
                      <div>Design <b className="text-zinc-200">{lead.analysis.design}</b></div>
                      <div>Mobile <b className="text-zinc-200">{lead.analysis.mobile}</b></div>
                      <div>Speed <b className="text-zinc-200">{lead.analysis.speed}</b></div>
                      <div>UX <b className="text-zinc-200">{lead.analysis.ux}</b></div>
                      <div>Trust <b className="text-zinc-200">{lead.analysis.trust}</b></div>
                      <div>Lead Gen <b className="text-zinc-200">{lead.analysis.leadGen}</b></div>
                      <div>CTA <b className="text-zinc-200">{lead.analysis.cta}</b></div>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4 mt-4 text-[12.9px] text-zinc-300">
                    <div><div className="text-zinc-400 font-[550] mb-1">Strengths</div><ul className="space-y-1">{lead.analysis.strengths.map(s=><li key={s}>• {s}</li>)}</ul></div>
                    <div><div className="text-zinc-400 font-[550] mb-1">Weaknesses</div><ul className="space-y-1">{lead.analysis.weaknesses.map(s=><li key={s}>• {s}</li>)}</ul></div>
                    <div><div className="text-zinc-400 font-[550] mb-1">Suggestions</div><ul className="space-y-1">{lead.analysis.suggestions.slice(0,3).map(s=><li key={s}>→ {s}</li>)}</ul></div>
                  </div>
                </div>
              ) : <div className="text-zinc-500 text-[13.3px]">No analysis yet.</div>}
            </div>

            <div>
              <div className="text-[13.5px] font-[620] text-zinc-300 mb-2">Message History</div>
              <div className="space-y-2">
                {lead.messages.length===0 && <div className="text-zinc-500 text-[13px]">No messages.</div>}
                {lead.messages.map(m=>(
                  <div key={m.id} className="rounded-[14px] bg-white/[0.03] ring-1 ring-white/[0.07] px-3 py-2.5 text-[12.8px] text-zinc-300">
                    <div className="text-[11.2px] text-zinc-500 mb-1">{m.variant} • {new Date(m.createdAt).toLocaleString()}</div>
                    <div className="whitespace-pre-wrap">{m.body}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-[18px] bg-white/[0.028] ring-1 ring-white/[0.075] p-4">
              <div className="text-[12.8px] text-zinc-400 font-[600] mb-2">Status</div>
              <div className="flex flex-wrap gap-2">
                {STATUS_ORDER.map(s=>(
                  <button key={s} onClick={()=>onChange({ status: s })}
                    className={cn("px-2.5 py-1.5 rounded-full text-[11.8px] ring-1",
                      lead.status===s ? "bg-forge-500/15 text-forge-200 ring-forge-500/30" : "bg-white/[0.045] text-zinc-400 ring-white/[0.08] hover:text-zinc-200")}>
                    {STATUS_META[s].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[18px] bg-white/[0.028] ring-1 ring-white/[0.075] p-4">
              <div className="text-[12.8px] text-zinc-400 font-[600] mb-2">Notes</div>
              <textarea value={note} onChange={e=>setNote(e.target.value)}
                className="w-full h-28 bg-[#0f0f18] ring-1 ring-white/[0.07] rounded-[12px] px-3 py-2 outline-none text-[13.2px]"/>
              <div className="mt-2 text-right">
                <button onClick={()=>{ onChange({ notes: note }); toast.success("Notes saved")}}
                  className="px-3 py-1.5 rounded-full bg-white text-[#181822] text-[12.4px] font-[600]">Save notes</button>
              </div>
            </div>

            <div className="rounded-[18px] bg-white/[0.028] ring-1 ring-white/[0.075] p-4">
              <div className="text-[12.8px] text-zinc-400 font-[600] mb-2">Status Timeline</div>
              <div className="relative pl-5">
                <div className="absolute left-[7px] top-1 bottom-1 w-px bg-white/[0.1]"/>
                <div className="space-y-3 text-[12.7px] text-zinc-300">
                  {lead.timeline.slice().reverse().map(ev=>(
                    <div key={ev.id} className="relative">
                      <span className="absolute -left-[17px] top-[6px] w-[7px] h-[7px] bg-zinc-700 rounded-full ring-2 ring-[#111119]"/>
                      <div className="font-[550]">{ev.label}</div>
                      {ev.note && <div className="text-zinc-500">{ev.note}</div>}
                      <div className="text-[11.3px] text-zinc-500">{new Date(ev.at).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <a className="flex-1 text-center px-3 py-2 rounded-full bg-[#1eb45b] text-[#062912] text-[13px] font-[660]"
                href={waLink(lead.whatsapp, `Hi ${lead.fullName.split(" ")[0]}, following up — Elisha, LeadForge AI`)} target="_blank">Open WhatsApp</a>
              <a className="px-3 py-2 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1] text-[13px]" href={lead.website} target="_blank">Visit site</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function LeadEditor({ lead, industries, onClose, onSave, onDelete }:{
  lead: Lead | null;
  industries: string[];
  onClose: ()=>void;
  onSave: (data: Partial<Lead>)=>void;
  onDelete?: ()=>void;
}) {
  const [form, setForm] = useState({
    fullName: lead?.fullName ?? "",
    businessName: lead?.businessName ?? "",
    whatsapp: lead?.whatsapp ?? "",
    website: lead?.website ?? "",
    industry: lead?.industry ?? (industries[0] || "Dental Clinic"),
    location: lead?.location ?? "",
    notes: lead?.notes ?? "",
  })
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<WebsiteAnalysis | undefined>(lead?.analysis)
  const [touched, setTouched] = useState<Record<string, boolean>>(
    lead ? { fullName:true, businessName:true, whatsapp:true, industry:true, location:true, notes:true } : {}
  )
  const [autoFilledAt, setAutoFilledAt] = useState<number | null>(null)

  const canSave = form.fullName && form.businessName && form.whatsapp && form.website.length > 6

  const applyInferred = (inferred: ReturnType<typeof inferLeadFromWebsite>, opts?: { force?: boolean }) => {
    const next = { ...form }
    let filledCount = 0
    const fields: (keyof typeof inferred)[] = ["businessName","industry","location","fullName","whatsapp","notes"]
    fields.forEach(k => {
      const currentVal = (form as any)[k]
      const shouldFill = opts?.force || !touched[k] || !currentVal
      if (shouldFill && (inferred as any)[k]) {
        ;(next as any)[k] = (inferred as any)[k]
        filledCount++
      }
    })
    setForm(next)
    setAutoFilledAt(Date.now())
    setTimeout(()=> setAutoFilledAt(null), 1600)
    return filledCount
  }

  const doAutoFill = async (force = false) => {
    if (!form.website || form.website.length < 4) { toast.error("Weka website URL kwanza / Enter a website URL first"); return }
    let url = form.website.trim()
    if (!/^https?:\/\//i.test(url)) { url = "https://" + url; setForm(f=>({...f, website: url})) }
    try {
      const inferred = inferLeadFromWebsite(url)
      const filled = applyInferred(inferred, { force })
      toast.success(filled > 0 ? `Taarifa ${filled} zimejazwa kiotomatiki • ${filled} fields auto-filled` : "Lead details already complete")
      // auto-run analysis right after
      setAnalyzing(true)
      const a = await analyzeWebsite(url, inferred.industry)
      setAnalysis(a)
      setAnalyzing(false)
    } catch {
      toast.error("Imeshindikana kusoma URL / Couldn't parse URL")
    }
  }

  // Auto-fill when a valid URL is pasted and form is still empty (new lead)
  const lastAutoUrl = (globalThis as any).__lf_last_autourl || ""
  const handleWebsiteChange = (val: string) => {
    setForm(f=>({...f, website: val}))
    const isLikelyUrl = val.includes(".") && val.length > 7 && !lead
    const emptyish = !form.businessName && !touched.businessName
    if (isLikelyUrl && emptyish && val !== lastAutoUrl && (val.includes("/") || val.split(".").length >= 2)) {
      ;(globalThis as any).__lf_last_autourl = val
      setTimeout(()=> {
        try {
          const inferred = inferLeadFromWebsite(val)
          applyInferred(inferred, { force: false })
          toast("Auto-filled from website • unaweza kuhariri", { duration: 2600 })
        } catch {}
      }, 580)
    }
  }

  const setField = (key: string, v: string) => {
    setForm(f=> ({...f, [key]: v}))
    setTouched(t => ({...t, [key]: true}))
  }

  const inputClass = (key: string) => cn(
    "w-full bg-[#0f0f1a] ring-1 rounded-[12px] px-3.5 h-11 outline-none transition",
    autoFilledAt && !touched[key] ? "ring-amber-400/45 bg-amber-500/[0.03]" : "ring-white/[0.09] focus:ring-forge-500/45"
  )

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/60" onClick={onClose}/>
      <div className="absolute left-1/2 -translate-x-1/2 top-[4.5vh] w-[min(900px,94vw)] rounded-[26px] bg-[#141420]/98 backdrop-blur-2xl ring-1 ring-white/[0.10] shadow-[0_40px_130px_rgba(0,0,0,.72)] p-5 sm:p-7 max-h-[92vh] overflow-auto scrollbar-thin">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[18.8px] font-[690] tracking-tight">{lead ? "Edit Lead" : "Add New Lead"}</div>
            <div className="text-[12.55px] text-zinc-400 mt-0.5">Weka URL ya website – taarifa zitajazwa kiotomatiki. Unaweza kuhariri chochote.</div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-white/[0.05] ring-1 ring-white/[0.1]"><X className="w-4 h-4"/></button>
        </div>

        {/* Website URL first - autofill hero */}
        <div className="mt-5 rounded-[18px] bg-[linear-gradient(180deg,rgba(255,107,44,0.082),rgba(255,107,44,0.019))] ring-1 ring-forge-500/22 px-4 py-[14px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[12.35px] text-[#ffd3be] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5"/> Auto-Fill from Website • Jaza kiotomatiki
            </div>
            <div className="text-[11.4px] text-orange-200/75">Paste URL → Business Name, Industry, Location, Contact yanajazwa</div>
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              value={form.website}
              onChange={e=>handleWebsiteChange(e.target.value)}
              onBlur={()=> { if(form.website && !form.businessName && !lead) doAutoFill(false)}}
              placeholder="https://example-business.co.tz"
              className="flex-1 bg-[#0c0c14]/85 ring-1 ring-white/[0.12] rounded-[12px] px-3.5 h-12 outline-none text-[14px] placeholder-zinc-500 focus:ring-forge-500/50"
            />
            <button
              onClick={()=>doAutoFill(true)}
              disabled={!form.website || form.website.length < 4}
              className="px-4 h-12 rounded-[12px] bg-white text-[#1c1715] font-[670] text-[13.2px] disabled:opacity-55 flex items-center gap-1.5 hover:bg-zinc-100 transition whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-forge-600" /> Auto-Fill
            </button>
          </div>
          <div className="text-[11.7px] text-orange-200/80 mt-2">Mfano: brightsmile.co.tz, mageombeadvocates.co.tz, sereneSpa.co.ke</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 text-[13.4px]">
          <label className="block">
            <div className="text-[11.8px] text-zinc-400 mb-1.5">Business Name *</div>
            <input value={form.businessName} onChange={e=>setField("businessName", e.target.value)}
              placeholder="Auto-filled from URL"
              className={inputClass("businessName")}/>
          </label>
          <label className="block">
            <div className="text-[11.8px] text-zinc-400 mb-1.5">Full Name *</div>
            <input value={form.fullName} onChange={e=>setField("fullName", e.target.value)}
              placeholder="Contact person"
              className={inputClass("fullName")}/>
          </label>
          <label className="block">
            <div className="text-[11.8px] text-zinc-400 mb-1.5">WhatsApp Number *</div>
            <input value={form.whatsapp} onChange={e=>setField("whatsapp", e.target.value)}
              placeholder="+255 760 000 000"
              className={inputClass("whatsapp")}/>
          </label>
          <label className="block">
            <div className="text-[11.8px] text-zinc-400 mb-1.5">Industry</div>
            <div className="relative">
              <input value={form.industry} onChange={e=>setField("industry", e.target.value)} list="industry-list"
                className={inputClass("industry")}/>
              <datalist id="industry-list">{industries.map(i=> <option key={i} value={i}/>)}</datalist>
              <ChevronDown className="w-4 h-4 text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"/>
            </div>
          </label>
          <label className="block md:col-span-2">
            <div className="text-[11.8px] text-zinc-400 mb-1.5">Business Location</div>
            <input value={form.location} onChange={e=>setField("location", e.target.value)}
              placeholder="Dar es Salaam, TZ"
              className={cn(inputClass("location"), "md:max-w-[420px]")}/>
          </label>
          <label className="block md:col-span-2">
            <div className="text-[11.8px] text-zinc-400 mb-1.5 flex items-center justify-between">
              <span>Notes</span>
              {autoFilledAt && <span className="text-[11px] text-amber-300">Auto-filled • unaweza kuhariri</span>}
            </div>
            <textarea value={form.notes} onChange={e=>setField("notes", e.target.value)}
              placeholder="Auto-detected notes will appear here — edit freely"
              className={cn("w-full bg-[#0f0f1a] ring-1 rounded-[12px] px-3.5 py-2.5 h-24 outline-none transition", autoFilledAt ? "ring-amber-400/35 bg-amber-500/[0.025]" : "ring-white/[0.09] focus:ring-forge-500/45")}/>
          </label>
        </div>

        <div className="mt-4 rounded-[16px] bg-white/[0.028] ring-1 ring-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[12.9px] text-zinc-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-forge-400"/>
            AI Website Analysis {analysis ? <span className="text-emerald-400">• Score {analysis.score}</span> : <span className="text-zinc-500">• auto-runs after Auto-Fill</span>}
          </div>
          <button disabled={!form.website || analyzing}
            onClick={async ()=>{
              let url = form.website.trim()
              if (!/^https?:\/\//i.test(url)) url = "https://" + url
              setAnalyzing(true)
              const a = await analyzeWebsite(url, form.industry)
              setAnalysis(a)
              setAnalyzing(false)
              toast.success("Analysis complete")
            }}
            className="px-3 py-1.5 rounded-full bg-white/[0.065] ring-1 ring-white/[0.12] text-[12.6px] text-zinc-200 disabled:opacity-60">
            {analyzing ? "Analyzing…" : analysis ? "Re-analyze" : "Run Analysis"}
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div>
            {onDelete && <button onClick={onDelete} className="text-[12.8px] text-red-300/90 hover:text-red-200">Delete lead</button>}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-full bg-white/[0.06] ring-1 ring-white/[0.1] text-[13px]">Cancel</button>
            <button disabled={!canSave} onClick={()=> {
              let website = form.website.trim()
              if (website && !/^https?:\/\//i.test(website)) website = "https://" + website
              onSave({ ...form, website, analysis })
            }}
              className="px-4 py-2 rounded-full bg-white text-[#181825] text-[13.2px] font-[650] disabled:opacity-50">Save Lead</button>
          </div>
        </div>
        {!canSave && (
          <div className="text-[11.9px] text-zinc-500 text-right mt-2">Jaza: Business Name, Full Name, WhatsApp, Website URL</div>
        )}
      </div>
    </div>
  )
}