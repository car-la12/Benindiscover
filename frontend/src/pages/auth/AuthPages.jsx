import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import './AuthPages.css'

export default function AuthPages({ mode }) {
  const { connexion, inscription } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nom_complet:'', email:'', mot_de_passe:'', role:'visiteur', ville:'' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(key, val) { setForm(f => ({ ...f, [key]: val })) }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      if (mode === 'connexion') {
        await connexion(form.email, form.mot_de_passe)
      } else {
        await inscription(form)
      }
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.erreur || 'Une erreur est survenue.')
    } finally { setLoading(false) }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">Benin<span>Discover</span></div>
        <h1 className="auth-title">
          {mode === 'connexion' ? 'Bon retour !' : 'Créer un compte'}
        </h1>
        <p className="auth-sub">
          {mode === 'connexion'
            ? 'Connectez-vous pour accéder à votre compte.'
            : 'Rejoignez la communauté BeninDiscover.'}
        </p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'inscription' && (
            <>
              <div className="form-group">
                <label className="form-label">Nom complet</label>
                <input type="text" className="form-input" required
                  value={form.nom_complet} onChange={e => update('nom_complet', e.target.value)}
                  placeholder="Votre nom et prénom" />
              </div>
              <div className="form-group">
                <label className="form-label">Vous êtes</label>
                <select className="form-select" value={form.role} onChange={e => update('role', e.target.value)}>
                  <option value="visiteur">Visiteur / Touriste</option>
                  <option value="gerant">Gérant d'établissement</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Ville</label>
                <input type="text" className="form-input"
                  value={form.ville} onChange={e => update('ville', e.target.value)}
                  placeholder="Cotonou, Porto-Novo…" />
              </div>
            </>
          )}
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" required
              value={form.email} onChange={e => update('email', e.target.value)}
              placeholder="vous@exemple.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Mot de passe</label>
            <input type="password" className="form-input" required minLength={6}
              value={form.mot_de_passe} onChange={e => update('mot_de_passe', e.target.value)}
              placeholder="Au moins 6 caractères" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width:'100%', padding:'13px' }} disabled={loading}>
            {loading ? 'Chargement…' : mode === 'connexion' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'connexion'
            ? <>Pas encore de compte ? <Link to="/inscription">S'inscrire</Link></>
            : <>Déjà un compte ? <Link to="/connexion">Se connecter</Link></>
          }
        </p>

        {mode === 'connexion' && (
          <div className="auth-demo">
            <p>Comptes de démonstration :</p>
            <button onClick={() => setForm(f => ({...f, email:'visiteur@benindiscover.bj', mot_de_passe:'motdepasse123'}))}>
              Visiteur
            </button>
            <button onClick={() => setForm(f => ({...f, email:'gerant@benindiscover.bj', mot_de_passe:'motdepasse123'}))}>
              Gérant
            </button>
            <button onClick={() => setForm(f => ({...f, email:'admin@benindiscover.bj', mot_de_passe:'motdepasse123'}))}>
              Admin
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
