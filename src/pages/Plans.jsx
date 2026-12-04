// src/pages/Plans.jsx
// Customer-facing plan comparison (the admin Plans tab is super-admin only).
// Shows the four standard plans, highlights the org's current plan, and lets
// the owner request an upgrade by email (no in-app checkout for existing orgs yet).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../app/supabaseClient'
import { useOrg } from '../context/OrgContext'
import { usePlan, PLAN_DEFAULTS } from '../context/PlanContext'

const STANDARD = ['free', 'starter', 'pro', 'enterprise']

const FEATURE_ROWS = [
  { key: 'payroll',      label: 'Payroll' },
  { key: 'pay_stub_pdf', label: 'Pay stub PDF' },
  { key: 'ytd',          label: 'YTD tracking' },
  { key: 't4',           label: 'T4 data' },
  { key: 'multi_org',    label: 'Multiple organizations' },
  { key: 'time',         label: 'Time tracking' },
  { key: 'receipts',     label: 'Receipts' },
]

const css = `
  .plans-root { max-width: 1040px; margin: 0 auto; font-family: 'DM Sans', sans-serif; }
  .plans-title { font-size: 22px; font-weight: 600; color: #1e293b; margin-bottom: 4px; }
  .plans-sub { font-size: 13px; color: #94a3b8; margin-bottom: 24px; }
  .plans-banner {
    background: #e8f5f5; border: 1px solid #b2e0e2; border-radius: 10px;
    padding: 12px 16px; font-size: 13px; color: #0d7377; margin-bottom: 20px;
  }
  .plans-grid {
    display: grid; gap: 16px;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  }
  .plans-card {
    background: white; border: 1.5px solid #e2e8f0; border-radius: 14px;
    padding: 24px 20px; display: flex; flex-direction: column;
  }
  .plans-card--current { border-color: #0d7377; box-shadow: 0 0 0 3px rgba(13,115,119,0.1); }
  .plans-card-name { font-size: 17px; font-weight: 700; color: #0f172a; }
  .plans-card-price { font-size: 26px; font-weight: 700; color: #0d7377; margin: 8px 0 2px; }
  .plans-card-price span { font-size: 13px; font-weight: 500; color: #94a3b8; }
  .plans-limits {
    margin: 14px 0; padding: 14px 0; border-top: 1px solid #f1f5f9;
    border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #475569;
    display: flex; flex-direction: column; gap: 6px;
  }
  .plans-features { list-style: none; margin: 0 0 18px; padding: 0; flex: 1; }
  .plans-feature { display: flex; gap: 8px; font-size: 13px; padding: 4px 0; color: #1e293b; }
  .plans-feature--off { color: #cbd5e1; }
  .plans-feature-mark { width: 14px; font-weight: 700; color: #0d7377; }
  .plans-feature--off .plans-feature-mark { color: #cbd5e1; }
  .plans-btn {
    display: block; text-align: center; padding: 10px; border-radius: 9px;
    font-size: 13px; font-weight: 600; text-decoration: none; font-family: inherit;
  }
  .plans-btn--primary { background: #0d7377; color: white; }
  .plans-btn--primary:hover { background: #14a0a5; }
  .plans-btn--current { background: #f1f5f9; color: #64748b; cursor: default; }
  .plans-note { font-size: 12px; color: #94a3b8; margin-top: 20px; }
  .plans-back { display: inline-block; margin-bottom: 14px; font-size: 13px; color: #0d7377; text-decoration: none; font-weight: 600; }
`

function featureOn(plan, key) {
  const raw = plan.features?.[key]
  if (typeof raw === 'boolean') return raw
  if (typeof raw === 'string') {
    const lowered = raw.toLowerCase()
    if (lowered === 'true') return true
    if (lowered === 'false') return false
  }
  return !!PLAN_DEFAULTS[plan.name]?.[key]
}

function limitText(value, singular, plural) {
  if (value === -1) return `Unlimited ${plural}`
  if (value == null) return ''
  return `${value} ${value === 1 ? singular : plural}`
}

