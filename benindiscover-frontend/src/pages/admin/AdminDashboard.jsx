import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { adminAPI } from '../../api/index.js'
import './AdminDashboard.css'

// ── Mini composants ───────────────────────────────────────────

function KpiCard({ label, value, sub, color = 'green', icon }) {
  return (
    <div className={`kpi-card kpi-${color}`}>
      <div className="kpi-icon">{icon}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-label">{label}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  )
}

function MiniBar({ items, colorFn }) {
  const max = Math.max(...items.map(i => i.value), 1)
  return (
    <div className="mini-bar-chart">
      {items.map((item, idx) => (
        <div key={idx} className="mini-bar-item">
          <div className="mini-bar-label">{item.label}</div>
          <div className="mini-bar-track">
            <div
              className="mini-bar-fill"
              style={{ width: `${(item.value / max) * 100}%`, background: colorFn ? colorFn(idx) : 'var(--green)' }}
            />
          </div>
          <div className="mini-bar-value">{item.value}</div>
        </div>
      ))}
    </div>
  )
}

function StatusBadge({ statut }) {
  const map = {
    publie:     'badge-green',
    en_attente: 'badge-gold',
    suspendu:   'badge-red',
    brouillon:  'badge-blue',
    confirmee:  'badge-green',
    annulee:    'badge-red',
    terminee:   'badge-blue',
    visiteur:   'badge-blue',
    gerant:     'badge-gold',
    admin:      'badge-red',
  }
  return <span className={`badge ${map[statut] || 'badge-blue'}`}>{statut}</span>
}

function fmt(n) { return Number(n || 0).toLocaleString('fr-FR') }
function fmtF(n) { return `${fmt(n)} F` }
function fmtDate(d) { return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) }

// ── Dashboard principal ───────────────────────────────────────

