import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { etablissementsAPI, mediaAPI } from '../../api/index.js'
import { useAuth } from '../../context/AuthContext.jsx'
import GestionMedias from '../../components/media/GestionMedias.jsx'
import './InscriptionEtablissement.css'

// ── Données des formules ──────────────────────────────────────
const FORMULES = [
  {
    id: 'gratuit',
    nom: 'Gratuit',
    prix: 0,
    couleur: '#6b7c72',
    icon: '🆓',
    description: 'Pour démarrer et tester la plateforme.',
    features: [
      { ok: true,  label: 'Fiche établissement' },
      { ok: true,  label: '5 photos maximum' },
      { ok: true,  label: '10 réservations/mois' },
      { ok: true,  label: 'Statistiques de base' },
      { ok: false, label: 'Mise en avant prioritaire' },
      { ok: false, label: 'Réservations illimitées' },
      { ok: false, label: 'Gestion des promotions' },
      { ok: false, label: 'Support prioritaire' },
    ],
  },
  {
    id: 'essentiel',
    nom: 'Essentiel',
    prix: 15000,
    couleur: '#2d8c5e',
    icon: '🌱',
    description: 'Idéal pour gagner en visibilité rapidement.',
    features: [
      { ok: true,  label: 'Fiche établissement complète' },
      { ok: true,  label: '10 photos + 2 vidéos' },
      { ok: true,  label: '20 réservations/mois' },
      { ok: true,  label: 'Statistiques détaillées' },
      { ok: false, label: 'Mise en avant prioritaire' },
      { ok: false, label: 'Réservations illimitées' },
      { ok: false, label: 'Gestion des promotions' },
      { ok: false, label: 'Support prioritaire' },
    ],
  },
  {
    id: 'professionnel',
    nom: 'Professionnel',
    prix: 35000,
    couleur: '#1a6b4a',
    icon: '🚀',
    description: 'La solution complète pour développer votre activité.',
    populaire: true,
    features: [
      { ok: true, label: 'Fiche établissement complète' },
      { ok: true, label: '20 photos + 5 vidéos' },
      { ok: true, label: 'Réservations illimitées' },
      { ok: true, label: 'Statistiques avancées' },
      { ok: true, label: 'Mise en avant prioritaire' },
      { ok: true, label: 'Gestion des promotions' },
      { ok: true, label: 'Support prioritaire' },
      { ok: false, label: 'Account manager dédié' },
    ],
  },
  {
    id: 'enterprise',
    nom: 'Enterprise',
    prix: 75000,
    couleur: '#c8922a',
    icon: '👑',
    description: 'Pour les grandes structures et chaînes hôtelières.',
    features: [
      { ok: true, label: 'Tout ce qui est en Pro' },
      { ok: true, label: 'Photos & vidéos illimitées' },
      { ok: true, label: 'Account manager dédié' },
      { ok: true, label: 'Rapports & insights marché' },
      { ok: true, label: 'Intégration PMS hôtelier' },
      { ok: true, label: 'Offres packagées partenaires' },
      { ok: true, label: 'API & intégrations sur mesure' },
      { ok: true, label: 'Formation digitale incluse' },
    ],
  },
]

// ── Stepper header ────────────────────────────────────────────
function Stepper({ etape }) {
  const etapes = [
    { n: 1, label: 'Informations' },
    { n: 2, label: 'Médias & Localisation' },
    { n: 3, label: 'Abonnement' },
    { n: 4, label: 'Confirmation' },
  ]
  return (
    <div className="stepper">
      {etapes.map((e, i) => (
        <div key={e.n} className="stepper-item">
          <div className={`stepper-circle ${etape > e.n ? 'done' : etape === e.n ? 'active' : ''}`}>
            {etape > e.n ? '✓' : e.n}
          </div>
          <div className={`stepper-label ${etape === e.n ? 'active' : ''}`}>{e.label}</div>
          {i < etapes.length - 1 && <div className={`stepper-line ${etape > e.n ? 'done' : ''}`} />}
        </div>
      ))}
    </div>
  )
}

