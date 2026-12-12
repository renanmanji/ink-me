const fs=require('fs');
let p='components/ink/clients-screen.tsx';
let s=fs.readFileSync(p,'utf8');
s=s.split('.style_name').join('.style');
s=s.split('.palette').join('.color');
s=s.split('.region').join('.place');
if(!s.includes('if (!client) throw')){
  s=s.replace('const client = getSupabase();', "const client = getSupabase();\n      if (!client) throw new Error('Supabase não configurado');");
}
if(!s.includes('function priceLabel')){
  s += String.raw`

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function priceLabel(quote: QuoteRequestRow): string {
  if (quote.needs_in_person) return 'Orçamento presencial';
  if (quote.artist_final_value != null) return 'Valor definido: ' + formatBRL(Number(quote.artist_final_value));
  if (quote.estimate_min != null && quote.estimate_max != null) {
    return 'Estimativa: ' + formatBRL(Number(quote.estimate_min)) + ' a ' + formatBRL(Number(quote.estimate_max));
  }
  return 'Aguardando valor do tatuador';
}

function statusLabel(status: string | null | undefined): string {
  if (!status) return 'Enviada';
  return status;
}
`;
}
fs.writeFileSync(p,s);
console.log('OK2');
