# Vitrine premium — cosméticos e acessórios

Site vitrine minimalista e luxuoso para uma loja de cosméticos e acessórios. Não tem carrinho nem
pagamento: o botão **Comprar pelo WhatsApp** abre a conversa com a loja com a mensagem já escrita
(produto, cor/tamanho escolhidos, preço e link).

- **Site:** React + Vite + TypeScript + Tailwind, publicado no **GitHub Pages**.
- **Conteúdo:** arquivos JSON na pasta `/content` do próprio repositório.
- **Painel sem código:** **Decap CMS** em `/admin`. Cada alteração é salva no GitHub e o site se
  republica sozinho em cerca de 2 minutos (GitHub Actions).

> O nome **Nuance** e todas as fotos e textos são **exemplos**. Troque tudo pelo painel
> (Loja → Configurações da loja). As fotos de exemplo são ilustrações geradas por
> `scripts/gerar-fotos-exemplo.mjs`, sem direitos de terceiros.

---

## Sumário

1. [O que já vem pronto](#1-o-que-já-vem-pronto)
2. [Rodar no computador](#2-rodar-no-computador)
3. [Publicar no GitHub Pages](#3-publicar-no-github-pages)
4. [Configurar o login do painel](#4-configurar-o-login-do-painel)
5. [Como a cliente edita o conteúdo](#5-como-a-cliente-edita-o-conteúdo-guia-para-a-loja)
6. [Personalizar cores, fontes e textos](#6-personalizar-cores-fontes-e-textos)
7. [Estrutura do projeto](#7-estrutura-do-projeto)
8. [Desempenho, SEO e acessibilidade](#8-desempenho-seo-e-acessibilidade)
9. [Problemas comuns](#9-problemas-comuns)

---

## 1. O que já vem pronto

**Site**

- Cabeçalho fixo e fino com logo centralizado, menu (Novidades, Categorias com menu suspenso,
  Destaques, Sobre, Contato), busca e Instagram. No celular, menu em tela cheia.
- Abertura em tela cheia (foto ou vídeo), carrossel de **Novidades** com selo "Novo", grade de
  **Categorias**, **Destaques** em layout editorial, faixa de marca com valores, **depoimentos**
  (estáticos), galeria do **Instagram** e rodapé completo.
- Página de cada **categoria** com filtros por subcategoria e preço e ordenação
  (os filtros ficam no endereço, então dá para compartilhar o link já filtrado).
- Página de **produto** com galeria (deslizar no celular, zoom ao passar o mouse, tela cheia com zoom
  por toque), preço promocional riscado, variações (bolinhas de cor ou botões, com preço próprio e
  opção esgotada), descrição, modo de uso, ingredientes, compartilhar e produtos relacionados.
  Produto esgotado troca o botão para **Avise-me quando chegar**.
- **Busca instantânea** por nome e categoria (sem diferenciar acentos) e página `/busca`.
- Páginas **Sobre** e **Contato** (formulário + mapa do Google).
- Animações discretas: conteúdo surge ao rolar, zoom leve nas fotos, links com linha animada.
  Quem ativa "reduzir movimento" no aparelho não vê animações.

**Painel (`/admin`)**

- Login por **e-mail e senha**, com **Esqueci minha senha**, e **saída automática após 30 minutos**
  sem uso (com aviso 1 minuto antes).
- **Painel inicial:** produtos no site, esgotados, escondidos, últimas edições e atalhos.
- **Produtos:** criar, editar, duplicar, esconder, excluir; nome, preço, preço promocional,
  descrição com formatação, modo de uso, ingredientes, categoria, subcategoria, variações,
  estoque, selos "Novo" e "Destaque". Ordem de exibição por **arrastar e soltar**.
- **Fotos:** enviar **várias de uma vez**, arrastar para reordenar, escolher a capa; cada foto é
  **recortada em 4:5 e compactada em WebP automaticamente** no envio.
- **Categorias:** criar, renomear, trocar a foto e reordenar.
- **Página inicial:** imagem e textos da abertura, destaques (3 a 6), faixa de marca,
  depoimentos e fotos do Instagram.
- **Configurações:** logo, WhatsApp e mensagens, redes sociais, endereço, horários, rodapé e SEO.
- **Pré-visualização** ao lado do formulário (no celular, abaixo dele) antes de publicar,
  confirmação antes de excluir e avisos de sucesso ou erro. Funciona no celular.

---

## 2. Rodar no computador

Requisitos: **Node.js 20.19 ou mais novo** (recomendado 22) e Git.

```bash
npm install
npm run dev          # site em http://localhost:5173
```

### Editar o conteúdo pelo painel, no computador

Em outro terminal, deixe rodando o servidor local do Decap (não precisa de login):

```bash
npm run cms          # servidor do painel na porta 8081
```

Abra **http://localhost:5173/admin/** e clique em **Entrar**. As alterações são gravadas direto
nos arquivos de `/content` e o site recarrega sozinho. Depois é só fazer commit.

### Outros comandos

| Comando | O que faz |
| --- | --- |
| `npm run build` | Gera o site em `dist/` (otimiza fotos, pré-renderiza as páginas, cria sitemap) |
| `npm run preview` | Abre o site gerado em `dist/` para conferir |
| `npm test` | Testes automáticos (catálogo, busca, filtros, WhatsApp, SEO) |
| `npm run typecheck` | Verificação de tipos do TypeScript |
| `npm run images:exemplo` | Gera de novo as fotos de exemplo |

---

## 3. Publicar no GitHub Pages

1. **Crie o repositório** no GitHub (ex.: `loja-nuance`) e envie este projeto para a branch `main`.
2. No repositório: **Settings → Pages → Build and deployment → Source: _GitHub Actions_**.
3. Pronto. A cada alteração na `main`, o fluxo `.github/workflows/deploy.yml`:
   instala as dependências, roda os testes, gera o site e publica.
   Acompanhe em **Actions**. O endereço aparece em **Settings → Pages**, por exemplo
   `https://seu-usuario.github.io/loja-nuance/`.

**O caminho do site é configurado sozinho.** O `base` do Vite vem do nome do repositório
(`scripts/site-env.ts`):

| Situação | Endereço | `base` |
| --- | --- | --- |
| Repositório comum | `https://usuario.github.io/loja-nuance/` | `/loja-nuance/` |
| Repositório `usuario.github.io` | `https://usuario.github.io/` | `/` |
| Domínio próprio (arquivo `public/CNAME`) | `https://www.sualoja.com.br/` | `/` |

**Domínio próprio:** crie `public/CNAME` contendo só o domínio (ex.: `www.sualoja.com.br`),
configure o DNS conforme a [documentação do GitHub Pages](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site)
e informe o domínio em **Settings → Pages → Custom domain**.

Para casos especiais, crie variáveis em **Settings → Secrets and variables → Actions → Variables**:
`SITE_URL` (endereço completo do site) e/ou `BASE_PATH` (ex.: `/`).

**Rotas e 404:** cada página vira um arquivo HTML próprio (`produto/batom.html`,
`categoria/maquiagem.html`...), então os links funcionam direto no GitHub Pages, inclusive
abertos por fora do site. Endereços inexistentes caem no `404.html`, que mostra a página
"não encontrada" com a identidade da loja.

---

## 4. Configurar o login do painel

O painel fica em **`https://seu-site/admin/`**. O arquivo de configuração é
[`public/admin/config.yml`](public/admin/config.yml). O campo `repo` é preenchido sozinho na
publicação.

### Opção A (recomendada): e-mail e senha com o DecapBridge

O GitHub Pages não tem servidor de login. O [DecapBridge](https://decapbridge.com) é um serviço
feito para o Decap CMS que oferece **login por e-mail e senha, convite por e-mail e recuperação de
senha**, e grava as alterações no seu repositório.

1. Crie uma conta em **decapbridge.com** e adicione um site apontando para este repositório e a
   branch `main`. Se ele pedir um token do GitHub, crie um token *fine-grained* com acesso **só a
   este repositório** e permissão **Contents: Read and write**.
2. O DecapBridge mostra um bloco `backend:` pronto. Copie os valores de `identity_url` e
   `gateway_url` para o `config.yml` (substituindo `SEU-ID-DO-SITE`), mantendo o restante.
3. Faça commit. Depois da publicação, convide o e-mail da cliente pelo painel do DecapBridge.
   Ela recebe o convite, cria a senha e entra em `/admin`.

> O bloco `backend` do `config.yml` segue o modelo do DecapBridge. Se a documentação dele indicar
> outros campos, use sempre o que o painel do DecapBridge mostrar para o seu site.

**Esqueci minha senha:** o link aparece embaixo do login e pede ao serviço o envio do e-mail de
recuperação. Se o link do e-mail abrir o `/admin`, o próprio painel mostra a tela para criar a nova
senha (o mesmo vale para links de convite).

### Opção B: login com conta do GitHub

Cada pessoa que edita precisa de uma conta no GitHub com acesso de escrita ao repositório
(Settings → Collaborators). O login é feito pelo GitHub, que já tem senha, recuperação e
verificação em duas etapas.

1. No GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.
   *Homepage URL*: o endereço do site. *Authorization callback URL*: o endereço do seu proxy OAuth
   (veja o próximo passo).
2. Publique um **proxy OAuth** para o Decap. Pode ser um Cloudflare Worker gratuito, ou o provedor
   OAuth do Netlify (callback `https://api.netlify.com/auth/done`).
3. No `config.yml`, troque o bloco `backend` pelo da "ALTERNATIVA" (já escrito, comentado) e preencha
   `base_url` com o endereço do proxy. No caso do Netlify, use
   `base_url: https://api.netlify.com` e `site_domain: seu-site.netlify.app`.

### Saída automática por inatividade

Por padrão, o painel encerra a sessão depois de **30 minutos** sem uso, em todas as abas.
Para mudar, altere `IDLE_MINUTES` em [`src/admin/main.ts`](src/admin/main.ts).

### Rascunhos e revisão (opcional)

Com `publish_mode: simple`, o botão **Publicar** grava direto no site. Para ter rascunhos com
revisão antes de publicar, troque por `publish_mode: editorial_workflow` no `config.yml`.

---

## 5. Como a cliente edita o conteúdo (guia para a loja)

> Entre em **seu-site/admin**, digite seu e-mail e sua senha. Toda alteração publicada aparece no
> site em **cerca de 2 minutos**.

**Painel inicial:** a primeira tela mostra quantos produtos estão no site, os esgotados, as últimas
edições e atalhos para as tarefas do dia a dia.

### Cadastrar um produto

1. **Novo produto** (ou Produtos → **+ Produto**).
2. Preencha o **nome**, envie as **fotos** (pode escolher várias de uma vez ou arrastar os arquivos
   para a área pontilhada), o **preço** e a **categoria**.
3. Opcionais: preço promocional (o preço normal aparece riscado), subcategoria, resumo, descrição
   (negrito, listas e links), modo de uso, ingredientes e variações.
4. Confira a **pré-visualização** ao lado (no celular, role até o fim do formulário).
5. Clique em **Publicar → Publicar agora**.

**Fotos:** a **primeira foto é a capa**. Use as setas, arraste as fotos ou toque em
**Usar como capa** para mudar a ordem. As fotos são recortadas em formato vertical (4:5) e
compactadas sozinhas. Prefira fotos com o produto centralizado e boa luz. Preencha a
"descrição da foto": ela ajuda quem usa leitor de tela e o Google.

**Variações:** crie um grupo (ex.: "Cor") e as opções (ex.: "Rosé", "Nude"). Se a opção tiver cor,
ela aparece como bolinha. Uma opção pode ter preço próprio (ex.: 100 ml) e pode ser marcada como
esgotada. A opção escolhida pela cliente vai na mensagem do WhatsApp.

### Outras tarefas

| Quero... | Onde |
| --- | --- |
| Marcar como esgotado | No produto, campo **Estoque → Esgotado** |
| Tirar do site sem apagar | No produto, ligue **Esconder do site** |
| Duplicar um produto parecido | Abra o produto → seta ao lado de **Publicado** → **Duplicar** (ou **Publicar e duplicar** ao salvar) |
| Excluir | Abra o produto → **Excluir** (o painel pede confirmação) |
| Mudar a ordem dos produtos | Loja → **Ordem dos produtos** → arraste os itens |
| Criar, renomear ou trocar a foto de uma categoria | Loja → **Categorias** (arraste para reordenar) |
| Trocar a foto e os textos da abertura | Páginas → **Página inicial** → Abertura |
| Escolher os destaques da página inicial | Páginas → Página inicial → **Destaques** (3 a 6) |
| Editar depoimentos, faixa de marca, fotos do Instagram | Páginas → **Página inicial** |
| Mudar WhatsApp, logo, endereço, horários, redes | Loja → **Configurações da loja** |
| Editar a mensagem que chega no WhatsApp | Configurações da loja → **Mensagem do botão Comprar** |

**Mensagem do WhatsApp:** use as variáveis `{produto}`, `{variacao}`, `{preco}`, `{link}` e `{loja}`.
Exemplo: `Olá! Vi no site e tenho interesse em: {produto}{variacao} — {preco}. {link}`

**Selo "Novo":** produtos com esse selo aparecem no carrossel de Novidades e na página Novidades.
**Selo "Destaque":** aparece na página Destaques (e vira destaque da página inicial se a lista da
página inicial estiver vazia).

**Endereço da categoria** (ex.: `maquiagem`): é usado nos links. Evite mudar depois de criado,
porque os produtos usam esse endereço para saber a categoria.

---

## 6. Personalizar cores, fontes e textos

- **Cores, fontes, espaçamentos e animações:** [`src/styles/tokens.css`](src/styles/tokens.css).
  Cada variável vira classe do Tailwind (ex.: `--color-ink` → `text-ink`, `bg-ink`).

  | Token | Cor | Uso |
  | --- | --- | --- |
  | `ivory` | `#FAF8F5` | fundo off-white |
  | `ink` | `#1F1F1F` | texto grafite |
  | `nude` | `#C9A99A` | detalhes nude/rosé (linhas, selos, fios) |
  | `stone` | `#8A8580` | cinza suave em títulos grandes, ícones e linhas |
  | `stone-ink` | `#6E6964` | cinza suave para **textos secundários pequenos** |

  O `#8A8580` tem contraste de 3,4:1 sobre o fundo, abaixo do mínimo de acessibilidade (4,5:1)
  para texto pequeno. Por isso os textos secundários pequenos usam o `stone-ink`, um tom
  levemente mais escuro (5,1:1). Visualmente, a diferença é mínima.

- **Fontes:** Cormorant Garamond (títulos) e Jost (textos), hospedadas no próprio site
  (sem Google Fonts). Para trocar, instale outra fonte do [Fontsource](https://fontsource.org),
  ajuste os `@import` em `src/styles/index.css` e as variáveis `--font-serif`/`--font-sans`.
- **Estilos utilitários da identidade:** `src/styles/index.css` (`container-site`, `grid-12`,
  `section-y`, `eyebrow`, `title-xl`, `link-line`, `btn`...).
- **Textos fixos** (ex.: "Recém-chegados") ficam nos componentes em `src/components/`.
  Todo o resto é editado pelo painel.

---

## 7. Estrutura do projeto

```
├── .github/workflows/deploy.yml   publicação automática no GitHub Pages
├── admin/index.html               página do painel (carrega o Decap CMS)
├── content/                       TODO o conteúdo editado pelo painel
│   ├── produtos/*.json            um arquivo por produto
│   ├── settings/                  loja, página inicial, categorias, ordem, sobre, contato, painel
│   └── uploads/                   fotos enviadas
├── public/
│   └── admin/config.yml           campos do painel e login
├── scripts/
│   ├── content-plugin.ts          lê /content no build (Markdown → HTML, fotos → WebP)
│   ├── images.ts                  versões WebP em vários tamanhos e imagens de compartilhamento
│   ├── prerender.mjs              HTML de cada página, 404.html, sitemap.xml, robots.txt
│   ├── site-env.ts                base do Vite e URL do site
│   └── gerar-fotos-exemplo.mjs    fotos ilustrativas de exemplo
└── src/
    ├── admin/                     extensões do painel: galeria de fotos, pré-visualizações,
    │                              painel inicial, saída por inatividade, recuperação de senha
    ├── components/                componentes pequenos e reutilizáveis (home/, product/)
    ├── data/                      tipos e acesso ao conteúdo (catalog.ts)
    ├── hooks/                     animação ao rolar, foco do teclado, trava de rolagem
    ├── lib/                       regras do catálogo, WhatsApp, SEO, formatação (+ testes)
    ├── pages/                     páginas do site
    └── styles/                    tokens.css (identidade) e index.css
```

**Como o build funciona:** o plugin `scripts/content-plugin.ts` transforma `/content` no módulo
`virtual:content`. Cada foto vira versões WebP de 400 a 2560 px (o navegador baixa só o tamanho
necessário), com a cor predominante como fundo enquanto carrega. Depois, `scripts/prerender.mjs`
gera um HTML completo para cada página, com título, descrição, imagem de compartilhamento e dados
estruturados próprios. As fotos já processadas ficam em cache (`.cache/images`, também no GitHub
Actions).

---

## 8. Desempenho, SEO e acessibilidade

**Medição** (Lighthouse 12, celular, com o conteúdo de exemplo e compressão gzip como no GitHub Pages):

| Página | Desempenho | Acessibilidade | Boas práticas | SEO |
| --- | --- | --- | --- | --- |
| Início | 94 | 100 | 100 | 100 |
| Produto | 97 | 100 | 100 | 100 |
| Categoria | 95 | 100 | 100 | 100 |
| Sobre | 96 | 100 | 100 | 100 |

O que garante isso:

- Páginas **pré-renderizadas** (o conteúdo chega pronto no HTML) e CSS embutido.
- Fotos em **WebP responsivo** com carregamento sob demanda; só a foto principal carrega com prioridade.
- Fontes no próprio site, com pré-carregamento das usadas no topo.
- React, rotas e conteúdo em arquivos separados: quando só o conteúdo muda, o resto continua em cache.
- **Acessibilidade:** contraste AA, textos alternativos, navegação por teclado com foco visível,
  "Pular para o conteúdo", menus e janelas com foco preso e fechamento por Esc, áreas de toque de
  44 px ou mais.
- **SEO:** título e descrição por página, link canônico, Open Graph e imagem de compartilhamento
  1200×630 **por produto e categoria**, `sitemap.xml`, `robots.txt` e dados estruturados
  (`Product` com preço e estoque, `BreadcrumbList`, `Store`, `WebSite` com busca).

**Dicas para manter a nota alta com as fotos reais:**

- Envie a foto da abertura com pelo menos 2000 px de largura e, se possível, uma versão vertical em
  **Imagem (celular)**.
- Vídeo na abertura é bonito, mas pesa: use clipes curtos (até 8 MB).
- No GitHub Pages, o site fica em `https://usuario.github.io/repositorio/`. Como o Google só lê o
  `robots.txt` na raiz do domínio, envie o `sitemap.xml` pelo **Google Search Console**. Com domínio
  próprio, isso não é necessário.

---

## 9. Problemas comuns

**O site não atualizou depois de publicar no painel.** Veja a aba **Actions** do repositório. Se o
fluxo falhou, o erro aparece lá; o site anterior continua no ar. Um JSON inválido editado à mão é a
causa mais comum: a mensagem indica o arquivo.

**A página abre sem estilo ou as fotos não aparecem.** Confira se **Settings → Pages → Source** está
em **GitHub Actions**. Se o repositório mudou de nome, publique de novo (Actions → Publicar site →
Run workflow).

**O painel mostra "Não foi possível carregar o painel".** O Decap CMS é carregado de uma CDN (unpkg,
com jsDelivr de reserva). Verifique a conexão ou se alguma extensão do navegador bloqueia essas
CDNs.

**"Esqueci minha senha" diz que não está configurado.** Falta trocar `SEU-ID-DO-SITE` no
`config.yml` (veja a seção 4).

**Quero mudar o tempo de saída automática.** Altere `IDLE_MINUTES` em `src/admin/main.ts`.

**Formulário de contato:** por padrão, ele abre o WhatsApp da loja com a mensagem preenchida. Para
receber por e-mail, crie um formulário gratuito no [Formspree](https://formspree.io) e cole o
endereço em Configurações da loja → **Endereço do formulário**.
