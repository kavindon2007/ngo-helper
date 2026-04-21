import { useState, useEffect } from 'react'
import { volunteersService } from '@/services/firestore'
import { backendVolunteersService } from '@/services/api'
import { Plus, Search, Star, MapPin, AlertTriangle, Phone, Mail, Edit2, Users } from 'lucide-react'
import { PageHeader, DataTable, EmptyState } from '@/components/ui'
import { AIChatWidget } from '@/components/ai/AIChatWidget'
import { cn } from '@/lib/utils'

const STATUS_COLORS = {
  Deployed: 'status-critical',
  Active: 'status-stable',
  Standby: 'status-warning',
  Unavailable: 'status-inactive',
}

function VolunteerCard({ volunteer, onSelect, selected }) {
  return (
    <div
      id={`volunteer-card-${volunteer.id}`}
      onClick={() => onSelect(volunteer)}
      className={cn(
        'glass-card p-4 cursor-pointer transition-all duration-200',
        selected ? 'border-amber-500/50 bg-amber-500/5' : 'hover:bg-white/8 hover:border-white/20'
      )}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400/40 to-crisis-teal/40 flex items-center justify-center text-white font-bold text-sm shrink-0">
          {volunteer.name.split(' ').map(n => n[0]).join('').slice(0,2)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm text-slate-100 truncate flex items-center gap-2">
              {volunteer.name}
              {volunteer.burnoutRisk && (
                <div 
                  className={cn("w-2.5 h-2.5 rounded-full shadow-sm", 
                    volunteer.burnoutRisk.risk === 'HIGH' ? "bg-red-500" : 
                    volunteer.burnoutRisk.risk === 'MEDIUM' ? "bg-amber-400" : "bg-green-500")}
                  title={`Burnout Risk: ${volunteer.burnoutRisk.risk}`}
                />
              )}
            </span>
            <span className={STATUS_COLORS[volunteer.status] + ' ml-2'}><span className="w-1.5 h-1.5 rounded-full bg-current" /> {volunteer.status}</span>
          </div>
          <div className="text-xs text-slate-400 mt-0.5">{volunteer.role}</div>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {volunteer.skills.slice(0,2).map(s => <span key={s} className="tag">{s}</span>)}
          </div>
          {volunteer.zone && (
            <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {volunteer.zone}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function VolunteerManagementPage() {
  const [volunteers, setVolunteers] = useState([])
  const [search, setSearch] = useState('')
  const [filterSkill, setFilterSkill] = useState('All')
  const [filterStatus, setFilterStatus] = useState('All')
  const [selected, setSelected] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'table'
  const [error, setError] = useState(null)

  useEffect(() => {
    let unsub
    try {
      unsub = volunteersService.listen(async data => {
        if (data) {
          // Fetch burnout risk for each volunteer
          const enriched = await Promise.all(data.map(async v => {
             try {
                const burnoutRisk = await backendVolunteersService.getBurnout(v.id);
                return { ...v, status: v.status.charAt(0).toUpperCase() + v.status.slice(1), burnoutRisk };
             } catch (err) {
                return { ...v, status: v.status.charAt(0).toUpperCase() + v.status.slice(1), burnoutRisk: {risk: 'LOW'} };
             }
          }))
          setVolunteers(enriched)
          setError(null)
        }
      })
    } catch (err) {
      setError("Failed to load data. Check backend connection.")
    }
    return () => unsub?.()
  }, [])

  const filtered = volunteers.filter(v => {
    const matchSearch = v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.role.toLowerCase().includes(search.toLowerCase())
    const matchSkill = filterSkill === 'All' || v.skills.includes(filterSkill)
    const matchStatus = filterStatus === 'All' || v.status === filterStatus
    return matchSearch && matchSkill && matchStatus
  })

  const stats = {
    total: volunteers.length,
    deployed: volunteers.filter(v => v.status === 'Deployed').length,
    active: volunteers.filter(v => v.status === 'Active').length,
    standby: volunteers.filter(v => v.status === 'Standby').length,
  }

  const columns = [
    { key: 'name', label: 'Name', render: (v, row) => (
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400/40 to-crisis-teal/40 flex items-center justify-center text-white text-xs font-bold">
          {row.name.split(' ').map(n => n[0]).join('').slice(0,2)}
        </div>
        <span className="font-medium text-slate-200">{v}</span>
        {row.burnoutRisk && (
           <div 
             className={cn("w-2 h-2 rounded-full shadow-sm ml-1", 
               row.burnoutRisk.risk === 'HIGH' ? "bg-red-500" : 
               row.burnoutRisk.risk === 'MEDIUM' ? "bg-amber-400" : "bg-green-500")}
             title={`Burnout Risk: ${row.burnoutRisk.risk}`}
           />
        )}
      </div>
    )},
    { key: 'role', label: 'Role' },
    { key: 'skills', label: 'Skills', render: (v) => (
      <div className="flex gap-1 flex-wrap">{v.slice(0,2).map(s => <span key={s} className="tag">{s}</span>)}</div>
    )},
    { key: 'zone', label: 'Assigned Zone', render: v => v || <span className="text-slate-500">Unassigned</span> },
    { key: 'status', label: 'Status', render: v => <span className={STATUS_COLORS[v]}><span className="w-1.5 h-1.5 rounded-full bg-current inline-block mr-1" />{v}</span> },
    { key: 'experience', label: 'Exp.', render: v => `${v}y` },
    { key: 'rating', label: 'Rating', render: v => (
      <div className="flex items-center gap-1 text-amber-400">
        <Star className="w-3.5 h-3.5 fill-amber-400" /> {v}
      </div>
    )},
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Volunteer Management"
        subtitle={`${stats.total} registered volunteers across all zones`}
        actions={
          <button id="volunteer-add" className="btn-primary text-sm px-4 py-2">
            <Plus className="w-4 h-4" /> Add Volunteer
          </button>
        }
      />

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total', value: stats.total, color: 'text-slate-200' },
          { label: 'Deployed', value: stats.deployed, color: 'text-crisis-red' },
          { label: 'Active', value: stats.active, color: 'text-crisis-green' },
          { label: 'Standby', value: stats.standby, color: 'text-amber-400' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 text-center">
            <div className={cn('text-3xl font-bold', s.color)}>{s.value}</div>
            <div className="text-xs text-slate-400 mt-1 uppercase tracking-wide">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              id="volunteer-search"
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search volunteers..."
              className="input-field pl-9 text-sm py-2"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {STATUS_OPTS.map(s => (
              <button
                key={s}
                id={`vol-status-${s.toLowerCase().replace(' ', '-')}`}
                onClick={() => setFilterStatus(s)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all',
                  filterStatus === s ? 'bg-amber-500 text-navy-950' : 'bg-white/10 text-slate-400 hover:bg-white/15'
                )}
              >{s}</button>
            ))}
          </div>
          <div className="flex border border-white/15 rounded-lg overflow-hidden">
            {['grid', 'table'].map(m => (
              <button
                key={m}
                id={`vol-view-${m}`}
                onClick={() => setViewMode(m)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium transition-all capitalize',
                  viewMode === m ? 'bg-amber-500 text-navy-950' : 'text-slate-400 hover:text-slate-200'
                )}
              >{m}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-1 mt-3 overflow-x-auto">
          {SKILLS.map(s => (
            <button
              key={s}
              id={`vol-skill-${s.toLowerCase().replace(' & ', '-').replace(' ', '-')}`}
              onClick={() => setFilterSkill(s)}
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all',
                filterSkill === s ? 'bg-crisis-teal/30 text-crisis-teal border border-crisis-teal/30' : 'bg-white/5 text-slate-500 hover:text-slate-300'
              )}
            >{s}</button>
          ))}
        </div>
      </div>

      {/* Content */}
      {viewMode === 'grid' ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map(v => (
            <VolunteerCard
              key={v.id}
              volunteer={v}
              selected={selected?.id === v.id}
              onSelect={setSelected}
            />
          ))}
          {filtered.length === 0 && (
            <div className="col-span-3">
              <EmptyState icon={Users} title="No volunteers found" description="Try adjusting your search or filter criteria." />
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card">
          <DataTable
            columns={columns}
            data={filtered}
            loading={false}
            onRowClick={setSelected}
          />
        </div>
      )}

      {/* Detail drawer (when selected) */}
      {selected && (
        <div className="fixed inset-y-0 right-0 z-30 w-80 glass-card rounded-none border-l border-white/10 shadow-2xl flex flex-col animate-slide-up lg:animate-none">
          <div className="flex items-center justify-between p-4 border-b border-white/8">
            <h3 className="font-semibold text-white">Volunteer Profile</h3>
            <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400/40 to-crisis-teal/40 flex items-center justify-center text-white font-bold text-lg">
                {selected.name.split(' ').map(n => n[0]).join('').slice(0,2)}
              </div>
              <div>
                <div className="font-bold text-white flex items-center gap-2">
                  {selected.name}
                  {selected.burnoutRisk && (
                    <div 
                      className={cn("w-2.5 h-2.5 rounded-full shadow-sm", 
                        selected.burnoutRisk.risk === 'HIGH' ? "bg-red-500" : 
                        selected.burnoutRisk.risk === 'MEDIUM' ? "bg-amber-400" : "bg-green-500")}
                      title={`Burnout Risk: ${selected.burnoutRisk.risk}`}
                    />
                  )}
                </div>
                <div className="text-sm text-slate-400">{selected.role}</div>
                <div className="mt-1"><span className={STATUS_COLORS[selected.status]}><span className="w-1.5 h-1.5 rounded-full bg-current inline-block mr-1" />{selected.status}</span></div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-slate-500" /> {selected.phone}
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-slate-500" /> {selected.email}
              </div>
              {selected.zone && (
                <div className="flex items-center gap-2 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" /> {selected.zone}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Skills</div>
              <div className="flex flex-wrap gap-1.5">
                {selected.skills.map(s => <span key={s} className="tag">{s}</span>)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <div className="text-amber-400 font-bold text-xl">{selected.experience}y</div>
                <div className="text-[11px] text-slate-400">Experience</div>
              </div>
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <div className="text-amber-400 font-bold text-xl flex items-center justify-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400" /> {selected.rating}
                </div>
                <div className="text-[11px] text-slate-400">Rating</div>
              </div>
            </div>

            <div className="space-y-2">
              <button id={`vol-assign-${selected.id}`} className="btn-primary w-full text-sm py-2">
                <MapPin className="w-4 h-4" /> Assign to Zone
              </button>
              <button id={`vol-edit-${selected.id}`} className="btn-secondary w-full text-sm py-2">
                <Edit2 className="w-4 h-4" /> Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      <AIChatWidget />
    </div>
  )
}
