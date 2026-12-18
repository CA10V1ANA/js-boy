# Estado do JS Boy

## Nova vitrine pública com rota interativa — 15/12/2026

- A frente pública adotou identidade preto fosco e latão do selo oficial 2026 em rolagem editorial enxuta, sem emojis, sem passos numerados e sem grades genéricas de cards, destacando o acesso a `/cadastro` e `/contato` desde a primeira dobra.
- Adicionado `InteractiveRouteHero` com moto SVG animada por mola criticamente amortecida via `ref` (zero `setState` em `requestAnimationFrame`, interrompível em movimento e compatível com `prefers-reduced-motion`), além de barra deslizante em Fluxo da entrega e abas de sublinhado `2px` alternando Conta no Portal e Pedido avulso.
- Corrigidos bugs de contraste/alinhamento no cabeçalho e rodapé públicos, separação de superfícies no tema escuro, `H1` em `<= 360px` e exibição do atalho de WhatsApp no header mobile de `/login` e `/cadastro`; adicionadas 152 chaves `site.v2.*` com paridade PT/EN/ES.
- Validação local em cópia isolada: 40/40 testes focados (8 arquivos, incluindo `LandingPage.test.tsx`, `InteractiveRouteHero.test.tsx` e `messages.test.ts`), checagem TypeScript e build Vite aprovados; Playwright em Chrome headless validou 21 combinações de rotas (1440px, 390px e 320px, claro e escuro), stress-test de e-mail longo + fonte 150% em 320px sem overflow e interações reais. Sem `git commit` e sem homologação em produção.

## Jornada pública até o cadastro — 14/12/2026

- Serviços e Como funciona priorizam o orçamento sem cadastro. Para clientes prioriza a entrada no portal. O formulário de orçamento começa pelos detalhes da entrega e mantém o rascunho em memória ao consultar a Política de Privacidade.
- Login, cadastro e recuperação de acesso têm ações mais claras. A política ganhou um índice de seções. O rastreamento orienta a pedir outro link quando está indisponível e oferece nova tentativa em falhas temporárias.
- A checagem TypeScript, o build e os 35 testes focados passaram. No Edge, a revisão visual usou a prévia local. Foi confirmado que os campos preenchidos são restaurados ao voltar da política e que o botão de orçamento aparece na primeira tela a 390 × 844 px.

## Visões gerais de cliente e entregador — 14/12/2026

- Cabeçalhos, barras laterais, indicadores e atalhos seguem a apresentação do painel do proprietário. Os menus de cliente e entregador usam os grupos Operação, Financeiro e Conta, com as rotas de cada perfil.
- As visões gerais destacam a entrega acompanhada ou a próxima ação. A rota detalhada fica abaixo dos indicadores. O TypeScript, o build e os 27 testes focados passaram. A comparação visual local usou dados simulados em desktop e celular.

## Home pública orientada ao orçamento — 14/12/2026

- Os quatro cards do portal deram lugar à faixa “Como funciona”, com trajeto, valor e acompanhamento. As duas chamadas “Pedir orçamento” abrem o formulário público existente. As informações sobre a conta e os pagamentos continuam na página Para clientes.
- Os 139 testes do frontend, a checagem TypeScript e o build passaram. No Edge, o botão principal ficou visível em seis larguras de 320 a 1440 px. Os dois botões abriram o formulário no topo e a página foi conferida nos temas claro e escuro e nos três idiomas.

## Navegação e chamada principal do site público — 14/12/2026

- Os links públicos do rodapé abrem o destino no topo e levam o foco ao conteúdo. O botão Voltar do navegador recupera a posição anterior. A home destaca “Pedir orçamento” e leva ao formulário de contato. No celular, o WhatsApp fica no cabeçalho fixo e o atalho para voltar ao topo fica no rodapé.
- Os 138 testes do frontend, a checagem TypeScript e o build passaram. O Edge confirmou a navegação do rodapé, o acesso ao WhatsApp sem sobreposição e o layout em sete larguras de 320 a 1440 px, além do menu em modo paisagem. A validação foi local.

## Correção das verificações e validação local — 14/12/2026

