import { useState } from 'react'
import './AbonnementWizard.css'

// ── Données des formules ──────────────────────────────────────
const FORMULES = [
  {
    id: 'gratuit',
    nom: 'Gratuit',
    prix: 0,
    couleur: 'grey',
    emoji: '🌱',
    tagline: 'Pour commencer',
    features: [
      { ok: true,  label: 'Fiche établissement complète' },
      { ok: true,  label: 'Photos (5 max)' },
      { ok: true,  label: 'Visible sur la carte' },
      { ok: true,  label: '10 réservations / mois' },
      { ok: false, label: 'Mise en avant dans les résultats' },
      { ok: false, label: 'Statistiques détaillées' },
      { ok: false, label: 'Gestion des promotions' },
      { ok: false, label: 'Support prioritaire' },
    ],
  },
  {
    id: 'essentiel',
    nom: 'Essentiel',
    prix: 15000,
    couleur: 'green',
    emoji: '⭐',
    tagline: 'Le plus choisi',
    populaire: true,
    features: [
      { ok: true,  label: 'Fiche établissement complète' },
      { ok: true,  label: 'Photos illimitées' },
      { ok: true,  label: 'Visible sur la carte' },
      { ok: true,  label: '50 réservations / mois' },
      { ok: true,  label: 'Mise en avant dans les résultats' },
      { ok: true,  label: 'Statistiques de base' },
      { ok: false, label: 'Gestion des promotions' },
      { ok: false, label: 'Support prioritaire' },
    ],
  },
  {
    id: 'professionnel',
    nom: 'Professionnel',
    prix: 35000,
    couleur: 'gold',
    emoji: '🏆',
    tagline: 'Pour grandir vite',
    features: [
      { ok: true,  label: 'Fiche établissement complète' },
      { ok: true,  label: 'Photos & vidéos illimitées' },
      { ok: true,  label: 'Visible sur la carte' },
      { ok: true,  label: 'Réservations illimitées' },
      { ok: true,  label: 'Mise en avant prioritaire (top résultats)' },
      { ok: true,  label: 'Statistiques détaillées' },
      { ok: true,  label: 'Gestion des promotions' },
      { ok: false, label: 'Support prioritaire' },
    ],
  },
  {
    id: 'enterprise',
    nom: 'Enterprise',
    prix: 75000,
    couleur: 'purple',
    emoji: '💎',
    tagline: 'Pour les grands groupes',
    features: [
      { ok: true,  label: 'Tout ce qui est en Pro' },
      { ok: true,  label: 'Account manager dédié' },
      { ok: true,  label: 'Offres packagées partenaires' },
      { ok: true,  label: 'Rapports & insights marché' },
      { ok: true,  label: 'Intégration PMS hôtelier' },
      { ok: true,  label: 'API & intégrations sur mesure' },
      { ok: true,  label: 'Support prioritaire 24/7' },
      { ok: true,  label: 'Formation équipe incluse' },
    ],
  },
]

