import { useState, useEffect, useRef, useCallback } from 'react'
import { mediaAPI } from '../../api/index.js'
import CarteLocalisation from './CarteLocalisation.jsx'
import './GestionMedias.css'

// ── Composant score de complétude ─────────────────────────────
function ScoreCompletude({ etablissementId }) {
  const [score, setScore] = useState(null)
  const [checks, setChecks] = useState({})

  useEffect(() => {
    mediaAPI.validerCompletude(etablissementId)
      .then(r => { setScore(r.data.score); setChecks(r.data.checks) })
      .catch(() => {})
  }, [etablissementId])

  if (score === null) return null

  return (
    <div className="score-card">
      <div className="score-header">
        <span className="score-title">Complétude du profil</span>
        <span className={`score-pct ${score >= 80 ? 'ok' : score >= 50 ? 'mid' : 'low'}`}>{score}%</span>
      </div>
      <div className="score-bar"><div className="score-fill" style={{ width: `${score}%` }} /></div>
      <div className="score-checks">
        {Object.entries(checks).map(([key, c]) => (
          <div key={key} className={`score-check ${c.ok ? 'ok' : 'missing'}`}>
            <span>{c.ok ? '✓' : '✗'}</span>
            <span>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Composant upload de photos ────────────────────────────────
function GestionPhotos({ etablissementId, onUpdate }) {
  const [photos, setPhotos] = useState([])
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState(null)
  const inputRef = useRef()

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const charger = useCallback(() => {
    mediaAPI.listePhotos(etablissementId)
      .then(r => setPhotos(r.data.photos))
      .catch(() => {})
  }, [etablissementId])

  useEffect(() => { charger() }, [charger])

  async function handleFiles(files) {
    if (!files.length) return
    const formData = new FormData()
    Array.from(files).forEach(f => formData.append('photos', f))
    setUploading(true)
    try {
      await mediaAPI.uploadPhotos(etablissementId, formData)
      showToast(`${files.length} photo(s) uploadée(s) !`)
      charger(); onUpdate?.()
    } catch (err) {
      showToast(err.response?.data?.erreur || 'Erreur lors de l\'upload.', 'error')
    } finally { setUploading(false) }
  }

  async function definirCouverture(photoId) {
    try {
      await mediaAPI.definirCouverture(photoId)
      charger(); onUpdate?.()
      showToast('Photo de couverture définie.')
    } catch { showToast('Erreur.', 'error') }
  }

  async function supprimer(photoId) {
    if (!confirm('Supprimer cette photo ?')) return
    try {
      await mediaAPI.supprimerPhoto(photoId)
      charger(); onUpdate?.()
      showToast('Photo supprimée.')
    } catch { showToast('Erreur.', 'error') }
  }

  return (
    <div className="media-section">
      {toast && <div className={`media-toast ${toast.type}`}>{toast.msg}</div>}

      <div className="media-section-header">
        <h3 className="media-section-title">📷 Photos <span className="media-count">{photos.length}/20</span></h3>
        <p className="media-section-sub">Minimum 3 photos requises. La première sera la photo de couverture.</p>
      </div>

      {/* Zone de drop */}
      <div
        className={`drop-zone ${dragging ? 'dragging' : ''} ${uploading ? 'uploading' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault(); setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
      >
        <input
          ref={inputRef} type="file" multiple hidden
          accept="image/jpeg,image/png,image/webp"
          onChange={e => handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="drop-uploading"><div className="spinner" /><span>Upload en cours…</span></div>
        ) : (
          <>
            <div className="drop-icon">🖼</div>
            <div className="drop-text">Glissez vos photos ici ou <span className="drop-link">cliquez pour sélectionner</span></div>
            <div className="drop-hint">JPG, PNG, WebP — 5 Mo max par photo — 10 fichiers max à la fois</div>
          </>
        )}
      </div>

      {/* Grille de photos */}
      {photos.length > 0 && (
        <div className="photos-grid">
          {photos.map(p => (
            <div key={p.id} className={`photo-item ${p.couverture ? 'is-cover' : ''}`}>
              <img src={p.url} alt={p.legende || 'Photo'} />
              {p.couverture && <div className="photo-cover-badge">⭐ Couverture</div>}
              <div className="photo-actions">
                {!p.couverture && (
                  <button className="photo-action-btn" onClick={() => definirCouverture(p.id)} title="Définir comme couverture">⭐</button>
                )}
                <button className="photo-action-btn danger" onClick={() => supprimer(p.id)} title="Supprimer">🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {photos.length === 0 && (
        <div className="media-empty">Aucune photo pour le moment. Ajoutez au moins 3 photos.</div>
      )}
    </div>
  )
}

// ── Composant gestion vidéos ──────────────────────────────────
function GestionVideos({ etablissementId, onUpdate }) {
  const [videos, setVideos] = useState([])
  const [form, setForm] = useState({ url: '', titre: '', description: '' })
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3000)
  }

  const charger = useCallback(() => {
    mediaAPI.listeVideos(etablissementId).then(r => setVideos(r.data.videos)).catch(() => {})
  }, [etablissementId])

  useEffect(() => { charger() }, [charger])

  async function ajouter(e) {
    e.preventDefault()
    if (!form.url) return
    setAdding(true)
    try {
      await mediaAPI.ajouterVideo(etablissementId, form)
      showToast('Vidéo ajoutée !')
      setForm({ url: '', titre: '', description: '' })
      charger(); onUpdate?.()
    } catch (err) {
      showToast(err.response?.data?.erreur || 'Erreur.', 'error')
    } finally { setAdding(false) }
  }

  async function supprimer(videoId) {
    if (!confirm('Supprimer cette vidéo ?')) return
    try {
      await mediaAPI.supprimerVideo(videoId)
      charger(); onUpdate?.()
      showToast('Vidéo supprimée.')
    } catch { showToast('Erreur.', 'error') }
  }

  return (
    <div className="media-section">
      {toast && <div className={`media-toast ${toast.type}`}>{toast.msg}</div>}

      <div className="media-section-header">
        <h3 className="media-section-title">🎬 Vidéos <span className="media-count">{videos.length}/5</span></h3>
        <p className="media-section-sub">Ajoutez des liens YouTube ou Vimeo pour présenter votre établissement.</p>
      </div>

      {/* Formulaire d'ajout */}
      {videos.length < 5 && (
        <form className="video-form" onSubmit={ajouter}>
          <div className="form-group">
            <label className="form-label">URL de la vidéo *</label>
            <input className="form-input" type="url" required
              placeholder="https://www.youtube.com/watch?v=..."
              value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} />
          </div>
          <div className="video-form-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Titre</label>
              <input className="form-input" type="text" placeholder="Visite de l'établissement"
                value={form.titre} onChange={e => setForm(f => ({ ...f, titre: e.target.value }))} />
            </div>
          </div>
          <button className="btn btn-outline btn-sm" type="submit" disabled={adding}>
            {adding ? 'Ajout…' : '+ Ajouter la vidéo'}
          </button>
        </form>
      )}

      {/* Liste des vidéos */}
      <div className="videos-list">
        {videos.map(v => (
          <div key={v.id} className="video-item">
            {v.thumbnail_url && (
              <img src={v.thumbnail_url} alt={v.titre || 'Vidéo'} className="video-thumb" />
            )}
            {!v.thumbnail_url && (
              <div className="video-thumb-placeholder">🎬</div>
            )}
            <div className="video-info">
              <div className="video-titre">{v.titre || 'Sans titre'}</div>
              <div className="video-url">{v.url}</div>
              <span className={`badge badge-blue`}>{v.type}</span>
            </div>
            <button className="photo-action-btn danger" onClick={() => supprimer(v.id)}>🗑</button>
          </div>
        ))}
        {videos.length === 0 && (
          <div className="media-empty">Aucune vidéo. Ajoutez au moins 1 vidéo YouTube de votre établissement.</div>
        )}
      </div>
    </div>
  )
}

// ── Composant localisation ────────────────────────────────────
function GestionLocalisation({ etablissementId, localisationInitiale, onUpdate }) {
  const [form, setForm] = useState({
    latitude:        localisationInitiale?.latitude  || '',
    longitude:       localisationInitiale?.longitude || '',
    adresse_complete: localisationInitiale?.adresse_complete || '',
    quartier:        localisationInitiale?.quartier  || '',
    google_maps_url: localisationInitiale?.google_maps_url || '',
  })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [position, setPosition] = useState(
    localisationInitiale?.latitude && localisationInitiale?.longitude
      ? [parseFloat(localisationInitiale.latitude), parseFloat(localisationInitiale.longitude)]
      : null
  )

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3000)
  }

  function handleMapClick(lat, lng) {
    setForm(f => ({ ...f, latitude: lat.toFixed(7), longitude: lng.toFixed(7) }))
    setPosition([lat, lng])
  }

  async function sauvegarder(e) {
    e.preventDefault()
    if (!form.latitude || !form.longitude) {
      showToast('Cliquez sur la carte pour définir la position.', 'error'); return
    }
    setSaving(true)
    try {
      await mediaAPI.mettreAJourLocalisation(etablissementId, form)
      showToast('Localisation sauvegardée !')
      onUpdate?.()
    } catch (err) {
      showToast(err.response?.data?.erreur || 'Erreur.', 'error')
    } finally { setSaving(false) }
  }

  function utiliserMaPosition() {
    if (!navigator.geolocation) { showToast('Géolocalisation non supportée.', 'error'); return }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setForm(f => ({ ...f, latitude: lat.toFixed(7), longitude: lng.toFixed(7) }))
        setPosition([lat, lng])
        showToast('Position GPS récupérée !')
      },
      () => showToast('Impossible de récupérer votre position.', 'error')
    )
  }

  return (
    <div className="media-section">
      {toast && <div className={`media-toast ${toast.type}`}>{toast.msg}</div>}

      <div className="media-section-header">
        <h3 className="media-section-title">📍 Localisation <span style={{ color: '#c05050' }}>*obligatoire</span></h3>
        <p className="media-section-sub">Cliquez sur la carte pour placer votre établissement ou utilisez la géolocalisation.</p>
      </div>

      {/* Carte interactive */}
      <CarteLocalisation
        position={position}
        onMapClick={handleMapClick}
      />

      <form className="localisation-form" onSubmit={sauvegarder}>
        <div className="localisation-coords">
          <div className="form-group">
            <label className="form-label">Latitude *</label>
            <input className="form-input" type="number" step="any" required
              placeholder="6.3654" value={form.latitude}
              onChange={e => {
                setForm(f => ({ ...f, latitude: e.target.value }))
                if (e.target.value && form.longitude) setPosition([parseFloat(e.target.value), parseFloat(form.longitude)])
              }} />
          </div>
          <div className="form-group">
            <label className="form-label">Longitude *</label>
            <input className="form-input" type="number" step="any" required
              placeholder="2.4183" value={form.longitude}
              onChange={e => {
                setForm(f => ({ ...f, longitude: e.target.value }))
                if (form.latitude && e.target.value) setPosition([parseFloat(form.latitude), parseFloat(e.target.value)])
              }} />
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={utiliserMaPosition} style={{ alignSelf: 'flex-end', marginBottom: '18px' }}>
            📡 Ma position GPS
          </button>
        </div>

        <div className="form-group">
          <label className="form-label">Adresse complète *</label>
          <input className="form-input" type="text" required
            placeholder="123 Avenue du Port, Cotonou"
            value={form.adresse_complete}
            onChange={e => setForm(f => ({ ...f, adresse_complete: e.target.value }))} />
        </div>

        <div className="localisation-coords">
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Quartier / Zone</label>
            <input className="form-input" type="text" placeholder="Haie Vive, Cadjehoun…"
              value={form.quartier}
              onChange={e => setForm(f => ({ ...f, quartier: e.target.value }))} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Lien Google Maps</label>
            <input className="form-input" type="url"
              placeholder="https://maps.google.com/..."
              value={form.google_maps_url}
              onChange={e => setForm(f => ({ ...f, google_maps_url: e.target.value }))} />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Sauvegarde…' : '💾 Sauvegarder la localisation'}
        </button>
      </form>
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────
export default function GestionMedias({ etablissement, onUpdate }) {
  const [onglet, setOnglet] = useState('photos')

  const onglets = [
    { id: 'photos',       label: '📷 Photos' },
    { id: 'videos',       label: '🎬 Vidéos' },
    { id: 'localisation', label: '📍 Localisation' },
    { id: 'completude',   label: '✅ Complétude' },
  ]

  return (
    <div className="gestion-medias">
      <div className="media-tabs">
        {onglets.map(o => (
          <button
            key={o.id}
            className={`media-tab ${onglet === o.id ? 'active' : ''}`}
            onClick={() => setOnglet(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="media-content">
        {onglet === 'photos' && (
          <GestionPhotos etablissementId={etablissement.id} onUpdate={onUpdate} />
        )}
        {onglet === 'videos' && (
          <GestionVideos etablissementId={etablissement.id} onUpdate={onUpdate} />
        )}
        {onglet === 'localisation' && (
          <GestionLocalisation
            etablissementId={etablissement.id}
            localisationInitiale={etablissement}
            onUpdate={onUpdate}
          />
        )}
        {onglet === 'completude' && (
          <div className="media-section">
            <div className="media-section-header">
              <h3 className="media-section-title">✅ Complétude du profil</h3>
              <p className="media-section-sub">Votre profil doit être complet à 100% avant d'être publié.</p>
            </div>
            <ScoreCompletude etablissementId={etablissement.id} />
          </div>
        )}
      </div>
    </div>
  )
}
