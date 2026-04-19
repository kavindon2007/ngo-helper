import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle, MapPin, Users, TrendingUp, Activity,
  Clock, Shield, ArrowRight, RefreshCw, Zap,
} from 'lucide-react'
import { StatCard, SeverityBadge, PageHeader, LoadingSpinner } from '@/components/ui'
import { DisasterMap } from '@/components/map/DisasterMap'
import { AIChatWidget } from '@/components/ai/AIChatWidget'
import { analyticsService } from '@/services/api'
import { zonesService, alertsService } from '@/services/firestore'
import { formatRelativeTime } from '@/lib/utils'

const MOCK_ZONES = [
  { id: 'z1', name: 'Wayanad North', severity: 'critical', lat: 11.6, lng: 76.08, volunteerCount: 42, resources: 32, population: 12000 },
  { id: 'z2', name: 'Kozhikode Coast', severity: 'high', lat: 11.25, lng: 75.77, volunteerCount: 28, resources: 55, population: 8500 },
  { id: 'z3', name: 'Malappuram Central', severity: 'medium', lat: 11.07, lng: 76.07, volunteerCount: 15, resources: 70, population: 5200 },
  { id: 'z4', name: 'Thrissur Relief Camp', severity: 'stable', lat: 10.52, lng: 76.21, volunteerCount: 60, resources: 88, population: 3800 },
  { id: 'z5', name: 'Idukki Highland', severity: 'low', lat: 9.9, lng: 77.1, volunteerCount: 11, resources: 62, population: 2100 },
]

const MOCK_ALERTS = [
  { id: 'a1', message: 'Duplicate dispatch detected: Team Alpha and Team Bravo both heading to Wayanad North.', severity: 'critical', type: 'Duplicate dispatch alert', createdAt: new Date(Date.now() - 2 * 60000) },
  { id: 'a2', message: 'Volunteer burnout risk: 15 volunteers at Kozhikode Coast have exceeded 14h shift.', severity: 'high', type: 'Burnout alert', createdAt: new Date(Date.now() - 18 * 60000) },
  { id: 'a3', message: 'Data blind zone: No updates received from Malappuram East in the last 6 hours.', severity: 'medium', type: 'Data blind zone alert', createdAt: new Date(Date.now() - 45 * 60000) },
  { id: 'a4', message: 'Potential bottleneck at Thrissur camp entrance.', severity: 'medium', type: 'General', createdAt: new Date(Date.now() - 2 * 3600000) },
]