// ── Étape 1 : Informations de base ───────────────────────────
function EtapeInfos({ form, onChange, onNext }) {
  function handleSubmit(e) {
    e.preventDefault()
    onNext()
  }

  return (
    <form className="wizard-step animate-in" onSubmit={handleSubmit}>
      <div className="wizard-step-header">
        <div className="wizard-step-num">1</div>
        <div>
          <h3 className="wizard-step-title">Informations de l'établissement</h3>
          <p className="wizard-step-sub">Renseignez les informations principales de votre établissement.</p>
        </div>
      </div>

      <div className="db-form-grid">
        <div className="form-group">
          <label className="form-label">Nom de l'établissement *</label>
          <input className="form-input" required placeholder="Ex: Hôtel du Lac"
            value={form.nom} onChange={e => onChange('nom', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Catégorie *</label>
          <select className="form-select" required value={form.categorie} onChange={e => onChange('categorie', e.target.value)}>
            <option value="">Choisir une catégorie</option>
            <option value="hotel">🏨 Hôtel / Auberge</option>
            <option value="restaurant">🍽 Restaurant / Maquis</option>
            <option value="loisir">🎉 Loisirs / Activités</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Ville *</label>
          <select className="form-select" required value={form.ville} onChange={e => onChange('ville', e.target.value)}>
            <option value="">Choisir une ville</option>
            {['Cotonou','Porto-Novo','Abomey','Parakou','Natitingou','Grand-Popo','Ouidah','Lokossa','Kandi','Bohicon'].map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Téléphone</label>
          <input className="form-input" placeholder="+229 XX XX XX XX"
            value={form.telephone} onChange={e => onChange('telephone', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Prix minimum (XOF)</label>
          <input className="form-input" type="number" placeholder="Ex: 15000"
            value={form.prix_min} onChange={e => onChange('prix_min', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Prix maximum (XOF)</label>
          <input className="form-input" type="number" placeholder="Ex: 50000"
            value={form.prix_max} onChange={e => onChange('prix_max', e.target.value)} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <textarea className="form-textarea" rows="3"
          placeholder="Décrivez votre établissement en quelques phrases…"
          value={form.description} onChange={e => onChange('description', e.target.value)} />
      </div>

      <div className="wizard-actions">
        <button type="submit" className="btn btn-primary">
          Suivant : Choisir une formule →
        </button>
      </div>
    </form>
  )
}

// ── Étape 2 : Choix de l'abonnement ──────────────────────────
function EtapeAbonnement({ formuleChoisie, onChange, onNext, onBack }) {
  return (
    <div className="wizard-step animate-in">
      <div className="wizard-step-header">
        <div className="wizard-step-num">2</div>
        <div>
          <h3 className="wizard-step-title">Choisissez votre formule</h3>
          <p className="wizard-step-sub">Vous pouvez changer de formule à tout moment depuis votre tableau de bord.</p>
        </div>
      </div>

      <div className="formules-grid">
        {FORMULES.map(f => (
          <div
            key={f.id}
            className={`formule-card formule-${f.couleur} ${formuleChoisie === f.id ? 'selected' : ''}`}
            onClick={() => onChange(f.id)}
          >
            {f.populaire && <div className="formule-badge">⭐ Le plus choisi</div>}
            <div className="formule-emoji">{f.emoji}</div>
            <div className="formule-nom">{f.nom}</div>
            <div className="formule-tagline">{f.tagline}</div>
            <div className="formule-prix">
              {f.prix === 0
                ? <span className="formule-prix-gratuit">Gratuit</span>
                : <><span className="formule-prix-montant">{f.prix.toLocaleString('fr-FR')}</span><span className="formule-prix-unite"> F/mois</span></>
              }
            </div>
            <ul className="formule-features">
              {f.features.map((ft, i) => (
                <li key={i} className={ft.ok ? 'ok' : 'off'}>
                  <span className="feature-icon">{ft.ok ? '✓' : '✗'}</span>
                  <span>{ft.label}</span>
                </li>
              ))}
            </ul>
            <div className={`formule-select-btn ${formuleChoisie === f.id ? 'active' : ''}`}>
              {formuleChoisie === f.id ? '✓ Formule choisie' : 'Choisir cette formule'}
            </div>
          </div>
        ))}
      </div>

      <div className="wizard-note">
        💡 <strong>Note :</strong> La formule Gratuite vous permet de tester la plateforme. Passez à une formule payante pour plus de visibilité et de fonctionnalités.
      </div>

      <div className="wizard-actions">
        <button className="btn btn-ghost" onClick={onBack}>← Retour</button>
        <button className="btn btn-primary" disabled={!formuleChoisie} onClick={onNext}>
          Suivant : Confirmer →
        </button>
      </div>
    </div>
  )
}

// ── Étape 3 : Récapitulatif & confirmation ────────────────────
function EtapeConfirmation({ form, formuleChoisie, onSubmit, onBack, submitting }) {
  const formule = FORMULES.find(f => f.id === formuleChoisie)

  return (
    <div className="wizard-step animate-in">
      <div className="wizard-step-header">
        <div className="wizard-step-num">3</div>
        <div>
          <h3 className="wizard-step-title">Récapitulatif & confirmation</h3>
          <p className="wizard-step-sub">Vérifiez les informations avant de soumettre.</p>
        </div>
      </div>

      {/* Récap établissement */}
      <div className="recap-card">
        <div className="recap-section-title">📋 Votre établissement</div>
        <div className="recap-grid">
          <div className="recap-item"><span className="recap-label">Nom</span><span className="recap-value">{form.nom}</span></div>
          <div className="recap-item"><span className="recap-label">Catégorie</span><span className="recap-value">{{ hotel:'🏨 Hôtel', restaurant:'🍽 Restaurant', loisir:'🎉 Loisirs' }[form.categorie]}</span></div>
          <div className="recap-item"><span className="recap-label">Ville</span><span className="recap-value">{form.ville}</span></div>
          {form.telephone && <div className="recap-item"><span className="recap-label">Téléphone</span><span className="recap-value">{form.telephone}</span></div>}
          {form.prix_min  && <div className="recap-item"><span className="recap-label">Prix min</span><span className="recap-value">{Number(form.prix_min).toLocaleString('fr-FR')} F</span></div>}
          {form.prix_max  && <div className="recap-item"><span className="recap-label">Prix max</span><span className="recap-value">{Number(form.prix_max).toLocaleString('fr-FR')} F</span></div>}
        </div>
        {form.description && <p className="recap-desc">{form.description}</p>}
      </div>

      {/* Récap formule */}
      <div className={`recap-formule recap-formule-${formule.couleur}`}>
        <div className="recap-formule-left">
          <span className="recap-formule-emoji">{formule.emoji}</span>
          <div>
            <div className="recap-formule-nom">Formule {formule.nom}</div>
            <div className="recap-formule-tagline">{formule.tagline}</div>
          </div>
        </div>
        <div className="recap-formule-prix">
          {formule.prix === 0
            ? <span className="recap-gratuit">Gratuit</span>
            : <><span className="recap-prix-montant">{formule.prix.toLocaleString('fr-FR')} F</span><span className="recap-prix-unite">/mois</span></>
          }
        </div>
      </div>

      {/* Info validation */}
      <div className="recap-info">
        <span>ℹ️</span>
        <span>Votre établissement sera soumis à validation par notre équipe avant d'être publié sur la plateforme. Vous recevrez une confirmation par email sous 24–48h.</span>
      </div>

      {formule.prix > 0 && (
        <div className="recap-paiement">
          <span>💳</span>
          <span>Le paiement de la formule sera effectué après validation de votre établissement via MTN MoMo, Moov Money ou carte bancaire.</span>
        </div>
      )}

      <div className="wizard-actions">
        <button className="btn btn-ghost" onClick={onBack} disabled={submitting}>← Retour</button>
        <button className="btn btn-primary btn-lg" onClick={onSubmit} disabled={submitting}>
          {submitting ? <><span className="spinner-sm" /> Envoi en cours…</> : '🚀 Soumettre mon établissement'}
        </button>
      </div>
    </div>
  )
}

// ── Composant principal Wizard ────────────────────────────────
export default function AbonnementWizard({ onSuccess, onCancel }) {
  const [etape, setEtape] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    nom: '', categorie: '', ville: '', telephone: '',
    prix_min: '', prix_max: '', description: '',
  })
  const [formule, setFormule] = useState('essentiel')

  function updateForm(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit() {
    setSubmitting(true)
    try {
      await onSuccess({ ...form, formule })
    } finally {
      setSubmitting(false)
    }
  }

  const ETAPES = ['Informations', 'Formule', 'Confirmation']

  return (
    <div className="wizard-container">
      {/* Barre de progression */}
      <div className="wizard-progress">
        {ETAPES.map((label, i) => {
          const num = i + 1
          const actif = etape === num
          const fait = etape > num
          return (
            <div key={num} className={`wizard-progress-step ${actif ? 'active' : ''} ${fait ? 'done' : ''}`}>
              <div className="wizard-progress-dot">
                {fait ? '✓' : num}
              </div>
              <div className="wizard-progress-label">{label}</div>
              {i < ETAPES.length - 1 && <div className={`wizard-progress-line ${fait ? 'done' : ''}`} />}
            </div>
          )
        })}
      </div>

      {/* Contenu de l'étape */}
      {etape === 1 && (
        <EtapeInfos
          form={form}
          onChange={updateForm}
          onNext={() => setEtape(2)}
        />
      )}
      {etape === 2 && (
        <EtapeAbonnement
          formuleChoisie={formule}
          onChange={setFormule}
          onNext={() => setEtape(3)}
          onBack={() => setEtape(1)}
        />
      )}
      {etape === 3 && (
        <EtapeConfirmation
          form={form}
          formuleChoisie={formule}
          onSubmit={handleSubmit}
          onBack={() => setEtape(2)}
          submitting={submitting}
        />
      )}

      {/* Bouton annuler */}
      <button className="wizard-cancel" onClick={onCancel}>Annuler</button>
    </div>
  )
}
