import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(() => {
    try { return JSON.parse(localStorage.getItem('bd_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // Vérifie la validité du token au montage
  useEffect(() => {
    const token = localStorage.getItem('bd_token');
    if (!token) { setLoading(false); return; }
    authAPI.profil()
      .then(({ data }) => setUser(data.utilisateur))
      .catch(() => { localStorage.removeItem('bd_token'); localStorage.removeItem('bd_user'); setUser(null); })
      .finally(() => setLoading(false));
  }, []);

  const connexion = useCallback(async (email, motDePasse) => {
    const { data } = await authAPI.connexion({ email, mot_de_passe: motDePasse });
    localStorage.setItem('bd_token', data.token);
    localStorage.setItem('bd_user', JSON.stringify(data.utilisateur));
    setUser(data.utilisateur);
    return data.utilisateur;
  }, []);

  const inscription = useCallback(async (formData) => {
    const { data } = await authAPI.inscription(formData);
    localStorage.setItem('bd_token', data.token);
    localStorage.setItem('bd_user', JSON.stringify(data.utilisateur));
    setUser(data.utilisateur);
    return data.utilisateur;
  }, []);

  const deconnexion = useCallback(() => {
    localStorage.removeItem('bd_token');
    localStorage.removeItem('bd_user');
    setUser(null);
    window.location.href = '/';
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, connexion, inscription, deconnexion }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
};
