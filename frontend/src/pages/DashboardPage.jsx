import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle, MapPin, Users, TrendingUp, Activity,
  Clock, Shield, ArrowRight, RefreshCw, Zap,
} from 'lucide-react'
import { StatCard, SeverityBadge, PageHeader, LoadingSpinner, HealthBanner } from '@/components/ui'
import { DisasterMap } from '@/components/map/DisasterMap'
import { AIChatWidget } from '@/components/ai/AIChatWidget'
import { analyticsService } from '@/services/api'
import { zonesService, alertsService } from '@/services/firestore'
import { formatRelativeTime } from '@/lib/utils'

import { backendReportsService, backendZonesService, backendDemoService } from '@/services/api'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [zones, setZones] = useState([])
  const [unservedZones, setUnservedZones] = useState([])
  const [zoneFilter, setZoneFilter] = useState('all')
  const [demoLoading, setDemoLoading] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [error, setError] = useState(null)
  const [dedupAlert, setDedupAlert] = useState(null)

  useEffect(() => {
    let unsubZones, unsubAlerts;
    
    // Attempt Firestore listeners
    try {
      unsubZones = zonesService.listen(data => {
        if (data && data.length > 0) {
           setZones(data)
           setError(null)
        }
      })
      unsubAlerts = alertsService.listen(data => {
        if (data && data.length > 0) setAlerts(data)
      })
    } catch (err) {
      setError("Failed to load data. Check backend connection.")
    }
    
    // Fetch reports and unserved zones over REST API
    async function fetchReportsAndUnserved() {
        try {
            const data = await backendReportsService.getAll()
            setReports(data || [])
            setError(null)

            const unserved = await backendZonesService.getUnserved()
            setUnservedZones(unserved || [])
        } catch (err) {
            setError("Failed to load data. Check backend connection.")
        }
    }
    fetchReportsAndUnserved()

    return () => {
       unsubZones?.();
       unsubAlerts?.();
    }
  }, [lastRefresh])

  useEffect(() => {
    if (zones.length === 0) return;
    const checkZones = async () => {
      for (const z of zones) {
        if (!z.id) continue;
        try {
          const res = await backendZonesService.checkDeduplication(z.id);
          if (res.conflict) {
            setDedupAlert({
              zoneName: z.name,
              ngos: res.involved_ngos.join(' and '),
              recommendation: res.ai_recommendation
            });
            return; // only show one conflict at a time
          }
        } catch (err) {
          console.error(err);
        }
      }
      setDedupAlert(null);
    };
    checkZones();
    const interval = setInterval(checkZones, 60000);
    return () => clearInterval(interval);
  }, [zones]);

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

  async function handleDemoReset() {
    setDemoLoading('reset')
    try {
      await backendDemoService.reset()
      refresh()
    } catch (e) {
      setError(e.message)
    } finally {
      setDemoLoading(null)
    }
  }

  async function handleDemoSimulate(scenario) {
    setDemoLoading(scenario)
    try {
      await backendDemoService.simulateCrisis(scenario)
      refresh()
    } catch (e) {
      setError(e.message)
    } finally {
      setDemoLoading(null)
    }
  }

  const oldestWait = unservedZones.length > 0 ? Math.max(...unservedZones.map(z => z.waiting_hours)) : 0
  const oldestWaitDisplay = oldestWait > 0 ? `${oldestWait}h` : '0h'
  const displayedZones = zoneFilter === 'unserved' ? zones.filter(z => unservedZones.some(u => u.id === z.id)) : zones

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <HealthBanner />
      </div>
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

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          {error}
        </div>
      )}

      {dedupAlert && (
        <div className="bg-orange-500/10 border border-orange-500/20 text-orange-400 p-4 rounded-xl mb-6 flex flex-col gap-2">
          <div className="flex items-center gap-2 font-bold">
             <AlertTriangle className="w-5 h-5" /> 
             ⚠️ NGO coordination needed: {dedupAlert.ngos} both dispatching to {dedupAlert.zoneName}.
          </div>
          <div className="text-sm pl-7 text-orange-300">
             AI recommendation: {dedupAlert.recommendation}
          </div>
        </div>
      )}

      {/* Demo Controls */}
      {import.meta.env.DEV && (
        <div className="bg-slate-800/50 border border-purple-500/30 p-4 rounded-xl mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-5 h-5 text-purple-400" />
            <h3 className="font-semibold text-purple-100">Demo Controls (Dev Mode Only)</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={handleDemoReset} 
              disabled={!!demoLoading}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {demoLoading === 'reset' ? <LoadingSpinner size="sm" /> : <RefreshCw className="w-4 h-4" />}
              Reset Data
            </button>
            <button 
              onClick={() => handleDemoSimulate('flood')}
              disabled={!!demoLoading}
              className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {demoLoading === 'flood' ? <LoadingSpinner size="sm" /> : <Zap className="w-4 h-4" />}
              Simulate Flood Crisis
            </button>
            <button 
               onClick={() => handleDemoSimulate('health_camp')}
               disabled={!!demoLoading}
               className="px-4 py-2 bg-green-600/20 hover:bg-green-600/30 text-green-400 border border-green-500/30 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
             >
               {demoLoading === 'health_camp' ? <LoadingSpinner size="sm" /> : <Activity className="w-4 h-4" />}
               Simulate Health Camp
             </button>
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatCard label="Active Zones" value={zones.length} icon={MapPin} delta="+2" trend="today" />
        <StatCard label="High Priority Alerts" value={highPriorityAlerts} icon={AlertTriangle} iconColor="text-crisis-red" delta={`+${highPriorityAlerts}`} trend="need attention" />
        <StatCard label="Active Volunteers" value={totalVolunteers.toLocaleString()} icon={Users} iconColor="text-crisis-teal" delta="+34" trend="24h" />
        
        <div 
          onClick={() => setZoneFilter(zoneFilter === 'all' ? 'unserved' : 'all')}
          className={`cursor-pointer transition-all duration-300 ${zoneFilter === 'unserved' ? 'ring-2 ring-amber-400 rounded-xl' : ''}`}
        >
          <StatCard 
            label="Unserved Zones" 
            value={unservedZones.length} 
            icon={Clock} 
            iconColor="text-amber-400" 
            delta={`oldest waiting ${oldestWaitDisplay}`} 
            trend="needs attention" 
          />
        </div>

        <StatCard label="Interventions" value={ongoingInterventions} icon={Activity} iconColor="text-blue-400" delta="+5" trend="in progress" />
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
                zones={displayedZones}
                unservedZones={unservedZones}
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
              {reports.map(report => (
                <tr key={report.id} className="table-row cursor-pointer" onClick={() => navigate('/reports')}>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-200">{report.title || report.name}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                       <MapPin className="w-3 h-3 text-slate-500" />
                       <span className="text-slate-300">{report.zone || "All Zones"}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{report.author || report.uploaded_by}</td>
                   <td className="py-3 px-4">
                    {report.status === 'analysed' ? (
                      <span className="inline-flex items-center rounded-full bg-crisis-green/10 px-2 py-0.5 text-xs font-medium text-crisis-green border border-crisis-green/20">Analyzed</span>
                    ) : (report.status === 'processing' || report.status === 'processed') ? (
                      <span className="inline-flex items-center rounded-full bg-amber-400/10 px-2 py-0.5 text-xs font-medium text-amber-400 border border-amber-400/20">Processing</span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-500/10 px-2 py-0.5 text-xs font-medium text-slate-400 border border-slate-500/20">Uploaded</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-400 text-xs">
                    {formatRelativeTime(report.time || report.created_at)}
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
