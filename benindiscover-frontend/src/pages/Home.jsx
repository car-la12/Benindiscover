import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { etablissementsAPI } from '../api/index.js'
import EtablissementCard from '../components/EtablissementCard.jsx'
import './Home.css'

const DESTINATIONS = [
  { nom: 'Cotonou',    emoji: '🌆', count: '87 établissements' },
  { nom: 'Abomey',    emoji: '🏯', count: '24 établissements' },
  { nom: 'Grand-Popo',emoji: '🏖️', count: '18 établissements' },
  { nom: 'Ganvié',    emoji: '🚤', count: '12 établissements' },
  { nom: 'Pendjari',  emoji: '🦁', count: '15 établissements' },
]

export default function Home() {
  const [recherche, setRecherche] = useState('')
  const [ville, setVille] = useState('all')
  const [vedettes, setVedettes] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    etablissementsAPI.liste({ limite: 6, tri: 'note' })
      .then(r => setVedettes(r.data.donnees))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function handleSearch(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (recherche) params.set('recherche', recherche)
    if (ville !== 'all') params.set('ville', ville)
    navigate(`/etablissements?${params.toString()}`)
  }

  return (
    <div className="home">
      {/* ── HERO ───────────────────────────────── */}
      <section className="hero">
        <div className="hero-left animate-in">
          <div className="badge badge-green">📍 Bénin · Afrique de l'Ouest</div>
          <h1>Découvrez le Bénin,<br />vivez <em>l'expérience</em></h1>
          <p>La première plateforme numérique qui réunit hôtels, restaurants et loisirs du Bénin en un seul endroit.</p>

          <form className="hero-search" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Hôtel, restaurant, activité…"
              value={recherche}
              onChange={e => setRecherche(e.target.value)}
              className="hero-search-input"
            />
            <select value={ville} onChange={e => setVille(e.target.value)} className="hero-search-select">
              <option value="all">Tout le Bénin</option>
              <option value="Cotonou">Cotonou</option>
              <option value="Porto-Novo">Porto-Novo</option>
              <option value="Abomey">Abomey</option>
              <option value="Parakou">Parakou</option>
              <option value="Grand-Popo">Grand-Popo</option>
            </select>
            <button type="submit" className="btn btn-primary">
              🔍 Rechercher
            </button>
          </form>

          <div className="hero-stats">
            <div><span className="hero-stat-num">200+</span><span className="hero-stat-lbl">Établissements</span></div>
            <div><span className="hero-stat-num">3</span><span className="hero-stat-lbl">Secteurs</span></div>
            <div><span className="hero-stat-num">6+</span><span className="hero-stat-lbl">Villes</span></div>
          </div>
        </div>

        <div className="hero-right">
          <div className="hero-bg-glow" />
          <div className="hero-floating-cards">
            <div className="hfcard animate-up" style={{ animationDelay: '.1s' }}>
              <div className="hfcard-icon green">🏨</div>
              <div><div className="hfcard-name">Golden Tulip Cotonou</div><div className="hfcard-meta">Hôtel · Cotonou</div></div>
              <span className="stars" style={{marginLeft:'auto',fontSize:'11px'}}>★★★★★</span>
            </div>
            <div className="hfcard animate-up" style={{ animationDelay: '.22s', marginLeft: '20px' }}>
              <div className="hfcard-icon gold">🍽</div>
              <div><div className="hfcard-name">La Terrasse Béninoise</div><div className="hfcard-meta">Restaurant · Porto-Novo</div></div>
              <span className="stars" style={{marginLeft:'auto',fontSize:'11px'}}>★★★★</span>
            </div>
            <div className="hfcard animate-up" style={{ animationDelay: '.34s' }}>
              <div className="hfcard-icon blue">🦁</div>
              <div><div className="hfcard-name">Parc de la Pendjari</div><div className="hfcard-meta">Loisirs · Natitingou</div></div>
              <span className="stars" style={{marginLeft:'auto',fontSize:'11px'}}>★★★★★</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── DESTINATIONS ─────────────────────── */}
      <section className="section container">
        <div className="section-header">
          <div className="eyebrow">Où aller</div>
          <h2 className="section-title">Explorez les <em>destinations</em></h2>
        </div>
        <div className="dest-grid">
          {DESTINATIONS.map(d => (
            <button key={d.nom} className="dest-card"
              onClick={() => navigate(`/etablissements?ville=${d.nom}`)}>
              <span className="dest-emoji">{d.emoji}</span>
              <div className="dest-overlay">
                <div className="dest-name">{d.nom}</div>
                <div className="dest-count">{d.count}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ── TOP ÉTABLISSEMENTS ───────────────── */}
      <section className="section container">
        <div className="section-header">
          <div className="eyebrow">Sélection</div>
          <h2 className="section-title">Les meilleures <em>adresses</em></h2>
          <p className="section-sub">Établissements vérifiés, évalués par notre communauté.</p>
        </div>
        {loading
          ? <div className="page-loader"><div className="spinner" /></div>
          : <div className="card-grid">
              {vedettes.map(e => <EtablissementCard key={e.id} etablissement={e} />)}
            </div>
        }
        <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/etablissements')}>
            Voir tous les établissements →
          </button>
        </div>
      </section>

      {/* ── COMMENT ÇA MARCHE ────────────────── */}
      <section className="how-section">
        <div className="container">
          <div className="section-header" style={{ textAlign: 'center' }}>
            <div className="eyebrow">Comment ça marche</div>
            <h2 className="section-title">Simple, rapide, <em>fiable</em></h2>
          </div>
          <div className="how-grid">
            {[
              { n:'1', icon:'🔍', title:'Recherchez & comparez', desc:'Filtrez par ville, budget, note. Infos vérifiées et actualisées.' },
              { n:'2', icon:'♥',  title:'Sauvegardez vos favoris', desc:'Créez des listes et itinéraires personnalisés.' },
              { n:'3', icon:'💳', title:'Réservez en ligne', desc:'MTN MoMo, Moov Money ou carte bancaire. Paiement sécurisé.' },
              { n:'4', icon:'📍', title:'Vivez l\'expérience', desc:'Profitez et partagez votre avis pour la communauté.' },
            ].map(step => (
              <div key={step.n} className="how-card">
                <div className="how-num">{step.n}</div>
                <div className="how-icon">{step.icon}</div>
                <h3 className="how-title">{step.title}</h3>
                <p className="how-text">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────── */}
      <section className="cta-section">
        <h2>Le Bénin a tout pour séduire.</h2>
        <p>BeninDiscover lui donne la voix numérique qu'il mérite. Rejoignez-nous.</p>
        <div className="cta-btns">
          <button className="btn btn-secondary btn-lg" onClick={() => navigate('/inscription?role=gerant')}>
            Référencer mon établissement
          </button>
          <button className="btn btn-lg" style={{background:'transparent',color:'#fff',border:'2px solid rgba(255,255,255,.4)'}}
            onClick={() => navigate('/etablissements')}>
            Explorer la plateforme
          </button>
        </div>
      </section>
    </div>
  )
}