export default function AdminDashboard() {
  const { user, deconnexion } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('vue_ensemble')
  const [data, setData] = useState(null)
  const [utilisateurs, setUtilisateurs] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [filtreRole, setFiltreRole] = useState('')
  const [rechercheUser, setRechercheUser] = useState('')

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }, [])

  const chargerStats = useCallback(async () => {
    try {
      const { data: d } = await adminAPI.stats()
      setData(d)
    } catch (err) {
      if (err.response?.status === 403) navigate('/')
    } finally { setLoading(false) }
  }, [navigate])

  const chargerUtilisateurs = useCallback(async () => {
    try {
      const { data: d } = await adminAPI.utilisateurs({ role: filtreRole || undefined, recherche: rechercheUser || undefined })
      setUtilisateurs(d.donnees)
    } catch {}
  }, [filtreRole, rechercheUser])

  useEffect(() => { chargerStats() }, [chargerStats])
  useEffect(() => { if (tab === 'utilisateurs') chargerUtilisateurs() }, [tab, chargerUtilisateurs])

  async function valider(id, statut) {
    try {
      await adminAPI.validerEtablissement(id, statut)
      showToast(statut === 'publie' ? '✓ Établissement publié !' : '✗ Établissement rejeté.')
      chargerStats()
    } catch { showToast('Erreur lors de la mise à jour.', 'error') }
  }

  async function changerRole(id, role) {
    try {
      await adminAPI.changerRoleUtilisateur(id, role)
      showToast(`Rôle mis à jour : ${role}`)
      chargerUtilisateurs()
    } catch { showToast('Erreur.', 'error') }
  }

  if (loading) return <div className="page-loader"><div className="spinner" /></div>
  if (!data) return null

  const { kpis, graphiques, listes } = data

  const TABS = [
    { id: 'vue_ensemble',    label: '📊 Vue d\'ensemble' },
    { id: 'etablissements',  label: `🏪 Établissements${listes.etablissements_en_attente.length > 0 ? ` (${listes.etablissements_en_attente.length} ⚠)` : ''}` },
    { id: 'utilisateurs',    label: `👥 Utilisateurs (${kpis.utilisateurs.total})` },
    { id: 'reservations',    label: `📅 Réservations (${kpis.reservations.total})` },
    { id: 'revenus',         label: '💰 Revenus' },
  ]

  return (
    <div className="admin-layout">
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      {/* ── Sidebar ──────────────────────────────────────────── */}
      <aside className="admin-sidebar">
        <div className="admin-brand">Benin<span>Discover</span></div>
        <div className="admin-user-info">
          <div className="admin-avatar">{user?.nom_complet?.[0]?.toUpperCase()}</div>
          <div>
            <div className="admin-user-name">{user?.nom_complet}</div>
            <StatusBadge statut="admin" />
          </div>
        </div>
        <nav className="admin-nav">
          {TABS.map(t => (
            <button key={t.id} className={`admin-nav-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>← Site public</button>
          <button className="btn btn-ghost btn-sm" onClick={deconnexion}>Déconnexion</button>
        </div>
      </aside>

      {/* ── Contenu principal ────────────────────────────────── */}
      <main className="admin-main">

        {/* ═══════════ VUE D'ENSEMBLE ═══════════════════════════ */}
        {tab === 'vue_ensemble' && (
          <div className="admin-section animate-in">
            <div className="admin-section-header">
              <h1 className="admin-title">Vue d'ensemble</h1>
              <p className="admin-subtitle">Tableau de bord — {new Date().toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</p>
            </div>

            {/* KPIs principaux */}
            <div className="kpi-grid-5">
              <KpiCard icon="👥" label="Utilisateurs" value={fmt(kpis.utilisateurs.total)}
                sub={`+${kpis.utilisateurs.nouveaux_7j} cette semaine`} color="green" />
              <KpiCard icon="🏪" label="Établissements" value={fmt(kpis.etablissements.total)}
                sub={`${kpis.etablissements.publies} publiés`} color="gold" />
              <KpiCard icon="📅" label="Réservations" value={fmt(kpis.reservations.total)}
                sub={`${kpis.reservations.ce_mois} ce mois`} color="blue" />
              <KpiCard icon="💰" label="Commissions totales" value={fmtF(kpis.revenus.commissions_total)}
                sub={`${fmtF(kpis.revenus.commissions_30j)} ce mois`} color="purple" />
              <KpiCard icon="⭐" label="Note moyenne" value={kpis.avis.note_moyenne}
                sub={`${fmt(kpis.avis.total)} avis publiés`} color="orange" />
            </div>

            {/* Alertes */}
            {listes.etablissements_en_attente.length > 0 && (
              <div className="admin-alert" onClick={() => setTab('etablissements')}>
                <span className="admin-alert-icon">⚠️</span>
                <span><strong>{listes.etablissements_en_attente.length} établissement(s)</strong> en attente de validation — cliquez pour traiter</span>
                <span className="admin-alert-arrow">→</span>
              </div>
            )}

            {/* Ligne de graphiques */}
            <div className="charts-row">
              {/* Inscriptions par mois */}
              <div className="chart-card">
                <h3 className="chart-title">Inscriptions (12 derniers mois)</h3>
                {graphiques.inscriptions_par_mois.length === 0
                  ? <p className="chart-empty">Pas encore de données</p>
                  : <MiniBar
                      items={graphiques.inscriptions_par_mois.map(m => ({ label: m.mois, value: m.total }))}
                      colorFn={() => 'var(--green)'}
                    />
                }
              </div>

              {/* Établissements par catégorie */}
              <div className="chart-card">
                <h3 className="chart-title">Établissements par catégorie</h3>
                <div className="donut-legend">
                  {graphiques.etablissements_par_categorie.map((c, i) => (
                    <div key={c.categorie} className="donut-legend-item">
                      <span className="donut-dot" style={{ background: ['var(--green)','var(--gold)','#4a5ac8'][i] }} />
                      <span>{c.categorie}</span>
                      <span className="donut-value">{c.total}</span>
                    </div>
                  ))}
                  {graphiques.etablissements_par_categorie.length === 0 && <p className="chart-empty">Pas encore de données</p>}
                </div>
                <MiniBar
                  items={graphiques.etablissements_par_categorie.map(c => ({ label: c.categorie, value: c.total }))}
                  colorFn={i => ['var(--green)','var(--gold)','#4a5ac8'][i]}
                />
              </div>

              {/* Top villes */}
              <div className="chart-card">
                <h3 className="chart-title">Top villes</h3>
                {graphiques.etablissements_par_ville.length === 0
                  ? <p className="chart-empty">Pas encore de données</p>
                  : <MiniBar
                      items={graphiques.etablissements_par_ville.map(v => ({ label: v.ville, value: v.total }))}
                      colorFn={i => `hsl(${150 + i * 18}, 55%, ${45 - i * 2}%)`}
                    />
                }
              </div>
            </div>

            {/* Réservations par mois */}
            <div className="chart-card" style={{ marginBottom: '2rem' }}>
              <h3 className="chart-title">Volume de réservations (6 derniers mois)</h3>
              {graphiques.reservations_par_mois.length === 0
                ? <p className="chart-empty">Pas encore de réservations</p>
                : <MiniBar
                    items={graphiques.reservations_par_mois.map(m => ({ label: m.mois, value: m.total }))}
                    colorFn={() => '#4a5ac8'}
                  />
              }
            </div>

            {/* Deux colonnes : top établissements + dernières inscriptions */}
            <div className="admin-two-col">
              <div className="admin-list-card">
                <h3 className="admin-list-title">🏆 Top établissements</h3>
                {listes.top_etablissements.length === 0
                  ? <p className="chart-empty">Pas encore de données</p>
                  : listes.top_etablissements.map((e, i) => (
                    <div key={e.id} className="admin-list-row">
                      <div className="admin-list-rank">#{i + 1}</div>
                      <div className="admin-list-info">
                        <div className="admin-list-name">{e.nom}</div>
                        <div className="admin-list-meta">{e.ville} · {e.nb_reservations} rés. · {fmt(e.nombre_vues)} vues</div>
                      </div>
                      <div className="admin-list-stat">
                        <span className="stars" style={{ fontSize: '12px' }}>{'★'.repeat(Math.round(e.note_moyenne || 0))}</span>
                        <span style={{ fontSize: '12px', color: 'var(--muted)' }}> ({e.nombre_avis})</span>
                      </div>
                    </div>
                  ))
                }
              </div>

              <div className="admin-list-card">
                <h3 className="admin-list-title">🆕 Dernières inscriptions</h3>
                {listes.derniers_utilisateurs.map(u => (
                  <div key={u.id} className="admin-list-row">
                    <div className="admin-avatar-sm">{u.nom_complet?.[0]?.toUpperCase()}</div>
                    <div className="admin-list-info">
                      <div className="admin-list-name">{u.nom_complet}</div>
                      <div className="admin-list-meta">{u.email} · {u.ville || '—'}</div>
                    </div>
                    <StatusBadge statut={u.role} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════ ÉTABLISSEMENTS ════════════════════════════ */}
        {tab === 'etablissements' && (
          <div className="admin-section animate-in">
            <div className="admin-section-header">
              <h1 className="admin-title">Établissements</h1>
            </div>

            {/* KPIs établissements */}
            <div className="kpi-grid-4">
              <KpiCard icon="✅" label="Publiés"     value={kpis.etablissements.publies}    color="green" />
              <KpiCard icon="⏳" label="En attente"  value={kpis.etablissements.en_attente} color="gold" />
              <KpiCard icon="🏆" label="Premium"     value={kpis.etablissements.premium}    color="purple" />
              <KpiCard icon="👁" label="Vues totales" value={fmt(kpis.etablissements.vues_total)} color="blue" />
            </div>

            {/* Demandes en attente */}
            {listes.etablissements_en_attente.length > 0 && (
              <>
                <h2 className="admin-subtitle" style={{ marginBottom: '1rem', marginTop: '0.5rem' }}>
                  ⚠️ Demandes en attente de validation ({listes.etablissements_en_attente.length})
                </h2>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Établissement</th>
                        <th>Catégorie</th>
                        <th>Ville</th>
                        <th>Gérant</th>
                        <th>Soumis le</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listes.etablissements_en_attente.map(e => (
                        <tr key={e.id}>
                          <td><strong>{e.nom}</strong></td>
                          <td><StatusBadge statut={e.categorie || 'hotel'} /></td>
                          <td>{e.ville}</td>
                          <td>
                            <div style={{ fontSize: '13px' }}>{e.gerant_nom}</div>
                            <div style={{ fontSize: '11px', color: 'var(--muted)' }}>{e.gerant_email}</div>
                          </td>
                          <td style={{ fontSize: '12px', color: 'var(--muted)' }}>{fmtDate(e.cree_le)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn btn-primary btn-sm" onClick={() => valider(e.id, 'publie')}>
                                ✓ Publier
                              </button>
                              <button className="btn btn-ghost btn-sm" onClick={() => valider(e.id, 'suspendu')}>
                                ✗ Rejeter
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* Top établissements */}
            <h2 className="admin-subtitle" style={{ margin: '2rem 0 1rem' }}>🏆 Top 5 par réservations</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th><th>Nom</th><th>Ville</th><th>Note</th><th>Vues</th><th>Réservations</th><th>Commissions</th>
                  </tr>
                </thead>
                <tbody>
                  {listes.top_etablissements.length === 0
                    ? <tr><td colSpan="7" style={{ textAlign:'center', color:'var(--muted)', padding:'2rem' }}>Aucune donnée</td></tr>
                    : listes.top_etablissements.map((e, i) => (
                      <tr key={e.id}>
                        <td><strong>#{i+1}</strong></td>
                        <td>
                          <a href={`/etablissements/${e.id}`} target="_blank" rel="noreferrer" style={{ color:'var(--green)', fontWeight:600 }}>{e.nom}</a>
                        </td>
                        <td>{e.ville}</td>
                        <td><span className="stars" style={{ fontSize: '12px' }}>{'★'.repeat(Math.round(e.note_moyenne || 0))}</span> {e.note_moyenne || '—'}</td>
                        <td>{fmt(e.nombre_vues)}</td>
                        <td>{e.nb_reservations}</td>
                        <td style={{ fontWeight:600, color:'var(--green)' }}>{fmtF(e.commissions)}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══════════ UTILISATEURS ═════════════════════════════ */}
        {tab === 'utilisateurs' && (
          <div className="admin-section animate-in">
            <div className="admin-section-header">
              <h1 className="admin-title">Utilisateurs</h1>
            </div>

            {/* KPIs utilisateurs */}
            <div className="kpi-grid-4">
              <KpiCard icon="👥" label="Total"          value={kpis.utilisateurs.total}       color="green" />
              <KpiCard icon="🧳" label="Visiteurs"      value={kpis.utilisateurs.visiteurs}    color="blue" />
              <KpiCard icon="🏪" label="Gérants"        value={kpis.utilisateurs.gerants}      color="gold" />
              <KpiCard icon="🆕" label="Nouveaux (30j)" value={kpis.utilisateurs.nouveaux_30j} color="purple" />
            </div>

            {/* Filtres */}
            <div className="admin-filters">
              <input className="form-input" placeholder="Rechercher par nom ou email…" value={rechercheUser}
                onChange={e => setRechercheUser(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && chargerUtilisateurs()}
                style={{ flex: 1 }} />
              <select className="form-select" value={filtreRole} onChange={e => setFiltreRole(e.target.value)} style={{ width: '160px' }}>
                <option value="">Tous les rôles</option>
                <option value="visiteur">Visiteur</option>
                <option value="gerant">Gérant</option>
                <option value="admin">Admin</option>
              </select>
              <button className="btn btn-primary" onClick={chargerUtilisateurs}>Filtrer</button>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Ville</th><th>Inscrit le</th><th>Changer rôle</th></tr>
                </thead>
                <tbody>
                  {utilisateurs.length === 0
                    ? <tr><td colSpan="6" style={{ textAlign:'center', color:'var(--muted)', padding:'2rem' }}>Aucun résultat</td></tr>
                    : utilisateurs.map(u => (
                      <tr key={u.id}>
                        <td><strong>{u.nom_complet}</strong></td>
                        <td style={{ fontSize:'13px', color:'var(--muted)' }}>{u.email}</td>
                        <td><StatusBadge statut={u.role} /></td>
                        <td>{u.ville || '—'}</td>
                        <td style={{ fontSize:'12px', color:'var(--muted)' }}>{fmtDate(u.cree_le)}</td>
                        <td>
                          <select className="form-select" defaultValue={u.role} style={{ padding:'5px 8px', fontSize:'12px', width:'110px' }}
                            onChange={e => changerRole(u.id, e.target.value)}>
                            <option value="visiteur">visiteur</option>
                            <option value="gerant">gerant</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══════════ RÉSERVATIONS ═════════════════════════════ */}
        {tab === 'reservations' && (
          <div className="admin-section animate-in">
            <div className="admin-section-header">
              <h1 className="admin-title">Réservations</h1>
            </div>

            <div className="kpi-grid-4">
              <KpiCard icon="⏳" label="En attente"  value={kpis.reservations.en_attente}     color="gold" />
              <KpiCard icon="✅" label="Confirmées"  value={kpis.reservations.confirmees}      color="green" />
              <KpiCard icon="🏁" label="Terminées"   value={kpis.reservations.terminees}       color="blue" />
              <KpiCard icon="❌" label="Annulées"    value={kpis.reservations.annulees}        color="red" />
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Établissement</th><th>Client</th><th>Montant</th><th>Commission</th><th>Statut</th><th>Date</th></tr>
                </thead>
                <tbody>
                  {listes.dernieres_reservations.length === 0
                    ? <tr><td colSpan="6" style={{ textAlign:'center', color:'var(--muted)', padding:'2rem' }}>Aucune réservation</td></tr>
                    : listes.dernieres_reservations.map(r => (
                      <tr key={r.id}>
                        <td><strong>{r.etablissement_nom}</strong></td>
                        <td style={{ fontSize:'13px' }}>{r.client_nom}</td>
                        <td style={{ fontWeight:600 }}>{fmtF(r.montant_total)}</td>
                        <td style={{ color:'var(--green)', fontWeight:600 }}>{fmtF(r.commission_montant)}</td>
                        <td><StatusBadge statut={r.statut} /></td>
                        <td style={{ fontSize:'12px', color:'var(--muted)' }}>{fmtDate(r.cree_le)}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══════════ REVENUS ══════════════════════════════════ */}
        {tab === 'revenus' && (
          <div className="admin-section animate-in">
            <div className="admin-section-header">
              <h1 className="admin-title">Revenus & Finances</h1>
            </div>

            <div className="kpi-grid-4">
              <KpiCard icon="💰" label="Volume transactionnel total" value={fmtF(kpis.revenus.volume_total)}     color="green" />
              <KpiCard icon="📈" label="Commissions totales"         value={fmtF(kpis.revenus.commissions_total)} color="gold" />
              <KpiCard icon="📅" label="Commissions ce mois"        value={fmtF(kpis.revenus.commissions_30j)}   color="blue" />
              <KpiCard icon="🛒" label="Panier moyen"               value={fmtF(kpis.revenus.panier_moyen)}      color="purple" />
            </div>

            <div className="chart-card" style={{ marginTop: '0.5rem' }}>
              <h3 className="chart-title">📊 Commissions par mois</h3>
              {graphiques.reservations_par_mois.length === 0
                ? <p className="chart-empty">Aucune donnée pour le moment.</p>
                : <MiniBar
                    items={graphiques.reservations_par_mois.map(m => ({
                      label: m.mois,
                      value: Number(m.commissions),
                    }))}
                    colorFn={() => 'var(--gold)'}
                  />
              }
            </div>

            <div className="admin-two-col" style={{ marginTop: '1.5rem' }}>
              <div className="admin-list-card">
                <h3 className="admin-list-title">📋 Répartition des formules</h3>
                <MiniBar
                  items={[
                    { label: 'Gratuit',        value: kpis.etablissements.total - kpis.etablissements.premium },
                    { label: 'Premium',        value: kpis.etablissements.premium },
                  ]}
                  colorFn={i => ['var(--muted)', 'var(--gold)'][i]}
                />
              </div>
              <div className="admin-list-card">
                <h3 className="admin-list-title">📊 Taux de conversion réservations</h3>
                <div className="conversion-stats">
                  <div className="conv-item">
                    <div className="conv-label">Taux de confirmation</div>
                    <div className="conv-value">
                      {kpis.reservations.total > 0
                        ? `${Math.round((kpis.reservations.confirmees / kpis.reservations.total) * 100)}%`
                        : '—'}
                    </div>
                  </div>
                  <div className="conv-item">
                    <div className="conv-label">Taux d'annulation</div>
                    <div className="conv-value" style={{ color: '#c05050' }}>
                      {kpis.reservations.total > 0
                        ? `${Math.round((kpis.reservations.annulees / kpis.reservations.total) * 100)}%`
                        : '—'}
                    </div>
                  </div>
                  <div className="conv-item">
                    <div className="conv-label">Taux de satisfaction</div>
                    <div className="conv-value" style={{ color: '#f5a623' }}>
                      {kpis.avis.note_moyenne}/5
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}
