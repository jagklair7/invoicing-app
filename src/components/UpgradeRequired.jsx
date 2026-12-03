// src/components/UpgradeRequired.jsx
// Shown in place of a page when the active org's plan doesn't include it
// (used by PlanGuard in App.jsx for Time and Receipts).
import { useNavigate } from 'react-router-dom'

export default function UpgradeRequired({ feature = 'This feature', planLabel = 'Pro' }) {
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
      <div style={{
        maxWidth: 460, width: '100%', background: 'white',
        borderRadius: 16, border: '1px solid #e2e8f0',
        boxShadow: '0 10px 30px rgba(15,23,42,.06)',
        padding: 36, textAlign: 'center',
      }}>
        <span style={{
          display: 'inline-block', padding: '3px 10px', borderRadius: 9999,
          background: '#fef3c7', color: '#b45309',
          fontSize: 10, fontWeight: 700, letterSpacing: '0.08em',
          textTransform: 'uppercase', marginBottom: 14,
        }}>
          {planLabel}
        </span>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', marginBottom: 10 }}>
          {feature} is a {planLabel} feature
        </div>
        <p style={{ color: '#475569', lineHeight: 1.6, fontSize: 14, marginBottom: 24 }}>
          Upgrade your plan to use {feature.toLowerCase()} for this organization.
        </p>
        <button
          onClick={() => navigate('/settings')}
          style={{
            padding: '11px 24px', background: '#0d7377', color: 'white',
            border: 'none', borderRadius: 8, cursor: 'pointer',
            fontSize: 13, fontWeight: 600, fontFamily: 'inherit',
          }}
        >
          View plans
        </button>
      </div>
    </div>
  )
}
