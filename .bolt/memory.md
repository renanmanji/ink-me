# Project memory

## Product intent & audience

- App de assistente para estúdios/tatuadores em PT-BR. Dois perfis: **administrador** (estúdio/tatuador) e **cliente** (acompanha orçamentos via código único do estúdio, ex.: "renantattoo").
- Fluxos: cadastro/login com tipo de conta; criação de ideia de tatuagem em etapas; projetos (abrir/salvar/excluir); solicitação de orçamento.
- Fluxo do cliente (seções 04–07), tudo salvo no projeto: **04 Mural de referências** (upload de fotos em armazenamento privado, reordenar, anotar, marcar aproveitamento por traço/sombra/cor/textura, recarrega ao reabrir rascunho); **05 Prompt & Briefing** (montado a partir de ideia/estilo/medidas/mural, editável, copiável, regenerável); **06 Valores & Proporções** (busca regras ativas dos estúdios acompanhados, faixa em reais por artista com critérios; "somente avaliação manual" aparece sem faixa; sempre rotulado como estimativa, nunca preço final); **07 Solicitar orçamento** (escolha de destinatário, disponibilidade, revisão com caixas do que será compartilhado, confirmação explícita, erro real se falhar com rascunho preservado).
- Perfil do tatuador: aba **"Regras"** (visível só a admins) para criar/editar/ativar/desativar regras (estilo, faixa de tamanho, valores min/máx, filtros opcionais de região/complexidade/cor, flag "somente avaliação manual"); intervalos inválidos e regras conflitantes barrados antes de salvar. Lista de pedidos recebidos com briefing e referências; mudança de status (Enviada → Em análise → Respondida) refletida para o cliente em "Meus orçamentos".

## Brand personality & voice

- Tom acessível e amigável em PT-BR.

## Visual design & UX direction

- Fluxo de criação em etapas (wizard): revisão → mural → briefing → estimativa → pedido, com salvamento automático do rascunho e retomada após reload.
- A faixa de preço mostrada no pedido é **congelada no envio** — mudanças posteriores nas regras não alteram pedidos antigos.
- Estimativas sempre identicadas como tal; nunca como preço final.
- E-mail de confirmação: reenvio automático no login quando conta não ativada, com botão manual "Reenviar e-mail de confirmação" e aviso sobre caixa de spam.

## Decisions, constraints & rationale

- Backend: Supabase (Postgres); banco conectado e verificado — tabelas de perfis (papel admin/cliente), projetos, orçamentos/pedidos, vínculos estúdio↔cliente e regras de orçamento; checagem de segurança (RLS) passando sem pendências. Cada tatuador só enxerga/altera as próprias regras.
- Navegação do fluxo ligada: 03→04→05→06→07; projeto salvo antes do mural; assinaturas alinhadas entre app e telas novas (contagem de referências, texto do briefing).
- Build passando com validação de tipos.
- Conta do dono no banco: renanmanji12@gmail.com, papel **administrador**, código **renantattoo**, e-mail confirmado (07/12).
- Evolução: antes espaço compartilhado sem login; agora autenticação por papel com admin gerenciando seus próprios dados.

## Open questions & assumptions

- Criação por IA com geração de imagem continua **pendente**; o mural cobre envio de referências, mas não a geração por IA.
- Credenciais do Supabase ainda não chegam ao ambiente de preview do Bolt (aviso na tela de login); código pronto para funcionar quando a conexão ficar ativa.
- Faixa de preço estimada é calculada no app e apenas registrada.
- A testar: duas contas (tatuador criando regra, cliente enviando pedido) e pedido sem regra compatível (deve ir para avaliação manual).