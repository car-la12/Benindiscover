import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Injecte le token JWT automatiquement sur chaque requête
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bd_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirige vers /connexion si le token est expiré (401)
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('bd_token');
      localStorage.removeItem('bd_user');
      window.location.href = '/connexion';
    }
    return Promise.reject(error);
  }
);

// ── Auth ─────────────────────────────────────────────────────
export const authAPI = {
  inscription: (data) => api.post('/auth/inscription', data),
  connexion:   (data) => api.post('/auth/connexion', data),
  profil:      ()     => api.get('/auth/moi'),
};

// ── Établissements ────────────────────────────────────────────
export const etablissementsAPI = {
  liste:              (params) => api.get('/etablissements', { params }),
  detail:             (id)     => api.get(`/etablissements/${id}`),
  mesEtablissements:  ()       => api.get('/etablissements/mes-etablissements'),
  creer:              (data)   => api.post('/etablissements', data),
  modifier:           (id, data) => api.put(`/etablissements/${id}`, data),
  supprimer:          (id)     => api.delete(`/etablissements/${id}`),
};

// ── Réservations ──────────────────────────────────────────────
export const reservationsAPI = {
  creer:                      (data) => api.post('/reservations', data),
  mesReservations:            ()     => api.get('/reservations/mes-reservations'),
  reservationsEtablissement:  (id)   => api.get(`/reservations/etablissement/${id}`),
  changerStatut:              (id, statut) => api.patch(`/reservations/${id}/statut`, { statut }),
};

// ── Avis ──────────────────────────────────────────────────────
export const avisAPI = {
  creer:    (data)          => api.post('/avis', data),
  repondre: (id, reponse)   => api.post(`/avis/${id}/reponse`, { reponse }),
  supprimer:(id)            => api.delete(`/avis/${id}`),
};

// ── Favoris ───────────────────────────────────────────────────
export const favorisAPI = {
  liste:    ()   => api.get('/favoris'),
  ajouter:  (id) => api.post(`/favoris/${id}`),
  retirer:  (id) => api.delete(`/favoris/${id}`),
};

// ── Admin ─────────────────────────────────────────────────────
export const adminAPI = {
  stats:                    ()             => api.get('/admin/stats'),
  utilisateurs:             (params)       => api.get('/admin/utilisateurs', { params }),
  validerEtablissement:     (id, statut)   => api.patch(`/admin/etablissements/${id}/statut`, { statut }),
  changerRoleUtilisateur:   (id, role)     => api.patch(`/admin/utilisateurs/${id}/role`, { role }),
};

export default api;
