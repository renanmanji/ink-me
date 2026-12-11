'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Calculator, Inbox, ReceiptText, UserRound } from 'lucide-react'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from './auth-context'
import type { Screen } from '@/lib/ink-data'
import { DEFAULT_ESTIMATE_MAX, DEFAULT_ESTIMATE_MIN } from '@/lib/pricing'

type Order = {
  id: string
  name: string | null
  city: string | null
  style: string | null
  place: string | null
  size: string | null
  color: string | null
  briefing: string | null
  notes: string | null
  availability: string | null
  hours: string | null
  reference_count: number | null
  status: string | null
  manual_review: boolean | null
  estimate_min: number | null
  estimate_max: number | null
  project_id: string | null
  created_at: string
}

const money = (value: number | null | undefined) =>
  value == null ? '—' : value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })

function useOrders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = getSupabase(); const load = useCallback(async () => {
    if (!user || !supabase) { setLoading(false); return }
    setLoading(true)
    const { data, error: queryError } = await supabase
      .from('quote_requests')
      .select('id,name,city,style,place,size,color,briefing,notes,availability,hours,reference_count,status,manual_review,estimate_min,estimate_max,project_id,created_at')
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
    if (queryError) setError(queryError.message)
    else setOrders((data as Order[]) ?? [])
    setLoading(false)
  }, [user, supabase])
  useEffect(() => { void load() }, [load])
  return { orders, setOrders, loading, error, load }
}

export function AdminHomeScreen({ onNavigate }: { onNavigate: (screen: Screen, filter?: string) => void }) {
  const { profile } = useAuth()
  const { orders, loading } = useOrders()
  const pending = orders.filter((order) => (order.status ?? 'Enviada') !== 'Respondida').length
  const manual = orders.filter((order) => order.manual_review).length
  const shortcuts: { screen: Screen; label: string; hint: string; icon: typeof Inbox }[] = [
    { screen: 'pedidos', label: 'Pedidos', hint: 'Orçamentos solicitados ao seu estúdio', icon: Inbox },
    { screen: 'regras', label: 'Regras', hint: 'Regras de preço e avaliação manual', icon: ReceiptText },
    { screen: 'valores', label: 'Valores', hint: 'Tabela de valores exibida ao cliente', icon: Calculator },
    { screen: 'perfil', label: 'Perfil', hint: 'Dados da conta do estúdio', icon: UserRound },
  ]
  return (
    <section className="space-y-5">
      <div>
        <p className="text-label-sm font-semibold uppercase tracking-wide text-primary">Área do tatuador</p>
        <h1 className="text-headline-md font-bold text-on-surface">Olá{profile?.display_name ? `, ${profile.display_name}` : ''}</h1>
        <p className="text-body-md text-on-surface-variant">Gestão do estúdio: pedidos, regras e valores. Agenda e fluxo de caixa chegam na próxima versão.</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <button type="button" onClick={() => onNavigate('pedidos','Todos')} className="rounded-2xl bg-white p-4 text-left text-[#2b1518] active:scale-[0.98]"><p className="text-headline-sm font-bold">{loading ? '…' : orders.length}</p><p className="text-body-sm">Pedidos</p></button>
        <button type="button" onClick={() => onNavigate('pedidos','A responder')} className="rounded-2xl bg-white p-4 text-left text-[#2b1518] active:scale-[0.98]"><p className="text-headline-sm font-bold">{loading ? '…' : pending}</p><p className="text-body-sm">A responder</p></button>
        <button type="button" onClick={() => onNavigate('pedidos','Manual')} className="rounded-2xl bg-white p-4 text-left text-[#2b1518] active:scale-[0.98]"><p className="text-headline-sm font-bold">{loading ? '…' : manual}</p><p className="text-body-sm">Manuais</p></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {shortcuts.map((item) => (
          <button key={item.screen} type="button" onClick={() => onNavigate(item.screen)} className="rounded-2xl bg-white p-4 text-left text-[#2b1518] shadow-sm">
            <item.icon className="mb-2 h-6 w-6 text-primary" />
            <p className="text-title-md font-bold">{item.label}</p>
            <p className="text-body-sm opacity-70">{item.hint}</p>
          </button>
        ))}
      </div>
    </section>
  )
}

