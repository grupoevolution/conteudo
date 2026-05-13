# BioLink Admin

Painel para criar e gerenciar páginas de bio link para modelos.

## Deploy no EasyPanel

1. Suba o repositório para o GitHub
2. No EasyPanel, crie uma nova app e conecte ao repositório
3. Configure as variáveis de ambiente:
   - `ADMIN_USER` — usuário do painel admin
   - `ADMIN_PASS` — senha do painel admin
   - `SESSION_SECRET` — string aleatória longa (ex: gere com `openssl rand -hex 32`)
   - `DATA_DIR` — `/app/data` (já configurado no Dockerfile)
4. Configure o volume: monte `/app/data` para persistência do banco de dados
5. Porta: `3000`

## Variáveis de ambiente (nunca colocar no código)

Configure APENAS pelo painel do EasyPanel, nunca no repositório.

## Acessos

- Painel Admin: `seudominio.com/auth/login`
- Página pública: `seudominio.com/{slug}`

## Funcionalidades

- Criar, editar, duplicar e desativar páginas
- Até 5 planos por página com blocos ativáveis (imagem, texto)
- Raspadinha de saída com 2 prêmios configuráveis
- Analytics: views, leads únicos, cliques por plano
- Botão WhatsApp flutuante
