import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { etablissementsAPI, reservationsAPI, avisAPI } from '../api/index.js'
import { useAuth } from '../context/AuthContext.jsx'
import './EtablissementDetail.css'

function Stars({ note, size = '16px' }) {
  return <span className="stars" style={{ fontSize: size }}>{'★'.repeat(Math.round(note))}{'☆'.repeat(5 - Math.round(note))}</span>
}

export default function EtablissementDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showReservation, setShowReservation] = useState(false)
  const [reservation, setReservation] = useState({ date_debut: '', date_fin: '', nombre_personnes: 1 })
  const [avisForm, setAvisForm] = useState({ note: 5, commentaire: '' })
  const [submittingAvis, setSubmittingAvis] = useState(false)
  const [submittingResa, setSubmittingResa] = useState(false)

  useEffect(() => {
    etablissementsAPI.detail(id)
      .then(r => setData(r.data))
      .catch(() => navigate('/'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  async function handleReservation(e) {
    e.preventDefault()
    if (!user) { navigate('/connexion'); return }
    setSubmittingResa(true)
    try {
      const montant = data.etablissement.prix_min || 0
      await reservationsAPI.creer({ etablissement_id: id, ...reservation, montant_total: montant })
      showToast('Réservation envoyée ! Vous serez contacté par l\'établissement.')
      setShowReservation(false)
    } catch (err) {
      showToast(err.response?.data?.erreur || 'Erreur lors de la réservation.', 'error')
    } finally { setSubmittingResa(false) }
  }

  async function handleAvis(e) {
    e.preventDefault()
    if (!user) { navigate('/connexion'); return }
    setSubmittingAvis(true)
    try {
      await avisAPI.creer({ etablissement_id: id, ...avisForm })
      showToast('Votre avis a été publié.')
      setAvisForm({ note: 5, commentaire: '' })
      const r = await etablissementsAPI.detail(id)
      setData(r.data)
    } catch (err) {
      showToast(err.response?.data?.erreur || 'Erreur lors de la publication.', 'error')
    } finally { setSubmittingAvis(false) }
  }

  if (loading) return <div className="page-loader"><div className="spinner" /></div>
  if (!data)   return null

  const { etablissement: e, photos, avis } = data

  return (
    <div className="detail-page container">
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      {/* ── En-tête ─────────────────────────── */}
      <button className="btn btn-ghost btn-sm detail-back" onClick={() => navigate(-1)}>← Retour</button>
      <div className="detail-hero">
        <div className="detail-hero-visual">
          <span style={{ fontSize: '72px' }}>{{ hotel: '🏨', restaurant: '🍽', loisir: '🎉' }[e.categorie]}</span>
        </div>
        <div className="detail-hero-info">
          <div className="badge badge-green" style={{ marginBottom: '10px' }}>
            {{ hotel: 'Hôtel', restaurant: 'Restaurant', loisir: 'Loisirs' }[e.categorie]}
          </div>
          <h1 className="detail-name">{e.nom}</h1>
          <p className="detail-loc">📍 {e.ville}{e.quartier ? ` · ${e.quartier}` : ''}</p>
          <div className="detail-rating">
            {e.note_moyenne > 0
              ? <><Stars note={e.note_moyenne} /><span className="detail-reviews">({e.nombre_avis} avis)</span></>
              : <span style={{ color: 'var(--muted)', fontSize: '14px' }}>Pas encore d'avis</span>
            }
          </div>
          {e.prix_min != null && (
            <div className="detail-price">
              À partir de <strong>{e.prix_min.toLocaleString('fr-FR')} F XOF</strong>
            </div>
          )}
          <div className="detail-actions">
            <button className="btn btn-primary btn-lg" onClick={() => setShowReservation(v => !v)}>
              {showReservation ? 'Annuler' : '📅 Réserver'}
            </button>
            {e.telephone && <a href={`tel:${e.telephone}`} className="btn btn-outline btn-lg">📞 Appeler</a>}
          </div>
        </div>
      </div>

      {/* ── Formulaire réservation ───────────── */}
      {showReservation && (
        <form className="reservation-form" onSubmit={handleReservation}>
          <h3>Faire une réservation</h3>
          <div className="resa-grid">
            <div className="form-group">
              <label className="form-label">Date d'arrivée</label>
              <input type="date" className="form-input" required value={reservation.date_debut}
                onChange={e2 => setReservation(r => ({ ...r, date_debut: e2.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Date de départ</label>
              <input type="date" className="form-input" value={reservation.date_fin}
                onChange={e2 => setReservation(r => ({ ...r, date_fin: e2.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Nombre de personnes</label>
              <input type="number" className="form-input" min="1" value={reservation.nombre_personnes}
                onChange={e2 => setReservation(r => ({ ...r, nombre_personnes: e2.target.value }))} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={submittingResa}>
            {submittingResa ? 'Envoi…' : 'Confirmer la réservation'}
          </button>
        </form>
      )}

      {/* ── Infos de contact ─────────────────── */}
      <div className="detail-grid">
        <div className="detail-main">
          {e.description && (
            <div className="detail-section">
              <h2 className="detail-section-title">À propos</h2>
              <p style={{ color: 'var(--muted)', lineHeight: 1.75 }}>{e.description}</p>
            </div>
          )}

          {/* Avis */}
          <div className="detail-section">
            <h2 className="detail-section-title">Avis ({e.nombre_avis})</h2>
            {avis.length === 0
              ? <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Soyez le premier à laisser un avis !</p>
              : avis.map(a => (
                <div key={a.id} className="avis-item">
                  <div className="avis-header">
                    <span className="avis-auteur">{a.auteur}</span>
                    <Stars note={a.note} size="13px" />
                    <span className="avis-date">{new Date(a.cree_le).toLocaleDateString('fr-FR')}</span>
                    {a.verifie && <span className="badge badge-green" style={{ fontSize: '10px' }}>✓ Séjour vérifié</span>}
                  </div>
                  {a.commentaire && <p className="avis-comment">{a.commentaire}</p>}
                  {a.reponse_gerant && (
                    <div className="avis-reponse">
                      <strong>Réponse du gérant :</strong> {a.reponse_gerant}
                    </div>
                  )}
                </div>
              ))
            }

            {/* Formulaire d'avis */}
            {user && (
              <form className="avis-form" onSubmit={handleAvis}>
                <h4>Laisser un avis</h4>
                <div className="form-group">
                  <label className="form-label">Votre note</label>
                  <div className="note-stars">
                    {[1,2,3,4,5].map(n => (
                      <button key={n} type="button"
                        style={{ fontSize: '24px', background: 'none', border: 'none', color: n <= avisForm.note ? '#f5a623' : '#ddd' }}
                        onClick={() => setAvisForm(f => ({ ...f, note: n }))}>★</button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Commentaire</label>
                  <textarea className="form-textarea" rows="3" placeholder="Partagez votre expérience…"
                    value={avisForm.commentaire}
                    onChange={e2 => setAvisForm(f => ({ ...f, commentaire: e2.target.value }))} />
                </div>
                <button type="submit" className="btn btn-outline btn-sm" disabled={submittingAvis}>
                  {submittingAvis ? 'Publication…' : 'Publier mon avis'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar contact */}
        <div className="detail-sidebar">
          <div className="detail-contact-card">
            <h3>Informations</h3>
            {e.telephone && <p>📞 <a href={`tel:${e.telephone}`}>{e.telephone}</a></p>}
            {e.email_contact && <p>✉️ <a href={`mailto:${e.email_contact}`}>{e.email_contact}</a></p>}
            {e.adresse && <p>📍 {e.adresse}</p>}
            {e.site_web && <p>🌐 <a href={e.site_web} target="_blank" rel="noopener noreferrer">Site web</a></p>}
            <div className="detail-meta">
              <span className="badge badge-green">{e.formule}</span>
              {e.mise_en_avant && <span className="badge badge-gold">Premium</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
