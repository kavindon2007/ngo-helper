import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin, AlertTriangle, Users, Droplets, Package,
  Edit2, Trash2, Plus, Search, Filter, Brain, CheckSquare, Loader2
} from 'lucide-react'
import { PageHeader, SeverityBadge, EmptyState, StatCard } from '@/components/ui'
import { AIChatWidget } from '@/components/ai/AIChatWidget'
import { backendZonesService } from '@/services/api'
import { cn } from '@/lib/utils'

const MOCK_ZONES = [
  {
    id: 'z1', name: 'Wayanad North', district: 'Wayanad', severity: 'critical', lat: 11.6, lng: 76.08,
    volunteerCount: 42, resources: 32, population: 12000, affectedFamilies: 2800,
    water: 25, food: 40, medical: 20, shelter: 60,
    description: 'Severe flooding due to landslide blockage. Road connectivity lost.',
    ngo: 'Red Cross India',
  },
  {
    id: 'z2', name: 'Kozhikode Coast', district: 'Kozhikode', severity: 'high', lat: 11.25, lng: 75.77,
    volunteerCount: 28, resources: 55, population: 8500, affectedFamilies: 1200,
    water: 65, food: 50, medical: 45, shelter: 70,
    description: 'Coastal flooding, fishing village evacuated. Temporary shelters operational.',
    ngo: 'Kerala Rescue Force',
  },
  {
    id: 'z3', name: 'Malappuram Central', district: 'Malappuram', severity: 'medium', lat: 11.07, lng: 76.07,
    volunteerCount: 15, resources: 70, population: 5200, affectedFamilies: 680,
    water: 75, food: 70, medical: 65, shelter: 80,
    description: 'River overflow caused flash flooding. Containment in progress.',
    ngo: 'Aid India',
  },
  {
    id: 'z4', name: 'Thrissur Relief Camp', district: 'Thrissur', severity: 'stable', lat: 10.52, lng: 76.21,
    volunteerCount: 60, resources: 88, population: 3800, affectedFamilies: 520,
    water: 90, food: 85, medical: 90, shelter: 95,
    description: 'Camp operational. All basic needs met. Awaiting return clearance.',
    ngo: 'UNDP Kerala',
  },
  {
    id: 'z5', name: 'Idukki Highland', district: 'Idukki', severity: 'low', lat: 9.9, lng: 77.1,
    volunteerCount: 11, resources: 62, population: 2100, affectedFamilies: 290,
    water: 70, food: 65, medical: 60, shelter: 72,
    description: 'Moderate landslide risk. Roads cleared this morning.',
    ngo: 'Caritas Kerala',
  },
]

const SEVERITIES = ['All', 'Critical', 'High', 'Medium', 'Low', 'Stable']

