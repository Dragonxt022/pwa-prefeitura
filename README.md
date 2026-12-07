# Prefeitura Digital — piloto PWA

Piloto de atendimento ao cidadão: abrir solicitação, receber protocolo, acompanhar o andamento,
avaliar o atendimento e consultar avisos da cidade — com funcionamento offline e instalação como app.

> ⚠️ **Ambiente de demonstração.** Os dados são fictícios. Catálogo, solicitações, usuários, sessões e
> configurações ficam no MySQL em produção. Sem banco configurado, o piloto usa
> `backend/data/estado.json` para desenvolvimento e testes. Não use dados pessoais reais neste projeto.

## O que já está no piloto

- Catálogo com **8 serviços**: iluminação, pavimentação, limpeza, poda, fiscalização, sinalização,
  zeladoria urbana e meio ambiente.
- Busca de serviços sem diferenciar maiúsculas ou acentos, na Home e em `/servicos`, com filtro por
  categoria e destaque dos 6 serviços principais.
- Nova solicitação com descrição, endereço, contato opcional, **CEP assistido** (ViaCEP),
  **localização geográfica**, **foto** e busca de serviço.
- **Rascunho automático** e **fila offline** com reenvio automático ao voltar a conexão. O `clientId`
  evita criar o mesmo pedido duas vezes em caso de retry.
- Detecção de pedidos parecidos por serviço, endereço e proximidade, sem expor protocolo, endereço ou
  qualquer dado do pedido existente.
- **Código de acesso** individual, gerado no aparelho e exibido apenas na confirmação. O protocolo só
  pode ser consultado com o código; o backend guarda apenas o hash.
- Acompanhamento por protocolo + código de acesso, com status, prazo/SLA, histórico, foto, mapa e
  **Meus pedidos** salvos no aparelho. Quem tem conta vê também os pedidos vinculados no servidor.
- Avaliação de 1 a 5 estrelas após a conclusão, com comentário opcional e o mesmo código de acesso.
- Notificações locais no app quando um status muda (sem push em segundo plano neste ciclo).
- **Painel de gestão com login:** sessão por cookie `HttpOnly`, “manter conectado” por 30 dias e
  restauração automática ao recarregar. Perfis `admin`, `triagem` e `setor`.
- **Fila por setor:** a triagem central vê tudo; cada usuário de secretaria vê apenas os pedidos
  encaminhados para o próprio setor.
- **Transferência e reclassificação:** evento auditável em `transferencias`, selo “Transferida”, troca
  de setor/serviço e preservação do SLA original por padrão.
- **Impressão:** seleção de pedidos ou resultado dos filtros via CSS de impressão, sem expor foto.
- **Mini IA de triagem com fila:** classificador local por regras, desligado por padrão, com suporte a
  Ollama (Qwen3 1.7B) via `/api/chat` e modo de pensamento desativado (`think: false`). A inferência
  roda em fila depois da gravação: o cidadão recebe o protocolo na hora, a sugestão é aplicada quando
  o modelo responde e o formulário avisa quando há muitas solicitações na fila.
- **Conta do cidadão (LGPD):** cadastro com e-mail, senha, telefone e endereço; telefone e endereço
  preenchem automaticamente novas solicitações. O perfil permite editar, baixar os dados, excluir a
  conta e recuperar a senha por link de uso único enviado por e-mail, com consentimento registrado e
  Aviso de Privacidade próprio. Sem SMTP configurado, o admin gera o mesmo link em Configurações →
  Cidadãos para entregar por um canal verificado.
- **Pedidos da conta:** solicitações feitas logado ficam vinculadas ao cadastro e aparecem em
  “Meus pedidos” sem depender do aparelho. Pedidos antigos podem ser vinculados com protocolo + código,
  e a avaliação também funciona pela conta.
- **Catálogo administrativo:** 11 secretarias oficiais, setores e serviços editáveis em
  Configurações → Catálogo, persistidos no MySQL, com soft delete, bloqueio por solicitação aberta e
  auditoria de alterações. A Ouvidoria foi removida do catálogo.
