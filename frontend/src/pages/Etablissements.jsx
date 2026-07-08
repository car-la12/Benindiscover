import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { etablissementsAPI } from '../api/index.js'
import EtablissementCard from '../components/EtablissementCard.jsx'
import './Etablissements.css'

const CATEGORIES = [
  { value: '', label: 'Tous' },
  { value: 'hotel', label: '🏨 Hôtels' },
  { value: 'restaurant', label: '🍽 Restaurants' },
  { value: 'loisir', label: '🎉 Loisirs' },
]
const TRIS = [
  { value: 'recent', label: 'Plus récents' },
  { value: 'note', label: 'Mieux notés' },
  { value: 'prix_asc', label: 'Prix croissant' },
  { value: 'prix_desc', label: 'Prix décroissant' },
]

export default function Etablissements() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [etablissements, setEtablissements] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })

  const [filters, setFilters] = useState({
    categorie: searchParams.get('categorie') || '',
    ville:     searchParams.get('ville')     || '',
    recherche: searchParams.get('recherche') || '',
    tri:       searchParams.get('tri')       || 'recent',
    page:      1,
  })

  const fetchEtablissements = useCallback(async (f) => {
    setLoading(true)
    try {
      const params = { ...f }
      if (!params.categorie) delete params.categorie
      if (!params.ville)     delete params.ville
      if (!params.recherche) delete params.recherche
      const { data } = await etablissementsAPI.liste(params)
      setEtablissements(data.donnees)
      setPagination(data.pagination)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchEtablissements(filters) }, [filters, fetchEtablissements])

  function updateFilter(key, value) {
    setFilters(f => ({ ...f, [key]: value, page: 1 }))
  }

  function handleSearch(e) {
    e.preventDefault()
    fetchEtablissements(filters)
  }

  return (
    <div className="etablissements-page container">
      <div className="etab-header">
        <h1 className="section-title">Explorer les <em>établissements</em></h1>
        <p className="section-sub">{pagination.total} établissement{pagination.total > 1 ? 's' : ''} trouvé{pagination.total > 1 ? 's' : ''}</p>
      </div>

      {/* Barre de recherche + filtres */}
      <form className="etab-filters" onSubmit={handleSearch}>
        <input
          type="text"
          className="form-input"
          placeholder="Rechercher…"
          value={filters.recherche}
          onChange={e => updateFilter('recherche', e.target.value)}
          style={{ flex: 1 }}
        />
        <input
          type="text"
          className="form-input"
          placeholder="Ville (ex: Cotonou)"
          value={filters.ville}
          onChange={e => updateFilter('ville', e.target.value)}
          style={{ width: '180px' }}
        />
        <select className="form-select" value={filters.tri} onChange={e => updateFilter('tri', e.target.value)} style={{ width: '180px' }}>
          {TRIS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button type="submit" className="btn btn-primary">Rechercher</button>
      </form>

      {/* Filtres catégories */}
      <div className="etab-cats">
        {CATEGORIES.map(c => (
          <button
            key={c.value}
            className={`etab-cat-btn ${filters.categorie === c.value ? 'active' : ''}`}
            onClick={() => updateFilter('categorie', c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Résultats */}
      {loading ? (
        <div className="page-loader"><div className="spinner" /></div>
      ) : etablissements.length === 0 ? (
        <div className="etab-empty">
          <div style={{ fontSize: '48px', marginBottom: '1rem' }}>🔍</div>
          <h3>Aucun résultat</h3>
          <p>Essayez d'autres filtres ou une autre ville.</p>
          <button className="btn btn-outline" onClick={() => setFilters({ categorie:'', ville:'', recherche:'', tri:'recent', page:1 })}>
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          <div className="card-grid">
            {etablissements.map(e => <EtablissementCard key={e.id} etablissement={e} />)}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="etab-pagination">
              <button className="btn btn-ghost btn-sm" disabled={filters.page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>
                ← Précédent
              </button>
              <span className="etab-page-info">Page {pagination.page} sur {pagination.pages}</span>
              <button className="btn btn-ghost btn-sm" disabled={filters.page >= pagination.pages}
                onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>
                Suivant →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
