# Implementação da auditoria web e API · 10/12/2026

Alterações nas telas React/TypeScript e na API Java 21/Spring Boot, executadas na ordem P0, P1 e P2. O fluxo usa PostgreSQL com Flyway. Pix direto continua vinculado ao entregador designado e o recebimento manual depende de autorização. A finalização exige saldo quitado e paradas concluídas. A operação segue sem foto e OTP.

## P0 — Fluxos críticos

- **Pagamentos do proprietário.** O painel Pix abre sob demanda com as permissões do proprietário e usa a versão atual da entrega para operações com `If-Match`. A ação concluída atualiza a lista e mantém os detalhes abertos para consulta.
- **Conta e sessão.** A senha atual inválida gera erro de formulário. A troca de senha preserva a sessão identificada e revoga as demais. A interface de segurança fica disponível ao proprietário. A revalidação da sessão segue o roteamento da aplicação e preserva páginas públicas em caso de 401.
- **Navegação.** Um link direto do entregador pode abrir o registro selecionado fora do filtro padrão, inclusive se já estiver concluído ou cancelado. Conversas e notificações mantêm os destinos operacionais e os parâmetros da URL.
- **Apresentação.** Correção de traduções para códigos de domínio com `_`, mensagens de sucesso e erro independentes do idioma, contrastes no modo escuro e layout da operação no portal do cliente e dos relatórios em telas estreitas.

## P1 — Operação, financeiro e telas administrativas

- **Proprietário.** A métrica Aguardando inclui `AGUARDANDO_ENTREGADOR` sem profissional designado. Os KPIs deixam de se repetir no cabeçalho. As ações rápidas incluem **Nova entrega**. A linha do tempo mostra data e hora e encaminha à auditoria.
- **Entregador.** A interface apresenta a etapa vigente de coleta, rota, parada, devolução ou finalização. Registros encerrados exibem o histórico. Ocorrências e recebimentos ficam disponíveis de acordo com o estado da entrega, e a tentativa financeira pode ser recuperada após falha de comunicação.
- **Cliente.** O portal mostra ocorrências nos detalhes da entrega, valida as etapas do formulário antes do envio e separa solicitações ainda sem cobrança na consulta de pagamentos. Foram ajustados links de WhatsApp, estados de erro e confirmação de remoção de endereços.
- **Financeiro.** O gráfico mensal usa o valor líquido dos estornos. A distribuição por forma de pagamento exclui estornos e entregas canceladas, e o ranking exclui canceladas. A Razão aceita competência explícita e oferece fechamento de meses anteriores e reabertura com motivo e controle de versão.
- **Cadastros.** A reativação de cliente ou entregador reabilita o login vinculado. Sessões revogadas continuam inválidas. Dados anonimizados permanecem bloqueados. Erros de edição aparecem no diálogo e preservam a lista de cadastros.

### Rotas e fluxos na interface

| Fluxo | Onde ficou disponível |
| --- | --- |
| Contatos enviados pelo site | Proprietário → Contatos do site, com consulta e mudança de situação |
| Links públicos `/rastrear/:token` | Proprietário → Entregas, com geração e revogação. A URL completa aparece na geração |
| Solicitações LGPD | Proprietário → Privacidade, com fila, andamento, histórico e conclusão vinculada à anonimização |
| Fechamento mensal | Proprietário → Razão financeira, com histórico e reabertura |
| Ocorrências da entrega | Cliente → Minhas entregas → Detalhes |
| Preferências de notificação | Conta do cliente, que já oferecia essa configuração |

Recorrências, sincronização offline e cadastro de cliente pelo entregador ficaram fora desta etapa. Esses fluxos ampliam o escopo de despacho e exigem decisões operacionais próprias.

## P2 — Tipografia, acessibilidade e movimento

- Pilha nativa de fontes para interface e títulos, números tabulares em métricas e valores, foco visível e alvos operacionais maiores.
- Hierarquia de títulos, landmarks das telas públicas de autenticação, página 404, parâmetros preservados após o login e navegação do proprietário agrupada por área.
- Seis melhorias de interação. Feedback ao pressionar, entrada e saída de toasts com pausa, menu lateral móvel, modais e confirmações, popovers junto ao gatilho e confirmação de anonimização por pressão prolongada com alternativa por teclado. As transições têm tratamento para movimento reduzido e, no fundo dos diálogos, transparência reduzida.

## Verificado antes da interrupção dos testes

- Frontend com **108 testes aprovados** e build de produção concluído. O build avisou sobre um chunk acima de 500 kB.
- Navegador local com login, painel do proprietário, ação **Nova entrega**, segurança da conta, tema escuro, menu a 375 px, retorno do foco com Escape e página 404. A página inicial também foi inspecionada em 375 e 1280 px.
- API iniciada em PostgreSQL 16 descartável com Flyway. Na execução Java intermediária, **145 testes passaram**. Três verificações dependentes do Docker pararam na inicialização do ambiente.
- Na checagem manual da troca de senha, senha atual inválida retornou 400 e a troca retornou 200. A renovação da sessão ficou sem confirmação nessa execução.

## Sem nova verificação

A validação integrada dos novos fluxos, os ajustes finais de bloqueio LGPD e a exclusão de canceladas da distribuição por forma de pagamento ficaram sem nova execução. Os números acima descrevem a implementação antes da integração com a versão mais recente da `main`. Conforme solicitado, a integração posterior também seguiu sem nova rodada de testes. A auditoria local não homologou os fluxos em produção.

## Integração com a main

A auditoria foi reaplicada sobre `755b093`. A versão integrada usa a logo `js-boy-logo-oficial-2026.jpg` trazida pela `main` no site, no rastreamento e nos PDFs. A lateral do painel usa a imagem de motoboy publicada no mesmo conjunto de alterações. Foram incorporadas a paginação, a consulta agregada de relatórios, a recuperação de acesso por solicitação e as migrations V23 a V26 já presentes no remoto.

A primeira implantação da integração, a partir de `628aa26`, falhou na compilação por uma importação duplicada em `api.test.ts`. A duplicata foi removida e o comando da Vercel (`VITE_API_URL=/backend npm run build`) passou localmente. A suíte de testes não foi executada nesta correção.