- **Avisos da cidade:** editáveis em Configurações → Avisos, persistidos no MySQL, com agendamento
  por data de publicação, soft delete (ativar/desativar) e auditoria. A Home exibe apenas avisos
  ativos já publicados, do mais recente para o mais antigo.
- Acessibilidade: atalho “Pular para o conteúdo”, foco visível, navegação por teclado, textos
  alternativos e controles de **fonte ampliada** e **alto contraste** no Perfil.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + Vite 8 + react-router-dom 7 |
| PWA | vite-plugin-pwa 2 (Workbox, `generateSW`, `autoUpdate`) |
| Backend | Express 5 (ESM) + MySQL (`mysql2`) para catálogo, solicitações, usuários, sessões e configurações + sessões com `scrypt` |
| Estilo | CSS próprio, mobile-first, dark mode automático |
| Triagem | Regras locais ou modelo local no Ollama (Qwen3 1.7B, sem modo de pensamento) |
| Qualidade | oxlint (frontend), `node:test` (backend), Playwright E2E e GitHub Actions |

## Pré-requisitos

- **Node.js 20.19+** (Vite 8 e vite-plugin-pwa 2 exigem). Recomendado: Node 22 LTS ou superior.
- npm 10+.
- Navegador Chromium para validar o Service Worker (Chrome/Edge).

```powershell
node -v   # deve ser >= 20.19
npm -v
```

## Instalação

```powershell
npm run install:all
```

Esse comando instala as dependências da raiz, do `frontend` e do `backend`.

## Execução

```powershell
# janela dividida: API (:3000) à esquerda, frontend (:5173) à direita
# (padrão: exposto na rede local para testar no celular)
.\iniciar-dev.cmd

# apenas neste computador (não expõe na rede)
.\iniciar-dev.cmd local

# equivalentes: duplo clique no arquivo ou npm run dev:split

# ambos na mesma janela, com saídas identificadas (api/web)
npm run dev

# ou em terminais separados
npm run dev:api
npm run dev:web
```

O `iniciar-dev.cmd` confere Node, instala dependências se faltarem, verifica se as portas 3000/5173
estão livres, mostra o IP da rede e abre os dois serviços em **painéis divididos do Windows Terminal**.
Sem Windows Terminal, ele cai para uma janela única com `concurrently`.

Acesse **http://localhost:5173**. O front chama `/api/...`; o proxy do Vite encaminha para
`http://localhost:3000` (configurável por `API_TARGET` no `frontend/.env`).

### Painel de gestão

Abra **http://localhost:5173/gestao** e entre com e-mail e senha. A sessão é gravada em cookie
`HttpOnly` (sem token em `localStorage`/`sessionStorage`) e, com “manter conectado”, dura 30 dias.

Contas demonstrativas (senha padrão `prefeitura-demo`, configurável por `DEMO_PASSWORD`):

| Conta | Papel | Escopo |
|---|---|---|
| `admin@prefeitura.demo` | Administrador | Todos os pedidos, setores e usuários |
| `triagem@prefeitura.demo` | Triagem / Protocolo | Fila completa e encaminhamento |
| `obras@prefeitura.demo` | Setor | Apenas Obras e Infraestrutura |
| `zeladoria@prefeitura.demo` | Setor | Apenas Zeladoria e Serviços Urbanos |
| `ambiente@prefeitura.demo` | Setor | Apenas Meio Ambiente |
| `fiscalizacao@prefeitura.demo` | Setor | Apenas Fiscalização e Posturas |
| `mobilidade@prefeitura.demo` | Setor | Apenas Mobilidade e Trânsito |

O administrador pode criar novos usuários de setor e editar o catálogo no próprio painel. A triagem central recebe as
novas solicitações quando a automação está desligada. Com `TRIAGEM_IA_ATIVA=true`, o classificador
local aplica o setor sugerido na criação; a equipe ainda pode transferir ou reclassificar manualmente.

Para compatibilidade com scripts antigos, defina `ADMIN_TOKEN` explicitamente para habilitar o
cabeçalho `x-admin-token` como acesso administrativo de emergência. Sem essa variável, o token legado
fica desativado. O fluxo normal do navegador usa o cookie de sessão.

