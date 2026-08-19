# Subir para GitHub e Vercel

## O que vai e o que não vai

```
public/        o funil e o painel (estático)
api/           as funções: pix, webhook, status, admin
lib/           código compartilhado entre o servidor local e a Vercel
vercel.json    rotas do painel e cabeçalhos
serve.js       só desenvolvimento; a Vercel ignora
```

**Ficam de fora, pelo `.gitignore`:** `credenciais.local.json` (chave da
gateway), `pedidos.local.json` (dados de cliente) e as pastas
`public/videos/` e `public/audio/` — 93 MB que não podem sair pela Vercel.

---

## 1. Supabase primeiro

Sem banco, o painel abre vazio: na Vercel o disco é descartado a cada
requisição, então gravar pedido em arquivo não funciona lá.

No editor SQL do Supabase, rode uma vez:

```sql
create table pedidos (
  id          text primary key,
  cobranca_id text unique not null,
  criado_em   timestamptz not null default now(),
  status      text not null,
  valor       integer not null,
  dados       jsonb not null
);
create index on pedidos (criado_em desc);
```

Depois, em **Storage**, crie um bucket público chamado `midia` e suba a pasta
`videos/` e a `audio/` para dentro dele.

Anote de **Settings → API**: a URL do projeto e a chave `service_role`.
A `service_role` ignora as políticas de segurança do banco — ela vive só no
servidor, nunca no navegador.

## 2. GitHub

```bash
git init
git add .
git commit -m "Funil Loja Miguel Arcanjo com painel e checkout PIX"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git push -u origin main
```

Antes do push, confira que o segredo não está indo junto:

```bash
git status --short | grep -i credenciais
```

Não pode aparecer nada. Se aparecer, pare e revise o `.gitignore`.

## 3. Vercel

Importe o repositório em <https://vercel.com/new>. Não escolha framework —
o projeto é estático com funções, e a Vercel detecta sozinha.

Em **Settings → Environment Variables**, cadastre (os nomes estão em
`.env.example`):

| Variável | Onde consegue |
| --- | --- |
| `MASTERFY_API_KEY` | painel da gateway, Integrações |
| `MASTERFY_WEBHOOK_URL` | `https://SEU-PROJETO.vercel.app/api/webhook` |
| `MASTERFY_WEBHOOK_SECRET` | você escolhe; cadastre a mesma na gateway |
| `PAINEL_SENHA` | você escolhe, longa |
| `SUPABASE_URL` | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE` | idem |
| `LOJA_NOME` | `Loja Miguel Arcanjo` |

Faça o deploy.

## 4. Depois do primeiro deploy

1. **Aponte a mídia.** Em `public/assets/app.js`, preencha `CONFIG.baseMidia`
   com a URL pública do bucket:
   `https://SEU-PROJETO.supabase.co/storage/v1/object/public/midia`
   Sem isso o vídeo dá 404 em produção, porque ele não subiu com o site.
2. **Cadastre o webhook** na gateway: `https://SEU-PROJETO.vercel.app/api/webhook`
3. **Troque a senha do painel** e a chave da gateway — as atuais passaram por
   conversa e devem ser consideradas expostas.

## 5. Conferir que subiu certo

```
/                     o funil abre
/admin                pede senha
POST /api/pix         gera cobrança de verdade
POST /api/webhook     a gateway consegue avisar
```

Um teste honesto: gere um PIX de R$ 1,00 alterando `OFERTA.base.preco`
temporariamente, pague de verdade, e confira que o pedido aparece no painel
como pago e que o `Purchase` chegou no gerenciador do Meta. É o único teste
que cobre a corrente inteira.

---

## Por que 93 MB de vídeo não podem ir junto

A franquia da Vercel no plano gratuito é de 100 GB de banda por mês. Com o
vídeo de 58 MB saindo de lá, isso dá cerca de **1.700 visualizações completas
no mês inteiro** — menos de 60 por dia. Uma campanha modesta queima isso numa
tarde, e o que acontece depois é a Vercel cortando o site ou cobrando.

Storage de objeto (Supabase, Cloudflare R2, Bunny) é feito para isso e custa
uma fração. Por isso `CONFIG.baseMidia` existe: o site fica leve e o vídeo sai
de onde vídeo deve sair.
