import type { Lead, WebsiteAnalysis, MessageRecord, LeadStatus, TimelineEvent } from "./types"

export const INDUSTRIES = [
  "Dental Clinic",
  "Law Firm",
  "Construction",
  "Restaurant",
  "Real Estate",
  "Spa & Wellness",
  "Auto Repair",
  "Interior Design",
  "Accounting",
  "Photography",
  "Gym / Fitness",
  "Logistics",
]
const industries = INDUSTRIES

const firstNames = ["Amara", "James", "Fatima", "Daniel", "Neema", "Brian", "Zainab", "Elias", "Grace", "Michael", "Leah", "Samuel"]
const lastNames = ["Mwangi","Kimaro","Ochieng","Hassan","Njoroge","Temba","Said","Okello","Mushi","Balungi","Kibet","Omari","Nkya","Lwanga","Kamau"]

function rid() { return Math.random().toString(36).slice(2,10) }

function analysisFor(website: string, industry: string): WebsiteAnalysis {
  let hash = 0; const s = website+industry
  for(let i=0;i<s.length;i++) hash = (hash*31 + s.charCodeAt(i)) % 997
  const base = 42 + (hash % 41)
  const jitter = (n:number) => Math.max(38, Math.min(93, base + ((hash * (n+7)) % 29) - 12))
  const design = jitter(1)
  const mobile = jitter(2)
  const speed = jitter(3)
  const ux = jitter(4)
  const trust = jitter(5)
  const leadGen = Math.max(30, jitter(6) - 16)
  const cta = Math.max(28, jitter(7) - 20)
  const score = Math.round((design + mobile + speed + ux + trust + leadGen + cta) / 7)

  const strengthsPool = [
    "Clear brand visuals and logo usage",
    "Contact details are easy to find",
    "Good desktop layout structure",
    "Service pages are well categorized",
    "Has Google Maps integration",
    "Social profiles are linked",
  ]
  const weaknessesPoolByIndustry: Record<string, string[]> = {
    "Dental Clinic": ["No online booking / WhatsApp click-to-chat", "Mobile layout shifts break forms", "Missing patient testimonials"],
    "Law Firm": ["No clear intake CTA above fold", "Slow LCP on mobile", "Weak trust signals / case studies"],
    "Restaurant": ["Menu is PDF, not mobile friendly", "No reservation widget", "No WhatsApp ordering"],
    "Real Estate": ["Listing inquiry form is buried", "Images not optimized, slow load", "No lead magnets"],
    "default": ["CTA buttons not prominent on mobile", "Page load time above 3.4s", "No WhatsApp lead capture", "Weak trust / social proof section"]
  }
  const weaknesses = weaknessesPoolByIndustry[industry] ?? weaknessesPoolByIndustry.default
  const suggestions = [
    "Add a sticky WhatsApp / Call CTA for mobile",
    "Move primary offer + proof above the fold",
    "Compress hero images to <180kb, modern formats",
    "Add 3 concise testimonials with names & photos",
    "Create a 1-field lead capture: WhatsApp-first",
  ]
  const strengths = strengthsPool.slice(0, 2 + (hash % 2))

  return {
    score, design, mobile, speed, ux, trust, leadGen, cta,
    strengths,
    weaknesses: weaknesses.slice(0,3),
    suggestions,
    analyzedAt: new Date().toISOString()
  }
}

export function generateOutreachMessages(lead: { fullName: string; businessName: string; industry: string; website: string; analysis?: WebsiteAnalysis }) {
  const first = lead.fullName.split(" ")[0]
  const biz = lead.businessName
  const weak = lead.analysis?.weaknesses?.[0] ?? "mobile lead capture"
  const score = lead.analysis?.score ?? 62

  const warm = `Hi ${first} — this is Elisha from LeadForge AI. I was looking at ${biz} and really liked your work in ${lead.industry.toLowerCase()}.

Quick note: I ran a fast audit on ${new URL(lead.website).hostname} — site health ${score}/100. The biggest quick win looks like ${weak.toLowerCase()}.

I build conversion-focused websites for ${lead.industry.toLowerCase()} businesses here in TZ & East Africa — WhatsApp-first, fast, and built to actually get inquiries.

Can I send a 45-second Loom with 3 specific fixes for ${biz}? No pitch, just useful.`

  const direct = `Hey ${first}, Elisha here — I help ${lead.industry.toLowerCase()} owners turn their website into a real lead machine.

Checked ${biz}: solid foundation, but you're leaving inquiries on the table — ${weak.toLowerCase()}, and no sticky WhatsApp CTA.

I rebuilt 2 similar ${lead.industry.toLowerCase()} sites last month, both up ~2.4x in qualified WhatsApp leads in 14 days.

Worth a quick 10-min look together? I can share the before/afters.`

  const authority = `${first}, quick one from Elisha Magembe — Founder, LeadForge AI.

Audit for ${biz} (${lead.industry}):
• Site performance: ${score}/100
• Critical: ${weak}
• Est. lost leads/mo: 18–34

I specialize in high-converting sites for ${lead.industry.toLowerCase()} — WhatsApp pipeline built in. 
We usually see 2–3x inquiry lift in the first 3 weeks.

Want the 1-page teardown? Free. If it's useful we talk, if not, keep it.`

  return [
    { variant: "warm" as const, body: warm },
    { variant: "direct" as const, body: direct },
    { variant: "authority" as const, body: authority },
  ]
}