### Testar o PWA (obrigatório para Service Worker)

Em `npm run dev` o Service Worker **não** é gerado por padrão. Para testar cache e offline de verdade:

```powershell
npm run build
npm run preview     # http://localhost:4173
```

Abra DevTools → **Application** → *Manifest* e *Service Workers*. O status deve ser "activated and is
running" e os caches `workbox-precache-v2-*` e `api-public-v3` devem existir. Respostas de
`/api/solicitacoes` **não** entram em nenhum cache do Service Worker.

Para depurar SW em desenvolvimento, altere `devOptions.enabled` para `true` em
`frontend/vite.config.js` (não use para validar comportamento final).

## Testes automatizados

```powershell
npm run test:backend   # node:test: contratos da API, código de acesso e persistência
npm run test:e2e       # Playwright: cria pedido, confere o código e protege a consulta
npm test               # executa backend e E2E em sequência
```

O E2E compila o frontend e sobe o **build de produção** em `5273`, com API isolada em `3100` e
`DATA_FILE` temporário. É preciso instalar o navegador uma vez com `npx playwright install chromium`.
O teste também confirma que o Service Worker não guarda nenhuma rota `/api/solicitacoes`. O workflow
`.github/workflows/ci.yml` executa instalação, lint, testes do backend, build, instalação do Chromium
e os testes E2E em cada push/PR.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run install:all` | Instala raiz, frontend e backend |
| `.\iniciar-dev.cmd` | API + frontend em painéis divididos, expostos na LAN |
| `.\iniciar-dev.cmd local` | Mesmo layout, escutando apenas em localhost |
| `.\scripts\liberar-firewall.ps1` | Libera TCP 5173/4173/3000 no firewall (LocalSubnet, requer admin) |
| `npm run dev:split` | Equivalente ao `iniciar-dev.cmd` |
| `npm run dev:lan` | API + Vite em uma janela, escutando na LAN |
| `npm run preview:lan` | Preview do build escutando na LAN |
| `npm run dev` | Sobe API e frontend na mesma janela com `concurrently` (`localhost`) |
| `npm run dev:api` | Só a API (`node --watch`) |
| `npm run dev:web` | Só o Vite |
| `npm run build` | Build de produção do frontend (`dist/`) |
| `npm run preview` | Serve o build em `:4173` com proxy `/api` |
| `npm run start:api` | API sem watch |
| `npm run lint` | oxlint no frontend |
| `npm run test:backend` | Testes de contrato e persistência com `node:test` |
| `npm run test:e2e` | Teste E2E com Playwright em portas isoladas |
| `npm test` | Backend + E2E |
| `npm --prefix frontend run icons` | Regenera os ícones PNG do PWA |

## Estrutura

```
.
├── backend/
│   ├── data/                  # estado.json legado (runtime, ignorado pelo Git)
│   ├── server.js              # bootstrap + porta + shutdown
│   └── src/
│       ├── app.js             # middlewares, CORS com credenciais, rotas, erros
│       ├── rotas/             # declaração dos endpoints e middlewares
│       ├── controladores/     # entrada e saída HTTP
│       ├── servicos/          # regras de negócio, sessões e notificações
│       ├── repositorios/      # MySQL (catálogo e dados) e fallback JSON local
│       ├── dominio/           # catálogo, sementes, normalização e triagem
│       ├── validadores/       # validação de solicitações, usuários e configurações
│       ├── apresentadores/    # contratos públicos e administrativos
│       ├── middlewares/       # autenticação, erros e rate limit
│       └── utils/             # erros, segurança, datas e texto
├── frontend/
│   ├── public/icons/          # 192, 512, maskable 512, apple-touch 180, favicon 32
│   ├── scripts/generate-icons.mjs
│   ├── src/
│   │   ├── assets/            # marca oficial (colorida e branca)
│   │   ├── componentes/       # Layout, StatusBadge e componentes de apresentação da gestão
│   │   ├── contexto/          # configurações compartilhadas da aplicação
│   │   ├── estilos/           # global.css e tokens visuais
│   │   ├── hooks/             # recursos, conexão, PWA e hooks da gestão
│   │   ├── i18n/              # infraestrutura de idioma e traduções
│   │   ├── paginas/           # Home, Servicos, NovaSolicitacao, Acompanhar, Perfil, Gestao, 404
│   │   ├── servicos/          # cliente HTTP, API, integrações, consultas, fila e rascunho
│   │   └── utils/             # formatação, prazos, imagem, acessibilidade e helpers da gestão
│   └── vite.config.js         # PWA, proxy, portas
├── doc/
│   ├── 01-projeto-inicial.md  # visão, escopo, métricas, riscos
│   ├── 02-requisitos.md       # RF/RN/RNF + contratos de API
│   ├── 03-plano-execucao.md   # fases, prazos, critérios de aceite
│   ├── 04-validacao.md        # evidências do teste local
│   ├── adr/                   # decisões de arquitetura
│   ├── evidencias/            # screenshots da validação
│   ├── imagens/logos/         # arquivos-fonte da marca oficial
│   └── historico/             # plano original preservado
└── package.json               # scripts de orquestração
```

O frontend usa uma estrutura plana em português. A página `paginas/Gestao.jsx` apenas compõe a
tela; sessão, fila, transferência, impressão e usuários ficam em hooks próprios, e a apresentação
é dividida em `componentes/gestao/`. A `paginas/NovaSolicitacao.jsx` segue o mesmo princípio:
formulário, rascunho, envio e fila ficam em `useNovaSolicitacao`, com hooks específicos para CEP,
foto, localização e semelhantes, e apresentação em `componentes/nova-solicitacao/`. A comunicação
com a API permanece centralizada em `servicos/`. O CSS global continua em `estilos/global.css`,
sem fragmentação artificial.

## API

Base: `http://localhost:3000/api`