const MOCK_REPORTS = [
  { id: 'r1', title: 'Medical Supply Status', zone: 'Wayanad North', author: 'Dr. Priya Nair', status: 'analysed', time: new Date(Date.now() - 15 * 60000) },
  { id: 'r2', title: 'Evacuation Headcount', zone: 'Kozhikode Coast', author: 'Arjun Menon', status: 'processing', time: new Date(Date.now() - 42 * 60000) },
  { id: 'r3', title: 'Infrastructure Damage Assessment', zone: 'Idukki Highland', author: 'Field Team 4', status: 'analysed', time: new Date(Date.now() - 2 * 3600000) },
  { id: 'r4', title: 'Food & Water Distribution', zone: 'Thrissur Relief Camp', author: 'Red Cross', status: 'uploaded', time: new Date(Date.now() - 5 * 3600000) },
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const [zones, setZones] = useState(MOCK_ZONES)
  const [alerts, setAlerts] = useState(MOCK_ALERTS)
  const [loading, setLoading] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())

  useEffect(() => {
    let unsub
    try {
      unsub = zonesService.listen(data => {
        if (data.length > 0) setZones(data)
      })
    } catch { /* use mock data */ }
    try {
      alertsService.listen(data => {
        if (data.length > 0) setAlerts(data)
      })
    } catch {}
    return () => unsub?.()
  }, [])

  const highPriorityAlerts = alerts.filter(a => a.severity === 'critical' || a.severity === 'high').length
  const totalVolunteers = zones.reduce((s, z) => s + (z.volunteerCount || 0), 0)
  const ongoingInterventions = 14 // Demo data for ongoing interventions

  function refresh() {
    setLoading(true)
    setTimeout(() => { setLoading(false); setLastRefresh(new Date()) }, 600)
  }

  async function handleBurnoutCheck() {
    try {
      await analyticsService.triggerBurnoutCheck()
      // Real-time alerts map natively via the firestore listener!
    } catch(err) {
      console.error(err)
    }
  }

  async function handleDataGapsCheck() {
    try {
      await analyticsService.triggerDataGaps()
    } catch(err) {
      console.error(err)
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Crisis Command Center"
        subtitle={`Live situational overview · Last updated ${formatRelativeTime(lastRefresh)}`}
        actions={
          <div className="flex gap-2">
            <button onClick={handleBurnoutCheck} className="btn-secondary text-xs px-3 py-2 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border-amber-500/30">
               Check Burnout
            </button>
            <button onClick={handleDataGapsCheck} className="btn-secondary text-xs px-3 py-2 bg-crisis-teal/10 text-crisis-teal hover:bg-crisis-teal/20 border-crisis-teal/30">
               Check Data Gaps
            </button>
            <button id="dashboard-refresh" onClick={refresh} className="btn-secondary text-sm px-3 py-2 ml-2">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Active Zones" value={zones.length} icon={MapPin} delta="+2" trend="today" />
        <StatCard label="High Priority Alerts" value={highPriorityAlerts} icon={AlertTriangle} iconColor="text-crisis-red" delta={`+${highPriorityAlerts}`} trend="need attention" />
        <StatCard label="Active Volunteers" value={totalVolunteers.toLocaleString()} icon={Users} iconColor="text-crisis-teal" delta="+34" trend="24h" />
        <StatCard label="Ongoing Interventions" value={ongoingInterventions} icon={Activity} iconColor="text-amber-400" delta="+5" trend="in progress" />
      </div>

      {/* Map + Alerts */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <div className="glass-card overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-white/8">
              <div>
                <h2 className="section-title text-base">Live Activity Map</h2>
                <p className="text-xs text-slate-400 mt-0.5">{zones.length} zones overlaid · Click a pin for details</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-crisis-green font-medium">
                <Activity className="w-3 h-3" />
                <span>Live</span>
              </div>
            </div>
            <div className="h-[420px]">
              <DisasterMap
                zones={zones}
                center={{ lat: 10.8, lng: 76.27 }}
                zoom={8}
                onZoneClick={z => navigate(`/zones/${z.id}`)}
              />
            </div>
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-t border-white/8 text-xs">
              {[['critical','#ef4444'],['high','#f97316'],['medium','#eab308'],['stable','#22c55e']].map(([s,c]) => (
                <div key={s} className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />
                  <span className="text-slate-400 capitalize">{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Alerts feed */}
        <div className="glass-card flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-white/8">
            <div>
              <h2 className="section-title text-base">Alert Feed</h2>
              <p className="text-xs text-slate-400 mt-0.5">{alerts.length} recent alerts</p>
            </div>
            <div className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs text-amber-400 font-medium">Live</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {alerts.map(alert => (
              <div key={alert.id} className="alert-item">
                <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                  alert.severity === 'critical' ? 'text-crisis-red' :
                  alert.severity === 'high' ? 'text-crisis-orange' :
                  alert.severity === 'medium' ? 'text-amber-400' : 'text-crisis-green'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-300 mb-0.5">{alert.type}</p>
                  <p className="text-xs text-slate-200 leading-relaxed">{alert.message}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <SeverityBadge severity={alert.severity} />
                    <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {formatRelativeTime(alert.createdAt?.toDate?.() || alert.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Reports Feed */}
      <div className="glass-card">
        <div className="flex items-center justify-between p-4 border-b border-white/8">
          <h2 className="section-title text-base">Recent Reports Feed</h2>
          <button id="dashboard-view-all-reports" onClick={() => navigate('/reports')} className="btn-secondary text-xs px-3 py-1.5">
            View All <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8">
                {['Report Title', 'Zone', 'Author', 'AI Status', 'Time', ''].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOCK_REPORTS.map(report => (
                <tr key={report.id} className="table-row cursor-pointer" onClick={() => navigate('/reports')}>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-200">{report.title}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                       <MapPin className="w-3 h-3 text-slate-500" />
                       <span className="text-slate-300">{report.zone}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{report.author}</td>
                   <td className="py-3 px-4">
                    {report.status === 'analysed' ? (
                      <span className="inline-flex items-center rounded-full bg-crisis-green/10 px-2 py-0.5 text-xs font-medium text-crisis-green border border-crisis-green/20">Analyzed</span>
                    ) : report.status === 'processing' ? (
                      <span className="inline-flex items-center rounded-full bg-amber-400/10 px-2 py-0.5 text-xs font-medium text-amber-400 border border-amber-400/20">Processing</span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-500/10 px-2 py-0.5 text-xs font-medium text-slate-400 border border-slate-500/20">Uploaded</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-400 text-xs">
                    {formatRelativeTime(report.time)}
                  </td>
                  <td className="py-3 px-4">
                    <button className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors">
                      View <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AIChatWidget />
    </div>
  )
}
