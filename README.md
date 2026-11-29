# Vitrine premium — cosméticos e acessórios

Site vitrine minimalista e luxuoso para uma loja de cosméticos e acessórios. Não tem carrinho nem
pagamento: o botão **Comprar pelo WhatsApp** abre a conversa com a loja já com a mensagem escrita
(produto, cor ou tamanho escolhido, preço e link).

- **Site:** React + Vite + TypeScript + Tailwind, publicado no **GitHub Pages**.
- **Painel `/admin`:** painel próprio, sem código, com login, dados e fotos no **Supabase**.
- **Sempre os dados atuais:** o HTML de cada página já sai pronto com os dados do Supabase. Ao abrir,
  o site confere se algo mudou no painel depois disso e, se mudou, já aparece com os dados novos
  (nunca mostra uma versão antiga trocando pela nova). O GitHub Actions confere a cada 15 minutos e
  republica sozinho quando há mudança.

> Sem o Supabase configurado, tudo funciona em **modo demonstração**: produtos de exemplo e painel com
> qualquer e-mail e a senha `demo` (as alterações ficam só no navegador). As fotos de exemplo são
> ilustrações geradas por `scripts/gerar-fotos-exemplo.mjs`.

---

## Sumário

1. [Colocar o site no ar (GitHub Pages)](#1-colocar-o-site-no-ar-github-pages)
2. [Conectar o Supabase (login e dados do painel)](#2-conectar-o-supabase-login-e-dados-do-painel)
3. [Como a loja usa o painel](#3-como-a-loja-usa-o-painel)
4. [Rodar no computador](#4-rodar-no-computador)
5. [Personalizar cores, fontes e textos](#5-personalizar-cores-fontes-e-textos)
6. [Estrutura do projeto](#6-estrutura-do-projeto)
7. [Desempenho, SEO e acessibilidade](#7-desempenho-seo-e-acessibilidade)
8. [Problemas comuns](#8-problemas-comuns)

---

## 1. Colocar o site no ar (GitHub Pages)

1. No repositório: **Settings → Pages → Build and deployment → Source: _GitHub Actions_**.
   Atenção: **não** use “Deploy from a branch”. Esse modo publica os arquivos-fonte e o site
   aparece com um aviso em vez da loja.
2. Vá em **Actions → Publicar site → Run workflow** (ou faça qualquer alteração na `main`).
3. Em cerca de 1 minuto o site estará em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/` e o
   painel em `.../admin/`.

O fluxo `.github/workflows/deploy.yml` roda os testes, gera o site e publica. Ele roda a cada
alteração na `main`, quando algo muda no painel (o fluxo `verificar.yml` confere a cada 15 minutos),
uma vez por dia, manualmente e, se você quiser, na hora de cada alteração (passo 2.8).

**Endereço do site:** o caminho é configurado sozinho pelo nome do repositório (`scripts/site-env.ts`).
Para usar um **domínio próprio**, crie o arquivo `public/CNAME` contendo só o domínio
(ex.: `www.sualoja.com.br`), configure o DNS conforme a
[documentação do GitHub Pages](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site)
e preencha **Settings → Pages → Custom domain**.

---

## 2. Conectar o Supabase (login e dados do painel)

### 2.1 Criar o projeto
Em [supabase.com](https://supabase.com), crie um projeto. A região **South America (São Paulo)** é a
mais rápida para o Brasil. O plano gratuito atende bem uma vitrine.

### 2.2 Criar as tabelas
No Supabase, abra **SQL Editor**, cole **todo** o arquivo [`supabase/schema.sql`](supabase/schema.sql)
e clique em **Run**. Ele cria:

- as tabelas `loja_products`, `loja_categories` e `loja_settings` (o prefixo `loja_` evita conflito com outras tabelas do seu projeto);
- as regras de segurança: o site só lê, e só o administrador grava;
- o espaço de fotos `loja-fotos`.

Ele pode ser executado de novo depois, sem perder dados.

### 2.3 Criar o login do painel
1. **Authentication → Sign In / Providers → Email**: desligue **Allow new users to sign up**
   (ninguém se cadastra sozinho).
2. **Authentication → Users → Add user → Create new user**: e-mail e senha da loja, com
   **Auto Confirm User** marcado.
3. No **SQL Editor**, dê o papel de administrador a esse e-mail:
   ```sql
   update auth.users
      set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
    where email = 'dona@sualoja.com.br';
   ```
   Repita para cada pessoa que vai usar o painel.

### 2.4 Endereço de volta da recuperação de senha
**Authentication → URL Configuration**:
- **Site URL:** `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/admin/`
- **Redirect URLs:** adicione o mesmo endereço (e `http://localhost:5173/admin/` se for testar no computador).

### 2.5 Ligar o site ao Supabase
1. No Supabase: **Project Settings → API** (ou o botão **Connect**). Copie a **Project URL** e a chave
   **anon / publishable**. Essa chave pode ficar pública: as regras de segurança protegem os dados.
2. No GitHub, abra o arquivo [`src/config.ts`](src/config.ts), clique no lápis e preencha:
   ```ts
   export const SUPABASE_URL = 'https://abcdefgh.supabase.co'
   export const SUPABASE_ANON_KEY = 'eyJ...'
   ```
3. Clique em **Commit changes**. O site é republicado sozinho em cerca de 1 minuto.

### 2.6 Primeiro acesso
Abra `.../admin/` e entre com o e-mail e a senha do passo 2.3. Com o banco vazio, o painel oferece
**Importar loja de exemplo**: ele copia categorias, 20 produtos, textos e fotos de exemplo para o
Supabase, para você ir trocando pelos seus. Também dá para começar do zero em **Configurações**.

Enquanto o Supabase não tiver os dados da loja (nome e WhatsApp em **Configurações**), o site mostra
“Estamos preparando a loja”. Com o Supabase configurado, o conteúdo de exemplo da pasta `/content`
nunca aparece no site (ele só serve para o botão **Importar loja de exemplo**).

### 2.7 E-mails de recuperação de senha (recomendado)
O envio de e-mails que já vem no Supabase tem limite baixo por hora e, em projetos novos, pode
entregar só para e-mails da equipe do projeto. Para o **Esqueci minha senha** funcionar sempre,
configure um SMTP próprio em **Authentication → Emails → SMTP Settings**. Serviços como Resend ou
Brevo têm plano gratuito. Para traduzir o texto do e-mail, use **Authentication → Emails → Templates**.

### 2.8 (Opcional) Republicar o site na hora de cada alteração
Não é obrigatório: quem abre o site já vê os dados novos, e o GitHub confere a cada 15 minutos e
republica sozinho. Para republicar em cerca de 1 minuto (Google e prévia de links do WhatsApp
atualizados mais rápido), rode [`supabase/publicar-automatico.sql`](supabase/publicar-automatico.sql).
As instruções estão no próprio arquivo: você vai precisar de um token do GitHub com permissão
**Actions: Read and write**.

> O GitHub pausa as tarefas automáticas de repositórios sem nenhum commit por 60 dias e avisa por
> e-mail. Se isso acontecer, abra **Actions → Verificar alterações da loja** e clique em
> **Enable workflow**. Mesmo pausado, o site continua mostrando os dados atuais.

---

## 3. Como a loja usa o painel

> Entre em **seu-site/admin** com seu e-mail e sua senha. O que você salva aparece no site na hora.

| Quero... | Onde |
| --- | --- |
| Ver o resumo (produtos, esgotados, últimas edições) | **Painel** (tela inicial) |
| Cadastrar um produto | **Produtos → + Novo produto** |
| Enviar fotos | No produto: **Escolher fotos** (pode escolher várias) ou arraste os arquivos para a área |
| Trocar a capa | Toque em **Usar como capa** ou arraste a foto para o início pela alça ⋮⋮ |
| Ver como vai ficar antes de salvar | Botão **Visualizar** (mostra o site de verdade, em computador ou celular) |
| Marcar como esgotado | No produto: **Situação → Esgotado** |
| Tirar do site sem apagar | No produto: **Esconder do site**, ou **Esconder** na lista |
| Duplicar um produto parecido | **Duplicar** na lista ou dentro do produto |
| Excluir | **Excluir** (o painel pede confirmação) |
| Mudar a ordem dos produtos | **Produtos → Ordenar** e arraste pela alça ⋮⋮ |
| Criar, renomear, trocar foto ou reordenar categorias | **Categorias** |
| Trocar a abertura, os destaques, os depoimentos e o Instagram | **Página inicial** |
| Editar as páginas Sobre e Contato | **Sobre e Contato** |
| Mudar logo, WhatsApp, endereço, horários e redes | **Configurações** |
| Apagar fotos antigas que não são mais usadas (liberar espaço) | **Fotos guardadas** |

**Fotos:** cada foto é recortada (4:5 nos produtos), compactada e salva em vários tamanhos
automaticamente, direto no navegador, antes de ir para o Supabase. Prefira fotos com o produto
centralizado e boa luz. Preencha a descrição da foto: ela ajuda quem usa leitor de tela e o Google.

**Fotos guardadas (limpeza):** quando você troca ou remove uma foto, a antiga continua guardada no
Supabase. Em **Fotos guardadas → Procurar fotos sem uso**, o painel mostra quantas fotos não aparecem
mais em lugar nenhum (com miniaturas) e apaga com um clique, depois de pedir confirmação. Ele nunca
apaga fotos em uso: de produtos (inclusive os escondidos), categorias, páginas, logo e imagem de
compartilhamento; fotos que o site publicado ainda usa (até ele ser republicado); e fotos enviadas
na última hora (um produto que ainda está sendo cadastrado).

**Variações:** crie um grupo (ex.: “Cor”) com opções (ex.: “Rosé”, “Nude”). Uma opção pode ter cor
(aparece como bolinha), preço próprio e pode estar esgotada. A opção escolhida vai na mensagem do
WhatsApp.

**Mensagem do WhatsApp** (Configurações): use `{produto}`, `{variacao}`, `{preco}`, `{link}` e `{loja}`.

**Segurança:** o painel sai sozinho depois de **30 minutos** sem uso e avisa 1 minuto antes. Para
mudar o tempo, altere `ADMIN_IDLE_MINUTES` em `src/config.ts`.

---

## 4. Rodar no computador

Requisitos: **Node.js 20.19 ou mais novo** (recomendado 22).

```bash
npm install
npm run dev          # site em http://localhost:5173 e painel em http://localhost:5173/admin/
```

| Comando | O que faz |
| --- | --- |
| `npm run build` | Gera o site em `dist/` (com os dados do Supabase, se configurado) |
| `npm run preview` | Abre o site gerado |
| `npm test` | Testes automáticos (catálogo, busca, filtros, WhatsApp, SEO) |
| `npm run images:exemplo` | Gera de novo as fotos de exemplo |

---

## 5. Personalizar cores, fontes e textos

- **Cores, fontes e espaçamentos:** [`src/styles/tokens.css`](src/styles/tokens.css). Cada variável vira
  classe do Tailwind (ex.: `--color-ink` → `text-ink`).

  | Token | Cor | Uso |
  | --- | --- | --- |
  | `ivory` | `#FAF8F5` | fundo off-white |
  | `ink` | `#1F1F1F` | texto grafite |
  | `nude` | `#C9A99A` | detalhes nude/rosé |
  | `stone` | `#8A8580` | cinza suave em títulos grandes, ícones e linhas |
  | `stone-ink` | `#6E6964` | cinza para **textos secundários pequenos** |

  O `#8A8580` tem contraste de 3,4:1, abaixo do mínimo de acessibilidade para texto pequeno (4,5:1).
  Por isso os textos pequenos usam o `stone-ink` (5,1:1), visualmente quase igual.
- **Fontes:** Cormorant Garamond (títulos) e Jost (textos), hospedadas no próprio site.
- **Textos fixos** (ex.: “Recém-chegados”) ficam em `src/components/`. O resto é editado no painel.

---

## 6. Estrutura do projeto

```
├── .github/workflows/
│   ├── deploy.yml                publicação no GitHub Pages
│   └── verificar.yml             a cada 15 min: republica se algo mudou no painel
├── admin/index.html              página do painel
├── content/                      conteúdo de EXEMPLO (usado sem Supabase)
├── supabase/
│   ├── schema.sql                tabelas, segurança e fotos
│   └── publicar-automatico.sql   (opcional) republicar a cada alteração
├── scripts/                      build: fotos de exemplo, pré-renderização, sitemap
└── src/
    ├── config.ts                 ⇦ dados do Supabase
    ├── admin/                    painel: telas, login, fotos, pré-visualização
    ├── components/  pages/       site
    ├── data/                     conteúdo (Supabase, exemplo e modo demonstração)
    ├── hooks/  lib/              utilidades (+ testes)
    └── styles/                   identidade visual
```

**Como os dados chegam ao site:**
1. No build, cada página vira um HTML completo, com título, descrição, imagem de compartilhamento e
   dados estruturados, gerado a partir do Supabase. A publicação guarda a “versão” desses dados
   (`src/data/version.ts`, arquivo `versao.txt`).
2. Ao abrir, um script pequeno no `<head>` pergunta ao Supabase a versão atual dos dados (uma consulta
   leve). Se for a mesma, a página aparece na hora. Se algo mudou no painel depois da publicação, a
   página espera os dados novos e já aparece com eles — o visitante nunca vê a versão antiga trocando.
3. A cada 15 minutos, `verificar.yml` compara a versão do Supabase com a publicada e, se mudou,
   republica o site.

---

## 7. Desempenho, SEO e acessibilidade

**Medição** (Lighthouse, celular, conteúdo de exemplo):

| Página | Desempenho | Acessibilidade | Boas práticas | SEO |
| --- | --- | --- | --- | --- |
| Início | 94 | 100 | 100 | 100 |
| Produto | 97 | 100 | 100 | 100 |
| Categoria | 95 | 100 | 100 | 100 |

- Páginas pré-renderizadas, CSS embutido e fontes pré-carregadas.
- Fotos em WebP com vários tamanhos e carregamento sob demanda.
- Contraste AA, textos alternativos, navegação por teclado e áreas de toque de 44 px.
- Título e descrição por página, Open Graph com imagem por produto, `sitemap.xml`, `robots.txt` e
  dados estruturados (`Product`, `BreadcrumbList`, `Store`).

Dica: envie a foto da abertura com pelo menos 2000 px de largura e a versão vertical para celular.

---

## 8. Problemas comuns

**O site aparece com um aviso “O site ainda não foi publicado do jeito certo”.**
Em Settings → Pages, o Source precisa ser **GitHub Actions** (passo 1).

**O painel diz “As tabelas ainda não existem no Supabase”.**
Rode `supabase/schema.sql` no SQL Editor (passo 2.2).

**Entrei, mas aparece “Quase lá!”.**
Falta dar o papel de administrador ao e-mail (passo 2.3, item 3). Depois saia e entre de novo.

**“E-mail ou senha incorretos”.**
Confira se o usuário foi criado com **Auto Confirm User** e se a senha está certa. Se esqueceu a
senha, use **Esqueci minha senha** (veja o passo 2.7).

**O link do e-mail de recuperação abre a página errada.**
Confira o passo 2.4 (Site URL e Redirect URLs).

**Salvei no painel, mas o site não mudou.**
Recarregue a página do site. Se o problema continuar, confira se `src/config.ts` tem os dados do
mesmo projeto Supabase.

**Ainda aparecem as ilustrações de exemplo (frascos sobre pedestais).**
Com o Supabase configurado, o site só mostra o que está cadastrado no painel. Se elas aparecem, é
porque a **loja de exemplo foi importada**: troque as fotos ou exclua esses produtos (e a foto da
abertura em **Página inicial**) no painel.

**Formulário de contato:** por padrão, abre o WhatsApp da loja com a mensagem preenchida. Para
receber por e-mail, crie um formulário gratuito no [Formspree](https://formspree.io) e cole o
endereço em Configurações → **Endereço do formulário**.