Rotas públicas:

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Status e versão |
| GET | `/servicos` | Catálogo com os 8 serviços ativos |
| GET | `/avisos` | Avisos da cidade |
| GET | `/perfil` | Perfil fictício |
| GET | `/solicitacoes/semelhantes?tipo=&endereco=&latitude=&longitude=` | Pedidos parecidos: apenas tipo, status, distância e faixa de tempo em aberto; sem protocolo, endereço ou contato |
| POST | `/solicitacoes` | Cria solicitação; exige `codigoAcesso` no corpo e devolve protocolo sem o hash |
| GET | `/solicitacoes/:protocolo` | Consulta com histórico; exige o cabeçalho `x-codigo-acesso` |
| GET | `/solicitacoes/:protocolo/status` | Status atual, setor e SLA; exige `x-codigo-acesso` |
| POST | `/solicitacoes/:protocolo/avaliacao` | Avaliação após conclusão; exige `x-codigo-acesso` |
| GET | `/triagem/fila` | Estado público da fila de classificação (pendentes, aviso) |

Rotas da conta do cidadão (cookie `HttpOnly` próprio; nenhuma resposta inclui senha ou hash):

| Método | Rota | Descrição |
|---|---|---|
| POST | `/cidadao/cadastro` | Nome, e-mail, senha, telefone, endereço e consentimento; cria a conta e a sessão |
| POST | `/cidadao/login` | E-mail e senha; erro genérico para não confirmar e-mails |
| POST | `/cidadao/logout` | Revoga a sessão e limpa o cookie |
| GET | `/cidadao/sessao` | Restaura a sessão (`null` quando não autenticado) |
| GET/PUT | `/cidadao/perfil` | Lê ou atualiza os próprios dados |
| GET | `/cidadao/dados` | Portabilidade: download dos dados pessoais em JSON |
| DELETE | `/cidadao/conta` | Exclusão com confirmação de senha; anonimiza o cadastro e revoga sessões |
| POST | `/cidadao/senha/solicitar` | Envia link de recuperação; resposta genérica para qualquer e-mail |
| POST | `/cidadao/senha/redefinir` | Token de uso único + nova senha; revoga todas as sessões |
| GET | `/cidadao/solicitacoes` | Pedidos vinculados à conta autenticada |
| GET | `/cidadao/solicitacoes/:protocolo` | Detalhe de um pedido da própria conta, sem código |
| POST | `/cidadao/solicitacoes/vincular` | Vincula pedido antigo usando protocolo + código de acesso |
| POST | `/cidadao/solicitacoes/:protocolo/avaliacao` | Avaliação pela conta, sem código |

