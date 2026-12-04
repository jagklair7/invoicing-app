// src/components/Layout.jsx
import { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../app/supabaseClient'
import { useOrg } from '../context/OrgContext'
import { usePlan } from '../context/PlanContext'
import { useFeatureFlags } from '../hooks/useFeatureFlags'

// ── SVG icons ────────────────────────────────────────────────────────────────
const ProdIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
    <line x1="7" y1="7" x2="7.01" y2="7"/>
  </svg>
)
function DashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity=".85"/>
      <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity=".4"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity=".4"/>
      <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity=".85"/>
    </svg>
  )
}
function CustIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="5" r="3" fill="currentColor" opacity=".85"/>
      <path d="M2 13c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".85"/>
    </svg>
  )
}
function InvIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M5 5h6M5 8h6M5 11h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
// New — for Recurring Invoices. Matches the other 16x16 document-style icons
// (EstIcon, QuoteIcon) but with a repeat/cycle arrow to signal recurrence,
// rather than introducing an unrelated icon shape.
function RecurringIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M5 5h6M5 8h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
      <path d="M5.5 11.5a2 2 0 0 1 2-2h1.3M10.8 9.5l-1.2-1.2M10.8 9.5l-1.2 1.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity=".8"/>
    </svg>
  )
}

function TimeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M8 4.5V8l2.4 1.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity=".7"/>
    </svg>
  )
}
// New — for Receipts. A till-receipt with a zig-zag bottom edge, same 16x16
// stroke style as the other document icons.
function ReceiptIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 1.5h10v13l-1.67-1.2L9.67 14.5 8 13.3l-1.67 1.2L4.67 13.3 3 14.5v-13z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" opacity=".85"/>
      <path d="M5.5 5h5M5.5 8h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}

function EmpIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="4" r="2.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M4.5 12c0-1.933 1.567-3.5 3.5-3.5s3.5 1.567 3.5 3.5" stroke="currentColor" strokeWidth="1.5" opacity=".6"/>
      <path d="M2 14c0-2.5 2-4.5 6-4.5s6 2 6 4.5" stroke="currentColor" strokeWidth="1.5" opacity=".4"/>
    </svg>
  )
}
function PayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="4" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M4 6h8M4 10h8" stroke="currentColor" strokeWidth="1.2" opacity=".6"/>
      <path d="M8 3v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".85"/>
      <path d="M8 11v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".85"/>
    </svg>
  )
}
function OrgIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="5" y="1" width="6" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <rect x="1" y="10" width="5" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <rect x="10" y="10" width="5" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M8 6v2.5M8 8.5H3.5V10M8 8.5H12.5V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
function SetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M10 11l3-3-3-3M13 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity=".85"/>
    </svg>
  )
}
function BuildingIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="4" width="14" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5 15V9h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M4 1h8l1 3H3L4 1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  )
}
function AdminIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
function StatsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="10" width="3" height="4" rx="1" fill="currentColor" opacity=".85"/>
      <rect x="6.5" y="6" width="3" height="8" rx="1" fill="currentColor" opacity=".65"/>
      <rect x="11" y="2" width="3" height="12" rx="1" fill="currentColor" opacity=".4"/>
    </svg>
  )
}
// New — for the Pro Trials admin link (a small stopwatch, same 16x16 stroke
// style as the other admin icons).
function TrialIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M8 6.5V9l1.8 1.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity=".7"/>
      <path d="M6 1.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
function VendorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M2 6l1-4h10l1 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" opacity=".85"/>
      <path d="M2 6h12v7a1 1 0 01-1 1H3a1 1 0 01-1-1V6z" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M6 9h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
function POIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M5 5h6M5 8h6M5 11h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
    </svg>
  )
}
function QuoteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M5 5h6M5 8h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
      <circle cx="10.5" cy="10.5" r="2.5" stroke="currentColor" strokeWidth="1.2" opacity=".8"/>
      <path d="M12.3 12.3l1.2 1.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".8"/>
    </svg>
  )
}
function EstIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="1" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity=".85"/>
      <path d="M5 5h6M5 8h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".6"/>
      <path d="M5 11h2M9 10l2 2-2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity=".8"/>
    </svg>
  )
}
function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}
function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}
function MoreIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="4" cy="10" r="1.6" fill="currentColor"/>
      <circle cx="10" cy="10" r="1.6" fill="currentColor"/>
      <circle cx="16" cy="10" r="1.6" fill="currentColor"/>
    </svg>
  )
}

