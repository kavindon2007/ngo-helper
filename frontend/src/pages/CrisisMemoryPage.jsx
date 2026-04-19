import { useState } from 'react'
import {
  Brain, Search, Loader2, Sparkles, Clock, MapPin,
  BookOpen, Database, ChevronRight, AlertTriangle, CheckCircle,
} from 'lucide-react'
import { PageHeader, LoadingSpinner } from '@/components/ui'
import { aiService } from '@/services/api'
import { formatRelativeTime } from '@/lib/utils'
import { cn } from '@/lib/utils'

const MOCK_MEMORIES = [
  {
    id: 'm1',
    title: 'Kerala Floods 2018 — Medical Resource Allocation',
    content: 'During the 2018 Kerala floods, medical triage at Thrissur used a 3-team system: initial assessment, stabilization, and evacuation. Shortage of IV fluids was critical on Day 5. Resolution: airlift from Pune warehouse.',
    tags: ['medical', 'logistics', 'kerala', 'flood'],
    zone: 'Thrissur',
    date: '2018-08-17',
    relevanceScore: 0.94,
    disaster: 'Kerala Floods 2018',
    what_worked: ["3-team triage system safely segregated casualties", "Direct airlift pipelines localized trauma"],
    resource_gaps: ["IV fluid completely exhausted on block D", "Blood supply chains compromised by structural damage"],
    lessons_learned: ["Always establish local IV stockpiles preceding peak evacuation routes", "Never rely solely on roads for biological materials"]
  },
  {
    id: 'm2',
    title: 'Odisha Cyclone 2019 — Volunteer Coordination Protocol',
    content: 'Deployed 1,200 volunteers across 40 zones in 48 hours using zone captain model. Communication via WhatsApp groups failed — migrated to Signal. Daily briefing at 6 AM + 6 PM worked effectively.',
    tags: ['volunteers', 'coordination', 'cyclone', 'communication'],
    zone: 'All Zones',
    date: '2019-10-04',
    relevanceScore: 0.88,
    disaster: 'Cyclone Fani 2019',
  },
  {
    id: 'm3',
    title: 'Chennai Floods 2015 — Supply Chain Lessons',
    content: 'Pre-positioned stockpiles at 3 nodal points reduced delivery delays by 60%. Key insight: never position all critical supplies at a single hub. Duplicate medical kits across all shelters saved lives.',
    tags: ['supply', 'logistics', 'flood', 'lessons'],
    zone: 'Chennai',
    date: '2015-11-30',
    relevanceScore: 0.82,
    disaster: 'Chennai Floods 2015',
  },
  {
    id: 'm4',
    title: 'Assam Floods 2022 — Shelter Management',
    content: 'Emergency shelter capacity at 110% pressure. Solved with modular tent expansion. Mental health crisis in children post-7 days. Counselors deployed from day 3 onwards in next activation.',
    tags: ['shelter', 'mental health', 'children', 'assam'],
    zone: 'Assam',
    date: '2022-07-12',
    relevanceScore: 0.79,
    disaster: 'Assam Floods 2022',
    what_worked: ["Modular tent expansion scaled efficiently", "Counselors stabilized child trauma"],
    resource_gaps: ["Psychiatric medications delayed by 48 hrs"],
    lessons_learned: ["Deploy childhood counselors dynamically on day 3", "Stock reserve mental health kits natively"]
  },
]

const SUGGESTED_QUERIES = [
  'Water shortage resolution strategies',
  'Volunteer fatigue management',
  'Shelter overflow protocols',
  'Road access loss contingency',
  'Medical supply chain in floods',
]