O código de acesso tem o formato `ABCD-EFGH-JKLM` (12 caracteres, sem `I`, `O`, `0` ou `1`) e é
gerado com `crypto.getRandomValues` no navegador. Ele **nunca** vai na URL, em payload público ou em
log; o backend persiste somente `codigoAcessoHash` (SHA-256). Protocolo inexistente e código incorreto
respondem com o mesmo `404 codigo_acesso_invalido`, evitando confirmar a existência de um pedido.
Os protocolos fictícios `PREF-2026-000001` a `PREF-2026-000003` usam, apenas para demonstração, o
código `DEMA-ACES-S226`. Qualquer outro pedido criado antes deste contrato e sem hash permanece
inacessível.

Rotas de gestão (sessão por cookie `HttpOnly`; `x-admin-token` aceito como emergência somente com
`ADMIN_TOKEN` definido):

| Método | Rota | Descrição |
|---|---|---|
| POST | `/gestao/login` | E-mail, senha e `lembrar`; grava o cookie de sessão |
| POST | `/gestao/logout` | Revoga a sessão e limpa o cookie |
| GET | `/gestao/sessao` | Restaura a sessão e informa usuário, papel, setor e triagem automática |
| GET | `/gestao/setores` | Setores ativos do catálogo |
| GET | `/gestao/secretarias` | Secretarias ativas do catálogo |
| GET | `/gestao/catalogo` | Catálogo completo (inclusive inativos) e auditoria; qualquer sessão |
| POST/PATCH | `/gestao/catalogo/secretarias`, `/setores`, `/servicos` | Criação e edição do catálogo (somente admin) |
| GET | `/gestao/avisos` | Avisos completos (inclusive inativos e agendados) e auditoria; qualquer sessão |
| POST/PATCH | `/gestao/avisos` | Criação e edição de avisos, inclusive ativar/desativar (somente admin) |
| GET | `/gestao/solicitacoes?status=&tipo=&busca=&setor=&ids=&limite=` | Fila com total e estatísticas, escopada pelo setor do usuário |
| GET | `/gestao/solicitacoes/:protocolo` | Detalhe completo para atendimento |
| PATCH | `/gestao/solicitacoes/:protocolo/status` | Status, prioridade e observação |
| PATCH | `/gestao/solicitacoes/:protocolo/transferir` | Setor/serviço de destino, motivo e `recalcularSla` opcional |
| GET | `/gestao/usuarios` | Lista usuários (somente admin) |
| POST | `/gestao/usuarios` | Cria usuário de setor, triagem ou admin (somente admin) |
| PATCH | `/gestao/usuarios/:id` | Altera dados ou ativa/desativa usuário (somente admin) |
| POST | `/gestao/cidadaos/recuperacao` | Gera link de recuperação para um e-mail (somente admin; resposta `no-store`) |

Exemplo de login via PowerShell (o cookie fica na sessão do `Invoke-RestMethod`):

```powershell
$sessao = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$body = @{ email = 'triagem@prefeitura.demo'; senha = 'prefeitura-demo'; lembrar = $true } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/gestao/login `
  -ContentType 'application/json' -Body $body -WebSession $sessao

Invoke-RestMethod -Uri http://localhost:3000/api/gestao/solicitacoes -WebSession $sessao
```

Exemplo de criação (o `clientId` é opcional; a UI o gera para idempotência; `codigoAcesso` é
obrigatório e deve ser gerado com segurança):

```powershell
$codigo = 'A2B3-C4D5-E6F7'
$body = @{
  tipo = 'iluminacao'
  descricao = 'Poste apagado em frente ao numero 120 desde terca-feira'
  endereco = 'Rua das Palmeiras, 120 - Centro'
  clientId = [guid]::NewGuid().ToString()
  codigoAcesso = $codigo
} | ConvertTo-Json

