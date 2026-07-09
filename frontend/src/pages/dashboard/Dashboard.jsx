import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { etablissementsAPI, reservationsAPI, favorisAPI } from '../../api/index.js'
import GestionMedias from '../../components/media/GestionMedias.jsx'
import './Dashboard.css'

export default function Dashboard() {
  const { user, deconnexion } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('accueil')
  const [etablissements, setEtablissements] = useState([])
  const [reservations, setReservations] = useState([])
  const [favoris, setFavoris] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ nom:'', categorie:'hotel', ville:'', description:'', telephone:'', prix_min:'', prix_max:'' })
  const [toast, setToast] = useState(null)

  useEffect(() => {
    async function load() {
      try {
        const [resaR, favR] = await Promise.all([
          reservationsAPI.mesReservations(),
          favorisAPI.liste(),
        ])
        setReservations(resaR.data.donnees)
        setFavoris(favR.data.donnees)
        if (user?.role === 'gerant' || user?.role === 'admin') {
          const etabR = await etablissementsAPI.mesEtablissements()
          setEtablissements(etabR.data.donnees)
        }
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [user])

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  async function handleCreerEtablissement(e) {
    e.preventDefault()
    try {
      await etablissementsAPI.creer(form)
      showToast('Établissement créé et soumis pour validation !')
      setShowForm(false)
      const r = await etablissementsAPI.mesEtablissements()
      setEtablissements(r.data.donnees)
    } catch (err) { showToast(err.response?.data?.erreur || 'Erreur', 'error') }
  }

  async function annulerReservation(id) {
    try {
      await reservationsAPI.changerStatut(id, 'annulee')
      const r = await reservationsAPI.mesReservations()
      setReservations(r.data.donnees)
      showToast('Réservation annulée.')
    } catch { showToast('Erreur lors de l\'annulation.', 'error') }
  }

  if (loading) return <div className="page-loader"><div className="spinner" /></div>

  const tabs = [
    { id: 'accueil', label: '🏠 Accueil' },
    { id: 'reservations', label: `📅 Réservations (${reservations.length})` },
    { id: 'favoris', label: `♥ Favoris (${favoris.length})` },
    ...(user?.role === 'gerant' || user?.role === 'admin'
      ? [
          { id: 'etablissements', label: `🏪 Mes établissements (${etablissements.length})` },
          { id: 'medias', label: '🖼 Photos & Médias' },
        ] : []),
  ]

  return (
    <div className="dashboard">
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      <div className="dashboard-sidebar">
        <div className="db-user">
          <div className="db-avatar">{user?.nom_complet?.[0]?.toUpperCase()}</div>
          <div>
            <div className="db-name">{user?.nom_complet}</div>
            <div className="badge badge-green" style={{ fontSize: '10px' }}>{user?.role}</div>
          </div>
        </div>
        <nav className="db-nav">
          {tabs.map(t => (
            <button key={t.id} className={`db-nav-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
        <button className="btn btn-ghost btn-sm" style={{ margin: '1rem 1.5rem' }} onClick={deconnexion}>
          Déconnexion
        </button>
      </div>

      <div className="dashboard-main">
        {/* Accueil */}
        {tab === 'accueil' && (
          <div className="db-section animate-in">
            <h1 className="db-title">Bonjour, {user?.nom_complet?.split(' ')[0]} 👋</h1>
            <p style={{ color: 'var(--muted)', marginBottom: '2rem' }}>Bienvenue sur votre espace BeninDiscover.</p>
            <div className="db-stats">
              <div className="db-stat-card"><div className="db-stat-num">{reservations.length}</div><div className="db-stat-lbl">Réservations</div></div>
              <div className="db-stat-card"><div className="db-stat-num">{favoris.length}</div><div className="db-stat-lbl">Favoris</div></div>
              {(user?.role === 'gerant' || user?.role === 'admin') && (
                <div className="db-stat-card"><div className="db-stat-num">{etablissements.length}</div><div className="db-stat-lbl">Établissements</div></div>
              )}
            </div>
            <button className="btn btn-primary" onClick={() => navigate('/etablissements')}>
              🔍 Explorer les établissements
            </button>
          </div>
        )}

        {/* Réservations */}
        {tab === 'reservations' && (
          <div className="db-section animate-in">
            <h2 className="db-title">Mes réservations</h2>
            {reservations.length === 0
              ? <p style={{ color: 'var(--muted)' }}>Vous n'avez pas encore de réservation.</p>
              : reservations.map(r => (
                <div key={r.id} className="db-list-item">
                  <div>
                    <div className="db-item-name">{r.etablissement_nom}</div>
                    <div className="db-item-meta">{r.ville} · Du {new Date(r.date_debut).toLocaleDateString('fr-FR')} {r.date_fin ? `au ${new Date(r.date_fin).toLocaleDateString('fr-FR')}` : ''}</div>
                    <div className="db-item-meta">{r.montant_total.toLocaleString('fr-FR')} F XOF</div>
                  </div>
                  <div style={{ display:'flex', gap:'10px', alignItems:'center' }}>
                    <span className={`badge ${r.statut === 'confirmee' ? 'badge-green' : r.statut === 'annulee' ? 'badge-red' : 'badge-blue'}`}>
                      {r.statut}
                    </span>
                    {r.statut === 'en_attente' && (
                      <button className="btn btn-ghost btn-sm" onClick={() => annulerReservation(r.id)}>Annuler</button>
                    )}
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {/* Favoris */}
        {tab === 'favoris' && (
          <div className="db-section animate-in">
            <h2 className="db-title">Mes favoris</h2>
            {favoris.length === 0
              ? <p style={{ color: 'var(--muted)' }}>Vous n'avez pas encore de favoris.</p>
              : <div className="card-grid">
                  {favoris.map(e => (
                    <button key={e.id} className="db-fav-card" onClick={() => navigate(`/etablissements/${e.id}`)}>
                      <div className="db-fav-emoji">{{ hotel:'🏨', restaurant:'🍽', loisir:'🎉' }[e.categorie]}</div>
                      <div className="db-fav-name">{e.nom}</div>
                      <div className="db-fav-loc">📍 {e.ville}</div>
                    </button>
                  ))}
                </div>
            }
          </div>
        )}

        {/* Mes établissements (gérant) */}
        {tab === 'etablissements' && (user?.role === 'gerant' || user?.role === 'admin') && (
          <div className="db-section animate-in">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2rem' }}>
              <h2 className="db-title">Mes établissements</h2>
              <button className="btn btn-primary" onClick={() => setShowForm(v => !v)}>
                {showForm ? 'Annuler' : '+ Ajouter un établissement'}
              </button>
            </div>

            {showForm && (
              <form className="db-form" onSubmit={handleCreerEtablissement}>
                <h3>Nouvel établissement</h3>
                <div className="db-form-grid">
                  <div className="form-group">
                    <label className="form-label">Nom *</label>
                    <input className="form-input" required value={form.nom} onChange={e => setForm(f=>({...f,nom:e.target.value}))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Catégorie *</label>
                    <select className="form-select" value={form.categorie} onChange={e => setForm(f=>({...f,categorie:e.target.value}))}>
                      <option value="hotel">Hôtel</option>
                      <option value="restaurant">Restaurant</option>
                      <option value="loisir">Loisirs</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ville *</label>
                    <input className="form-input" required value={form.ville} onChange={e => setForm(f=>({...f,ville:e.target.value}))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Téléphone</label>
                    <input className="form-input" value={form.telephone} onChange={e => setForm(f=>({...f,telephone:e.target.value}))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Prix min (XOF)</label>
                    <input type="number" className="form-input" value={form.prix_min} onChange={e => setForm(f=>({...f,prix_min:e.target.value}))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Prix max (XOF)</label>
                    <input type="number" className="form-input" value={form.prix_max} onChange={e => setForm(f=>({...f,prix_max:e.target.value}))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" rows="3" value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} />
                </div>
                <button type="submit" className="btn btn-primary">Soumettre pour validation</button>
              </form>
            )}

            {etablissements.length === 0
              ? <p style={{ color: 'var(--muted)' }}>Vous n'avez pas encore d'établissement enregistré.</p>
              : etablissements.map(e => (
                <div key={e.id} className="db-list-item">
                  <div>
                    <div className="db-item-name">{e.nom}</div>
                    <div className="db-item-meta">{e.ville} · {e.categorie} · {e.nombre_vues} vues · ⭐ {e.note_moyenne || '-'}</div>
                  </div>
                  <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                    <span className={`badge ${e.statut === 'publie' ? 'badge-green' : 'badge-gold'}`}>{e.statut}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/etablissements/${e.id}`)}>Voir</button>
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {/* Médias (gérant) */}
        {tab === 'medias' && (user?.role === 'gerant' || user?.role === 'admin') && (
          <div className="db-section animate-in">
            <h2 className="db-title">Photos, Vidéos & Localisation</h2>
            {etablissements.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>
                Vous devez d'abord créer un établissement avant d'ajouter des médias.
              </p>
            ) : (
              <>
                {etablissements.length > 1 && (
                  <div className="form-group" style={{ marginBottom: '1.5rem', maxWidth: '360px' }}>
                    <label className="form-label">Choisir l'établissement</label>
                    <select className="form-select" id="etab-select">
                      {etablissements.map(e => (
                        <option key={e.id} value={e.id}>{e.nom} — {e.ville}</option>
                      ))}
                    </select>
                  </div>
                )}
                <GestionMedias
                  etablissement={etablissements[0]}
                  onUpdate={() => etablissementsAPI.mesEtablissements().then(r => setEtablissements(r.data.donnees))}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
