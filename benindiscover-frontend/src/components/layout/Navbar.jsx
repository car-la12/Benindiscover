import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import './Navbar.css'

export default function Navbar() {
  const { user, deconnexion } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="navbar">
      <Link to="/" className="nav-logo">
        Benin<span>Discover</span>
      </Link>

      <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
        <li><NavLink to="/etablissements?categorie=hotel"      onClick={() => setMenuOpen(false)}>Hôtels</NavLink></li>
        <li><NavLink to="/etablissements?categorie=restaurant" onClick={() => setMenuOpen(false)}>Restaurants</NavLink></li>
        <li><NavLink to="/etablissements?categorie=loisir"     onClick={() => setMenuOpen(false)}>Loisirs</NavLink></li>
        <li><NavLink to="/etablissements"                      onClick={() => setMenuOpen(false)}>Explorer</NavLink></li>
      </ul>

      <div className="nav-actions">
        {user ? (
          <>
            {user.role === 'admin' && (
              <Link to="/admin" className="btn btn-sm nav-admin-btn">⚙️ Admin</Link>
            )}
            <Link to="/dashboard" className="btn btn-outline btn-sm">
              {user.role === 'gerant' ? 'Tableau de bord' : 'Mon compte'}
            </Link>
            <button onClick={deconnexion} className="btn btn-ghost btn-sm">Déconnexion</button>
          </>
        ) : (
          <>
            <Link to="/connexion"  className="btn btn-outline btn-sm">Connexion</Link>
            <Link to="/inscription" className="btn btn-primary btn-sm">Inscription</Link>
          </>
        )}
      </div>

      <button
        className={`nav-burger ${menuOpen ? 'open' : ''}`}
        onClick={() => setMenuOpen(v => !v)}
        aria-label="Menu"
      >
        <span /><span /><span />
      </button>
    </nav>
  )
}