function makeLead(i: number): Lead {
  const industry = industries[i % industries.length]
  const fullName = `${firstNames[i % firstNames.length]} ${["Mwangi","Kimaro","Ochieng","Hassan","Njoroge","Temba","Said","Okello","Mushi","Balungi","Kibet","Omari"][i]}`
  const businessName = [
    "BrightSmile Dental", "Magembe & Co Advocates", "Nairobi Stone Builders",
    "Mama Zai's Kitchen", "Uhuru Heights Realty", "Serenity Spa Arusha",
    "Gearbox Motors", "Luxe Interiors TZ", "ClearLedger CPAs",
    "Lightbox Studio", "Forge Fitness", "Kibo Freight"
  ][i]
  const website = [
    "https://brightsmile.co.tz","https://magembeadvocates.co.tz","https://nairobistone.co.ke",
    "https://mamazaki.co.tz","https://uhuruheights.co.tz","https://serenityspa.co.tz",
    "https://gearboxea.com","https://luxeinteriors.tz","https://clearledger.co.tz",
    "https://lightboxstudio.africa","https://forgefitness.co.tz","https://kibofreight.com"
  ][i]
  const statusSeq: LeadStatus[] = ["new","contacted","replied","interested","meeting","proposal","closed","new","contacted","replied","interested","meeting"]
  const status = statusSeq[i]
  const id = rid()
  const createdAt = new Date(Date.now() - (12-i)*86400000*1.9).toISOString()
  const analysis = analysisFor(website, industry)
  const messages: MessageRecord[] = []
  const timeline: TimelineEvent[] = [
    { id: rid(), at: createdAt, label: "Lead added" },
  ]
  if (["contacted","replied","interested","meeting","proposal","closed"].includes(status)) {
    const m = generateOutreachMessages({ fullName, businessName, industry, website, analysis })[i % 3]
    messages.push({ id: rid(), leadId: id, variant: m.variant, body: m.body, createdAt: new Date(Date.now()- 86400000*1.2).toISOString(), sentAt: new Date(Date.now()- 86400000*1.15).toISOString() })
    timeline.push({ id: rid(), at: messages[0].sentAt!, label: "WhatsApp outreach sent", note: "Variation: "+m.variant })
  }
  if (["replied","interested","meeting","proposal","closed"].includes(status)) {
    timeline.push({ id: rid(), at: new Date(Date.now()- 86400000*0.9).toISOString(), label: "Replied", note: "Interested in a quick call" })
  }
  if (["meeting","proposal","closed"].includes(status)) {
    timeline.push({ id: rid(), at: new Date(Date.now()- 86400000*0.55).toISOString(), label: "Meeting scheduled" })
  }
  if (["proposal","closed"].includes(status)) {
    timeline.push({ id: rid(), at: new Date(Date.now()- 86400000*0.3).toISOString(), label: "Proposal sent", note: "$1,850 • Website + WhatsApp CRM" })
  }
  if (status === "closed") {
    timeline.push({ id: rid(), at: new Date(Date.now()- 86400000*0.11).toISOString(), label: "Closed — Won", note: "Deposit paid" })
  }

  return {
    id,
    fullName,
    businessName,
    whatsapp: "+25576"+(1000000 + i*72813).toString().slice(0,7),
    website,
    industry,
    location: ["Dar es Salaam, TZ","Nairobi, KE","Arusha, TZ","Mwanza, TZ","Kampala, UG","Dodoma, TZ"][i%6],
    notes: "Found via Google Maps. Clean brand, older website. Good reviews.",
    status,
    createdAt,
    lastContactAt: messages[0]?.sentAt,
    analysis,
    messages,
    timeline
  }
}

