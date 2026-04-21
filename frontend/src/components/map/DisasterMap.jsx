import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { coreService } from '@/services/api'
import { LoadingSpinner } from '@/components/ui'
import { MapPin, Layers } from 'lucide-react'

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  stable: '#14b8a6',
}

export function DisasterMap({ zones = [], unservedZones = [], center = { lat: 20.593, lng: 78.962 }, zoom = 5, onZoneClick }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const markersRef = useRef([])
  const heatmapLayerRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(null)
  const [showHeatmap, setShowHeatmap] = useState(false)

  const [mapKey, setMapKey] = useState(null)

  useEffect(() => {
    coreService.getMapsKey()
      .then(res => setMapKey(res.key))
      .catch(err => setError('Failed to grab map API credentials'))
  }, [])

  useEffect(() => {
    if (!mapKey) return

    const loader = new Loader({
      apiKey: mapKey,
      version: 'weekly',
      libraries: ['marker', 'geometry', 'visualization'],
    })

    loader.load()
      .then(() => setLoaded(true))
      .catch(e => setError(e.message))
  }, [mapKey])

  useEffect(() => {
    if (!loaded || !mapRef.current) return

    // Dark style map matching our theme
    const darkStyle = [
      { elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
      { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
      { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
      { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1e3a' }] },
      { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e2a45' }] },
      { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#1e293b' }] },
      { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
      { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
    ]

    const map = new window.google.maps.Map(mapRef.current, {
      center,
      zoom,
      styles: darkStyle,
      disableDefaultUI: true,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      rotateControl: false,
      fullscreenControl: true,
      backgroundColor: '#0f172a',
    })
    mapInstance.current = map
  }, [loaded, center, zoom])

  // Render zone markers
  useEffect(() => {
    if (!mapInstance.current || !loaded) return

    // Clear existing markers
    markersRef.current.forEach(m => m.setMap(null))
    markersRef.current = []

    zones.forEach(zone => {
      if (!zone.lat || !zone.lng) return
      const color = SEVERITY_COLORS[zone.severity?.toLowerCase()] || '#94a3b8'

      const marker = new window.google.maps.Marker({
        position: { lat: zone.lat, lng: zone.lng },
        map: mapInstance.current,
        title: zone.name,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: color,
          fillOpacity: 0.9,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      })

      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="background:#1e293b;color:#f1f5f9;padding:12px 16px;border-radius:8px;min-width:160px;font-family:Inter,sans-serif">
            <div style="font-weight:700;font-size:14px;margin-bottom:4px">${zone.name}</div>
            <div style="font-size:12px;color:#94a3b8">Severity: <span style="color:${color};font-weight:600">${zone.severity}</span></div>
            <div style="font-size:12px;color:#94a3b8">Volunteers: ${zone.volunteerCount ?? 0}</div>
          </div>
        `,
      })

      marker.addListener('click', () => {
        infoWindow.open(mapInstance.current, marker)
        onZoneClick?.(zone)
      })

      markersRef.current.push(marker)
    })
  }, [zones, loaded, onZoneClick])

  // Render heatmap
  useEffect(() => {
    if (!mapInstance.current || !loaded || !window.google.maps.visualization) return

    if (!heatmapLayerRef.current) {
      heatmapLayerRef.current = new window.google.maps.visualization.HeatmapLayer({
        radius: 40,
        opacity: 0.8,
        gradient: [
          'rgba(0, 255, 0, 0)',
          'rgba(34, 197, 94, 1)',  // green
          'rgba(234, 179, 8, 1)',  // yellow
          'rgba(239, 68, 68, 1)'   // red
        ]
      })
    }

    if (showHeatmap && unservedZones && unservedZones.length > 0) {
      const data = unservedZones.map(z => ({
        location: new window.google.maps.LatLng(z.lat, z.lng),
        weight: z.waiting_hours || 1
      }))
      heatmapLayerRef.current.setData(data)
      heatmapLayerRef.current.setMap(mapInstance.current)
    } else {
      heatmapLayerRef.current.setMap(null)
    }

    return () => {
      if (heatmapLayerRef.current) {
        heatmapLayerRef.current.setMap(null)
      }
    }
  }, [unservedZones, showHeatmap, loaded])

  if (error) {
    return (
      <div className="map-container flex items-center justify-center bg-navy-950/60 h-full min-h-[300px]">
        <div className="text-center text-slate-500">
          <MapPin className="w-8 h-8 mx-auto mb-2 text-slate-600" />
          <p className="text-sm">Map unavailable. Configure Google Maps API key.</p>
          <p className="text-xs mt-1 text-slate-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative map-container w-full h-full min-h-[300px]">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-950/60 z-10 rounded-xl">
          <LoadingSpinner size="md" />
        </div>
      )}
      <div className="absolute top-4 right-4 z-20">
        <button 
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border shadow-sm backdrop-blur-md flex items-center gap-1.5 transition-all ${showHeatmap ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-slate-800/80 text-slate-300 border-white/10 hover:bg-slate-700/80'}`}
        >
          <Layers className="w-3.5 h-3.5" />
          {showHeatmap ? 'Heatmap Active' : 'Show Unserved Heatmap'}
        </button>
      </div>
      <div ref={mapRef} className="w-full h-full" />
    </div>
  )
}
