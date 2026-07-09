import { useEffect, useRef } from 'react'

// On utilise Leaflet vanilla (pas react-leaflet) pour éviter les conflits SSR
// Leaflet est chargé via CDN dans index.html ou importé ici

export default function CarteLocalisation({ position, onMapClick }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)

  useEffect(() => {
    // Charger Leaflet dynamiquement
    if (typeof window === 'undefined') return

    async function initMap() {
      const L = await import('leaflet')
      await import('leaflet/dist/leaflet.css')

      // Corriger les icônes par défaut de Leaflet (problème connu avec Vite)
      delete L.default.Icon.Default.prototype._getIconUrl
      L.default.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      })

      if (mapInstanceRef.current) return // Déjà initialisée

      // Centre par défaut : Cotonou, Bénin
      const defaultCenter = position || [6.3654, 2.4183]

      const map = L.default.map(mapRef.current, {
        center: defaultCenter,
        zoom: position ? 15 : 12,
        zoomControl: true,
      })

      L.default.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map)

      // Marqueur initial si position fournie
      if (position) {
        markerRef.current = L.default.marker(position)
          .addTo(map)
          .bindPopup('📍 Votre établissement')
          .openPopup()
      }

      // Clic sur la carte → placer le marqueur
      map.on('click', (e) => {
        const { lat, lng } = e.latlng

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng])
        } else {
          markerRef.current = L.default.marker([lat, lng])
            .addTo(map)
            .bindPopup('📍 Votre établissement')
            .openPopup()
        }

        onMapClick?.(lat, lng)
      })

      mapInstanceRef.current = map
    }

    initMap()

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        markerRef.current = null
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Mettre à jour le marqueur si la position change depuis l'extérieur
  useEffect(() => {
    if (!mapInstanceRef.current || !position) return
    import('leaflet').then(L => {
      if (markerRef.current) {
        markerRef.current.setLatLng(position)
      } else {
        markerRef.current = L.default.marker(position)
          .addTo(mapInstanceRef.current)
          .bindPopup('📍 Votre établissement')
      }
      mapInstanceRef.current.setView(position, 15)
    })
  }, [position])

  return (
    <div className="carte-container">
      <div ref={mapRef} className="carte-leaflet" />
      <p className="carte-hint">👆 Cliquez sur la carte pour placer votre établissement</p>
    </div>
  )
}