export function seedLeads(): Lead[] {
  return Array.from({length: 12}, (_,i)=>makeLead(i))
}

export function analyzeWebsite(url: string, industry: string): Promise<WebsiteAnalysis> {
  return new Promise(res => setTimeout(()=>res(analysisFor(url, industry)), 1350))
}

export function generateMessagesForLead(lead: Lead) {
  return generateOutreachMessages(lead)
}

export type InferredLead = {
  businessName: string
  industry: string
  location: string
  fullName: string
  whatsapp: string
  notes: string
}

function hashStr(s: string) {
  let h = 0
  for (let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) >>> 0
  return h
}

export function inferLeadFromWebsite(url: string): InferredLead {
  let hostname = ""
  try {
    const u = url.startsWith("http") ? new URL(url) : new URL("https://" + url)
    hostname = u.hostname.replace(/^www\./, "")
  } catch {
    hostname = url.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]
  }

  const domainRoot = hostname.split(".")[0] || "business"
  const cleanName = domainRoot.replace(/[-_]/g, " ")
  const businessName = cleanName.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")

  const hostLower = hostname.toLowerCase()
  const industryMap: [string[], string][] = [
    [["dental","smile","tooth","clinic","dent"],"Dental Clinic"],
    [["advocat","law","legal","attorney"],"Law Firm"],
    [["build","stone","construct","mason","contractor"],"Construction"],
    [["kitchen","restaurant","food","eat","cafe","mamal","bistro"],"Restaurant"],
    [["real","estate","realty","homes","property","huzu","plots"],"Real Estate"],
    [["spa","wellness","massage","beauty","serenity"],"Spa & Wellness"],
    [["motor","auto","garage","gearbox","repair","tyres"],"Auto Repair"],
    [["interior","design","decor","luxe"],"Interior Design"],
    [["account","ledger","cpa","tax","audit","finance"],"Accounting"],
    [["photo","studio","lightbox","pix","camera"],"Photography"],
    [["gym","fit","forge","yoga","crossfit"],"Gym / Fitness"],
    [["freight","logistic","cargo","ship","kibo"],"Logistics"],
  ]
  let industry = "Consulting"
  for (const [keys, ind] of industryMap) {
    if (keys.some(k => hostLower.includes(k))) { industry = ind; break }
  }
  if (industry === "Consulting") {
    const h = hashStr(hostname)
    industry = INDUSTRIES[h % INDUSTRIES.length]
  }

  // Location from TLD
  let location = "Dar es Salaam, TZ"
  if (hostname.endsWith(".ke") || hostname.includes(".co.ke")) location = "Nairobi, KE"
  else if (hostname.endsWith(".ug") || hostname.includes(".co.ug")) location = "Kampala, UG"
  else if (hostname.endsWith(".tz") || hostname.includes(".co.tz") || hostname.includes(".or.tz")) location = "Dar es Salaam, TZ"
  else if (hostname.endsWith(".rw")) location = "Kigali, RW"
  else {
    const locs = ["Dar es Salaam, TZ","Nairobi, KE","Arusha, TZ","Mwanza, TZ","Kampala, UG","Dodoma, TZ"]
    location = locs[hashStr(hostname) % locs.length]
  }

  // Plausible contact name
  const h = hashStr(hostname)
  const first = firstNames[h % firstNames.length]
  const last = lastNames[(h >> 3) % lastNames.length]
  const fullName = `${first} ${last}`

  // WhatsApp (TZ default, KE for .ke)
  const countryPrefix = hostname.includes(".ke") ? "+254" : hostname.includes(".ug") ? "+256" : "+255"
  const waSuffix = String(700000000 + (h % 89999999)).slice(0,9)
  const whatsapp = (countryPrefix === "+255" ? "+25576" : countryPrefix === "+254" ? "+2547" : "+2567") + waSuffix.slice( countryPrefix === "+255" ? 2 : 1 , countryPrefix === "+255" ? 9 : 8)

  const notes = `Auto-detected from ${hostname}. Industry: ${industry}. Verify contact person & WhatsApp before outreach.`

  return { businessName, industry, location, fullName, whatsapp, notes }
}

export const STORAGE_KEY = "leadforge.ai.v2"