// ── Étape 1 : Informations de base ────────────────────────────
function EtapeInfos({ form, onChange, onNext }) {
  const [errors, setErrors] = useState({})

  function valider() {
    const e = {}
    if (!form.nom.trim())         e.nom         = 'Le nom est obligatoire.'
    if (!form.categorie)          e.categorie   = 'La catégorie est obligatoire.'
    if (!form.ville.trim())       e.ville       = 'La ville est obligatoire.'
    if (!form.description.trim()) e.description = 'La description est obligatoire.'
    if (!form.telephone.trim() && !form.email_contact.trim())
      e.contact = 'Téléphone ou email de contact obligatoire.'
    setErrors(e)
    if (Object.keys(e).length === 0) onNext()
  }

  return (
    <div className="etape-content">
      <h2 className="etape-title">Informations de votre établissement</h2>
      <p className="etape-sub">Ces informations seront affichées sur votre fiche publique.</p>

      <div className="form-group">
        <label className="form-label">Nom de l'établissement *</label>
        <input className={`form-input ${errors.nom ? 'input-error' : ''}`}
          type="text" placeholder="Ex : Hôtel du Lac Cotonou"
          value={form.nom} onChange={e => onChange('nom', e.target.value)} />
        {errors.nom && <div className="form-error">{errors.nom}</div>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Catégorie *</label>
          <select className={`form-select ${errors.categorie ? 'input-error' : ''}`}
            value={form.categorie} onChange={e => onChange('categorie', e.target.value)}>
            <option value="">Choisir une catégorie</option>
            <option value="hotel">🏨 Hôtel / Auberge / Gîte</option>
            <option value="restaurant">🍽 Restaurant / Maquis / Café</option>
            <option value="loisir">🎉 Loisirs / Activité / Parc</option>
          </select>
          {errors.categorie && <div className="form-error">{errors.categorie}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">Sous-catégorie</label>
          <input className="form-input" type="text"
            placeholder="Ex : Hôtel 4 étoiles, Food truck…"
            value={form.sous_categorie} onChange={e => onChange('sous_categorie', e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Ville *</label>
          <select className={`form-select ${errors.ville ? 'input-error' : ''}`}
            value={form.ville} onChange={e => onChange('ville', e.target.value)}>
            <option value="">Choisir une ville</option>
            {['Cotonou','Porto-Novo','Abomey-Calavi','Parakou','Abomey','Natitingou',
              'Ouidah','Grand-Popo','Kandi','Lokossa','Bohicon','Sô-Ava'].map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
          {errors.ville && <div className="form-error">{errors.ville}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">Quartier / Zone</label>
          <input className="form-input" type="text"
            placeholder="Ex : Haie Vive, Cadjehoun…"
            value={form.quartier} onChange={e => onChange('quartier', e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Description *</label>
        <textarea className={`form-textarea ${errors.description ? 'input-error' : ''}`}
          rows="4" placeholder="Décrivez votre établissement : ambiance, services, spécialités…"
          value={form.description} onChange={e => onChange('description', e.target.value)} />
        <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
          {form.description.length}/500 caractères
        </div>
        {errors.description && <div className="form-error">{errors.description}</div>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Téléphone</label>
          <input className="form-input" type="tel"
            placeholder="+229 XX XX XX XX"
            value={form.telephone} onChange={e => onChange('telephone', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Email de contact</label>
          <input className="form-input" type="email"
            placeholder="contact@monhotel.bj"
            value={form.email_contact} onChange={e => onChange('email_contact', e.target.value)} />
        </div>
      </div>
      {errors.contact && <div className="form-error" style={{ marginTop: '-10px' }}>{errors.contact}</div>}

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Prix minimum (XOF)</label>
          <input className="form-input" type="number" min="0"
            placeholder="5000"
            value={form.prix_min} onChange={e => onChange('prix_min', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Prix maximum (XOF)</label>
          <input className="form-input" type="number" min="0"
            placeholder="50000"
            value={form.prix_max} onChange={e => onChange('prix_max', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Site web</label>
          <input className="form-input" type="url"
            placeholder="https://monhotel.bj"
            value={form.site_web} onChange={e => onChange('site_web', e.target.value)} />
        </div>
      </div>

      <div className="etape-actions">
        <button className="btn btn-primary btn-lg" onClick={valider}>
          Continuer → Médias & Localisation
        </button>
      </div>
    </div>
  )
}

// ── Étape 2 : Médias & Localisation ──────────────────────────
function EtapeMedias({ etablissement, onNext, onPrev }) {
  const [completude, setCompletude] = useState(null)
  const [loading, setLoading] = useState(false)

  async function verifierEtContinuer() {
    setLoading(true)
    try {
      const { data } = await mediaAPI.validerCompletude(etablissement.id)
      setCompletude(data)
      if (data.checks.photos.ok && data.checks.localisation.ok) {
        onNext()
      }
    } catch {
      onNext() // En cas d'erreur on laisse passer
    } finally { setLoading(false) }
  }

  return (
    <div className="etape-content">
      <h2 className="etape-title">Photos, vidéos & localisation</h2>
      <p className="etape-sub">
        <strong>Obligatoire :</strong> au moins 3 photos et la localisation GPS pour publier votre établissement.
      </p>

      {completude && (!completude.checks.photos.ok || !completude.checks.localisation.ok) && (
        <div className="etape-warning">
          <span>⚠️</span>
          <div>
            <strong>Éléments manquants avant de continuer :</strong>
            <ul style={{ margin: '6px 0 0 1rem' }}>
              {!completude.checks.photos.ok && <li>{completude.checks.photos.label}</li>}
              {!completude.checks.localisation.ok && <li>Localisation GPS non définie</li>}
            </ul>
          </div>
        </div>
      )}

      <GestionMedias etablissement={etablissement} onUpdate={() => setCompletude(null)} />

      <div className="etape-actions">
        <button className="btn btn-ghost btn-lg" onClick={onPrev}>← Retour</button>
        <button className="btn btn-primary btn-lg" onClick={verifierEtContinuer} disabled={loading}>
          {loading ? 'Vérification…' : 'Continuer → Choisir un abonnement'}
        </button>
      </div>
    </div>
  )
}

// ── Étape 3 : Choix de l'abonnement ──────────────────────────
function EtapeAbonnement({ formuleChoisie, onChoisir, onNext, onPrev, etablissementId }) {
  const [saving, setSaving] = useState(false)

  async function confirmerFormule() {
    if (!formuleChoisie) return
    setSaving(true)
    try {
      // Mettre à jour la formule de l'établissement
      await etablissementsAPI.modifier(etablissementId, { formule: formuleChoisie })
      onNext()
    } catch {
      onNext() // Continue même si l'update échoue (on peut le faire après)
    } finally { setSaving(false) }
  }

  return (
    <div className="etape-content">
      <h2 className="etape-title">Choisissez votre formule</h2>
      <p className="etape-sub">
        Commencez gratuitement et changez de formule à tout moment depuis votre tableau de bord.
      </p>

      <div className="formules-grid">
        {FORMULES.map(f => (
          <div
            key={f.id}
            className={`formule-card ${formuleChoisie === f.id ? 'selected' : ''} ${f.populaire ? 'populaire' : ''}`}
            onClick={() => onChoisir(f.id)}
            style={{ '--formule-color': f.couleur }}
          >
            {f.populaire && <div className="formule-popular">⭐ Le plus populaire</div>}

            <div className="formule-header">
              <span className="formule-icon">{f.icon}</span>
              <div className="formule-check">{formuleChoisie === f.id ? '✓' : ''}</div>
            </div>

            <div className="formule-nom">{f.nom}</div>
            <div className="formule-prix">
              {f.prix === 0
                ? <span className="formule-prix-gratuit">Gratuit</span>
                : <><span className="formule-prix-num">{f.prix.toLocaleString('fr-FR')}</span><span className="formule-prix-unite"> F/mois</span></>
              }
            </div>
            <div className="formule-desc">{f.description}</div>

            <ul className="formule-features">
              {f.features.map((feat, i) => (
                <li key={i} className={feat.ok ? 'ok' : 'non'}>
                  <span className="feat-icon">{feat.ok ? '✓' : '✗'}</span>
                  {feat.label}
                </li>
              ))}
            </ul>

            <button
              className={`formule-btn ${formuleChoisie === f.id ? 'selected' : ''}`}
              onClick={e => { e.stopPropagation(); onChoisir(f.id) }}
            >
              {formuleChoisie === f.id ? '✓ Sélectionné' : 'Choisir cette formule'}
            </button>
          </div>
        ))}
      </div>

      {/* Comparatif paiement */}
      {formuleChoisie && formuleChoisie !== 'gratuit' && (
        <div className="paiement-info">
          <h4>💳 Moyens de paiement acceptés</h4>
          <div className="paiement-methods">
            <div className="paiement-method">📱 MTN MoMo</div>
            <div className="paiement-method">📱 Moov Money</div>
            <div className="paiement-method">💳 Visa / Mastercard</div>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '8px' }}>
            Le paiement sera activé lors du lancement officiel de la plateforme. Votre établissement sera mis en ligne immédiatement.
          </p>
        </div>
      )}

      <div className="etape-actions">
        <button className="btn btn-ghost btn-lg" onClick={onPrev}>← Retour</button>
        <button
          className="btn btn-primary btn-lg"
          onClick={confirmerFormule}
          disabled={!formuleChoisie || saving}
        >
          {saving ? 'Enregistrement…' : 'Confirmer mon choix →'}
        </button>
      </div>
    </div>
  )
}

// ── Étape 4 : Confirmation ────────────────────────────────────
function EtapeConfirmation({ etablissement, formuleChoisie }) {
  const navigate = useNavigate()
  const formule = FORMULES.find(f => f.id === formuleChoisie)

  return (
    <div className="etape-content etape-confirmation">
      <div className="confirmation-icon">🎉</div>
      <h2 className="etape-title">Votre établissement est soumis !</h2>
      <p className="etape-sub">
        Notre équipe va examiner votre dossier et publier votre établissement sous 24-48h.
        Vous recevrez une notification dès que votre fiche sera en ligne.
      </p>

      <div className="confirmation-recap">
        <div className="recap-row">
          <span className="recap-label">Établissement</span>
          <span className="recap-value"><strong>{etablissement?.nom}</strong></span>
        </div>
        <div className="recap-row">
          <span className="recap-label">Catégorie</span>
          <span className="recap-value">{{ hotel:'🏨 Hôtel', restaurant:'🍽 Restaurant', loisir:'🎉 Loisirs' }[etablissement?.categorie]}</span>
        </div>
        <div className="recap-row">
          <span className="recap-label">Ville</span>
          <span className="recap-value">{etablissement?.ville}</span>
        </div>
        <div className="recap-row">
          <span className="recap-label">Formule choisie</span>
          <span className="recap-value">
            {formule?.icon} <strong>{formule?.nom}</strong>
            {formule?.prix > 0 && ` — ${formule.prix.toLocaleString('fr-FR')} F/mois`}
          </span>
        </div>
        <div className="recap-row">
          <span className="recap-label">Statut</span>
          <span className="badge badge-gold">⏳ En attente de validation</span>
        </div>
      </div>

      <div className="confirmation-steps">
        <h4>Prochaines étapes</h4>
        <div className="next-step"><span>1</span> Notre équipe vérifie votre dossier (24-48h)</div>
        <div className="next-step"><span>2</span> Votre fiche est publiée et visible par tous</div>
        <div className="next-step"><span>3</span> Vous recevez vos premières réservations</div>
      </div>

      <div className="etape-actions" style={{ justifyContent: 'center', gap: '16px' }}>
        <button className="btn btn-outline btn-lg" onClick={() => navigate('/dashboard')}>
          Aller au tableau de bord
        </button>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/etablissements')}>
          Explorer la plateforme →
        </button>
      </div>
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────
export default function InscriptionEtablissement() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [etape, setEtape] = useState(1)
  const [etablissementCree, setEtablissementCree] = useState(null)
  const [formuleChoisie, setFormuleChoisie] = useState('professionnel')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    nom: '', categorie: '', sous_categorie: '', ville: '',
    quartier: '', description: '', telephone: '',
    email_contact: '', prix_min: '', prix_max: '', site_web: '',
  })

  function updateForm(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  // Rediriger si pas gérant
  if (!user) { navigate('/connexion'); return null }
  if (user.role === 'visiteur') {
    return (
      <div className="inscription-page container">
        <div className="role-gate">
          <div style={{ fontSize: '48px' }}>🔒</div>
          <h2>Compte gérant requis</h2>
          <p>Vous devez avoir un compte gérant pour référencer un établissement.</p>
          <button className="btn btn-primary" onClick={() => navigate('/inscription?role=gerant')}>
            Créer un compte gérant
          </button>
        </div>
      </div>
    )
  }

  async function creerEtablissementEtPasserEtape2() {
    setCreating(true); setError('')
    try {
      const payload = {
        ...form,
        prix_min: form.prix_min ? parseInt(form.prix_min) : null,
        prix_max: form.prix_max ? parseInt(form.prix_max) : null,
      }
      const { data } = await etablissementsAPI.creer(payload)
      setEtablissementCree(data.etablissement)
      setEtape(2)
    } catch (err) {
      setError(err.response?.data?.erreur || 'Erreur lors de la création.')
    } finally { setCreating(false) }
  }

  return (
    <div className="inscription-page">
      <div className="inscription-header">
        <div className="container">
          <div className="badge badge-green" style={{ marginBottom: '10px' }}>Gérant</div>
          <h1 className="inscription-title">Référencer mon établissement</h1>
          <p className="inscription-sub">Suivez les étapes pour mettre votre établissement en ligne sur BeninDiscover.</p>
        </div>
      </div>

      <div className="container inscription-body">
        <Stepper etape={etape} />

        {error && <div className="auth-error" style={{ maxWidth: '600px', margin: '0 auto 1.5rem' }}>{error}</div>}

        <div className="etape-wrapper">
          {etape === 1 && (
            <EtapeInfos
              form={form}
              onChange={updateForm}
              onNext={creerEtablissementEtPasserEtape2}
              loading={creating}
            />
          )}
          {etape === 2 && etablissementCree && (
            <EtapeMedias
              etablissement={etablissementCree}
              onNext={() => setEtape(3)}
              onPrev={() => setEtape(1)}
            />
          )}
          {etape === 3 && (
            <EtapeAbonnement
              formuleChoisie={formuleChoisie}
              onChoisir={setFormuleChoisie}
              onNext={() => setEtape(4)}
              onPrev={() => setEtape(2)}
              etablissementId={etablissementCree?.id}
            />
          )}
          {etape === 4 && (
            <EtapeConfirmation
              etablissement={etablissementCree}
              formuleChoisie={formuleChoisie}
            />
          )}
        </div>
      </div>
    </div>
  )
}
