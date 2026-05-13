const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => res.redirect('/auth/login'));

// ── Paid content pages (no auth, link is kept private)
router.get('/:slug/basico', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND active=1').get(req.params.slug);
  if (!page) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Página não encontrada</h2>');
  page.basic_content = JSON.parse(page.basic_content || '[]');
  res.render('client/conteudo', { page, tipo: 'basico' });
});

router.get('/:slug/premium', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND active=1').get(req.params.slug);
  if (!page) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Página não encontrada</h2>');
  page.premium_content = JSON.parse(page.premium_content || '[]');
  res.render('client/conteudo', { page, tipo: 'premium' });
});

// ── Video call demo (visual prototype — no auth required)
router.get('/chamada/demo', (req, res) => {
  res.render('client/chamada', {
    call: {
      model_name: 'Gaby',
      model_photo: '',
      video_url: '',
      category: 'amostra',
      redirect_link: ''
    }
  });
});

router.get('/chamada/:slug', (req, res) => {
  const call = db.prepare('SELECT * FROM calls WHERE slug=? AND active=1').get(req.params.slug);
  if (!call) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Chamada não encontrada</h2>');
  res.render('client/chamada', { call });
});

// ── Prize page: content for each roleta prize
router.get('/:slug/premio/:idx', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND active=1').get(req.params.slug);
  if (!page) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Página não encontrada</h2>');
  const popup = JSON.parse(page.exit_popup || '{}');
  const idx = parseInt(req.params.idx);
  const prizes = popup.prizes || [];
  const prize = prizes[idx];
  if (!prize) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Prêmio não encontrado</h2>');
  prize.content = prize.content || [];
  res.render('client/premio', { page, prize });
});

// ── Presente link: opens main page with roleta popup forced open
// Send this link to leads as if they won a prize: /{slug}/presente
router.get('/:slug/presente', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND active=1').get(req.params.slug);
  if (!page) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Página não encontrada</h2>');
  page.plans = JSON.parse(page.plans || '[]');
  page.exit_popup = JSON.parse(page.exit_popup || '{}');
  res.render('client/page', { page, autoPopup: true });
});

// ── Free sample page (one-time, controlled client-side via localStorage)
router.get('/:slug/amostra', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND active=1').get(req.params.slug);
  if (!page) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Página não encontrada</h2>');
  page.sample_content = JSON.parse(page.sample_content || '[]');
  res.render('client/amostra', { page });
});

// ── Main biolink page
router.get('/:slug', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND active=1').get(req.params.slug);
  if (!page) return res.status(404).send('<h2 style="font-family:sans-serif;color:#888;text-align:center;margin-top:80px">Página não encontrada</h2>');
  page.plans = JSON.parse(page.plans || '[]');
  page.exit_popup = JSON.parse(page.exit_popup || '{}');
  res.render('client/page', { page });
});

module.exports = router;