- Spring Boot 4.0.10 com Spring MVC 7.0.11 e Java 21. Adaptados os módulos de Flyway, clientes HTTP, segurança, Jackson e Testcontainers. Removidas as duas exceções do Trivy. As migrations V1 a V26 já constavam como bem-sucedidas no Supabase.
- Atualizados React Router, Zod, o adaptador do React Hook Form, Vite, Vitest e dependências transitivas. A instalação limpa e a auditoria do npm terminaram com zero alertas. O build da Vercel passou localmente, com aviso de tamanho do pacote principal.
- Ajustados os testes de PDF, fila LGPD e acesso do entregador. Os 137 testes do frontend passaram. O Maven validou 151 testes e 67 de integração em cópia temporária com PostgreSQL 16 local no lugar dos contêineres. A cobertura inclui bloqueio de reativação de cliente anonimizado e distribuição por forma de pagamento após estorno e cancelamento. O pacote final com o módulo de console H2 do perfil local passou em 147 testes independentes do Docker.

## Diagnóstico do push e do Supabase — 14/12/2026

- `755b093` chegou à `main` e foi publicado na Vercel em 05/12. Em 10/12, o build de `628aa26` falhou por uma importação duplicada em `api.test.ts`. A correção `f4e6848` chegou à `main` e o deploy de produção ficou `READY`.
- Em 05/12 e 10/12, o `npm audit` bloqueou o frontend antes dos testes, com sete alertas altos e dois moderados. O Trivy também sinalizou dependências web e dois CVEs em Spring WebMVC. As exceções documentadas de Spring venceram em 08/11. Backend, validação das migrations e checagem de segredos passaram nas execuções consultadas.
- O aviso do Supabase de 08/12 era de possível pausa por inatividade. Em 14/12, o projeto constava como `ACTIVE_HEALTHY`, `select 1` respondeu e o endpoint público `/backend/api/health` confirmou HTTP 200 e `UP` na segunda tentativa. A verificação consultou o banco sem escrever dados. Os fluxos operacionais não foram homologados.

## Edição da própria conta — 15/10/2026

- Entregador: nome, e-mail de acesso, telefone, placa e Pix editáveis em Meu perfil. Cliente: e-mail, telefone/WhatsApp, CPF/CNPJ e endereço editáveis na conta, sem aprovação do proprietário.
- Formulários responsivos com campos identificados, máscaras, feedback e traduções nos três catálogos. Atualização do contexto de autenticação após salvar.
- API restringe as alterações ao vínculo do usuário autenticado e reutiliza normalização, validação de Pix/documento, versão e auditoria existentes. E-mail duplicado é rejeitado; links anteriores de verificação e recuperação são consumidos quando o e-mail muda. JWT vincula também o ID imutável da conta; renovação de sessão existente preservada.
- Maven verify aprovado, incluindo 59 testes de integração e regressões de isolamento de contas, dados inválidos, versão antiga e novo login. Frontend: 78 testes aprovados; TypeScript/build Vite aprovados (aviso existente de chunk acima de 500 kB).
- Sem mudanças de migrations ou mobile. Sem homologação de produção.

## Temas e mensagens da interface web — 15/10/2026

- Tema claro/escuro e idiomas português, inglês e espanhol, com seleção acessível, persistência local e sincronização entre abas.
- Catálogos UTF-8 `messages.properties` (inglês), `messages_es.properties` e `messages_pt.properties`, resolvidos por `message('pagamento.aba.esquerda')`. Traduções por contexto operacional; dados informados pelos usuários e códigos da API preservados.
- Testes locais: 75 aprovados; TypeScript e build Vite aprovados. Build emite aviso de chunk principal acima de 500 kB. Navegador: troca de idiomas/tema, persistência após recarga e cabeçalho em 320/375 px conferidos.
- Orientações e limites em `docs/temas-internacionalizacao.md`: mensagens de sistema conhecidas localizadas na web; conteúdos inéditos da API e e-mails do backend permanecem no idioma de origem. Sem homologação de produção nesta execução.

## Resolução dos gates após merge na main

- Branch `fix/gates-seguranca`, base `54dbd79`; usuário solicitou resolver verificações e segurança pendentes.
- Trivy remoto confirmou apenas dois CVEs restantes de Spring WebMVC; os outros 18 alertas foram corrigidos pelas atualizações enviadas.
- Não aplicabilidade de XSLT/SSE documentada com exceções apenas para dois IDs e `spring-webmvc@6.2.19`, vencimento 08/11/2026, e `SuperficieRestTest` obrigatório antes da análise. Não se afirma que a biblioteca foi corrigida.
- Auditoria Java consolidada no Trivy; npm audit preservado, limites de tempo e concorrência adicionados. OWASP não forneceu resultado final antes da mudança; não registrar como aprovado.
- Maven verify local: 140 testes unitários + 31 de integração aprovados. YAML/diff e escopo/prazo das exceções validados. Nova execução remota ainda requer confirmação.

