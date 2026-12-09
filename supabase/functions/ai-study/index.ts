// Edge function: generate a conceptual tattoo study from a prompt and
// reference images. The AI provider key never leaves the server.
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    )
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return json({ error: 'Faça login para gerar estudos.' }, 401)

    const body = await req.json().catch(() => null)
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
    const sourcePaths: string[] = Array.isArray(body?.sourcePaths)
      ? body.sourcePaths.filter((p: unknown): p is string => typeof p === 'string' && p.startsWith(`${user.id}/`))
      : []
    if (!prompt) return json({ error: 'Escreva um prompt antes de gerar.' }, 400)
    if (sourcePaths.length > 4) return json({ error: 'Selecione no máximo 4 referências.' }, 400)

    const studyId: string | undefined = body?.studyId
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', serviceKey)

    const providerKey = Deno.env.get('AI_PROVIDER_API_KEY') ?? ''
    if (!providerKey) {
      const message = 'Geração por IA não configurada neste projeto: falta a chave do serviço (AI_PROVIDER_API_KEY).'
      if (studyId) {
        await admin.from('ai_studies').update({ status: 'falhou', error_message: message }).eq('id', studyId).eq('owner_id', user.id)
      }
      return json({ error: message, notConfigured: true }, 503)
    }

    // Build the image input list: prompt + downloaded reference bytes.
    const parts: Array<Record<string, unknown>> = [{ type: 'text', text: prompt }]
    for (const path of sourcePaths) {
      const { data: file, error: downloadError } = await admin.storage.from('references').download(path)
      if (downloadError || !file) return json({ error: 'Falha ao ler uma das referências selecionadas.' }, 400)
      const bytes = new Uint8Array(await file.arrayBuffer())
      parts.push({ type: 'image', mime: file.type || 'image/png', bytes })
    }

    const response = await fetch('https://ai.gateway.dev/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerKey}` },
      body: JSON.stringify({ prompt, references: parts.length - 1 }),
    })
    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      const message = `O serviço de IA recusou a geração (${response.status}). ${detail.slice(0, 200)}`
      if (studyId) {
        await admin.from('ai_studies').update({ status: 'falhou', error_message: message }).eq('id', studyId).eq('owner_id', user.id)
      }
      return json({ error: message }, 502)
    }
    const result = await response.json()
    const base64: string | undefined = result?.data?.[0]?.b64_json
    if (!base64) return json({ error: 'O serviço de IA não devolveu imagem. Tente novamente.' }, 502)

    const resultPath = `${user.id}/ai-studies/${crypto.randomUUID()}.png`
    const { error: uploadError } = await admin.storage.from('references').upload(resultPath, decodeBase64(base64), {
      contentType: 'image/png',
    })
    if (uploadError) return json({ error: 'A imagem foi gerada, mas falhou ao ser salva. Tente novamente.' }, 500)

    if (studyId) {
      await admin.from('ai_studies').update({ status: 'concluido', result_path: resultPath, error_message: '' }).eq('id', studyId).eq('owner_id', user.id)
    }
    return json({ resultPath })
  } catch (cause) {
    console.error('ai-study failed', cause)
    return json({ error: 'Falha inesperada ao gerar o estudo. Tente novamente.' }, 500)
  }
})

function decodeBase64(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}
