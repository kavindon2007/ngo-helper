import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { googleMapsApiKey } from '@/lib/config'
import { LoadingSpinner } from '@/components/ui'
import { MapPin } from 'lucide-react'

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  stable: '#14b8a6',
}

export function DisasterMap({ zones = [], center = { lat: 20.593, lng: 78.962 }, zoom = 5, onZoneClick }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const markersRef = useRef([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loader = new Loader({
      apiKey: googleMapsApiKey,
      version: 'weekly',
      libraries: ['marker', 'geometry'],
    })

    loader.load()
      .then(() => setLoaded(true))
      .catch(e => setError(e.message))
  }, [])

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
      <div ref={mapRef} className="w-full h-full" />
    </div>
  )
}