## Acompanhamento do PR #2

- Os cinco commits da implementação/revisão foram enviados para `origin/work` a pedido do usuário; PR #2 aberto para `main`.
- CI remoto do primeiro candidato: Backend, Frontend, configuração local e migrations aprovados.
- Logs confirmaram Gitleaks sem `GITHUB_TOKEN` para PR e Trivy bloqueado por HTTP 429 no Maven Central.
- Corrigidos token automático/permissão de leitura do PR e preparação/cache Maven antes do Trivy, em commits separados em português. Sem comentários automáticos do Gitleaks.
- `dependency:resolve` executado com sucesso localmente; YAML, permissões do workflow reutilizável e diff validados. Resultados remotos do novo candidato ainda devem ser conferidos.
- Cloudflare Workers é uma integração externa à topologia Vercel/Railway/Supabase. O check fornece somente link para o painel; não houve acesso nem alteração dessa integração.
- Nova execução confirmou `secrets` e migrations aprovados; Trivy completou análise e revelou 20 alertas Java. Atualizações de Jackson/Netty/HttpCore5/Tomcat/PostgreSQL/BeanUtils cobrem as versões corrigidas de 18 ocorrências; `mvn verify` local passou com 169 testes. Dois CVEs condicionais de Spring (XSLT/SSE ausentes na API) permanecem visíveis, sem supressão. Diagnóstico e limites em `docs/diagnostico-checks-pr-2.md`.

## Registro da implementação e revisão local

- Projeto: JS Boy (`CA10V1ANA/js-boy`), checkout `/workspace/js-boy`, branch `work`, base `e0d05d1`; sem alterações preexistentes.
- DevPilot importado com proveniência em INTEGRACAO.md; skills locais aplicadas à implementação e revisão completa solicitadas.
- Pix direto/dinheiro, confirmação autorizada/idempotente, saldo/estorno e finalização condicionada às paradas implementados; histórico preservado, emissão nova MP e exigências foto/OTP retiradas.
- Revisão de 08/10/2026 (Fortaleza): stack Java/web atualizada, exposição Data API protegida por V19, bootstrap prod opt-in, validação Resend/senha, identidade JWT, ocorrências, orçamento pendente, datas/dashboard/códigos e tentativa financeira após reload corrigidos.
- Topologia escolhida pelo usuário: Vercel + Railway + Supabase. Domínio próprio ainda será comprado; cookie Strict exige web/API HTTPS no mesmo domínio-base.
- Auditoria npm expressamente autorizada e executada: zero alertas após atualizações. Resultado Java/secret/imagens depende do gate remoto; scan oficial Codex Security indisponível nesta sessão.
- Backend final: 138 unitários + 31 integrações (169) aprovados. Frontend: 43 testes/build; npm audit zero alertas.
- Evidências e contagens finais em docs/revisao-completa-2026-10-08.md. Banco fictício restaurado em destino isolado; profile prod iniciou/reiniciou e renovou sessão sem OTP, sem envio real de e-mail.
- Documentos atuais: explicacao-completa-do-projeto.md e publicacao-vercel-railway-supabase.md. Guias anteriores sinalizados como históricos.
- Navegador mobile: proprietário/Pix com resposta perdida/reload; cliente isolado e entregador/dinheiro com quatro paradas e finalização aprovados. Versão de criação corrigida por regressão 0/1 e suíte final.
- Não houve commit/push/deploy nem uso de banco/provedores reais. Aceite real depende de domínios, TLS, banco/bucket, e-mail, gates e recuperação em homologação.

## Auditoria web e API — 10/12/2026

