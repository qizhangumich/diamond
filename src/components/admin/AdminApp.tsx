'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { getSupabase } from '@/lib/supabase'
import { hasBackend } from '@/config/site'
import { parseInventorySheet, parsePriceListSheet, PRICE_LIST_COLUMNS, type Row } from '@/lib/excel-import'
import { diamondSlug } from '@/lib/diamond-utils'
import { formatAmount } from '@/lib/pricing'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Tab = 'inquiries' | 'orders' | 'inventory' | 'prices' | 'import'
const TABS: [Tab, string][] = [
  ['inquiries', 'Inquiries'],
  ['orders', 'Orders'],
  ['inventory', 'Inventory'],
  ['prices', 'Price list'],
  ['import', 'Excel import'],
]

export function AdminApp() {
  const sb = getSupabase()
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [tab, setTab] = useState<Tab>('inquiries')

  useEffect(() => {
    if (!sb) return
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [sb])

  useEffect(() => {
    if (!sb || !session) { setIsAdmin(null); return }
    sb.rpc('is_admin').then(({ data }) => setIsAdmin(Boolean(data)))
  }, [sb, session])

  if (!hasBackend || !sb) {
    return (
      <Shell>
        <Card>
          <h2 className="font-serif text-2xl">Backend not configured</h2>
          <p className="mt-2 text-sm text-stone">
            Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (GitHub repository
            secrets for the deployed site, or <code>.env.local</code> locally) and rebuild. See README → “Supabase setup”.
          </p>
        </Card>
      </Shell>
    )
  }
  if (!session) return <Shell><Login sb={sb} /></Shell>
  if (isAdmin === null) return <Shell><Card>Checking access…</Card></Shell>
  if (!isAdmin) {
    return (
      <Shell onSignOut={() => sb.auth.signOut()} email={session.user.email}>
        <Card>
          <h2 className="font-serif text-2xl">Not authorised</h2>
          <p className="mt-2 text-sm text-stone">This account is not listed in <code>admin_users</code>.</p>
        </Card>
      </Shell>
    )
  }
  return (
    <Shell onSignOut={() => sb.auth.signOut()} email={session.user.email}>
      <nav className="mb-6 flex flex-wrap gap-2">
        {TABS.map(([k, label]) => (
          <button key={k} className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {tab === 'inquiries' && <Inquiries sb={sb} />}
      {tab === 'orders' && <Orders sb={sb} />}
      {tab === 'inventory' && <Inventory sb={sb} />}
      {tab === 'prices' && <Prices sb={sb} />}
      {tab === 'import' && <Import sb={sb} />}
    </Shell>
  )
}

/* ------------------------------------------------------------------ */

function Shell({ children, onSignOut, email }: { children: React.ReactNode; onSignOut?: () => void; email?: string }) {
  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-line bg-white">
        <div className="container-lux flex h-16 items-center justify-between gap-4">
          <p className="font-serif text-xl tracking-[0.16em]">GULF <span className="text-champagne-dark">LAB</span> · ADMIN</p>
          {onSignOut && (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden text-stone sm:inline">{email}</span>
              <button className="btn btn-outline !min-h-9 !py-1.5" onClick={onSignOut}>Sign out</button>
            </div>
          )}
        </div>
      </header>
      <main className="container-lux py-8">{children}</main>
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-lg border border-line bg-white p-8">{children}</div>
}

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null
  return <p className={`mt-3 text-sm ${m.ok ? 'text-green-800' : 'text-red-700'}`} role="status">{m.text}</p>
}

function Login({ sb }: { sb: SupabaseClient }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <Card>
      <h1 className="font-serif text-3xl">Sign in</h1>
      <p className="mt-1 text-sm text-stone">Restricted area — authorised staff only.</p>
      <form
        className="mt-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          const { error } = await sb.auth.signInWithPassword({ email, password })
          setBusy(false)
          if (error) setMsg({ ok: false, text: error.message })
        }}
      >
        <label className="block"><span className="label">Email</span>
          <input className="field" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block"><span className="label">Password</span>
          <input className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <Msg m={msg} />
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Inquiries                                                          */
/* ------------------------------------------------------------------ */
const INQ_STATUS = ['new', 'contacted', 'quoted', 'won', 'lost', 'spam']

function Inquiries({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<any[]>([])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [filter, setFilter] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('admin_list_inquiries', { p_limit: 500 })
    if (error) setMsg({ ok: false, text: error.message })
    else setRows(data ?? [])
  }, [sb])
  useEffect(() => { load() }, [load])
  const shown = rows.filter((r) => !filter || r.status === filter)

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl">Inquiries <span className="text-base text-stone">({rows.length})</span></h2>
        <div className="flex gap-2">
          <select className="field !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All statuses</option>
            {INQ_STATUS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-outline" onClick={load}>Refresh</button>
        </div>
      </div>
      <Msg m={msg} />
      <div className="mt-4 space-y-3">
        {shown.map((r) => <InquiryRow key={r.id} r={r} sb={sb} onSaved={(t) => setMsg({ ok: true, text: t })} />)}
        {shown.length === 0 && <p className="py-10 text-center text-stone">No inquiries.</p>}
      </div>
    </section>
  )
}

function InquiryRow({ r, sb, onSaved }: { r: any; sb: SupabaseClient; onSaved: (t: string) => void }) {
  const [status, setStatus] = useState(r.status)
  const [notes, setNotes] = useState(r.admin_notes ?? '')
  const wa = String(r.whatsapp ?? '').replace(/\D/g, '')
  return (
    <article className="grid gap-4 border border-line bg-white p-4 text-sm md:grid-cols-[1.2fr_1.5fr_1fr]">
      <div>
        <p className="text-xs text-stone">{new Date(r.created_at).toLocaleString()} · {r.type} · {r.locale.toUpperCase()} · {r.country ?? ''}</p>
        <p className="mt-1 font-medium">{r.name}</p>
        <p><a className="text-[#1f7a4d] underline" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">+{wa}</a></p>
        {r.email && <p><a className="underline" href={`mailto:${r.email}`}>{r.email}</a></p>}
        {r.product_ref && <p className="mt-1">Ref: <b>{r.product_ref}</b></p>}
      </div>
      <div>
        {Object.entries(r.details ?? {}).map(([k, v]) => <p key={k}><span className="text-stone">{k}:</span> {String(v)}</p>)}
        {r.message && <p className="mt-1 whitespace-pre-wrap">{r.message}</p>}
      </div>
      <div className="space-y-2">
        <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
          {INQ_STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <textarea className="field" rows={2} placeholder="Internal notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button
          className="btn btn-dark !min-h-9 w-full !py-1.5"
          onClick={async () => {
            const { error } = await sb.rpc('admin_update_inquiry', { p_id: r.id, p_status: status, p_notes: notes })
            onSaved(error ? `Error: ${error.message}` : 'Inquiry updated.')
          }}
        >Save</button>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* Orders                                                             */
/* ------------------------------------------------------------------ */
const ORDER_STATUS = ['pending', 'paid', 'shipped', 'delivered', 'cancelled']
const EMPTY_ORDER = { id: null, inquiry_id: '', description: '', amount: '', currency: 'AED', status: 'pending', customer_name: '', whatsapp: '', email: '', shipping_address: '', notes: '' }

function Orders({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<any[]>([])
  const [edit, setEdit] = useState<any | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('admin_list_orders')
    if (error) setMsg({ ok: false, text: error.message })
    else setRows(data ?? [])
  }, [sb])
  useEffect(() => { load() }, [load])

  async function save() {
    const e = edit
    const { error } = await sb.rpc('admin_save_order', {
      p_id: e.id, p_inquiry_id: e.inquiry_id || null, p_description: e.description, p_amount: e.amount === '' ? null : Number(e.amount),
      p_currency: e.currency, p_status: e.status, p_customer_name: e.customer_name, p_whatsapp: e.whatsapp, p_email: e.email,
      p_shipping_address: e.shipping_address, p_notes: e.notes,
    })
    if (error) setMsg({ ok: false, text: error.message })
    else { setMsg({ ok: true, text: 'Order saved.' }); setEdit(null); load() }
  }
  const f = (k: string, label: string, type = 'text') => (
    <label className="block"><span className="label">{label}</span>
      <input className="field" type={type} value={edit[k] ?? ''} onChange={(ev) => setEdit({ ...edit, [k]: ev.target.value })} />
    </label>
  )

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl">Orders</h2>
        <button className="btn btn-dark" onClick={() => setEdit({ ...EMPTY_ORDER })}>New order</button>
      </div>
      <Msg m={msg} />
      {edit && (
        <div className="mt-4 grid gap-4 border border-line bg-white p-5 md:grid-cols-3">
          {f('customer_name', 'Customer name')}
          {f('whatsapp', 'WhatsApp')}
          {f('email', 'Email', 'email')}
          {f('description', 'Item(s)')}
          {f('amount', 'Amount', 'number')}
          <label className="block"><span className="label">Currency</span>
            <select className="field" value={edit.currency} onChange={(ev) => setEdit({ ...edit, currency: ev.target.value })}>
              {['AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR', 'USD', 'CNY'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block md:col-span-2"><span className="label">Shipping address</span>
            <textarea className="field" rows={2} value={edit.shipping_address ?? ''} onChange={(ev) => setEdit({ ...edit, shipping_address: ev.target.value })} />
          </label>
          <label className="block"><span className="label">Status</span>
            <select className="field" value={edit.status} onChange={(ev) => setEdit({ ...edit, status: ev.target.value })}>
              {ORDER_STATUS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          {f('inquiry_id', 'Inquiry ID (optional)')}
          {f('notes', 'Notes')}
          <div className="flex items-end gap-2">
            <button className="btn btn-dark" onClick={save}>Save</button>
            <button className="btn btn-outline" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </div>
      )}
      <div className="relative mt-4 overflow-x-auto border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="bg-pearl text-start"><tr>{['Date', 'Customer', 'Item(s)', 'Amount', 'Status', ''].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-t border-line">
                <td className="px-3 py-2">{new Date(o.created_at).toLocaleDateString()}</td>
                <td className="px-3 py-2">{o.customer_name}<br /><span className="text-stone">{o.whatsapp}</span></td>
                <td className="px-3 py-2">{o.description}</td>
                <td className="px-3 py-2">{o.amount != null ? `${o.currency} ${formatAmount(Number(o.amount))}` : '—'}</td>
                <td className="px-3 py-2">{o.status}</td>
                <td className="px-3 py-2"><button className="underline" onClick={() => setEdit({ ...o, amount: o.amount ?? '' })}>Edit</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-stone">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Inventory                                                          */
/* ------------------------------------------------------------------ */
function Inventory({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<any[]>([])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const load = useCallback(async () => {
    const { data, error } = await sb.from('diamonds').select('*, diamond_prices(*)').order('sort_order')
    if (error) setMsg({ ok: false, text: error.message })
    else setRows(data ?? [])
  }, [sb])
  useEffect(() => { load() }, [load])

  async function update(id: string, patch: any) {
    const { error } = await sb.from('diamonds').update(patch).eq('id', id)
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: 'Saved.' })
    load()
  }
  async function setPrice(r: any, supplier: string, currency: string, unit: string, ref: string) {
    if (supplier === '') {
      const { error } = await sb.from('diamond_prices').delete().eq('diamond_id', r.id)
      setMsg(error ? { ok: false, text: error.message } : { ok: true, text: `${r.certificate_number}: price removed — shows “Request a Quote”.` })
    } else {
      const { error } = await sb.from('diamond_prices').upsert({ diamond_id: r.id, supplier_price: Number(supplier), currency, unit, quote_reference: ref || null })
      setMsg(error ? { ok: false, text: error.message } : { ok: true, text: `${r.certificate_number}: supplier price saved; selling price calculated.` })
    }
    load()
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl">Inventory <span className="text-base text-stone">({rows.length})</span></h2>
        <button className="btn btn-outline" onClick={load}>Refresh</button>
      </div>
      <p className="mt-2 text-sm text-stone">
        Supplier prices are confidential and never leave this area. Enter one only for a validated quotation for that exact stone;
        leave it empty to show “Request a Quote”. The public selling price is calculated automatically by the database.
      </p>
      <Msg m={msg} />
      <div className="relative mt-4 overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[60rem] text-sm">
          <thead className="bg-pearl"><tr>{['Certificate', 'Stone', 'Availability', 'Published', 'Supplier price (confidential)', 'Public price'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => <InventoryRow key={r.id} r={r} onUpdate={update} onPrice={setPrice} />)}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function InventoryRow({ r, onUpdate, onPrice }: { r: any; onUpdate: (id: string, p: any) => void; onPrice: (r: any, s: string, c: string, u: string, ref: string) => void }) {
  const p = r.diamond_prices ?? null
  const [supplier, setSupplier] = useState(p?.supplier_price != null ? String(p.supplier_price) : '')
  const [currency, setCurrency] = useState(p?.currency ?? 'CNY')
  const [unit, setUnit] = useState(p?.unit ?? 'per_piece')
  const [ref, setRef] = useState(p?.quote_reference ?? '')
  return (
    <tr className="border-t border-line align-top">
      <td className="px-3 py-2 font-medium">{r.certificate_number}<br /><span className="text-xs text-stone">{r.certificate_type}</span></td>
      <td className="px-3 py-2">{Number(r.carat).toFixed(2)} ct {r.shape} · {r.color} {r.clarity} · {r.cut ?? '—'}</td>
      <td className="px-3 py-2">
        <select className="field !min-h-9 !py-1" value={r.availability} onChange={(e) => onUpdate(r.id, { availability: e.target.value })}>
          {['on_request', 'available', 'reserved', 'sold'].map((a) => <option key={a}>{a}</option>)}
        </select>
      </td>
      <td className="px-3 py-2">
        <input type="checkbox" checked={r.is_published} onChange={(e) => onUpdate(r.id, { is_published: e.target.checked })} />
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <input className="field !min-h-9 !w-24 !py-1" inputMode="decimal" placeholder="—" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
          <select className="field !min-h-9 !w-20 !py-1" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {['CNY', 'USD', 'AED'].map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="field !min-h-9 !w-28 !py-1" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="per_piece">per piece</option>
            <option value="per_carat">per carat</option>
          </select>
          <input className="field !min-h-9 !w-28 !py-1" placeholder="Quote ref" value={ref} onChange={(e) => setRef(e.target.value)} />
          <button className="btn btn-dark !min-h-9 !px-3 !py-1" onClick={() => onPrice(r, supplier.trim(), currency, unit, ref)}>Save</button>
        </div>
      </td>
      <td className="px-3 py-2">{p ? `${p.currency} ${formatAmount(Number(p.selling_price))} ${p.unit === 'per_carat' ? '/ct' : '/pc'}` : <span className="text-stone">Request a Quote</span>}</td>
    </tr>
  )
}

/* ------------------------------------------------------------------ */
/* Price list                                                         */
/* ------------------------------------------------------------------ */
function Prices({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const load = useCallback(async () => {
    const { data, error } = await sb.from('price_list_items').select('*').order('sort_order')
    if (error) setMsg({ ok: false, text: error.message })
    else setRows(data ?? [])
  }, [sb])
  useEffect(() => { load() }, [load])
  const shown = useMemo(
    () => rows.filter((r) => (showInactive || r.active) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))),
    [rows, q, showInactive],
  )

  async function save(id: string, patch: any) {
    const { error } = await sb.from('price_list_items').update(patch).eq('id', id)
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: 'Saved — selling price recalculated.' })
    load()
  }

  async function exportXlsx() {
    const { default: writeXlsxFile } = await import('write-excel-file/browser')
    const data = [
      PRICE_LIST_COLUMNS.map((c) => ({ value: c, fontWeight: 'bold' as const })),
      ...rows.filter((r) => r.active).map((r) => [
        r.item_key, r.section, r.method, r.shape, r.size_type, r.size_mm, r.weight_label,
        r.weight_min_ct == null ? null : Number(r.weight_min_ct), r.weight_max_ct == null ? null : Number(r.weight_max_ct),
        r.grade, r.unit, r.currency, Number(r.supplier_price), r.sort_order,
      ].map((v) => (v === null || v === '' ? null : { value: v as string | number }))),
    ]
    const blob = await writeXlsxFile(data as any, { sheet: 'price_list' }).toBlob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `supplier-price-list-${new Date().toISOString().slice(0, 10)}.xlsx`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl">Price list <span className="text-base text-stone">({shown.length})</span></h2>
        <div className="flex flex-wrap gap-2">
          <input className="field !w-56" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> inactive</label>
          <button className="btn btn-outline" onClick={exportXlsx}>Export Excel template</button>
        </div>
      </div>
      <Msg m={msg} />
      <div className="relative mt-4 overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="bg-pearl"><tr>{['Item', 'Size / weight', 'Method · grade', 'Supplier (confidential)', 'Public selling', 'Active'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => <PriceRow key={r.id} r={r} onSave={save} />)}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function PriceRow({ r, onSave }: { r: any; onSave: (id: string, p: any) => void }) {
  const [v, setV] = useState(String(r.supplier_price))
  const unit = r.unit === 'per_piece' ? '/pc' : r.unit === 'per_carat_surcharge' ? '/ct surcharge' : '/ct'
  return (
    <tr className={`border-t border-line ${r.active ? '' : 'opacity-50'}`}>
      <td className="px-3 py-1.5"><span className="font-medium">{r.shape || r.section}</span> <span className="text-xs text-stone">{r.item_key}</span></td>
      <td className="px-3 py-1.5">{r.size_mm || '—'} · {r.weight_label || '—'}</td>
      <td className="px-3 py-1.5">{[r.method, r.grade].filter(Boolean).join(' · ') || '—'}</td>
      <td className="px-3 py-1.5">
        <div className="flex items-center gap-1">
          <span className="text-xs text-stone">{r.currency}</span>
          <input className="field !min-h-8 !w-24 !py-0.5" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} />
          {v !== String(r.supplier_price) && <button className="text-xs underline" onClick={() => onSave(r.id, { supplier_price: Number(v) })}>save</button>}
        </div>
      </td>
      <td className="px-3 py-1.5">{r.currency} {formatAmount(Number(r.selling_price))} <span className="text-xs text-stone">{unit}</span></td>
      <td className="px-3 py-1.5"><input type="checkbox" checked={r.active} onChange={(e) => onSave(r.id, { active: e.target.checked })} /></td>
    </tr>
  )
}

/* ------------------------------------------------------------------ */
/* Excel import                                                       */
/* ------------------------------------------------------------------ */
function Import({ sb }: { sb: SupabaseClient }) {
  const [kind, setKind] = useState<'price_list' | 'inventory'>('price_list')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<{ rows: any[]; warnings: string[] } | null>(null)
  const [replace, setReplace] = useState(true)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function parse(f: File) {
    setMsg(null)
    setPreview(null)
    try {
      const { default: readXlsxFile } = await import('read-excel-file/browser')
      const sheets = await readXlsxFile(f)
      const data = sheets[0].data as Row[]
      const res = kind === 'price_list' ? parsePriceListSheet(data) : parseInventorySheet(data)
      const rows = kind === 'inventory' ? res.rows.map((r: any) => ({ ...r, slug: diamondSlug(r) })) : res.rows
      setPreview({ rows, warnings: res.warnings })
    } catch (e: any) {
      setMsg({ ok: false, text: e.message ?? String(e) })
    }
  }

  async function run() {
    if (!preview || !file) return
    setBusy(true)
    const { data, error } =
      kind === 'price_list'
        ? await sb.rpc('admin_import_price_list', { p_rows: preview.rows, p_filename: file.name, p_replace: replace })
        : await sb.rpc('admin_import_diamonds', { p_rows: preview.rows, p_filename: file.name })
    setBusy(false)
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: `Imported: ${JSON.stringify(data)}. The website shows the new data immediately.` })
    if (!error) setPreview(null)
  }

  return (
    <section className="max-w-4xl">
      <h2 className="font-serif text-3xl">Excel import</h2>
      <div className="mt-4 grid gap-4 border border-line bg-white p-5 sm:grid-cols-2">
        <label className="block"><span className="label">File type</span>
          <select className="field" value={kind} onChange={(e) => { setKind(e.target.value as any); setPreview(null); setFile(null) }}>
            <option value="price_list">Supplier price list (canonical template)</option>
            <option value="inventory">Certified diamond inventory</option>
          </select>
        </label>
        <label className="block"><span className="label">Excel file (.xlsx)</span>
          <input
            key={kind}
            className="field"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f) parse(f) }}
          />
        </label>
        {kind === 'price_list' ? (
          <p className="text-xs text-stone sm:col-span-2">
            Columns: {PRICE_LIST_COLUMNS.join(', ')}. <b>supplier_price</b> is the original supplier price; the public price is calculated once by the database.
            Use “Price list → Export Excel template” to get the current list as a starting point.
          </p>
        ) : (
          <p className="text-xs text-stone sm:col-span-2">
            Accepts the original inventory layout (证书编号, 重量(ct), 颜色, 净度, 切工, 比率, 修饰, 抛光, 对称 …) or English headers.
            Optional confidential columns: supplier_price, currency, unit (per carat / per piece). Stones are matched by certificate number.
          </p>
        )}
        {kind === 'price_list' && (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
            Replace the whole list (items not in this file are hidden from the website)
          </label>
        )}
      </div>
      <Msg m={msg} />
      {preview && (
        <div className="mt-6 border border-line bg-white p-5">
          <p className="font-medium">{preview.rows.length} valid rows found.</p>
          {preview.warnings.length > 0 && (
            <ul className="mt-2 max-h-40 list-disc overflow-auto ps-5 text-sm text-amber-800">
              {preview.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
          <pre className="mt-3 max-h-64 overflow-auto bg-pearl p-3 text-xs">{JSON.stringify(preview.rows.slice(0, 5), null, 1)}</pre>
          <button className="btn btn-dark mt-4" onClick={run} disabled={busy || preview.rows.length === 0}>
            {busy ? 'Importing…' : `Import ${preview.rows.length} rows`}
          </button>
        </div>
      )}
    </section>
  )
}
