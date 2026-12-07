# Project memory

## Product intent & audience

- App de assistente para estúdios/tatuadores em português. Dois perfis: **administrador** (estúdio/tatuador, dono da própria página) e **cliente** (acessa páginas de estúdios para acompanhar orçamentos).
- Fluxos principais: cadastro/login com escolha de tipo de conta; "Criar" (montagem de ideia de tatuagem: descrição, significado, elementos, estilo, cor, local do corpo, tamanho, etapa); "Projetos" (listar/abrir/salvar/excluir); "Orçar" (ficha de orçamento enviada ao WhatsApp).
- Cliente informa o **código único do estúdio** (ex.: "tinta-viva") para se vincular e ver orçamentos daquele admin em tela própria ("Acompanhe seus orçamentos").

## Brand personality & voice

- Tom acessível e amigável em PT-BR.

## Visual design & UX direction

- Fluxo de criação em etapas (wizard), com salvamento automático do rascunho e retomada após reload.
- Tela de cadastro com escolha de tipo de conta (administrador ou cliente) e campo de código do estúdio.
- Tela de projetos com ações: abrir, salvar, excluir; dados reais do banco (sem exemplos fixos).
- Ficha de orçamento mantém WhatsApp como canal principal de envio.

## Decisions, constraints & rationale

- Backend: Supabase (Postgres); cliente do banco criado no app; build Next.js verificado sem erros.
- Estrutura de dados: perfis de usuário ligados às contas com papel (admin/cliente); tabela de vínculos estúdio↔cliente; cada orçamento registra o estúdio de origem para aparecer na área do cliente.
- Evolução do modelo: antes era espaço compartilhado sem login; agora há autenticação com perfis por papel, admin gerencia seus próprios clientes e dados.

## Open questions & assumptions

- **Credenciais do Supabase ainda não chegaram ao ambiente** — o app avisa na tela de login; o cadastro não funciona até a conexão ficar ativa nas configurações do Bolt. Código já pronto para funcionar sem mudanças extras.
- Supõe-se que a faixa de preço estimada é calculada no app e apenas registrada.
- Detalhes de RLS/políticas por usuário ainda não confirmados após a introdução da autenticação.