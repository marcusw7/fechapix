# FechaPix — Propostas Interativas que Fecham e Recebem no Pix

Aplicação web full-stack pronta para uso comercial no Brasil (SaaS + oferta White-Label para empresas locais, clínicas, agências, energia solar, arquitetura e prestadores de serviço).

## Como abrir no seu PC (1 clique)
- Dê **duplo clique** em `iniciar-fechapix.bat` — ele abre automaticamente `http://localhost:3001` no seu navegador!
- Ou via terminal:
  ```bash
  npm install
  npm run build
  npm start
  ```

## Primeiros passos para começar a receber no Pix
1. Crie sua conta real em `http://localhost:3001/entrar?modo=cadastro` (ou teste a conta demo: `demo@fechapix.com.br` / `demo123`).
2. Abra **Marca & Pix** (`/app/configuracoes`), preencha o nome da sua empresa, seu WhatsApp e sua **chave Pix real** (CPF, CNPJ, e-mail, telefone ou chave aleatória).
3. Teste o QR Code de R$ 1,00 direto no botão da página de configurações.
   - Assim que você cria sua conta real, até o **Checkout Pix da Landing Page** passa a gerar QR Code automaticamente na **sua** chave Pix e com botão direto para o **seu** WhatsApp!
4. Abra **Playbook R$ 10k** (`/app/playbook`), adicione as empresas prospectadas e clique em **Gerar Proposta** na linha do lead — o construtor já abre preenchido com os dados do cliente.

## Como colocar online em 2 minutos (link HTTPS para mandar no WhatsApp)
### Opção A — Render (grátis/starter com `render.yaml`)
1. Suba esta pasta (`e:\Neon`) para um repositório no seu GitHub.
2. Acesse [render.com](https://render.com) → **New +** → **Blueprint** → selecione o repositório.
3. O arquivo `render.yaml` configura build e start automaticamente.

### Opção B — Railway / Fly.io / VPS Docker
- O projeto já inclui `Dockerfile` pronto para subir em qualquer provedor com 1 comando.
- Variáveis opcionais documentadas em `.env.example`.
