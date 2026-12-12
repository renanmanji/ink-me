const fs = require('fs');
function read(p){return fs.readFileSync(p,'utf8');}
function write(p,s){fs.writeFileSync(p,s);console.log('OK',p);}
function must(s,a,label){if(!s.includes(a)){console.error('ANCHOR MISSING:',label);process.exit(1);}}

// ---------- clients-screen.tsx ----------
let c = read('components/ink/clients-screen.tsx');
if(!c.includes('useRef')){
  c = c.replace(/import \{([^}]*)\} from 'react';?/, (m,g)=>"import {"+g.trim().replace(/,$/,'')+", useRef } from 'react';");
}
must(c,'useRef','useRef import');
const errAnchor = 'const [error, setError] = useState<string | null>(null);';
must(c,errAnchor,'error state');
c = c.replace(errAnchor, errAnchor + "\n  const [selectedQuote, setSelectedQuote] = useState<QuoteRequestRow | null>(null);\n  const pendingCodeRef = useRef(false);");

const joinStart = c.indexOf('  const joinStudio = async');
const joinEnd = c.indexOf('\n  return (', joinStart);
if(joinStart<0||joinEnd<0){console.error('joinStudio bounds',joinStart,joinEnd);process.exit(1);}
const newJoin = String.raw`  const joinStudio = async (rawCode?: string) => {
    const code = normalizeStudioCode(rawCode ?? slug);
    if (!code) {
      setError('Digite o código do estúdio do seu tatuador.');
      return;
    }
    if (!user) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const client = getSupabase();
      const { data: admins, error: findError } = await client
        .from('profiles')
        .select('id, display_name, studio_slug')
        .eq('role', 'admin')
        .not('studio_slug', 'is', null);
      if (findError) throw findError;
      const foundAdmin = (admins ?? []).find((a) => {
        const stored = normalizeStudioCode(a.studio_slug ?? '');
        return stored === code || stored.replace(/[-_]/g, '') === code.replace(/[-_]/g, '');
      });
      if (!foundAdmin) {
        try { localStorage.removeItem('inkme:pendingStudioCode'); } catch {}
        setError('Código não encontrado. Confira o código do estúdio com o seu tatuador e tente de novo.');
        return;
      }
      // INSERT simples (sem upsert): o upsert exigia permissão de UPDATE em
      // admin_clients, que não existe nas políticas — por isso o vínculo
      // sempre falhava. Duplicado (23505) conta como já conectado.
      const { error: linkError } = await client
        .from('admin_clients')
        .insert({ admin_id: foundAdmin.id, client_id: user.id });
      if (linkError && linkError.code !== '23505') throw linkError;
      try { localStorage.removeItem('inkme:pendingStudioCode'); } catch {}
      setAdmin(foundAdmin);
      setSlug('');
      setStatus('Você está conectado ao estúdio de ' + (foundAdmin.display_name || 'seu tatuador') + '.');
      await loadQuotes();
    } catch (err) {
      console.error('Erro ao conectar pelo código do estúdio', err);
      setError('Não foi possível conectar agora. Confira sua internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  // Código informado no cadastro: conecta automaticamente após o login.
  useEffect(() => {
    if (pendingCodeRef.current || !user || admin) return;
    let pending = '';
    try { pending = localStorage.getItem('inkme:pendingStudioCode') ?? ''; } catch {}
    if (!pending.trim()) return;
    pendingCodeRef.current = true;
    setSlug(pending);
    void joinStudio(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, admin]);
`;
c = c.slice(0,joinStart) + newJoin + c.slice(joinEnd);

if(c.includes('onSubmit={joinStudio}')){
  c = c.replace('onSubmit={joinStudio}', 'onSubmit={(event) => { event.preventDefault(); void joinStudio(); }}');
} else { console.log('WARN onSubmit anchor not found'); }

// Detalhe da resposta + cards clicáveis
const detail = String.raw`
        {selectedQuote && (
          <div className="relative z-10 mb-4 rounded-2xl border border-[#8a6d3b] bg-[#171310] p-4">
            <button type="button" onClick={() => setSelectedQuote(null)} className="mb-3 cursor-pointer rounded-full border border-[#8a6d3b] px-4 py-2 text-sm text-[#e8dcc3]">← Voltar</button>
            <p className="text-xs uppercase tracking-wide text-[#b8a888]">{statusLabel(selectedQuote.status)} · {new Date(selectedQuote.created_at).toLocaleDateString('pt-BR')}</p>
            <h3 className="mt-1 text-lg font-semibold text-[#f3ead8]">{selectedQuote.style_name || 'Orçamento'}</h3>
            <p className="mt-1 text-sm text-[#d8cbb8]">{[selectedQuote.palette, selectedQuote.region, selectedQuote.size ? selectedQuote.size + ' cm' : null].filter(Boolean).join(' · ')}</p>
            <p className="mt-3 text-base font-semibold text-[#e8c87a]">{priceLabel(selectedQuote)}</p>
            {selectedQuote.needs_in_person ? <p className="mt-1 text-sm text-[#d8cbb8]">Orçamento presencial: o valor final é definido no estúdio.</p> : null}
            <div className="mt-3 whitespace-pre-wrap rounded-xl bg-[#100d0b] p-3 text-sm leading-relaxed text-[#f3ead8]">{selectedQuote.artist_response?.trim() ? selectedQuote.artist_response : 'O tatuador ainda não escreveu uma resposta para este pedido.'}</div>
            {selectedQuote.briefing ? <p className="mt-3 whitespace-pre-wrap text-sm text-[#b8a888]">Seu pedido: {selectedQuote.briefing}</p> : null}
          </div>
        )}
`;
const loadingAnchor = c.indexOf('{loading ?');
if(loadingAnchor<0){console.error('loading anchor missing');process.exit(1);}
const lineStart = c.lastIndexOf('\n', loadingAnchor) + 1;
c = c.slice(0,lineStart) + detail + c.slice(lineStart);

