import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../app/supabaseClient'
import { useOrg } from '../context/OrgContext'

const CATEGORIES = [
  'Advertising',
  'Meals & Entertainment',
  'Office Supplies',
  'Fuel & Vehicle',
  'Travel',
  'Software & Subscriptions',
  'Telephone & Internet',
  'Professional Fees',
  'Rent & Utilities',
  'Repairs & Maintenance',
  'Equipment',
  'Other',
]
const PAYMENT_METHODS = ['Cash', 'Cheque', 'EFT', 'Credit Card', 'Debit']

const today = () => new Date().toISOString().slice(0, 10)
const money = (n) =>
  Number(n || 0).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' })

const emptyForm = () => ({
  receipt_date: today(),
  vendor_name: '',
  category: CATEGORIES[0],
  description: '',
  total: '',
  tax: '',
  payment_method: 'Credit Card',
  notes: '',
})

export default function Receipts() {
  const { activeOrg, isSuspended } = useOrg()
  const orgId = activeOrg?.orgId

  const [rows, setRows] = useState([])
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyForm())
  const [editingId, setEditingId] = useState(null)
  const [file, setFile] = useState(null)
  const [month, setMonth] = useState(today().slice(0, 7)) // YYYY-MM, '' = all
  const [showForm, setShowForm] = useState(false)

  const load = async () => {
    if (!orgId) return
    setLoading(true)
    const { data, error: err } = await supabase
      .from('receipts')
      .select('*')
      .eq('org_id', orgId)
      .order('receipt_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (err) setError(err.message)
    else setRows(data || [])
    setLoading(false)
  }

  const loadVendors = async () => {
    if (!orgId) return
    const { data } = await supabase
      .from('vendors')
      .select('name')
      .eq('org_id', orgId)
      .order('name')
    setVendors((data || []).map((v) => v.name).filter(Boolean))
  }

  useEffect(() => {
    load()
    loadVendors()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId])

  const visible = useMemo(
    () => (month ? rows.filter((r) => r.receipt_date?.startsWith(month)) : rows),
    [rows, month]
  )

  const totals = useMemo(
    () => ({
      total: visible.reduce((s, r) => s + Number(r.total || 0), 0),
      tax: visible.reduce((s, r) => s + Number(r.tax || 0), 0),
    }),
    [visible]
  )

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const reset = () => {
    setForm(emptyForm())
    setEditingId(null)
    setFile(null)
    setError('')
  }

  const startEdit = (r) => {
    setEditingId(r.id)
    setForm({
      receipt_date: r.receipt_date,
      vendor_name: r.vendor_name || '',
      category: r.category || CATEGORIES[0],
      description: r.description || '',
      total: r.total ?? '',
      tax: r.tax ?? '',
      payment_method: r.payment_method || 'Credit Card',
      notes: r.notes || '',
    })
    setFile(null)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const save = async (e) => {
    e.preventDefault()
    if (isSuspended) return
    setError('')
    if (!form.total || Number(form.total) <= 0) {
      setError('Enter the receipt total.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        org_id: orgId,
        receipt_date: form.receipt_date,
        vendor_name: form.vendor_name.trim() || null,
        category: form.category,
        description: form.description.trim() || null,
        total: Number(form.total),
        tax: Number(form.tax || 0),
        payment_method: form.payment_method,
        notes: form.notes.trim() || null,
        updated_at: new Date().toISOString(),
      }

      if (file) {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
        const path = `${orgId}/${crypto.randomUUID()}.${ext}`
        const { error: upErr } = await supabase.storage
          .from('receipts')
          .upload(path, file, { contentType: file.type })
        if (upErr) throw upErr
        payload.image_path = path
      }

      const q = editingId
        ? supabase.from('receipts').update(payload).eq('id', editingId).eq('org_id', orgId)
        : supabase.from('receipts').insert(payload)
      const { error: err } = await q
      if (err) throw err

      reset()
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err.message || 'Could not save receipt.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (r) => {
    if (isSuspended) return
    if (!window.confirm('Delete this receipt?')) return
    const { error: err } = await supabase
      .from('receipts')
      .delete()
      .eq('id', r.id)
      .eq('org_id', orgId)
    if (err) {
      setError(err.message)
      return
    }
    if (r.image_path) await supabase.storage.from('receipts').remove([r.image_path])
    setRows((prev) => prev.filter((x) => x.id !== r.id))
  }

  const viewImage = async (r) => {
    const { data, error: err } = await supabase.storage
      .from('receipts')
      .createSignedUrl(r.image_path, 60)
    if (err) setError(err.message)
    else window.open(data.signedUrl, '_blank')
  }

  const exportCsv = () => {
    const head = ['Date', 'Vendor', 'Category', 'Description', 'Payment', 'GST', 'Total']
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = visible.map((r) =>
      [r.receipt_date, r.vendor_name, r.category, r.description, r.payment_method, r.tax, r.total]
        .map(esc)
        .join(',')
    )
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `receipts-${month || 'all'}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const inputCls =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-base focus:border-blue-500 focus:outline-none'

  return (
    <div className="mx-auto max-w-4xl p-4 pb-24">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Receipts</h1>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            disabled={!visible.length}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
          >
            Export CSV
          </button>
          <button
            onClick={() => {
              if (showForm) reset()
              setShowForm((s) => !s)
            }}
            disabled={isSuspended}
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            {showForm ? 'Close' : '+ Add receipt'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {showForm && (
        <form onSubmit={save} className="mb-6 space-y-3 rounded-xl border border-gray-200 p-4">
          <h2 className="font-medium">{editingId ? 'Edit receipt' : 'New receipt'}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              Date
              <input type="date" value={form.receipt_date} onChange={set('receipt_date')} className={inputCls} required />
            </label>
            <label className="block text-sm">
              Vendor
              <input list="receipt-vendors" value={form.vendor_name} onChange={set('vendor_name')} className={inputCls} placeholder="Store / supplier" />
              <datalist id="receipt-vendors">
                {vendors.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            </label>
            <label className="block text-sm">
              Category
              <select value={form.category} onChange={set('category')} className={inputCls}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Payment method
              <select value={form.payment_method} onChange={set('payment_method')} className={inputCls}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Total (incl. GST)
              <input type="number" inputMode="decimal" step="0.01" min="0" value={form.total} onChange={set('total')} className={inputCls} required />
            </label>
            <label className="block text-sm">
              GST included
              <input type="number" inputMode="decimal" step="0.01" min="0" value={form.tax} onChange={set('tax')} className={inputCls} />
            </label>
          </div>
          <label className="block text-sm">
            Description
            <input value={form.description} onChange={set('description')} className={inputCls} placeholder="What was it for?" />
          </label>
          <label className="block text-sm">
            Notes
            <textarea value={form.notes} onChange={set('notes')} rows={2} className={inputCls} />
          </label>
          <label className="block text-sm">
            Photo of receipt {editingId && '(choose a file to replace)'}
            <input
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm"
            />
          </label>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving || isSuspended} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50">
              {saving ? 'Saving…' : editingId ? 'Update receipt' : 'Save receipt'}
            </button>
            <button type="button" onClick={() => { reset(); setShowForm(false) }} className="rounded-lg border border-gray-300 px-4 py-2">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <label className="text-sm">
          Month
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="ml-2 rounded-lg border border-gray-300 px-2 py-1" />
        </label>
        {month && (
          <button onClick={() => setMonth('')} className="text-sm text-blue-600 underline">
            Show all
          </button>
        )}
        <div className="text-right text-sm">
          <div>
            Total: <span className="font-semibold">{money(totals.total)}</span>
          </div>
          <div className="text-gray-500">GST: {money(totals.tax)}</div>
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-gray-500">No receipts for this period.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
          {visible.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 p-3">
              <div className="min-w-0">
                <div className="font-medium">{r.vendor_name || '(no vendor)'}</div>
                <div className="text-sm text-gray-500">
                  {r.receipt_date} · {r.category}
                  {r.payment_method ? ` · ${r.payment_method}` : ''}
                </div>
                {r.description && <div className="truncate text-sm">{r.description}</div>}
                <div className="mt-1 flex gap-3 text-sm">
                  {r.image_path && (
                    <button onClick={() => viewImage(r)} className="text-blue-600 underline">
                      View photo
                    </button>
                  )}
                  <button onClick={() => startEdit(r)} disabled={isSuspended} className="text-blue-600 underline disabled:opacity-40">
                    Edit
                  </button>
                  <button onClick={() => remove(r)} disabled={isSuspended} className="text-red-600 underline disabled:opacity-40">
                    Delete
                  </button>
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{money(r.total)}</div>
                {Number(r.tax) > 0 && <div className="text-xs text-gray-500">GST {money(r.tax)}</div>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
