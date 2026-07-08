import { useState } from 'react';

/* ── Spinner ──────────────────────────────────────────────── */
export function Spinner({ size = 24, color = 'var(--green)' }) {
  return (
    <div style={{
      width: size, height: size, border: `2.5px solid ${color}22`,
      borderTop: `2.5px solid ${color}`,
      borderRadius: '50%', animation: 'spin .7s linear infinite',
      flexShrink: 0,
    }} />
  );
}

/* ── Button ───────────────────────────────────────────────── */
const BTN_STYLES = {
  base: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    gap: 8, padding: '10px 22px', borderRadius: 'var(--radius-sm)',
    fontSize: 14, fontWeight: 500, fontFamily: 'var(--font-body)',
    border: 'none', transition: 'all .18s', cursor: 'pointer', whiteSpace: 'nowrap',
  },
  primary: { background: 'var(--green)', color: '#fff' },
  outline: { background: '#fff', color: 'var(--green)', border: '1.5px solid var(--green)' },
  ghost:   { background: 'transparent', color: 'var(--muted)', border: '1.5px solid var(--border)' },
  danger:  { background: '#fee', color: '#c0392b', border: '1.5px solid #f5c6cb' },
  gold:    { background: 'var(--gold)', color: '#fff' },
};

export function Button({ variant = 'primary', loading, disabled, children, style, ...props }) {
  return (
    <button
      disabled={disabled || loading}
      style={{
        ...BTN_STYLES.base,
        ...BTN_STYLES[variant],
        opacity: (disabled || loading) ? 0.65 : 1,
        ...style,
      }}
      {...props}
    >
      {loading && <Spinner size={15} color={variant === 'primary' || variant === 'gold' ? '#fff' : 'var(--green)'} />}
      {children}
    </button>
  );
}

/* ── Input ────────────────────────────────────────────────── */
export function Input({ label, error, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {label && <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>}
      <input
        style={{
          padding: '11px 14px', border: `1.5px solid ${error ? '#e74c3c' : 'var(--border)'}`,
          borderRadius: 'var(--radius-sm)', fontSize: 14, outline: 'none',
          transition: 'border-color .15s', width: '100%',
        }}
        onFocus={e => e.target.style.borderColor = 'var(--green)'}
        onBlur={e => e.target.style.borderColor = error ? '#e74c3c' : 'var(--border)'}
        {...props}
      />
      {error && <span style={{ fontSize: 12, color: '#e74c3c' }}>{error}</span>}
    </div>
  );
}

/* ── Select ───────────────────────────────────────────────── */
export function Select({ label, children, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {label && <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>}
      <select
        style={{
          padding: '11px 14px', border: '1.5px solid var(--border)',
          borderRadius: 'var(--radius-sm)', fontSize: 14, background: '#fff',
          outline: 'none', width: '100%',
        }}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

/* ── Badge ────────────────────────────────────────────────── */
const BADGE_COLORS = {
  hotel:      { bg: 'var(--green-light)', color: 'var(--green)' },
  restaurant: { bg: 'var(--gold-light)',  color: 'var(--gold)' },
  loisir:     { bg: '#eef0fd',            color: '#4a5ac8' },
  publie:     { bg: 'var(--green-light)', color: 'var(--green)' },
  brouillon:  { bg: '#f0f0f0',            color: '#888' },
  en_attente: { bg: '#fff8e1',            color: '#e67e22' },
  suspendu:   { bg: '#fee',               color: '#c0392b' },
  confirmee:  { bg: 'var(--green-light)', color: 'var(--green)' },
  annulee:    { bg: '#fee',               color: '#c0392b' },
  terminee:   { bg: '#f0f0f0',            color: '#888' },
  premium:    { bg: 'var(--gold-light)',  color: 'var(--gold)' },
};

export function Badge({ type, label }) {
  const colors = BADGE_COLORS[type] || { bg: '#f0f0f0', color: '#666' };
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 6,
      letterSpacing: '0.3px', textTransform: 'capitalize',
      background: colors.bg, color: colors.color,
    }}>
      {label || type}
    </span>
  );
}

/* ── Card ─────────────────────────────────────────────────── */
export function Card({ children, style, hover = true, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hover && setHovered(true)}
      onMouseLeave={() => hover && setHovered(false)}
      style={{
        background: '#fff', borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)',
        boxShadow: hovered ? 'var(--shadow-md)' : 'var(--shadow-sm)',
        transform: hovered && onClick ? 'translateY(-2px)' : 'none',
        transition: 'all .2s', cursor: onClick ? 'pointer' : 'default',
        overflow: 'hidden', ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ── Stars ────────────────────────────────────────────────── */
export function Stars({ note, count }) {
  const full = Math.floor(note);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span style={{ color: '#f5a623', fontSize: 13, letterSpacing: 1 }}>
        {'★'.repeat(full)}{'☆'.repeat(5 - full)}
      </span>
      {count !== undefined && (
        <span style={{ fontSize: 12, color: '#aaa' }}>({count})</span>
      )}
    </span>
  );
}

/* ── Empty state ──────────────────────────────────────────── */
export function Empty({ icon = '📭', title, subtitle, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--muted)' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--text)', marginBottom: 6 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 14, marginBottom: 20 }}>{subtitle}</div>}
      {action}
    </div>
  );
}

/* ── Alert ────────────────────────────────────────────────── */
export function Alert({ type = 'error', message }) {
  if (!message) return null;
  const colors = {
    error:   { bg: '#fee', border: '#f5c6cb', color: '#c0392b' },
    success: { bg: 'var(--green-light)', border: '#b8dece', color: 'var(--green)' },
    info:    { bg: '#e8f4fd', border: '#bee5fd', color: '#2980b9' },
  }[type];
  return (
    <div style={{
      padding: '10px 14px', borderRadius: 'var(--radius-sm)',
      fontSize: 13, fontWeight: 400,
      background: colors.bg, border: `1px solid ${colors.border}`, color: colors.color,
    }}>
      {message}
    </div>
  );
}

/* ── Modal ────────────────────────────────────────────────── */
export function Modal({ open, onClose, title, children, width = 500 }) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
        zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 'var(--radius-lg)',
          width: '100%', maxWidth: width, maxHeight: '90vh', overflowY: 'auto',
          padding: '2rem', animation: 'fadeUp .25s ease both',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, color: '#aaa', lineHeight: 1 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── Price formatter ──────────────────────────────────────── */
export function formatPrix(min, max, devise = 'XOF') {
  if (!min && !max) return 'Prix sur demande';
  if (min === 0)    return 'Entrée libre';
  const fmt = (n) => n.toLocaleString('fr-FR');
  if (max && max !== min) return `${fmt(min)} – ${fmt(max)} ${devise}`;
  return `À partir de ${fmt(min)} ${devise}`;
}

/* ── Catégorie label ──────────────────────────────────────── */
export const CAT_LABEL  = { hotel: 'Hôtel', restaurant: 'Restaurant', loisir: 'Loisirs' };
export const CAT_EMOJI  = { hotel: '🏨', restaurant: '🍽', loisir: '🎉' };
export const CAT_BG     = {
  hotel:      'linear-gradient(135deg,#1a5e3a,#2d8c5e)',
  restaurant: 'linear-gradient(135deg,#8a5a14,#c8922a)',
  loisir:     'linear-gradient(135deg,#1a5080,#2d80c0)',
};