- Escopo aplicado ao fluxo React + Spring Boot em três ondas. A P0 ajustou pagamentos do proprietário sob demanda, troca de senha e 401 público, navegação do entregador, traduções, layout e contraste no tema escuro.
- A P1 alinhou a fila e as ações rápidas do proprietário, a sequência operacional do entregador, os detalhes do cliente, os relatórios com estornos e o fechamento na Razão. Reativar um cadastro comum reativa o login vinculado. Contas anonimizadas permanecem bloqueadas.
- A interface passou a cobrir contatos do site, links de rastreamento, fila LGPD, fechamento mensal e ocorrências do cliente. Recorrências, sincronização offline e cadastro de cliente pelo entregador ficaram fora desta etapa. Preferências de notificação já estavam na conta do cliente.
- A P2 aplicou fontes nativas, títulos e navegação acessíveis, página 404 e feedback de pressão, toasts, drawer, modais, popovers e confirmação de anonimização. Preservados o modo proprietário Supabase e as migrations existentes.
- Antes da interrupção dos testes a pedido do usuário, o frontend passou em 108 testes e no build com aviso de chunk acima de 500 kB. No navegador foram conferidos login, painel, ação Nova entrega, rota de segurança, tema escuro, drawer a 375 px e 404. A API iniciou com PostgreSQL 16 e Flyway no ambiente local descartável.
- Na execução Java intermediária, 145 testes passaram e três dependentes de Docker falharam na preparação do ambiente. A verificação manual da troca de senha recebeu 400 para senha incorreta e 200 para troca, mas parou no refresh por HTTP do cliente de teste. A validação integrada dos demais fluxos, os ajustes finais de bloqueio LGPD e a exclusão de canceladas da distribuição por meio de pagamento ficaram sem nova execução por pedido do usuário. Nenhuma homologação ou publicação foi executada.
- Integração posterior sobre `755b093`, com a logo oficial de 2026, o ponto de entrada atualizado, o novo fluxo de recuperação de acesso, os relatórios agregados e as migrations V23 a V26 vindas do remoto. O registro completo está em [docs/auditoria-web-api-2026-12-10.md](../docs/auditoria-web-api-2026-12-10.md). A integração seguiu sem nova rodada de testes.
- A Vercel recebeu `628aa26`, mas o TypeScript reprovou o build por uma importação duplicada de `emitToast` em `api.test.ts`. A duplicata foi removida e `VITE_API_URL=/backend npm run build` passou localmente. A suíte de testes permaneceu sem nova execução.

## 2026-12-17 — Portal do cliente e vencimento

- Tema claro e escuro do cliente, acompanhamento, filtros, detalhes em painel lateral e solicitação em três etapas. Corrigido envio antecipado ao avançar para a revisão.
- V27 adiciona uma data opcional por entrega. Sem ajuste do proprietário, o vencimento acompanha o início da janela no fuso do agendamento. Sem data, não há vencimento. Nenhum lançamento é criado por esse cálculo.
- Frontend com Node 24 passou no build (aviso de tamanho de bundle) e em 147 testes. Edge com API simulada em desktop e celular cobriu solicitação, cancelamento, endereço, avisos, filtros, temas, estados vazios e redução de movimento.
- Suíte Java iniciada antes do adiamento dos testes de backend. 148 passaram e 3 tiveram erro de infraestrutura Docker. Integração PostgreSQL/Flyway e homologação com a API real pendentes.

## 2026-12-17 — Reprodução do HTML do portal

- Portal com logo oficial isolada, navegação responsiva, telas e animações do modelo com movimento reduzido e sem repetição contínua. Solicitação em quatro etapas, ajuste de vencimento preservado e prioridade nas observações.
- API do cliente retorna primeiro nome do entregador, fim da janela e ajuste do vencimento. V27 confirmada no Supabase após ativar Flyway em produção. Nenhuma migration adicional nesta revisão.
- Build frontend com aviso de tamanho do pacote principal e 147 testes passando. Edge com API simulada cobriu desktop e celular, temas, estado vazio, envio, cancelamento, endereço e leitura de avisos. Java 21 compilado sem testes. Homologação autenticada com dados reais pendente.

## 2026-12-18 — Recuperação de senha do cliente
- Proprietário confirma identidade e autoriza código único por 15 minutos. Cliente escolhe a senha em /redefinir-senha. A troca revoga sessões. Entregadores mantêm senha temporária.
- Passaram 14 testes do frontend, build com Node 24, 2 testes unitários Java e 1 integração HTTP com PostgreSQL 16 descartável (incluindo expiração, reuso e sessão antiga). Docker indisponível, teste executado em cópia temporária com conexão local. Sem homologação em produção.