export function OrdersScreen({ initialFilter = 'Todos' }: { initialFilter?: string }) {
  const { orders, setOrders, loading, error } = useOrders()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState(initialFilter)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const selected = orders.find((order) => order.id === selectedId) ?? null
  const visible = orders.filter((order) => filter === 'Todos' || (filter === 'Manual' ? order.manual_review : filter === 'Automática' ? !order.manual_review : (order.status ?? 'Enviada') === filter))

  async function patch(order: Order, changes: { status?: string; manual_review?: boolean; estimate_min?: number; estimate_max?: number }) { const supabase = getSupabase(); if (!supabase) { setMessage('Banco indisponível no momento.'); return }
    setSaving(true); setMessage(null)
    const { error: updateError } = await supabase.from('quote_requests').update(changes).eq('id', order.id)
    setSaving(false)
    if (updateError) { setMessage(`Não foi possível salvar: ${updateError.message}`); return }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...changes } : item))
    setMessage('Alteração salva. Você pode reverter quando quiser.')
  }

  function setEvaluation(order: Order, manual: boolean) {
    // Reversível nos dois sentidos: a estimativa guardada é preservada ao ir para manual;
    // ao voltar para automática sem estimativa, entra a faixa padrão R$ 200–R$ 1.000.
    void patch(order, manual
      ? { manual_review: true }
      : { manual_review: false, estimate_min: order.estimate_min ?? DEFAULT_ESTIMATE_MIN, estimate_max: order.estimate_max ?? DEFAULT_ESTIMATE_MAX })
  }

  if (selected) {
    const manual = Boolean(selected.manual_review)
    return (
      <section className="space-y-4">
        <button type="button" onClick={() => setSelectedId(null)} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-label-md font-semibold text-[#2b1518]"><ArrowLeft className="h-4 w-4" /> Voltar para Pedidos</button>
        <div className="space-y-4 rounded-3xl bg-white p-5 text-[#2b1518] shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="text-headline-sm font-bold">{selected.name ?? 'Cliente'}</h1><p className="text-body-sm opacity-70">{selected.city ?? 'Cidade não informada'} · {dateLabel(selected.created_at)}</p></div>
            <span className="rounded-full bg-secondary-container px-3 py-1 text-label-sm font-semibold">{selected.status ?? 'Enviada'}</span>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-body-sm">
            <div><dt className="font-semibold">Estilo</dt><dd>{selected.style ?? '—'}</dd></div>
            <div><dt className="font-semibold">Região/local</dt><dd>{selected.place ?? '—'}</dd></div>
            <div><dt className="font-semibold">Tamanho</dt><dd>{selected.size ?? '—'}</dd></div>
            <div><dt className="font-semibold">Paleta</dt><dd>{selected.color ?? '—'}</dd></div>
            <div><dt className="font-semibold">Disponibilidade</dt><dd>{selected.availability ?? '—'} {selected.hours ?? ''}</dd></div>
            <div><dt className="font-semibold">Referências</dt><dd>{selected.reference_count ?? 0} referência(s){selected.project_id ? ' · projeto vinculado' : ''}</dd></div>
          </dl>
          <div><h2 className="text-title-md font-bold">Prompt / briefing</h2><p className="whitespace-pre-wrap text-body-md">{selected.briefing || selected.notes || 'Sem briefing informado.'}</p></div>
          <div className="rounded-2xl bg-[#f8f2ef] p-4">
            <h2 className="text-title-md font-bold">Avaliação do orçamento</h2>
            <p className="mb-3 text-body-sm opacity-80">Alterne entre Automática e Manual nos dois sentidos — a escolha é gravada e pode ser revertida a qualquer momento.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={saving} aria-pressed={!manual} onClick={() => setEvaluation(selected, false)} className={`rounded-full border px-4 py-2 text-label-md font-semibold disabled:opacity-50 ${!manual ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-white'}`}>Automática</button>
              <button type="button" disabled={saving} aria-pressed={manual} onClick={() => setEvaluation(selected, true)} className={`rounded-full border px-4 py-2 text-label-md font-semibold disabled:opacity-50 ${manual ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-white'}`}>Manual</button>
            </div>
            <p className="mt-3 text-body-md">{manual ? 'Avaliação manual: você define o valor ao responder.' : `Estimativa automática: ${money(selected.estimate_min ?? DEFAULT_ESTIMATE_MIN)} a ${money(selected.estimate_max ?? DEFAULT_ESTIMATE_MAX)}${selected.estimate_min === DEFAULT_ESTIMATE_MIN && selected.estimate_max === DEFAULT_ESTIMATE_MAX ? ' (faixa padrão ou regra equivalente)' : ' (regra do tatuador)'}`}</p>
          </div>
          <div>
            <h2 className="mb-2 text-title-md font-bold">Status</h2>
            <div className="flex flex-wrap gap-2">{['Enviada', 'Em análise', 'Respondida'].map((status) => (<button key={status} type="button" disabled={saving} onClick={() => void patch(selected, { status })} className={`rounded-full border px-4 py-2 text-label-md font-semibold disabled:opacity-50 ${(selected.status ?? 'Enviada') === status ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-white'}`}>{status}</button>))}</div>
          </div>
          <div>
            <h2 className="text-title-md font-bold">Resposta ao cliente</h2>
            <textarea disabled rows={3} placeholder="A resposta escrita entra quando a coluna artist_response existir no banco." className="mt-2 w-full rounded-2xl border border-outline-variant bg-[#f8f2ef] p-3 text-body-md" />
            <p className="text-body-sm opacity-70">Estrutura pronta na tela; falta a coluna <code>artist_response</code> em <code>quote_requests</code> para gravar e exibir a resposta. Status e avaliação já gravam normalmente.</p>
          </div>
          {message ? <p className="text-body-sm font-semibold text-primary">{message}</p> : null}
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <div><h1 className="text-headline-md font-bold text-on-surface">Pedidos</h1><p className="text-body-md text-on-surface-variant">Todos os orçamentos solicitados ao seu estúdio, mais recentes primeiro.</p></div>
      <div className="flex flex-wrap gap-2">{['Todos', 'Enviada', 'Em análise', 'Respondida', 'Automática', 'Manual'].map((item) => (<button key={item} type="button" onClick={() => setFilter(item)} className={`rounded-full px-4 py-2 text-label-md font-semibold ${filter === item ? 'bg-primary text-on-primary' : 'bg-white text-[#2b1518]'}`}>{item}</button>))}</div>
      {loading ? <p className="text-body-md text-on-surface-variant">Carregando pedidos…</p> : null}
      {error ? <p className="rounded-2xl bg-white p-4 text-body-md text-error">Não foi possível carregar: {error}</p> : null}
      {!loading && visible.length === 0 ? <p className="rounded-2xl bg-white p-5 text-body-md text-[#2b1518]">Nenhum pedido neste filtro ainda.</p> : null}
      <div className="space-y-3">
        {visible.map((order) => (
          <button key={order.id} type="button" onClick={() => setSelectedId(order.id)} className="w-full rounded-3xl bg-white p-5 text-left text-[#2b1518] shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2"><p className="text-title-md font-bold">{order.name ?? 'Cliente'}</p><span className="rounded-full bg-secondary-container px-3 py-1 text-label-sm font-semibold">{order.status ?? 'Enviada'}</span></div>
            <p className="text-body-sm opacity-75">{order.style ?? 'Estilo —'} · {order.place ?? 'Local —'} · {order.size ?? 'Tamanho —'} · {dateLabel(order.created_at)}</p>
            <p className="mt-2 text-body-md font-semibold">{order.manual_review ? 'Avaliação manual' : `Automática · ${money(order.estimate_min ?? DEFAULT_ESTIMATE_MIN)} a ${money(order.estimate_max ?? DEFAULT_ESTIMATE_MAX)}`}</p>
          </button>
        ))}
      </div>
    </section>
  )
}

function ArtistResponseBox({ order, onSaved }: { order: Order; onSaved: (patch: Partial<Order>) => void }) { const est = displayEstimateForOrder(order); const mid = Math.round(((est.min + est.max) / 2) / 10) * 10; const [value, setValue] = useState(String(order.artist_final_value ?? mid)); const [inPerson, setInPerson] = useState(Boolean(order.needs_in_person)); const [text, setText] = useState(order.artist_response ?? ''); const [saving, setSaving] = useState(false); const [msg, setMsg] = useState(''); async function save() { setSaving(true); setMsg(''); const finalValue = inPerson ? null : (Number(String(value).replace(',', '.')) || null); const patch = { artist_response: text.trim() || null, artist_final_value: finalValue, needs_in_person: inPerson, status: 'Respondida' }; const { error } = await supabase.from('quote_requests').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', order.id); setSaving(false); if (error) { setMsg('Não foi possível salvar: ' + error.message); return; } onSaved(patch); setMsg('Resposta salva e enviada ao cliente.'); } return (<div className="mt-5 rounded-2xl bg-white p-4 text-[#2b1518]"><p className="text-label-md font-bold">Avaliação pelo tamanho {order.size ? '(' + order.size + ')' : ''}</p><p className="mt-1 text-headline-sm font-bold text-[#7c2736]">{money(est.min)} — {money(est.max)}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => { setInPerson(false); setValue(String(est.min)); }} className="rounded-full border border-[#7c2736] px-3 py-1.5 text-label-md font-semibold">Usar {money(est.min)}</button><button type="button" onClick={() => { setInPerson(false); setValue(String(mid)); }} className="rounded-full border border-[#7c2736] px-3 py-1.5 text-label-md font-semibold">Média {money(mid)}</button><button type="button" onClick={() => { setInPerson(false); setValue(String(est.max)); }} className="rounded-full border border-[#7c2736] px-3 py-1.5 text-label-md font-semibold">Usar {money(est.max)}</button></div><label className="mb-1.5 mt-4 block text-label-md font-semibold">Valor final determinado (R$)</label><input inputMode="decimal" disabled={inPerson} value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 disabled:opacity-50" placeholder="Ex.: 450" /><label className="mt-3 flex items-center gap-2 text-body-md font-semibold"><input type="checkbox" checked={inPerson} onChange={(e) => setInPerson(e.target.checked)} className="h-5 w-5" /> Necessário orçamento presencial</label><label className="mb-1.5 mt-4 block text-label-md font-semibold">Resposta ao cliente</label><textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Escreva a resposta para o cliente..." className="w-full resize-none rounded-xl border px-3 py-2.5" />{msg ? <p className="mt-2 text-body-md font-semibold">{msg}</p> : null}<button type="button" disabled={saving} onClick={save} className="mt-4 w-full rounded-full bg-[#7c2736] py-3 font-bold text-white disabled:opacity-60">{saving ? 'Salvando...' : 'Salvar resposta'}</button></div>); }