export default function Plans() {
  const { activeOrg } = useOrg()
  const { plan: currentPlan, features } = usePlan()

  const [plans, setPlans]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    async function load() {
      const { data, error: err } = await supabase
        .from('plans')
        .select('id, name, display_name, price_monthly, max_employees, max_invoices, max_orgs, features')
        .in('name', STANDARD)
      if (err) setError(err.message)
      else setPlans((data || []).sort((a, b) => STANDARD.indexOf(a.name) - STANDARD.indexOf(b.name)))
      setLoading(false)
    }
    load()
  }, [])

  const currentName = currentPlan?.name || 'free'
  const isCustom    = currentName.startsWith('custom-')
  const currentIdx  = STANDARD.indexOf(currentName)
  const trialEnds   = features?.trial_ends_at ? new Date(features.trial_ends_at) : null
  const onTrial     = trialEnds && trialEnds > new Date() && currentName !== 'free'

  function mailtoFor(plan) {
    const label   = plan.display_name || plan.name
    const subject = `Upgrade to ${label}`
    const body =
      `Hi,\n\nI'd like to upgrade to the ${label} plan.\n\n` +
      `Organization: ${activeOrg?.name || ''}\n` +
      `Current plan: ${currentPlan?.display_name || currentName}\n`
    return `mailto:info@klair.ca?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <>
      <style>{css}</style>
      <div className="plans-root">
        <Link to="/settings" className="plans-back">← Back to Settings</Link>
        <h1 className="plans-title">Plans</h1>
        <p className="plans-sub">
          Compare plans for {activeOrg?.name || 'your organization'}. Upgrades are activated on your account once confirmed.
        </p>

        {onTrial && (
          <div className="plans-banner">
            Your Pro trial ends on {trialEnds.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}.
            Request an upgrade below to keep Pro after that.
          </div>
        )}
        {isCustom && (
          <div className="plans-banner">
            You're on a custom plan. <a href="mailto:info@klair.ca?subject=Question%20about%20my%20plan" style={{ color: '#0d7377', fontWeight: 600 }}>Contact us</a> to change it.
          </div>
        )}

        {loading ? (
          <p style={{ color: '#94a3b8', fontSize: 13 }}>Loading plans…</p>
        ) : error ? (
          <p style={{ color: '#b91c1c', fontSize: 13 }}>Couldn't load plans: {error}</p>
        ) : (
          <div className="plans-grid">
            {plans.map((p, idx) => {
              const isCurrent = !isCustom && p.name === currentName
              const isHigher  = isCustom ? true : idx > currentIdx
              const label     = p.display_name || p.name.charAt(0).toUpperCase() + p.name.slice(1)
              return (
                <div key={p.id} className={`plans-card${isCurrent ? ' plans-card--current' : ''}`}>
                  <div className="plans-card-name">{label}</div>
                  <div className="plans-card-price">
                    {p.price_monthly === 0 ? 'Free' : `$${p.price_monthly}`}
                    {p.price_monthly > 0 && <span> /mo</span>}
                  </div>

                  <div className="plans-limits">
                    <div>{limitText(p.max_invoices, 'invoice', 'invoices')}{p.name === 'free' ? ' / month' : ''}</div>
                    <div>{p.max_employees === 0 ? 'No employees (no payroll)' : limitText(p.max_employees, 'employee', 'employees')}</div>
                    <div>{limitText(p.max_orgs, 'organization', 'organizations')}</div>
                  </div>

                  <ul className="plans-features">
                    {FEATURE_ROWS.map(f => {
                      const on = featureOn(p, f.key)
                      return (
                        <li key={f.key} className={`plans-feature${on ? '' : ' plans-feature--off'}`}>
                          <span className="plans-feature-mark">{on ? '✓' : '–'}</span>
                          {f.label}
                        </li>
                      )
                    })}
                  </ul>

                  {isCurrent ? (
                    <span className="plans-btn plans-btn--current">Current plan</span>
                  ) : isHigher ? (
                    <a href={mailtoFor(p)} className="plans-btn plans-btn--primary">
                      {isCustom ? 'Contact us' : 'Request upgrade'}
                    </a>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}

        <p className="plans-note">
          Prices are per organization, per month, before GST. Questions? Email info@klair.ca.
        </p>
      </div>
    </>
  )
}
