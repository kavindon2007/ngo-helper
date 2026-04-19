import { useState } from 'react'
import {
  BarChart2, TrendingUp, Users, MapPin, Activity,
  Calendar, Download, RefreshCw,
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, ResponsiveContainer, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { PageHeader, StatCard } from '@/components/ui'
import { cn } from '@/lib/utils'

const VOLUNTEER_TREND = [
  { day: 'Apr 11', volunteers: 180, deployed: 120 },
  { day: 'Apr 12', volunteers: 420, deployed: 310 },
  { day: 'Apr 13', volunteers: 980, deployed: 740 },
  { day: 'Apr 14', volunteers: 1640, deployed: 1280 },
  { day: 'Apr 15', volunteers: 2100, deployed: 1760 },
  { day: 'Apr 16', volunteers: 2640, deployed: 2180 },
  { day: 'Apr 17', volunteers: 2840, deployed: 2340 },
]

const RESOURCE_FLOW = [
  { zone: 'Wayanad N', water: 25, food: 40, medical: 20, shelter: 60 },
  { zone: 'Kozhikode', water: 65, food: 50, medical: 45, shelter: 70 },
  { zone: 'Malappuram', water: 75, food: 70, medical: 65, shelter: 80 },
  { zone: 'Thrissur', water: 90, food: 85, medical: 90, shelter: 95 },
  { zone: 'Idukki', water: 70, food: 65, medical: 60, shelter: 72 },
]

const ZONE_SEVERITY = [
  { name: 'Critical', value: 1, color: '#ef4444' },
  { name: 'High', value: 1, color: '#f97316' },
  { name: 'Medium', value: 1, color: '#eab308' },
  { name: 'Low', value: 1, color: '#22c55e' },
  { name: 'Stable', value: 1, color: '#14b8a6' },
]

const ALERT_TIMELINE = [
  { hour: '00:00', alerts: 2 },
  { hour: '02:00', alerts: 1 },
  { hour: '04:00', alerts: 0 },
  { hour: '06:00', alerts: 4 },
  { hour: '08:00', alerts: 8 },
  { hour: '10:00', alerts: 11 },
  { hour: '12:00', alerts: 7 },
  { hour: '14:00', alerts: 9 },
  { hour: '16:00', alerts: 12 },
  { hour: '18:00', alerts: 5 },
  { hour: '20:00', alerts: 3 },
  { hour: '22:00', alerts: 2 },
]

const NGO_PERF = [
  { subject: 'Medical', Red_Cross: 85, Kerala_Rescue: 70, Aid_India: 60 },
  { subject: 'Logistics', Red_Cross: 90, Kerala_Rescue: 95, Aid_India: 75 },
  { subject: 'Volunteers', Red_Cross: 95, Kerala_Rescue: 85, Aid_India: 70 },
  { subject: 'Coverage', Red_Cross: 80, Kerala_Rescue: 90, Aid_India: 65 },
  { subject: 'Response', Red_Cross: 75, Kerala_Rescue: 85, Aid_India: 80 },
]

const CHART_TOOLTIP_STYLE = {
  contentStyle: {
    background: '#1e293b',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '8px',
    color: '#cbd5e1',
    fontSize: '12px',
  },
  cursor: { fill: 'rgba(255,255,255,0.05)' },
}

const TIME_RANGES = ['24h', '7d', '30d', '90d']

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState('7d')
  const [loading, setLoading] = useState(false)

  function refresh() {
    setLoading(true)
    setTimeout(() => setLoading(false), 800)
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Analytics & Insights"
        subtitle="Relief operation performance metrics and trend analysis"
        actions={
          <div className="flex items-center gap-2">
            <div className="flex bg-white/5 border border-white/10 rounded-lg overflow-hidden">
              {TIME_RANGES.map(r => (
                <button
                  key={r}
                  id={`analytics-range-${r}`}
                  onClick={() => setTimeRange(r)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium transition-all',
                    timeRange === r ? 'bg-amber-500 text-navy-950' : 'text-slate-400 hover:text-slate-200'
                  )}
                >{r}</button>
              ))}
            </div>
            <button id="analytics-refresh" onClick={refresh} className="btn-secondary text-sm px-3 py-2">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button id="analytics-export" className="btn-secondary text-sm px-3 py-2">
              <Download className="w-4 h-4" /> Export
            </button>
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Volunteers" value="2,840" icon={Users} delta="+1,240" trend="vs last crisis" iconColor="text-crisis-teal" />
        <StatCard label="Zones Coordinated" value="5" icon={MapPin} delta="+3" trend="active zones" iconColor="text-amber-400" />
        <StatCard label="Avg Response Time" value="18 min" icon={Activity} delta="-6 min" trend="improved" iconColor="text-crisis-green" />
        <StatCard label="Total Alerts Handled" value="347" icon={BarChart2} delta="+89" trend="this week" iconColor="text-slate-400" />
      </div>

      {/* Charts grid */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Volunteer trend */}
        <div className="glass-card p-5">
          <h3 className="section-title text-sm mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            Volunteer Mobilization Trend
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={VOLUNTEER_TREND}>
              <defs>
                <linearGradient id="gradVolunteer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradDeployed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
              <Area type="monotone" dataKey="volunteers" stroke="#14b8a6" fill="url(#gradVolunteer)" strokeWidth={2} name="Registered" />
              <Area type="monotone" dataKey="deployed" stroke="#f59e0b" fill="url(#gradDeployed)" strokeWidth={2} name="Deployed" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Zone severity distribution */}
        <div className="glass-card p-5">
          <h3 className="section-title text-sm mb-4 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            Zone Severity Distribution
          </h3>
          <div className="flex items-center justify-center gap-8">
            <ResponsiveContainer width={180} height={200}>
              <PieChart>
                <Pie
                  data={ZONE_SEVERITY}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {ZONE_SEVERITY.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip {...CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {ZONE_SEVERITY.map(s => (
                <div key={s.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-slate-400">{s.name}</span>
                  <span className="text-white font-semibold ml-1">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Resource levels by zone */}
        <div className="glass-card p-5">
          <h3 className="section-title text-sm mb-4 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-amber-400" />
            Resource Levels by Zone (%)
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={RESOURCE_FLOW} layout="vertical" barSize={6} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="zone" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={72} />
              <Tooltip {...CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
              <Bar dataKey="water" fill="#06b6d4" name="Water" radius={3} />
              <Bar dataKey="food" fill="#22c55e" name="Food" radius={3} />
              <Bar dataKey="medical" fill="#f59e0b" name="Medical" radius={3} />
              <Bar dataKey="shelter" fill="#8b5cf6" name="Shelter" radius={3} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Alert frequency */}
        <div className="glass-card p-5">
          <h3 className="section-title text-sm mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            Alert Frequency Today (24h)
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={ALERT_TIMELINE}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...CHART_TOOLTIP_STYLE} />
              <Line
                type="monotone"
                dataKey="alerts"
                stroke="#ef4444"
                strokeWidth={2.5}
                dot={{ fill: '#ef4444', r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#ef4444' }}
                name="Alerts"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* NGO performance radar */}
      <div className="glass-card p-5">
        <h3 className="section-title text-sm mb-4 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-amber-400" />
          NGO Performance Comparison
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={NGO_PERF}>
            <PolarGrid stroke="rgba(255,255,255,0.08)" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <Radar name="Red Cross" dataKey="Red_Cross" stroke="#ef4444" fill="#ef4444" fillOpacity={0.15} strokeWidth={2} />
            <Radar name="Kerala Rescue" dataKey="Kerala_Rescue" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} strokeWidth={2} />
            <Radar name="Aid India" dataKey="Aid_India" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.15} strokeWidth={2} />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8', paddingTop: '12px' }} />
            <Tooltip {...CHART_TOOLTIP_STYLE} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