$criada = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/solicitacoes `
  -ContentType 'application/json' -Body $body

Invoke-RestMethod -Uri "http://localhost:3000/api/solicitacoes/$($criada.dados.protocolo)" `
  -Headers @{ 'x-codigo-acesso' = $codigo }
```

Com MySQL configurado, o primeiro start cria as tabelas e importa o `estado.json` existente (ou as
sementes, se não houver arquivo) em uma única transação; reinícios seguintes apenas leem o banco. Sem
MySQL, os dados continuam no `estado.json` com gravação atômica, `fsync`, renomeação e backup `.bak`;
se principal e backup estiverem inválidos, a API falha na inicialização em vez de substituir os dados
por sementes.

Contrato completo, limites, códigos de erro e regras: [doc/02-requisitos.md](doc/02-requisitos.md).

## Comportamento offline

- Assets do build entram no **precache** (Service Worker).
- Apenas **GETs públicos e não pessoais** entram no cache `api-public-v3` (serviços, avisos e
  configurações públicas). **Nenhuma** rota `/api/solicitacoes` entra no cache do SW; detalhe, status,
  semelhantes, foto, localização e rotas de gestão ficam fora. Caches antigos (`api-get-v1` e
  `api-public-v2`) são removidos no boot.
- Rascunhos são salvos no aparelho e restaurados ao reabrir o formulário.
- Se o envio falhar sem conexão, o pedido entra na fila local e é reenviado automaticamente quando a
  conexão volta. A tela de confirmação troca de “Pedido salvo” para “Pronto!” com o protocolo.
- `POST` nunca é cacheado. Navegações usam `index.html` como fallback; `/api/*` é excluído desse fallback.
- A limpeza de dados do Perfil remove protocolos, rascunhos, fila e notificações locais.

## Privacidade

- A listagem completa é exclusiva da gestão e cada usuário de setor recebe apenas a própria fila.
- Respostas públicas de um pedido omitem `contato`, `clientId`, metadados da triagem e o motivo
  detalhado de transferências internas.
- A detecção de duplicidade informa apenas serviço, status e, quando disponível, distância — sem
  devolver protocolo, endereço, descrição ou qualquer dado do pedido existente.
- No piloto, o acesso do cidadão exige **protocolo + código de acesso**. O código é exibido uma única
  vez na confirmação e fica salvo em “Meus pedidos” neste aparelho; se os dados do aparelho forem
  apagados, ele não pode ser recuperado. Não use dados reais.
- O Service Worker não guarda respostas de gestão, detalhes, status, semelhantes, conta do cidadão ou
  estado da fila de triagem.
- A conta do cidadão coleta apenas nome, e-mail, telefone e endereço — sem CPF ou documento — e registra
  a data/versão do consentimento. O Aviso de Privacidade fica em `/privacidade`.
- O cidadão pode corrigir os dados, baixar uma cópia em JSON e excluir a conta; a exclusão apaga os
  dados pessoais e revoga todas as sessões. Solicitações já registradas permanecem no histórico do
  atendimento público, conforme explicado no aviso.
- Rotas com dados pessoais respondem `Cache-Control: no-store` e nunca aceitam o identificador do
  cidadão vindo do cliente.
- Senhas são persistidas com `scrypt` + sal; tokens de sessão e de recuperação são persistidos apenas
  como hash SHA-256. O link de recuperação vale 30 minutos e só pode ser usado uma vez; ao redefinir a
  senha, todas as sessões da conta são revogadas.
- O e-mail de recuperação é transacional e usa o SMTP configurado no painel. A resposta da API é
  genérica, sem confirmar se o e-mail existe.
- Execute **uma instância** do PM2. A fila de IA é persistida no MySQL e usa um lock global, evitando
  trabalho duplicado entre processos, mas sessões e leituras ainda usam cache por processo.
- O cookie de sessão é `HttpOnly`, `SameSite=Lax` e, em produção, deve usar `Secure` (`COOKIE_SECURE=true`).
- O token legado `ADMIN_TOKEN` é apenas compatibilidade/emergência quando definido; o login normal não
  o utiliza.

## Acessibilidade

- Atalho “Pular para o conteúdo” em todas as páginas, incluindo `/gestao`.
- Foco visível, ordem de tabulação revisada, labels associados e mensagens com `role="alert"`/`aria-live`.
- Alvos de toque com pelo menos 44 px e layout responsivo de 320 px a 1440 px.
- Perfil oferece fonte ampliada (raiz em 18 px) e alto contraste, persistidos em `localStorage`.
- O formulário aceita foto, geolocalização opcional e validação junto ao campo.

## Testar no celular (mesma rede Wi-Fi)

Sem túnel: o `iniciar-dev.cmd` já expõe o Vite na rede local e imprime o endereço.

```powershell
.\iniciar-dev.cmd          # padrão: LAN (ex.: http://192.168.0.68:5173)
```

1. Conecte o celular na **mesma rede Wi-Fi** do PC.
2. Abra a URL impressa — ou rode `node scripts/ip-local.mjs 5173` para ver o IP.
3. Se a página não abrir, libere o firewall em um PowerShell **como Administrador**:
   `.\scripts\liberar-firewall.ps1` (TCP 5173/4173/3000, entrada, `LocalSubnet`).
   Para remover: `.\scripts\liberar-firewall.ps1 -Remover`.
4. Para esconder da rede: `.\iniciar-dev.cmd local`.

A rede pode estar classificada como **Pública** no Windows. O script cobre esse perfil, mas as regras
ficam restritas à sub-rede local — use apenas em rede confiável.

### Limitação: HTTP na LAN não ativa o Service Worker

Service Worker exige contexto seguro (HTTPS ou `localhost`). Em `http://192.168.x.x:5173`:

- telas, navegação, formulários e API funcionam normalmente;
- **não** há offline, cache do SW, prompt de instalação nem push;
- no iPhone, "Adicionar à Tela de Início" abre em modo `standalone`, porém sem offline.

Para validar o PWA completo no celular sem túnel, use **HTTPS local com `mkcert`** (certificado para o IP
e CA instalada no aparelho: Android em "CA do usuário"; iOS em perfil + confiança total) ou publique o
build em um host HTTPS. O piloto valida o PWA no desktop via `localhost`.

### iOS

- Instalação: Safari → Compartilhar → **Adicionar à Tela de Início**.
- Notificações: iOS 16.4+, somente no app instalado e com permissão pedida por gesto. O piloto **não
  envia push em segundo plano** — os avisos aparecem quando o app está aberto e a permissão é concedida.

## Variáveis de ambiente

| Variável | Onde | Padrão | Efeito |
|---|---|---|---|
| `API_TARGET` | `frontend/.env` | `http://localhost:3000` | Destino do proxy `/api` |
| `VITE_API_BASE_URL` | `frontend/.env` | `/api` | Base usada pelo cliente |
| `PORT` | backend | `3000` | Porta da API |
| `APP_URL` | backend | `http://localhost:5173` | URL pública usada nos links de recuperação de senha e e-mails |
| `MOCK_LATENCY_MS` | backend | `200` | Latência simulada (`0` desliga) |
| `CORS_ORIGINS` | backend | 5173 e 4173 | Origens permitidas (vírgula) |
| `DATA_FILE` | backend | `backend/data/estado.json` | Arquivo JSON usado quando não há MySQL (e fonte da migração inicial) |
| `ADMIN_TOKEN` | backend | desativado | Token legado opt-in de emergência; não é o login normal |
| `DEMO_PASSWORD` | backend | `prefeitura-demo` | Senha das contas demonstrativas criadas no primeiro start |
| `TRIAGEM_IA_ATIVA` | backend | `false` | Ativa a aplicação automática do setor sugerido (a sugestão em si é configurada no painel) |
| `TRIAGEM_FILA_AVISO` | backend | `2` | Total de classificações em andamento/aguardando que dispara o aviso ao cidadão |
| `TRIAGEM_FILA_MAX` | backend | `20` | Máximo de classificações aguardando; acima disso o pedido segue com as regras |
| `TRIAGEM_FILA_CONCORRENCIA` | backend | `1` | Quantas inferências rodam ao mesmo tempo (modo sem MySQL) |
| `SESSION_DAYS` | backend | `30` | Duração do cookie/sessão de gestão quando “manter conectado” está marcado |
| `CIDADAO_SESSION_DAYS` | backend | `30` | Duração do cookie/sessão do cidadão quando “manter conectado” está marcado |
| `COOKIE_SECURE` | backend | `false` | Envia os cookies apenas por HTTPS quando `true` (produção) |
| `DB_HOST` | backend | ausente | Servidor MySQL; sem ele tudo fica em memória/JSON local |
| `DB_PORT` | backend | `3306` | Porta do MySQL |
| `DB_NAME` | backend | ausente | Banco da aplicação |
| `DB_USER` | backend | ausente | Usuário do banco |
| `DB_PASSWORD` | backend | ausente | Senha do banco (nunca versione) |
| `DB_POOL_SIZE` | backend | `5` | Conexões simultâneas do pool |

## Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| `EADDRINUSE` na API | Porta 3000 ocupada | `$env:PORT=3001; npm run dev:api` e ajuste `API_TARGET` |
| `/api` retorna HTML | Proxy ausente/path errado | Confirme `server.proxy` e `API_TARGET`; teste `/api/health` |
| Gestão responde 401 | Sessão expirada, cookie ausente ou token legado inválido | Entre novamente; em chamadas de script configure `ADMIN_TOKEN` e use `x-admin-token`, ou mantenha o cookie da sessão |
| “Manter conectado” não persiste | Cookie bloqueado ou origem diferente | Use a mesma origem do front (`localhost:5173` via proxy) e permita cookies; em produção configure HTTPS e `COOKIE_SECURE=true` |
| Usuário de setor não vê pedidos | Pedido ainda está na triagem central ou pertence a outro setor | Transfira/reclassifique na triagem; o escopo é aplicado no servidor |
| Mudanças não aparecem no preview | SW antigo em cache | DevTools → Application → Unregister + reload; ou "Update on reload" |
| Fila offline não envia | API fora do ar ou rota bloqueada | Confirme `/api/health`, volte online e abra o app; a fila tenta a cada 30 s |
| Ícones quebrados | Build antigo sem os PNGs | `npm --prefix frontend run icons && npm run build` |
| Service Worker não registra | Rodando em `dev` ou HTTP remoto | Use `build` + `preview` em HTTPS/`localhost`; em HTTP na LAN não registra (esperado) |
| Celular não abre `http://IP:5173` | Firewall, rede Pública ou Wi-Fi diferente | Rode `.\scripts\liberar-firewall.ps1` como admin, confirme a mesma rede e desative "isolamento de clientes" no roteador |
| Sem opção de instalar no celular | HTTP na LAN não é contexto seguro | Use HTTPS local (`mkcert`) ou publique o build em host HTTPS |
| Dados de teste indesejados | Estado persistido no MySQL ou no JSON local | Em produção, limpe o banco com backup; sem MySQL, pare a API e remova `backend/data/estado.json` (ou `DATA_FILE`) |
| Catálogo “Memória” no painel | `DB_HOST`/`DB_USER`/`DB_NAME` ausentes | Configure o `app.env` e reinicie o PM2 |
| Recuperação de senha não envia e-mail | SMTP sem host/remetente ou credenciais inválidas | Confira `Configurações → E-mail`; se o SMTP não estiver disponível, gere o link em `Configurações → Cidadãos` e entregue por um canal verificado |
| Cidadão esqueceu a senha e não recebe e-mail | SMTP não configurado no piloto | Use `Configurações → Cidadãos` para gerar um link de uso único, válido por 30 minutos |
| Múltiplas instâncias do PM2 | Sessões e caches são por processo | Mantenha `instances: 1`; a fila de IA no MySQL já evita processamento duplicado |

## Documentação

- [01 — Visão e escopo](doc/01-projeto-inicial.md)
- [02 — Requisitos e contratos](doc/02-requisitos.md)
- [03 — Plano de execução](doc/03-plano-execucao.md)
- [04 — Relatório de validação](doc/04-validacao.md)
- [ADRs](doc/adr/)