const mapStart = c.indexOf('{quotes.map((quote) => (');
const ulEnd = c.indexOf('</ul>', mapStart);
if(mapStart<0||ulEnd<0){console.error('quotes map bounds',mapStart,ulEnd);process.exit(1);}
const newMap = String.raw`{quotes.map((quote) => (
              <li key={quote.id}>
                <button type="button" onClick={() => setSelectedQuote(quote)} aria-label="Abrir resposta do orçamento" className="relative z-10 block w-full cursor-pointer rounded-2xl border border-[#3a322a] bg-[#171310] p-4 text-left transition hover:border-[#8a6d3b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c9a45c]">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-[#f3ead8]">{quote.style_name || 'Orçamento'}</span>
                    <span className="text-xs text-[#b8a888]">{statusLabel(quote.status)}</span>
                  </span>
                  <span className="mt-1 block text-sm text-[#d8cbb8]">{[quote.palette, quote.region, quote.size ? quote.size + ' cm' : null].filter(Boolean).join(' · ')}</span>
                  <span className="mt-2 block font-semibold text-[#e8c87a]">{priceLabel(quote)}</span>
                  {quote.artist_response?.trim() ? <span className="mt-2 line-clamp-2 block text-sm text-[#d8cbb8]">{quote.artist_response}</span> : null}
                  <span className="mt-3 block text-sm font-medium text-[#c9a45c]">Clique para ver a resposta completa ›</span>
                </button>
              </li>
            ))}
            `;
c = c.slice(0,mapStart) + newMap + c.slice(ulEnd);

// normalizeStudioCode no lugar de slugifyStub (fim do arquivo)
const fnStart = c.indexOf('function slugifyStub');
if(fnStart>=0){
  c = c.slice(0,fnStart) + String.raw`function normalizeStudioCode(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/\s+/g, '');
}
`;
} else {
  c += String.raw`\nfunction normalizeStudioCode(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/^@/, '').replace(/\s+/g, '');
}
`;
}
write('components/ink/clients-screen.tsx', c);

// ---------- auth-screen.tsx ----------
let a = read('components/ink/auth-screen.tsx');
must(a,"mode === 'cadastro' && role === 'admin'",'campo codigo condicao');
a = a.replace("mode === 'cadastro' && role === 'admin'", "mode === 'cadastro'");
a = a.replace(/Código do seu estúdio \(link público\)/, "{role === 'admin' ? 'Código do seu estúdio (link público)' : 'Código do estúdio do seu tatuador (opcional)'}");
const signUpRe = /await signUp\([^;]*\);/;
must(a,'await signUp(','signUp call');
a = a.replace(signUpRe, (m)=> "if (role === 'cliente' && studioSlug.trim()) { try { localStorage.setItem('inkme:pendingStudioCode', studioSlug.trim()); } catch {} }\n      " + m);
write('components/ink/auth-screen.tsx', a);

// ---------- migration SQL idempotente ----------
const sql = String.raw`-- v25: garante o vínculo cliente -> tatuador pelo código do estúdio.
-- Idempotente, sem apagar dados. O app passou a usar INSERT simples em
-- admin_clients (o upsert exigia UPDATE, que não é concedido aqui).
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_clients ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON admin_clients TO authenticated;

DROP POLICY IF EXISTS "read_own_profile" ON profiles;
CREATE POLICY "read_own_profile" ON profiles FOR SELECT TO authenticated
USING (
  auth.uid() = id
  OR (role = 'admin' AND studio_slug IS NOT NULL)
  OR EXISTS (
    SELECT 1 FROM admin_clients ac
    WHERE (ac.admin_id = profiles.id AND ac.client_id = auth.uid())
       OR (ac.client_id = profiles.id AND ac.admin_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "v25_read_own_links" ON admin_clients;
CREATE POLICY "v25_read_own_links" ON admin_clients FOR SELECT TO authenticated
USING (admin_id = auth.uid() OR client_id = auth.uid());

DROP POLICY IF EXISTS "v25_insert_own_link" ON admin_clients;
CREATE POLICY "v25_insert_own_link" ON admin_clients FOR INSERT TO authenticated
WITH CHECK (client_id = auth.uid() OR admin_id = auth.uid());
`;
write('supabase/migrations/20261212000000_v25_fix_studio_link.sql', sql);
console.log('DONE');