// ── NavItem (desktop sidebar + drawer) ─────────────────────────────────────
// `badge` is optional: a number > 0 renders a small count pill on the right
// (used for pending Pro trial requests).
// `locked` is optional: true renders a small "PRO" pill on the right for
// features the active org's plan doesn't include (Time, Receipts). The link
// still works — the route itself shows the upgrade screen.
function NavItem({ to, label, icon, end, onClick, badge, locked }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) => [
        'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
        isActive
          ? 'bg-teal-50 text-teal-700'
          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50',
      ].join(' ')}
    >
      {({ isActive }) => (
        <>
          <span className={isActive ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-600'}>
            {icon}
          </span>
          {label}
          {locked && (
            <span style={{
              marginLeft: 'auto', padding: '2px 6px', borderRadius: 9999,
              background: '#fef3c7', color: '#b45309',
              fontSize: 9, fontWeight: 700, letterSpacing: '0.08em',
            }}>
              PRO
            </span>
          )}
          {badge > 0 && (
            <span style={{
              marginLeft: 'auto', minWidth: 18, height: 18, padding: '0 6px',
              borderRadius: 9999, background: '#0d7377', color: 'white',
              fontSize: 10, fontWeight: 700,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

// ── Bottom tab item (mobile) ────────────────────────────────────────────────
function TabItem({ to, label, icon, end, onClick }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) => [
        'flex flex-1 flex-col items-center justify-center gap-1 py-2 min-w-0',
        isActive ? 'text-teal-700' : 'text-slate-400',
      ].join(' ')}
    >
      {icon}
      <span className="text-[11px] font-medium leading-none truncate max-w-full">{label}</span>
    </NavLink>
  )
}

function MoreTabButton({ active, onClick, label = 'More' }) {
  return (
    <button
      onClick={onClick}
      className={[
        'flex flex-1 flex-col items-center justify-center gap-1 py-2 min-w-0 bg-transparent border-none',
        active ? 'text-teal-700' : 'text-slate-400',
      ].join(' ')}
    >
      <MoreIcon />
      <span className="text-[11px] font-medium leading-none">{label}</span>
    </button>
  )
}

// ── Page title lookup for the mobile top bar ───────────────────────────────
function pageTitleFor(pathname) {
  const map = [
    ['/customers', 'Customers'],
    ['/products', 'Products'],
    ['/employees', 'Employees'],
    ['/payroll', 'Payroll'],
    ['/recurring-invoices', 'Recurring Invoices'],
    ['/time', 'Time'],
    ['/receipts', 'Receipts'],
    ['/invoices', 'Invoices'],
    ['/estimates', 'Estimates'],
    ['/quotes', 'Quotes'],
    ['/vendors', 'Vendors'],
    ['/purchase-orders', 'Purchase Orders'],
    ['/settings', 'Settings'],
    ['/plans', 'Plans'],
    ['/admin/analytics', 'Analytics'],
    ['/admin/trials', 'Pro Trials'],
    ['/admin', 'Admin Panel'],
    ['/organizations', 'Organizations'],
  ]
  for (const [prefix, title] of map) {
    if (pathname.startsWith(prefix)) return title
  }
  return 'Dashboard'
}

// ── Main Layout ───────────────────────────────────────────────────────────────
export default function Layout({ children, session }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { orgs, activeOrg, switchOrg, isSuperAdmin, loading: orgLoading } = useOrg()
  const { flags, loading: flagsLoading } = useFeatureFlags()
  // Plan gating for Time and Receipts (Pro and above). While the plan is
  // still loading we don't show the PRO pill, so it doesn't flash on Pro orgs.
  const { can, loading: planLoading } = usePlan()
  const timeLocked     = !planLoading && !can('time')
  const receiptsLocked = !planLoading && !can('receipts')

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(224)
  const [isResizingSidebar, setIsResizingSidebar] = useState(false)

  // Height of the bottom "Admin" block (Admin Panel/Analytics/Pro Trials/
  // Organizations/Settings/Logout). Same drag-to-resize idea as sidebarWidth
  // above, just vertical: dragging the handle moves the boundary between the
  // main nav list and this block up or down. bottomAnchorRef is a zero-height
  // div pinned to the very bottom of the sidebar's flex column, so its
  // position stays put regardless of adminHeight — that's what "up" and
  // "down" are measured against. Default raised from 200 to 244 to fit the
  // added Pro Trials link.
  const [adminHeight, setAdminHeight] = useState(244)
  const [isResizingAdmin, setIsResizingAdmin] = useState(false)
  const bottomAnchorRef = useRef(null)

  // Pending Pro trial requests — badge on the Admin > Pro Trials link
  // (super admins only; the "Super admins can manage trial requests" RLS
  // policy is what permits this count).
  const [pendingTrials, setPendingTrials] = useState(0)

  function resizeSidebar(event) {
    setSidebarWidth(Math.min(360, Math.max(180, event.clientX)))
  }

  function stopResizingSidebar() {
    setIsResizingSidebar(false)
  }

  function resizeAdminSection(event) {
    const anchorY = bottomAnchorRef.current
      ? bottomAnchorRef.current.getBoundingClientRect().top
      : window.innerHeight
    const newHeight = anchorY - event.clientY
    setAdminHeight(Math.min(420, Math.max(120, newHeight)))
  }

  function stopResizingAdmin() {
    setIsResizingAdmin(false)
  }

  // Close the drawer automatically whenever the route changes.
  useEffect(() => { setDrawerOpen(false) }, [location.pathname])

  // Refresh the pending-trials count on every navigation, so it updates
  // right after approving or denying a request on /admin/trials.
  useEffect(() => {
    if (!isSuperAdmin) { setPendingTrials(0); return }
    let cancelled = false
    supabase
      .from('trial_requests')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending')
      .then(({ count }) => { if (!cancelled) setPendingTrials(count || 0) })
    return () => { cancelled = true }
  }, [isSuperAdmin, location.pathname])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  // If the user is signed out, let the route-level redirects own the UI.
  if (!session) {
    return <>{children}</>
  }

  // ── Loading ───────────────────────────────────────────────────────────────
  if (orgLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc' }}>
        <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#0d7377', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  // ── Bypass routes (no sidebar needed) ────────────────────────────────────
  const bypassRoutes = ['/create-org', '/onboarding', '/auth/callback', '/login', '/signup', '/reset-password']
  if (bypassRoutes.includes(location.pathname)) {
    return <>{children}</>
  }

  // ── No org yet ────────────────────────────────────────────────────────────
  if (!orgs || orgs.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: 20, background: '#f8fafc' }}>
        <div style={{
          maxWidth: 480, width: '100%', background: 'white',
          borderRadius: 16, border: '1px solid #e2e8f0',
          boxShadow: '0 10px 30px rgba(15,23,42,.08)',
          padding: 40, textAlign: 'center'
        }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#0d7377', marginBottom: 8, fontFamily: 'Georgia, serif', letterSpacing: '-0.02em' }}>Klair</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#1e293b', marginBottom: 12 }}>Welcome</div>
          <p style={{ color: '#475569', lineHeight: 1.6, marginBottom: 28, fontSize: 14 }}>
            Get started by creating your first organization to manage invoices, customers, and revenue.
          </p>
          <button
            onClick={() => navigate('/onboarding')}
            style={{ display: 'inline-block', padding: '11px 24px', background: '#0d7377', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', marginBottom: 16 }}
          >
            Create Organization
          </button>
          <button
            onClick={async () => { await supabase.auth.signOut(); navigate('/login') }}
            style={{ display: 'block', width: '100%', padding: '10px 18px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: 'inherit' }}
          >
            Logout
          </button>
        </div>
      </div>
    )
  }

  // Shared block of "everything else" nav items shown inside the mobile drawer
  // (desktop keeps these directly in the sidebar, unchanged).
  // Recurring Invoices added here first, mirroring its position directly
  // after Invoices in the desktop sidebar below. Gated on flags.invoices
  // (not a separate flag) since it's a sub-feature of invoicing — flag me
  // if you'd rather it have its own toggle.
  // Time and Receipts are Pro-only: they show a PRO pill when the plan
  // doesn't include them, and the routes show an upgrade screen.
  const drawerExtraNav = (
    <>
      {flags.invoices !== false && (
        <NavItem to="/recurring-invoices" label="Recurring Invoices" icon={<RecurringIcon />} onClick={() => setDrawerOpen(false)} />
      )}
      {flags.time !== false && (
        <NavItem to="/time" label="Time" icon={<TimeIcon />} locked={timeLocked} onClick={() => setDrawerOpen(false)} />
      )}
      {flags.receipts !== false && (
        <NavItem to="/receipts" label="Receipts" icon={<ReceiptIcon />} locked={receiptsLocked} onClick={() => setDrawerOpen(false)} />
      )}
      {flags.products !== false && (
        <NavItem to="/products" label="Products" icon={<ProdIcon />} onClick={() => setDrawerOpen(false)} />
      )}
      <NavItem to="/employees" label="Employees" icon={<EmpIcon />} onClick={() => setDrawerOpen(false)} />
      <NavItem to="/payroll" label="Payroll" icon={<PayIcon />} onClick={() => setDrawerOpen(false)} />
      <NavItem to="/estimates" label="Estimates" icon={<EstIcon />} onClick={() => setDrawerOpen(false)} />
      <NavItem to="/quotes" label="Quotes" icon={<QuoteIcon />} onClick={() => setDrawerOpen(false)} />
      <NavItem to="/vendors" label="Vendors" icon={<VendorIcon />} onClick={() => setDrawerOpen(false)} />
      <NavItem to="/purchase-orders" label="Purchase Orders" icon={<POIcon />} onClick={() => setDrawerOpen(false)} />
    </>
  )

  const drawerAdminNav = (
    <>
      {isSuperAdmin && <NavItem to="/admin" label="Admin Panel" icon={<AdminIcon />} end onClick={() => setDrawerOpen(false)} />}
      {isSuperAdmin && <NavItem to="/admin/analytics" label="Analytics" icon={<StatsIcon />} onClick={() => setDrawerOpen(false)} />}
      {isSuperAdmin && <NavItem to="/admin/trials" label="Pro Trials" icon={<TrialIcon />} badge={pendingTrials} onClick={() => setDrawerOpen(false)} />}
      {isSuperAdmin && <NavItem to="/organizations" label="Organizations" icon={<OrgIcon />} onClick={() => setDrawerOpen(false)} />}
      {flags.settings !== false && (
        <NavItem to="/settings" label="Settings" icon={<SetIcon />} onClick={() => setDrawerOpen(false)} />
      )}
    </>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* ── Desktop sidebar (unchanged, hidden below md) ── */}
      <aside
        className="hidden md:flex"
        style={{
          width: sidebarWidth, background: 'white',
          borderRight: '1px solid #e2e8f0',
          flexDirection: 'column', position: 'fixed',
          top: 0, left: 0, bottom: 0, zIndex: 40,
          overflowY: 'auto',
        }}
      >
        {/* Brand */}
        <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, #0d7377 0%, #14a0a5 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: 800, fontSize: 15,
              boxShadow: '0 2px 8px rgba(13,115,119,0.3)',
              fontFamily: 'Georgia, serif', letterSpacing: '-0.02em',
            }}>K</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a', lineHeight: 1.2 }}>Klair</div>
              <div style={{ fontSize: 10.5, color: '#94a3b8', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Invoicing</div>
            </div>
          </div>
        </div>

        {/* Org switcher */}
        {orgs.length > 0 && (
          <div style={{ padding: '12px 12px 8px', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6, paddingLeft: 4 }}>
              Organization
            </div>
            <div style={{ position: 'relative' }}>
              <select
                value={activeOrg?.orgId || ''}
                onChange={e => {
                  const selected = orgs.find(o => o.orgId === e.target.value)
                  if (selected) switchOrg(selected)
                }}
                style={{
                  width: '100%', padding: '7px 28px 7px 10px',
                  fontSize: 12.5, fontWeight: 500, color: '#1e293b',
                  background: '#f8fafc', border: '1.5px solid #e2e8f0',
                  borderRadius: 8, outline: 'none', cursor: 'pointer',
                  appearance: 'none', fontFamily: 'inherit',
                }}
              >
                {orgs.map(o => (
                  <option key={o.orgId} value={o.orgId}>{o.name}</option>
                ))}
              </select>
              <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8', fontSize: 10 }}>▼</span>
            </div>
            <button
              onClick={() => navigate('/create-org')}
              style={{ marginTop: 6, fontSize: 11, color: '#0d7377', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, padding: '2px 4px' }}
            >
              + New Organization
            </button>
          </div>
        )}

        {/* Main nav — filtered by feature flags */}
        <nav style={{ flex: '1 1 auto', minHeight: 0, padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
          <NavItem to="/" label="Dashboard" icon={<DashIcon />} end />
          {flags.customers !== false && (
            <NavItem to="/customers" label="Customers" icon={<CustIcon />} />
          )}
          {flags.products !== false && (
            <NavItem to="/products" label="Products" icon={<ProdIcon />} />
          )}
          <NavItem to="/employees" label="Employees" icon={<EmpIcon />} />
          <NavItem to="/payroll" label="Payroll" icon={<PayIcon />} />
          {flags.invoices !== false && (
            <NavItem to="/invoices" label="Invoices" icon={<InvIcon />} />
          )}
          {flags.invoices !== false && (
            <NavItem to="/recurring-invoices" label="Recurring Invoices" icon={<RecurringIcon />} />
          )}
          {flags.time !== false && (
            <NavItem to="/time" label="Time" icon={<TimeIcon />} locked={timeLocked} onClick={() => setDrawerOpen(false)} />
          )}
          {flags.receipts !== false && (
            <NavItem to="/receipts" label="Receipts" icon={<ReceiptIcon />} locked={receiptsLocked} />
          )}
          <NavItem to="/estimates" label="Estimates" icon={<EstIcon />} />
          <NavItem to="/quotes" label="Quotes" icon={<QuoteIcon />} />
          <NavItem to="/vendors" label="Vendors" icon={<VendorIcon />} />
          <NavItem to="/purchase-orders" label="Purchase Orders" icon={<POIcon />} />
        </nav>

        {/* Drag handle — resizes the Admin block below by moving this
            boundary up or down, same idea as the sidebar-width handle. */}
        <div
          role="separator"
          aria-label="Resize admin section"
          aria-orientation="horizontal"
          title="Drag to resize the Admin section"
          onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId)
            setIsResizingAdmin(true)
          }}
          onPointerMove={event => {
            if (isResizingAdmin) resizeAdminSection(event)
          }}
          onPointerUp={stopResizingAdmin}
          onPointerCancel={stopResizingAdmin}
          style={{
            height: 6, margin: '0 10px', cursor: 'row-resize',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            touchAction: 'none', flexShrink: 0,
          }}
        >
          <div style={{ width: 32, height: 3, borderRadius: 2, background: '#e2e8f0' }} />
        </div>

        {/* Bottom nav (Admin) — height set by adminHeight/the handle above */}
        <div style={{
          height: adminHeight, overflowY: 'auto', flexShrink: 0,
          padding: '0 10px 10px', borderTop: '1px solid #f1f5f9', paddingTop: 10,
          display: 'flex', flexDirection: 'column', gap: 2,
        }}>
          <div style={{ padding: '0 6px 6px', fontSize: 10, fontWeight: 600, color: '#cbd5e1', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Admin
          </div>
          {isSuperAdmin && <NavItem to="/admin" label="Admin Panel" icon={<AdminIcon />} end />}
          {isSuperAdmin && <NavItem to="/admin/analytics" label="Analytics" icon={<StatsIcon />} />}
          {isSuperAdmin && <NavItem to="/admin/trials" label="Pro Trials" icon={<TrialIcon />} badge={pendingTrials} />}
          {isSuperAdmin && <NavItem to="/organizations" label="Organizations" icon={<OrgIcon />} />}
          {flags.settings !== false && (
            <NavItem to="/settings" label="Settings" icon={<SetIcon />} />
          )}
          
          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8,
              fontSize: 14, fontWeight: 500,
              color: '#94a3b8', background: 'none', border: 'none',
              cursor: 'pointer', width: '100%', textAlign: 'left',
              transition: 'all 0.15s', fontFamily: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = '#fff5f5' }}
            onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'none' }}
          >
            <LogoutIcon />
            Logout
          </button>
        </div>

        {/* Active org indicator */}
        {activeOrg && (
          <div style={{
            margin: '0 10px 12px', padding: '8px 10px',
            background: 'linear-gradient(135deg, #e8f5f5 0%, #f0fdfe 100%)',
            borderRadius: 8, border: '1px solid #b2e0e2',
            display: 'flex', alignItems: 'center', gap: 7,
          }}>
            <span style={{ color: '#0d7377' }}><BuildingIcon /></span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: '#0d7377', lineHeight: 1.2, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeOrg.name}</span>
                {activeOrg.role && (
                  <span style={{
                    fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
                    padding: '2px 6px', borderRadius: 9999,
                    background: activeOrg.role === 'owner' ? '#fef3c7' : activeOrg.role === 'admin' ? '#e0e7ff' : '#d9f7ef',
                    color: activeOrg.role === 'owner' ? '#b45309' : activeOrg.role === 'admin' ? '#1e40af' : '#0f766e',
                    whiteSpace: 'nowrap',
                  }}>
                    {activeOrg.role.replace('_', ' ')}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 10, color: '#5eadb0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active org</div>
            </div>
          </div>
        )}

        {/* Zero-height anchor pinned to the sidebar's bottom edge — see
            resizeAdminSection's comment above for why this is the
            measurement reference for "up" and "down". */}
        <div ref={bottomAnchorRef} style={{ height: 0 }} />

        <div
          role="separator"
          aria-label="Resize sidebar"
          aria-orientation="vertical"
          title="Drag to resize sidebar"
          onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId)
            setIsResizingSidebar(true)
          }}
          onPointerMove={event => {
            if (isResizingSidebar) resizeSidebar(event)
          }}
          onPointerUp={stopResizingSidebar}
          onPointerCancel={stopResizingSidebar}
          style={{
            position: 'absolute', top: 0, right: -4, bottom: 0, width: 8,
            cursor: 'col-resize', zIndex: 1, touchAction: 'none',
          }}
        />
      </aside>

      {/* ── Mobile top app bar (hidden md+) ── */}
      <header
        className="md:hidden flex items-center justify-between"
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
          height: 56, background: 'white', borderBottom: '1px solid #e2e8f0',
          padding: '0 12px',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        <button
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          style={{ background: 'none', border: 'none', color: '#475569', padding: 8, display: 'flex', cursor: 'pointer' }}
        >
          <MenuIcon />
        </button>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
          {pageTitleFor(location.pathname)}
        </div>
        <div style={{
          width: 28, height: 28, borderRadius: 7,
          background: 'linear-gradient(135deg, #0d7377 0%, #14a0a5 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontWeight: 800, fontSize: 13,
          fontFamily: 'Georgia, serif',
        }}>K</div>
      </header>

      {/* ── Mobile drawer (slide-in, hidden md+) ── */}
      {drawerOpen && (
        <div className="md:hidden" style={{ position: 'fixed', inset: 0, zIndex: 60 }}>
          <div
            onClick={() => setDrawerOpen(false)}
            style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.45)' }}
          />
          <div style={{
            position: 'absolute', top: 0, left: 0, bottom: 0, width: '82%', maxWidth: 300,
            background: 'white', boxShadow: '8px 0 24px rgba(0,0,0,0.12)',
            display: 'flex', flexDirection: 'column', overflowY: 'auto',
            paddingTop: 'env(safe-area-inset-top)',
          }}>
            <div style={{ padding: '16px 16px 14px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 8,
                  background: 'linear-gradient(135deg, #0d7377 0%, #14a0a5 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 800, fontSize: 14,
                  fontFamily: 'Georgia, serif',
                }}>K</div>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>Klair</div>
              </div>
              <button onClick={() => setDrawerOpen(false)} aria-label="Close menu"
                style={{ background: 'none', border: 'none', color: '#94a3b8', padding: 6, display: 'flex', cursor: 'pointer' }}>
                <CloseIcon />
              </button>
            </div>

            {/* Org switcher */}
            {orgs.length > 0 && (
              <div style={{ padding: '12px 12px 8px', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6, paddingLeft: 4 }}>
                  Organization
                </div>
                <div style={{ position: 'relative' }}>
                  <select
                    value={activeOrg?.orgId || ''}
                    onChange={e => {
                      const selected = orgs.find(o => o.orgId === e.target.value)
                      if (selected) switchOrg(selected)
                    }}
                    style={{
                      width: '100%', padding: '9px 28px 9px 10px',
                      fontSize: 13, fontWeight: 500, color: '#1e293b',
                      background: '#f8fafc', border: '1.5px solid #e2e8f0',
                      borderRadius: 8, outline: 'none', cursor: 'pointer',
                      appearance: 'none', fontFamily: 'inherit',
                    }}
                  >
                    {orgs.map(o => (
                      <option key={o.orgId} value={o.orgId}>{o.name}</option>
                    ))}
                  </select>
                  <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8', fontSize: 10 }}>▼</span>
                </div>
                <button
                  onClick={() => { setDrawerOpen(false); navigate('/create-org') }}
                  style={{ marginTop: 6, fontSize: 11, color: '#0d7377', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, padding: '2px 4px' }}
                >
                  + New Organization
                </button>
              </div>
            )}

            <nav style={{ padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <NavItem to="/" label="Dashboard" icon={<DashIcon />} end onClick={() => setDrawerOpen(false)} />
              {flags.customers !== false && (
                <NavItem to="/customers" label="Customers" icon={<CustIcon />} onClick={() => setDrawerOpen(false)} />
              )}
              {flags.invoices !== false && (
                <NavItem to="/invoices" label="Invoices" icon={<InvIcon />} onClick={() => setDrawerOpen(false)} />
              )}
           
              {drawerExtraNav}
            </nav>

            <div style={{ padding: '10px 10px 10px', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ padding: '0 6px 6px', fontSize: 10, fontWeight: 600, color: '#cbd5e1', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Admin
              </div>
              {drawerAdminNav}
              <button
                onClick={() => { setDrawerOpen(false); handleLogout() }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 8,
                  fontSize: 14, fontWeight: 500,
                  color: '#94a3b8', background: 'none', border: 'none',
                  cursor: 'pointer', width: '100%', textAlign: 'left',
                  fontFamily: 'inherit',
                }}
              >
                <LogoutIcon />
                Logout
              </button>
            </div>

            {activeOrg && (
              <div style={{
                margin: '10px 10px 16px', padding: '8px 10px',
                background: 'linear-gradient(135deg, #e8f5f5 0%, #f0fdfe 100%)',
                borderRadius: 8, border: '1px solid #b2e0e2',
                display: 'flex', alignItems: 'center', gap: 7,
              }}>
                <span style={{ color: '#0d7377' }}><BuildingIcon /></span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: '#0d7377', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeOrg.name}</span>
                    {activeOrg.role && (
                      <span style={{
                        fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
                        padding: '2px 6px', borderRadius: 9999,
                        background: activeOrg.role === 'owner' ? '#fef3c7' : activeOrg.role === 'admin' ? '#e0e7ff' : '#d9f7ef',
                        color: activeOrg.role === 'owner' ? '#b45309' : activeOrg.role === 'admin' ? '#1e40af' : '#0f766e',
                        whiteSpace: 'nowrap',
                      }}>
                        {activeOrg.role.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 10, color: '#5eadb0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active org</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Mobile bottom tab bar (hidden md+) ── */}
      {/* The Time tab only appears when the plan includes Time (Pro and
          above); on lower plans it's still reachable from the drawer, which
          shows the PRO pill. */}
      <nav
        className="md:hidden flex items-stretch"
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
          background: 'white', borderTop: '1px solid #e2e8f0',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <TabItem to="/" label="Dashboard" icon={<DashIcon />} end />
        {flags.customers !== false && (
          <TabItem to="/customers" label="Customers" icon={<CustIcon />} />
        )}
        {flags.invoices !== false && (
          <TabItem to="/invoices" label="Invoices" icon={<InvIcon />} />
        )}
        {flags.time !== false && !planLoading && can('time') && (
          <TabItem to="/time" label="Time" icon={<TimeIcon />} />
        )}
        <MoreTabButton active={drawerOpen} onClick={() => setDrawerOpen(true)} />
      </nav>

      {/* ── Main content ── */}
      <main
        className="md:ml-[var(--sidebar-width)]"
        style={{
          '--sidebar-width': `${sidebarWidth}px`,
          flex: 1,
          minHeight: '100vh',
          background: '#f8fafc',
        }}
      >
        {/* Mobile spacing: room for the fixed top bar + bottom tab bar */}
        <div className="p-4 pt-[68px] pb-[76px] md:p-6 md:pt-6 md:pb-6">
          {children}
        </div>
      </main>
    </div>
  )
}
