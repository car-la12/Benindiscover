import { Link } from 'react-router-dom'
import { favorisAPI } from '../api/index.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useState } from 'react'
import './EtablissementCard.css'

const CATEGORIE_CONFIG = {
  hotel:      { label: 'Hôtel',      bg: '#1a5e3a,#2d8c5e' },
  restaurant: { label: 'Restaurant', bg: '#8a5a14,#c8922a' },
  loisir:     { label: 'Loisirs',    bg: '#1a5080,#2d80c0' },
}

const EMOJIS = { hotel: '🏨', restaurant: '🍽', loisir: '🎉' }

function Stars({ note }) {
  return (
    <span className="stars" aria-label={`Note ${note} sur 5`}>
      {'★'.repeat(Math.round(note))}{'☆'.repeat(5 - Math.round(note))}
    </span>
  )
}

export default function EtablissementCard({ etablissement, onFavoriToggle }) {
  const { user } = useAuth()
  const [favori, setFavori] = useState(false)
  const cfg = CATEGORIE_CONFIG[etablissement.categorie] || CATEGORIE_CONFIG.loisir

  async function toggleFavori(e) {
    e.preventDefault()
    if (!user) { window.location.href = '/connexion'; return }
    try {
      if (favori) { await favorisAPI.retirer(etablissement.id); setFavori(false) }
      else        { await favorisAPI.ajouter(etablissement.id); setFavori(true)  }
      onFavoriToggle?.()
    } catch {}
  }

  const prix = etablissement.prix_min != null
    ? `À partir de ${etablissement.prix_min.toLocaleString('fr-FR')} F`
    : 'Prix non renseigné'

  return (
    <Link to={`/etablissements/${etablissement.id}`} className="etab-card">
      <div className="etab-card-visual" style={{ background: `linear-gradient(135deg, #${cfg.bg.split(',')[0].trim()})` }}>
        <span className="etab-card-emoji">{EMOJIS[etablissement.categorie]}</span>
        <span className="etab-card-tag">{cfg.label}</span>
        {etablissement.mise_en_avant && <span className="etab-card-badge badge-gold">Premium</span>}
        <button className={`etab-card-heart ${favori ? 'active' : ''}`} onClick={toggleFavori} aria-label="Ajouter aux favoris">
          {favori ? '♥' : '♡'}
        </button>
      </div>
      <div className="etab-card-body">
        <h3 className="etab-card-name">{etablissement.nom}</h3>
        <p className="etab-card-loc">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/></svg>
          {etablissement.ville}
          {etablissement.quartier ? ` · ${etablissement.quartier}` : ''}
        </p>
        <div className="etab-card-footer">
          <div className="etab-card-rating">
            {etablissement.note_moyenne > 0
              ? <><Stars note={etablissement.note_moyenne} /><span className="etab-card-reviews">({etablissement.nombre_avis})</span></>
              : <span className="etab-card-reviews">Pas encore d'avis</span>
            }
          </div>
          <span className="etab-card-price">{prix}</span>
        </div>
      </div>
    </Link>
  )
}