function ResourceBar({ label, value, color }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400">{label}</span>
        <span className={color}>{value}%</span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            value > 70 ? 'bg-crisis-green' : value > 40 ? 'bg-amber-400' : 'bg-crisis-red'
          }`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

export default function ZoneDetailsPage() {
  const navigate = useNavigate()
  const [zones] = useState(MOCK_ZONES)
  const [selectedZone, setSelectedZone] = useState(null)
  const [search, setSearch] = useState('')
  const [filterSeverity, setFilterSeverity] = useState('All')
  const [closing, setClosing] = useState(false)

  const handleCloseCrisis = async () => {
    if (!selectedZone) return
    setClosing(true)
    try {
      const res = await backendZonesService.close(selectedZone.id)
      // On success, redirect to crisis memory to view the generated AAR
      navigate('/memory')
    } catch (err) {
      console.error("Failed to close crisis:", err)
      alert("Error closing crisis. See console.")
    } finally {
      setClosing(false)
    }
  }

  const filtered = zones.filter(z => {
    const matchSearch = z.name.toLowerCase().includes(search.toLowerCase()) ||
      z.district.toLowerCase().includes(search.toLowerCase())
    const matchSeverity = filterSeverity === 'All' || z.severity.toLowerCase() === filterSeverity.toLowerCase()
    return matchSearch && matchSeverity
  })

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Zone Details"
        subtitle={`${zones.length} active zones under coordination`}
        actions={
          <button id="zone-add" className="btn-primary text-sm px-4 py-2">
            <Plus className="w-4 h-4" /> Add Zone
          </button>
        }
      />

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Zone list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search & filter */}
          <div className="glass-card p-3 space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="zone-search"
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search zones..."
                className="input-field pl-9 text-sm py-2"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {SEVERITIES.map(s => (
                <button
                  key={s}
                  id={`zone-filter-${s.toLowerCase()}`}
                  onClick={() => setFilterSeverity(s)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all',
                    filterSeverity === s
                      ? 'bg-amber-500 text-navy-950'
                      : 'bg-white/10 text-slate-400 hover:bg-white/15'
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Zone cards */}
          <div className="space-y-2">
            {filtered.map(zone => (
              <button
                key={zone.id}
                id={`zone-card-${zone.id}`}
                onClick={() => setSelectedZone(zone)}
                className={cn(
                  'w-full text-left glass-card p-4 transition-all duration-200',
                  selectedZone?.id === zone.id
                    ? 'border-amber-500/50 bg-amber-500/5'
                    : 'hover:bg-white/8 hover:border-white/20'
                )}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-semibold text-sm text-slate-100">{zone.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {zone.district}
                    </div>
                  </div>
                  <SeverityBadge severity={zone.severity} />
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                  {[
                    { label: 'Volunteers', value: zone.volunteerCount },
                    { label: 'Families', value: zone.affectedFamilies?.toLocaleString() },
                    { label: 'Resources', value: `${zone.resources}%` },
                  ].map(s => (
                    <div key={s.label} className="bg-white/5 rounded-lg p-1.5">
                      <div className="text-xs font-semibold text-slate-200">{s.value}</div>
                      <div className="text-[10px] text-slate-500">{s.label}</div>
                    </div>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Zone detail panel */}
        <div className="lg:col-span-3">
          {selectedZone ? (
            <div className="space-y-4 animate-fade-in">
              <div className="glass-card p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h2 className="text-xl font-bold text-white">{selectedZone.name}</h2>
                    <p className="text-slate-400 text-sm mt-1">{selectedZone.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <SeverityBadge severity={selectedZone.severity} />
                      <span className="tag">{selectedZone.ngo}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      id={`zone-close-${selectedZone.id}`} 
                      onClick={handleCloseCrisis}
                      disabled={closing}
                      className="btn-primary p-2 text-sm whitespace-nowrap bg-indigo-600 hover:bg-indigo-500 border-indigo-500"
                    >
                      {closing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckSquare className="w-4 h-4" />}
                      <span className="ml-1 pr-1 hidden sm:inline">Close & Generate AAR</span>
                    </button>
                    <button id={`zone-edit-${selectedZone.id}`} className="btn-secondary p-2">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button id={`zone-delete-${selectedZone.id}`} className="btn-secondary p-2 text-crisis-red/70 hover:text-crisis-red">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Population', value: selectedZone.population?.toLocaleString(), icon: Users, color: 'text-crisis-teal' },
                    { label: 'Affected Families', value: selectedZone.affectedFamilies?.toLocaleString(), icon: AlertTriangle, color: 'text-amber-400' },
                    { label: 'Volunteers', value: selectedZone.volunteerCount, icon: Users, color: 'text-crisis-green' },
                    { label: 'Resources', value: `${selectedZone.resources}%`, icon: Package, color: 'text-crisis-orange' },
                  ].map(s => (
                    <div key={s.label} className="bg-white/5 rounded-xl p-3 text-center">
                      <s.icon className={`w-5 h-5 mx-auto mb-1.5 ${s.color}`} />
                      <div className="text-lg font-bold text-white">{s.value}</div>
                      <div className="text-xs text-slate-400">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-5">
                <h3 className="section-title text-sm mb-4 flex items-center gap-2">
                  <Package className="w-4 h-4 text-amber-400" /> Resource Levels
                </h3>
                <div className="space-y-3">
                  <ResourceBar label="Water Supply" value={selectedZone.water} />
                  <ResourceBar label="Food Stock" value={selectedZone.food} />
                  <ResourceBar label="Medical Supplies" value={selectedZone.medical} />
                  <ResourceBar label="Shelter Capacity" value={selectedZone.shelter} />
                </div>
              </div>

              <div className="glass-card p-5">
                <h3 className="section-title text-sm mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-400" /> Coordinates
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-xs text-slate-500 mb-1">Latitude</div>
                    <div className="font-mono text-sm text-slate-200">{selectedZone.lat}°N</div>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-xs text-slate-500 mb-1">Longitude</div>
                    <div className="font-mono text-sm text-slate-200">{selectedZone.lng}°E</div>
                  </div>
                </div>
                <button
                  id={`zone-open-map-${selectedZone.id}`}
                  onClick={() => window.open(`https://maps.google.com/?q=${selectedZone.lat},${selectedZone.lng}`, '_blank')}
                  className="btn-secondary text-sm w-full mt-3"
                >
                  <MapPin className="w-4 h-4" /> Open in Google Maps
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-card flex items-center justify-center min-h-[400px]">
              <EmptyState
                icon={MapPin}
                title="Select a zone"
                description="Click any zone from the left list to view detailed information, resource levels, and management options."
              />
            </div>
          )}
        </div>
      </div>

      <AIChatWidget contextZone={selectedZone} />
    </div>
  )
}
