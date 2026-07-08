import { Link } from 'react-router-dom'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid container">
        <div className="footer-brand">
          <div className="footer-logo">Benin<span>Discover</span></div>
          <p>La plateforme numérique de référence du tourisme béninois. Hôtels, restaurants, loisirs — tout le Bénin en un clic.</p>
        </div>
        <div className="footer-col">
          <h4>Explorer</h4>
          <ul>
            <li><Link to="/etablissements?categorie=hotel">Hôtels</Link></li>
            <li><Link to="/etablissements?categorie=restaurant">Restaurants</Link></li>
            <li><Link to="/etablissements?categorie=loisir">Loisirs</Link></li>
            <li><Link to="/etablissements">Toutes les adresses</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>Établissements</h4>
          <ul>
            <li><Link to="/inscription?role=gerant">Nous rejoindre</Link></li>
            <li><Link to="/dashboard">Tableau de bord</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>Contact</h4>
          <ul>
            <li><a href="mailto:contact@benindiscover.bj">contact@benindiscover.bj</a></li>
            <li><span>Cotonou, Bénin</span></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom container">
        <p>© {new Date().getFullYear()} BeninDiscover – Tous droits réservés</p>
        <p>Politique de confidentialité · Conditions d'utilisation</p>
      </div>
    </footer>
  )
}
