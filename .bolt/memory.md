# Project memory

## Product intent & audience

- App de assistente de tatuagens em português, sem login/autenticação.
- Fluxos principais: "Criar" (montagem de ideia de tatuagem: descrição, significado, elementos, estilo, cor, local do corpo, tamanho, etapa), tela "Projetos" (listar/abrir/salvar/excluir ideias salvas) e tela "Orçar" (gera ficha de orçamento enviada ao WhatsApp).

## Brand personality & voice

- Tom acessível e amigável em PT-BR (ex.: metáfora "caderno compartilhado" para explicar persistência sem login).

## Visual design & UX direction

- Fluxo de criação em etapas (wizard), com salvamento automático do rascunho e retomada após reload.
- Tela de projetos substituiu exemplos fixos por dados reais do banco; ações: abrir, salvar, excluir.
- Ficha de orçamento mantém envio via WhatsApp como canal principal, com persistência adicional.

## Decisions, constraints & rationale

- Backend: Supabase (Postgres). Tabelas criadas: projetos (campos do fluxo Criar + etapa atual) e fichas de orçamento (nome, cidade, observações, faixa de preço estimada).
- Sem login: sem RLS por usuário; dados visíveis ao app sem autenticação (espaço compartilhado). Acesso a dados configurado sem auth.
- Build Next.js verificado, sem erros; cliente do banco criado no app.

## Open questions & assumptions

- Sem login, todos os usuários compartilham o mesmo conjunto de projetos; usuário pode futuramente querer contas/cadernos privados — adicionar autenticação e RLS se necessário.
- Supõe-se que a faixa de preço estimada é calculada no app e apenas registrada.