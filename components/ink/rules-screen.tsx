'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CircleCheck, Plus, Power } from 'lucide-react'
import { brl, places, styles } from '@/lib/ink-data'
import { getSupabase, type QuoteRequestRow, type QuoteRuleRow } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { ScreenIntro } from './screen-intro'

const inputClass =
  'w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:outline-2 focus:outline-primary'

type RuleForm = {
  id: string | null
  style: string
  size_min_cm: string
  size_max_cm: string
  price_min: string
  price_max: string
  hours_min: string
  hours_max: string
  place: string
  complexity: 'qualquer' | 'simples' | 'media' | 'complexa'
  color_mode: 'qualquer' | 'preto_e_cinza' | 'colorido'
  manual_review_only: boolean
  active: boolean
}

const emptyForm: RuleForm = {
  id: null,
  style: styles[0],
  size_min_cm: '4',
  size_max_cm: '15',
  price_min: '250',
  price_max: '600',
  hours_min: '1',
  hours_max: '2',
  place: '',
  complexity: 'qualquer',
  color_mode: 'qualquer',
  manual_review_only: false,
  active: true,
}

export function RulesScreen() {
  const { user } = useAuth()
  const [rules, setRules] = useState<QuoteRuleRow[]>([])
  const [requests, setRequests] = useState<QuoteRequestRow[]>([])
  const [form, setForm] = useState<RuleForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = getSupabase()
    if (!client || !user) {
      setLoading(false)
      return
    }
    setLoading(true)
    const [{ data: ruleData, error: ruleError }, { data: requestData, error: requestError }] = await Promise.all([
      client.from('quote_rules').select('*').eq('artist_id', user.id).order('created_at', { ascending: false }),
      client.from('quote_requests').select('*').eq('recipient_id', user.id).order('created_at', { ascending: false }).limit(50),
    ])
    if (ruleError) setError('Não foi possível carregar suas regras.')
    else setRules((ruleData as QuoteRuleRow[]) ?? [])
    if (requestError) setError('Não foi possível carregar os pedidos recebidos.')
    else setRequests((requestData as QuoteRequestRow[]) ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  const validate = (candidate: RuleForm): string | null => {
    const sizeMin = Number(candidate.size_min_cm)
    const sizeMax = Number(candidate.size_max_cm)
    const priceMin = Number(candidate.price_min)
    const priceMax = Number(candidate.price_max)
    const hoursMin = Number(candidate.hours_min)
    const hoursMax = Number(candidate.hours_max)
    if (!sizeMin || sizeMin <= 0) return 'Informe o tamanho mínimo em cm.'
    if (sizeMax < sizeMin) return 'O tamanho máximo deve ser maior ou igual ao mínimo.'
    if (!priceMin || priceMin <= 0) return 'Informe o valor mínimo em reais.'
    if (priceMax < priceMin) return 'O valor máximo deve ser maior ou igual ao mínimo.'
    if (!hoursMin || hoursMin <= 0) return 'Informe o tempo mínimo de trabalho.'
    if (hoursMax < hoursMin) return 'O tempo máximo deve ser maior ou igual ao mínimo.'
    for (const existing of rules) {
      if (existing.id === candidate.id || !existing.active) continue
      if (existing.style !== candidate.style) continue
      if (existing.place && candidate.place && existing.place !== candidate.place) continue
      const overlaps = Number(existing.size_min_cm) <= sizeMax && Number(existing.size_max_cm) >= sizeMin
      if (overlaps) {
        return `Sobreposição: "${existing.style}" já cobre ${existing.size_min_cm}–${existing.size_max_cm} cm. O cliente poderia receber duas faixas diferentes para o mesmo pedido.`
      }
    }
    return null
  }

  const saveRule = async (event: FormEvent) => {
    event.preventDefault()
    const client = getSupabase()
    if (!client || !form) return
    const problem = validate(form)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    const row = {
      style: form.style,
      size_min_cm: Number(form.size_min_cm),
      size_max_cm: Number(form.size_max_cm),
      price_min: Number(form.price_min),
      price_max: Number(form.price_max),
      hours_min: Number(form.hours_min),
      hours_max: Number(form.hours_max),
      place: form.place || null,
      complexity: form.complexity,
      color_mode: form.color_mode,
      manual_review_only: form.manual_review_only,
      active: form.active,
      updated_at: new Date().toISOString(),
    }
    const { error: saveError } = form.id
      ? await client.from('quote_rules').update(row).eq('id', form.id)
      : await client.from('quote_rules').insert(row)
    if (saveError) {
      setError('Não foi possível salvar a regra: ' + saveError.message)
      return
    }
    setStatus(form.id ? 'Regra atualizada.' : 'Regra criada.')
    setForm(null)
    await load()
  }

  const toggleActive = async (rule: QuoteRuleRow) => {
    const client = getSupabase()
    if (!client) return
    setRules((current) => current.map((item) => (item.id === rule.id ? { ...item, active: !item.active } : item)))
    const { error: toggleError } = await client.from('quote_rules').update({ active: !rule.active }).eq('id', rule.id)
    if (toggleError) {
      setError('Não foi possível atualizar a regra.')
      await load()
    }
  }

  const advanceStatus = async (request: QuoteRequestRow) => {
    const client = getSupabase()
    if (!client) return
    const next = request.status === 'Enviada' ? 'Em análise' : 'Respondida'
    setRequests((current) => current.map((item) => (item.id === request.id ? { ...item, status: next } : item)))
    const { error: statusError } = await client.from('quote_requests').update({ status: next }).eq('id', request.id)
    if (statusError) {
      setError('Não foi possível atualizar o status do pedido.')
      await load()
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro
        eyebrow="MEU PERFIL · TATUADOR"
        title="Regras de orçamento."
        description="Defina faixas de preço por estilo e tamanho. Os clientes veem estimativas geradas por essas regras — você define o preço final."
      />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {status && (
        <div role="status" className="flex items-center gap-2 rounded-lg bg-secondary-fixed px-4 py-3 text-body-sm text-on-secondary-fixed">
          <CircleCheck className="size-4 shrink-0" aria-hidden="true" /> {status}
        </div>
      )}

      {form && (
        <form onSubmit={saveRule} className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
          <h2 className="font-mono text-label-md font-bold uppercase text-primary">
            {form.id ? 'Editar regra' : 'Nova regra'}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Estilo
              <select value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} className={inputClass}>
                {styles.map((style) => (
                  <option key={style} value={style}>{style}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Região (opcional)
              <select value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} className={inputClass}>
                <option value="">Qualquer região</option>
                {places.map((place) => (
                  <option key={place} value={place}>{place}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Tamanho mínimo (cm)
              <input type="number" min="1" step="0.5" required value={form.size_min_cm} onChange={(e) => setForm({ ...form, size_min_cm: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Tamanho máximo (cm)
              <input type="number" min="1" step="0.5" required value={form.size_max_cm} onChange={(e) => setForm({ ...form, size_max_cm: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Valor mínimo (R$)
              <input type="number" min="1" step="10" required value={form.price_min} onChange={(e) => setForm({ ...form, price_min: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Valor máximo (R$)
              <input type="number" min="1" step="10" required value={form.price_max} onChange={(e) => setForm({ ...form, price_max: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Tempo mínimo de trabalho
              <input type="number" min="0.5" step="0.5" required value={form.hours_min} onChange={(e) => setForm({ ...form, hours_min: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Tempo máximo de trabalho
              <input type="number" min="0.5" step="0.5" required value={form.hours_max} onChange={(e) => setForm({ ...form, hours_max: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Complexidade
              <select value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as RuleForm['complexity'] })} className={inputClass}>
                <option value="qualquer">Qualquer</option>
                <option value="simples">Simples</option>
                <option value="media">Média</option>
                <option value="complexa">Complexa</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
              Cor
              <select value={form.color_mode} onChange={(e) => setForm({ ...form, color_mode: e.target.value as RuleForm['color_mode'] })} className={inputClass}>
                <option value="qualquer">Qualquer</option>
                <option value="preto_e_cinza">Preto e cinza</option>
                <option value="colorido">Colorido</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-body-sm text-on-surface">
            <input type="checkbox" checked={form.manual_review_only} onChange={(e) => setForm({ ...form, manual_review_only: e.target.checked })} className="size-4 accent-primary-container" />
            Somente avaliação manual (não gera faixa de preço)
          </label>
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-primary px-5 py-2.5 font-mono text-label-md font-bold uppercase text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95">
              Salvar regra
            </button>
            <button type="button" onClick={() => setForm(null)} className="rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant hover:bg-surface-container">
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section className="flex flex-col gap-2" aria-label="Minhas regras">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-label-md font-bold uppercase text-on-surface-variant">Minhas regras</h2>
          {!form && (
            <button
              type="button"
              onClick={() => setForm({ ...emptyForm })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-container px-4 py-2 font-mono text-label-sm font-bold uppercase text-on-primary shadow-sm transition-all active:scale-95"
            >
              <Plus className="size-4" aria-hidden="true" /> Nova regra
            </button>
          )}
        </div>
        {loading ? (
          <div className="h-20 animate-pulse rounded-xl bg-surface-container-lowest" />
        ) : rules.length === 0 ? (
          <p className="rounded-xl bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
            Nenhuma regra ainda. Crie a primeira para aparecer nas estimativas dos seus clientes.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rules.map((rule) => (
              <li key={rule.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 shadow-sm ${rule.active ? 'bg-surface-container-lowest' : 'bg-surface-container-low opacity-60'}`}>
                <div className="flex min-w-0 flex-col">
                  <span className="font-serif text-headline-sm font-semibold text-on-surface">
                    {rule.style} · {Number(rule.size_min_cm)}–{Number(rule.size_max_cm)} cm
                  </span>
                  <span className="font-mono text-label-sm text-on-surface-variant">
                    {rule.place ?? 'Qualquer região'} · {rule.complexity} · {rule.color_mode.replace('_', ' ')}
                    {rule.manual_review_only ? ' · só avaliação manual' : ` · ${Number(rule.hours_min)}–${Number(rule.hours_max)}h`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {!rule.manual_review_only && (
                    <span className="font-mono text-label-md font-bold text-primary">
                      {brl(Number(rule.price_min))} — {brl(Number(rule.price_max))}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setForm({ ...rule, size_min_cm: String(rule.size_min_cm), size_max_cm: String(rule.size_max_cm), price_min: String(rule.price_min), price_max: String(rule.price_max), hours_min: String(rule.hours_min), hours_max: String(rule.hours_max), place: rule.place ?? '' })}
                    className="rounded-lg border border-outline-variant/40 px-3 py-1.5 font-mono text-label-sm uppercase text-on-surface-variant hover:bg-surface-container"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(rule)}
                    aria-label={rule.active ? 'Desativar regra' : 'Ativar regra'}
                    className={`flex size-9 items-center justify-center rounded-lg transition-colors ${rule.active ? 'text-primary hover:bg-primary-fixed/40' : 'text-outline hover:bg-surface-container'}`}
                  >
                    <Power className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2" aria-label="Pedidos recebidos">
        <h2 className="font-mono text-label-md font-bold uppercase text-on-surface-variant">Pedidos recebidos</h2>
        {loading ? (
          <div className="h-20 animate-pulse rounded-xl bg-surface-container-lowest" />
        ) : requests.length === 0 ? (
          <p className="rounded-xl bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
            Nenhum pedido recebido ainda.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {requests.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
                <div className="flex min-w-0 flex-col">
                  <span className="font-serif text-headline-sm font-semibold text-on-surface">
                    {request.style} · {request.place} · {Number(request.size)} cm
                  </span>
                  <span className="truncate font-mono text-label-sm text-on-surface-variant">
                    {request.name}
                    {request.city ? ` · ${request.city}` : ''} · {request.reference_count} ref. · {new Date(request.created_at).toLocaleDateString('pt-BR')}
                  </span>
                  {request.briefing && (
                    <pre className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap break-words font-mono text-label-sm text-on-surface-variant">{request.briefing}</pre>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 font-mono text-label-sm font-bold ${request.status === 'Respondida' ? 'bg-secondary-fixed text-on-secondary-fixed' : request.status === 'Em análise' ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-surface-container-highest text-on-surface'}`}>
                    {request.status}
                  </span>
                  {request.manual_review || request.estimate_min === null ? (
                    <span className="font-mono text-label-sm text-on-surface-variant">avaliação manual</span>
                  ) : (
                    <span className="text-right font-mono text-label-md font-bold text-primary">
                      {brl(Number(request.estimate_min))} — {brl(Number(request.estimate_max))}
                      {request.duration_min !== null && request.duration_max !== null && (
                        <span className="block font-mono text-label-sm text-on-surface-variant">
                          ~{Number(request.duration_min)}–{Number(request.duration_max)}h
                        </span>
                      )}
                    </span>
                  )}
                  {request.status !== 'Respondida' && (
                    <button
                      type="button"
                      onClick={() => advanceStatus(request)}
                      className="rounded-lg border border-outline-variant/40 px-3 py-1.5 font-mono text-label-sm uppercase text-on-surface-variant hover:bg-surface-container"
                    >
                      {request.status === 'Enviada' ? 'Analisar' : 'Responder'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