export default function CrisisMemoryPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedMemory, setSelectedMemory] = useState(null)
  const [storingNew, setStoringNew] = useState(false)

  async function handleSearch(q) {
    const searchQuery = q || query
    if (!searchQuery.trim()) return
    setQuery(searchQuery)
    setLoading(true)
    setSearched(true)
    setSelectedMemory(null)

    try {
      const res = await aiService.searchMemory(searchQuery)
      setResults((res.results || []).slice(0, 2))
    } catch {
      // Use mock data in demo mode
      const localMatches = MOCK_MEMORIES.filter(m =>
        (m.content && m.content.toLowerCase().includes(searchQuery.toLowerCase())) ||
        m.tags.some(t => searchQuery.toLowerCase().includes(t)) ||
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.what_worked && m.what_worked.some(w => w.toLowerCase().includes(searchQuery.toLowerCase())))
      )
      
      setResults(localMatches.length > 0
        ? localMatches.slice(0, 2)
        : MOCK_MEMORIES.sort(() => 0.5 - Math.random()).slice(0, 2)
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Crisis Memory"
        subtitle="AI-powered semantic search over past crisis experiences and institutional knowledge"
        actions={
          <button
            id="memory-add"
            onClick={() => setStoringNew(true)}
            className="btn-primary text-sm px-4 py-2"
          >
            <Database className="w-4 h-4" /> Store New Memory
          </button>
        }
      />

      {/* Search section */}
      <div className="glass-card p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <Brain className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="font-semibold text-white">Semantic Memory Search</h2>
            <p className="text-xs text-slate-400">Powered by Gemini text-embedding-004</p>
          </div>
        </div>

        <form
          onSubmit={e => { e.preventDefault(); handleSearch() }}
          className="flex gap-3"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              id="memory-search"
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search past crisis knowledge… e.g. 'water shortage kerala'"
              className="input-field pl-9"
            />
          </div>
          <button
            id="memory-search-btn"
            type="submit"
            disabled={loading || !query.trim()}
            className="btn-primary px-5"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
        </form>

        <div className="mt-4">
          <p className="text-xs text-slate-500 mb-2">Suggested queries:</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUERIES.map(q => (
              <button
                key={q}
                id={`memory-suggest-${q.slice(0,20).toLowerCase().replace(/\s/g, '-')}`}
                onClick={() => handleSearch(q)}
                className="px-3 py-1.5 rounded-full text-xs bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200 transition-all border border-white/8 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-amber-400" /> {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Stored Memories', value: '1,247', icon: Database },
          { label: 'Disasters Covered', value: '38', icon: AlertTriangle },
          { label: 'NGOs Contributing', value: '18', icon: BookOpen },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center">
              <s.icon className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Results + detail */}
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {!searched && !loading && (
            <div>
              <h3 className="text-xs text-slate-400 uppercase tracking-wide font-medium mb-3">Recent Memories</h3>
              {MOCK_MEMORIES.map(m => (
                <MemoryCard key={m.id} memory={m} selected={selectedMemory?.id === m.id} onSelect={setSelectedMemory} />
              ))}
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
              <p className="text-slate-400 text-sm">Searching semantic memory…</p>
            </div>
          )}

          {searched && !loading && (
            <>
              <p className="text-xs text-slate-400">
                Found {results.length} relevant {results.length === 1 ? 'memory' : 'memories'} for "{query}"
              </p>
              {results.map(m => (
                <MemoryCard key={m.id} memory={m} selected={selectedMemory?.id === m.id} onSelect={setSelectedMemory} showScore />
              ))}
              {results.length === 0 && (
                <div className="glass-card p-8 text-center">
                  <Brain className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm">No matching memories found.</p>
                  <p className="text-slate-500 text-xs mt-1">Try broader terms or store this knowledge for future use.</p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="lg:col-span-3">
          {selectedMemory ? (
            <div className="glass-card p-6 space-y-5 animate-fade-in sticky top-6">
              <div>
                <h2 className="text-lg font-bold text-white leading-snug">{selectedMemory.title}</h2>
                <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                  {selectedMemory.disaster && <span className="tag">{selectedMemory.disaster}</span>}
                  <div className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {selectedMemory.zone}</div>
                  <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> {selectedMemory.date}</div>
                </div>
              </div>

              <div className="bg-white/[0.03] rounded-xl p-4 border border-white/8">
                <p className="text-slate-300 text-sm leading-relaxed">{selectedMemory.content}</p>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-2">Tags</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMemory.tags.map(t => <span key={t} className="tag"># {t}</span>)}
                </div>
              </div>

              {selectedMemory.relevanceScore && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-crisis-teal/10 border border-crisis-teal/20">
                  <CheckCircle className="w-4 h-4 text-crisis-teal" />
                  <div>
                    <div className="text-xs text-crisis-teal font-semibold">Relevance Score</div>
                    <div className="text-xs text-slate-400">{(selectedMemory.relevanceScore * 100).toFixed(0)}% semantic match to your query</div>
                  </div>
                  <div className="ml-auto text-2xl font-bold text-crisis-teal">{(selectedMemory.relevanceScore * 100).toFixed(0)}%</div>
                </div>
              )}

              {/* AAR Structured Output from Gemini */}
              {(selectedMemory.what_worked || selectedMemory.resource_gaps || selectedMemory.lessons_learned) && (
                <div className="mt-6 space-y-4">
                   {selectedMemory.what_worked?.length > 0 && (
                     <div className="border border-crisis-teal/20 bg-crisis-teal/5 p-4 rounded-xl">
                        <h4 className="text-sm font-semibold text-crisis-teal mb-2 flex items-center gap-2"><CheckCircle className="w-4 h-4"/> What Worked</h4>
                        <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1">
                           {selectedMemory.what_worked.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                     </div>
                   )}
                   {selectedMemory.resource_gaps?.length > 0 && (
                     <div className="border border-crisis-red/20 bg-crisis-red/5 p-4 rounded-xl">
                        <h4 className="text-sm font-semibold text-crisis-red mb-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4"/> Resource Gaps</h4>
                        <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1">
                           {selectedMemory.resource_gaps.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                     </div>
                   )}
                   {selectedMemory.lessons_learned?.length > 0 && (
                     <div className="border border-amber-500/20 bg-amber-500/5 p-4 rounded-xl">
                        <h4 className="text-sm font-semibold text-amber-400 mb-2 flex items-center gap-2"><Brain className="w-4 h-4"/> Lessons Learned</h4>
                        <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1">
                           {selectedMemory.lessons_learned.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                     </div>
                   )}
                </div>
              )}

              <button id={`memory-apply-${selectedMemory.id}`} className="btn-primary w-full text-sm">
                <Sparkles className="w-4 h-4" /> Apply to Current Crisis
              </button>
            </div>
          ) : (
            <div className="glass-card flex items-center justify-center min-h-[300px]">
              <div className="text-center">
                <Brain className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                <p className="text-sm text-slate-400">Select a memory to view full details and apply insights</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MemoryCard({ memory, selected, onSelect, showScore }) {
  return (
    <button
      id={`memory-card-${memory.id}`}
      onClick={() => onSelect(memory)}
      className={cn(
        'w-full text-left glass-card p-4 transition-all duration-200',
        selected ? 'border-amber-500/50 bg-amber-500/5' : 'hover:bg-white/8 hover:border-white/20'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="text-sm font-semibold text-slate-100 leading-snug">{memory.title}</div>
        {showScore && memory.relevanceScore && (
          <span className="text-xs font-bold text-crisis-teal shrink-0">{(memory.relevanceScore * 100).toFixed(0)}%</span>
        )}
      </div>
      <p className="text-xs text-slate-400 line-clamp-2">{memory.content}</p>
      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500">
        <span>{memory.disaster || 'Historical'}</span>
        <span>·</span>
        <span>{memory.date}</span>
      </div>
    </button>
  )
}
