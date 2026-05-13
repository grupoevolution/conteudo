const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => res.redirect('/admin/dashboard'));

router.get('/dashboard', (req, res) => {
  const pages = db.prepare('SELECT id, slug, name, active FROM pages ORDER BY created_at DESC').all();
  const totalViews = db.prepare("SELECT COUNT(*) as c FROM analytics WHERE event_type='view'").get().c;
  const uniqueLeads = db.prepare("SELECT COUNT(DISTINCT session_id) as c FROM analytics WHERE event_type='view' AND session_id != ''").get().c;
  const totalClicks = db.prepare("SELECT COUNT(*) as c FROM analytics WHERE event_type='plan_click'").get().c;

  const last14 = db.prepare(`
    SELECT DATE(created_at) as day, COUNT(*) as c
    FROM analytics WHERE event_type='view'
    AND created_at >= DATE('now','-13 days')
    GROUP BY day ORDER BY day ASC
  `).all();

  res.render('admin/dashboard', { pages, totalViews, uniqueLeads, totalClicks, last14: JSON.stringify(last14) });
});

router.get('/pages', (req, res) => {
  const pages = db.prepare(`
    SELECT p.*,
      (SELECT COUNT(*) FROM analytics WHERE page_id=p.id AND event_type='view') as views,
      (SELECT COUNT(DISTINCT session_id) FROM analytics WHERE page_id=p.id AND event_type='view' AND session_id!='') as leads,
      (SELECT COUNT(*) FROM analytics WHERE page_id=p.id AND event_type='plan_click') as clicks
    FROM pages p ORDER BY p.created_at DESC
  `).all();
  res.render('admin/pages', { pages });
});

router.get('/chamadas', (req, res) => {
  const calls = db.prepare('SELECT * FROM calls ORDER BY created_at DESC').all();
  res.render('admin/chamadas', { calls });
});

router.post('/chamadas/create', (req, res) => {
  const { slug: rawSlug, category, model_name, model_photo, video_url, redirect_link } = req.body;
  if (!rawSlug || !model_name) return res.redirect('/admin/chamadas?error=1');
  const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  try {
    db.prepare(`INSERT INTO calls (name, slug, category, model_name, model_photo, video_url, redirect_link)
      VALUES (?,?,?,?,?,?,?)`).run(
      model_name, slug, category || 'amostra',
      model_name || '', model_photo || '', video_url || '', redirect_link || ''
    );
    res.redirect('/admin/chamadas');
  } catch(e) {
    res.redirect('/admin/chamadas?error=slug');
  }
});

router.post('/chamadas/edit/:id', (req, res) => {
  const { category, model_name, model_photo, video_url, redirect_link } = req.body;
  db.prepare('UPDATE calls SET category=?, model_name=?, model_photo=?, video_url=?, redirect_link=? WHERE id=?')
    .run(category || 'amostra', model_name || '', model_photo || '', video_url || '', redirect_link || '', req.params.id);
  res.redirect('/admin/chamadas');
});

router.post('/chamadas/toggle/:id', (req, res) => {
  const call = db.prepare('SELECT active FROM calls WHERE id=?').get(req.params.id);
  if (call) db.prepare('UPDATE calls SET active=? WHERE id=?').run(call.active ? 0 : 1, req.params.id);
  res.redirect('/admin/chamadas');
});

router.post('/chamadas/delete/:id', (req, res) => {
  db.prepare('DELETE FROM calls WHERE id=?').run(req.params.id);
  res.redirect('/admin/chamadas');
});

router.get('/editor', (req, res) => {
  res.render('admin/editor', { page: null, error: null });
});

router.get('/editor/:id', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE id=?').get(req.params.id);
  if (!page) return res.redirect('/admin/pages');
  page.plans = JSON.parse(page.plans || '[]');
  page.exit_popup = JSON.parse(page.exit_popup || '{}');
  page.sample_content = JSON.parse(page.sample_content || '[]');
  page.basic_content = JSON.parse(page.basic_content || '[]');
  page.premium_content = JSON.parse(page.premium_content || '[]');
  res.render('admin/editor', { page, error: null });
});

router.post('/save', (req, res) => {
  const {
    id, slug, name, age, bio, photo_url, background_url, whatsapp_link,
    plans_json, exit_popup_json,
    sample_content_json, basic_content_json, premium_content_json,
    pixel_meta, pixel_tiktok
  } = req.body;

  const cleanSlug = (slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (!cleanSlug || !name) return res.redirect('/admin/editor' + (id ? '/' + id : '') + '?error=1');

  try {
    if (id) {
      db.prepare(`
        UPDATE pages SET
          slug=?, name=?, age=?, bio=?, photo_url=?, background_url=?, whatsapp_link=?,
          plans=?, exit_popup=?,
          sample_content=?, basic_content=?, premium_content=?,
          pixel_meta=?, pixel_tiktok=?,
          updated_at=CURRENT_TIMESTAMP
        WHERE id=?
      `).run(
        cleanSlug, name, age||'', bio||'', photo_url||'', background_url||'', whatsapp_link||'',
        plans_json||'[]', exit_popup_json||'{}',
        sample_content_json||'[]', basic_content_json||'[]', premium_content_json||'[]',
        pixel_meta||'', pixel_tiktok||'',
        id
      );
    } else {
      db.prepare(`
        INSERT INTO pages
          (slug, name, age, bio, photo_url, background_url, whatsapp_link,
           plans, exit_popup,
           sample_content, basic_content, premium_content,
           pixel_meta, pixel_tiktok)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `).run(
        cleanSlug, name, age||'', bio||'', photo_url||'', background_url||'', whatsapp_link||'',
        plans_json||'[]', exit_popup_json||'{}',
        sample_content_json||'[]', basic_content_json||'[]', premium_content_json||'[]',
        pixel_meta||'', pixel_tiktok||''
      );
    }
    res.redirect('/admin/pages');
  } catch(e) {
    res.redirect('/admin/editor' + (id ? '/' + id : '') + '?error=slug');
  }
});

router.post('/duplicate/:id', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE id=?').get(req.params.id);
  if (!page) return res.redirect('/admin/pages');
  const newSlug = page.slug + '-copia-' + Date.now().toString().slice(-4);
  db.prepare(`
    INSERT INTO pages
      (slug, name, age, bio, photo_url, background_url, whatsapp_link,
       plans, exit_popup,
       sample_content, basic_content, premium_content,
       pixel_meta, pixel_tiktok)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    newSlug, page.name + ' (Cópia)', page.age, page.bio,
    page.photo_url, page.background_url||'', page.whatsapp_link,
    page.plans, page.exit_popup,
    page.sample_content||'[]', page.basic_content||'[]', page.premium_content||'[]',
    page.pixel_meta||'', page.pixel_tiktok||''
  );
  res.redirect('/admin/pages');
});

router.post('/toggle/:id', (req, res) => {
  const page = db.prepare('SELECT active FROM pages WHERE id=?').get(req.params.id);
  if (page) db.prepare('UPDATE pages SET active=? WHERE id=?').run(page.active ? 0 : 1, req.params.id);
  res.redirect('/admin/pages');
});

router.post('/delete/:id', (req, res) => {
  db.prepare('DELETE FROM analytics WHERE page_id=?').run(req.params.id);
  db.prepare('DELETE FROM pages WHERE id=?').run(req.params.id);
  res.redirect('/admin/pages');
});

router.get('/analytics/:id', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE id=?').get(req.params.id);
  if (!page) return res.redirect('/admin/pages');
  const stats = {
    views: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE page_id=? AND event_type='view'").get(req.params.id).c,
    leads: db.prepare("SELECT COUNT(DISTINCT session_id) as c FROM analytics WHERE page_id=? AND event_type='view' AND session_id!=''").get(req.params.id).c,
    clicks: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE page_id=? AND event_type='plan_click'").get(req.params.id).c,
    wpp: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE page_id=? AND event_type='wpp_click'").get(req.params.id).c,
    samples: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE page_id=? AND event_type='sample_view'").get(req.params.id).c,
    exits: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE page_id=? AND event_type='exit_show'").get(req.params.id).c,
    prizes: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE page_id=? AND event_type='prize_select'").get(req.params.id).c,
  };
  const last14 = db.prepare(`
    SELECT DATE(created_at) as day, COUNT(*) as c FROM analytics
    WHERE page_id=? AND event_type='view' AND created_at>=DATE('now','-13 days')
    GROUP BY day ORDER BY day ASC
  `).all(req.params.id);
  const planClicks = db.prepare(`
    SELECT event_data, COUNT(*) as c FROM analytics
    WHERE page_id=? AND event_type='plan_click'
    GROUP BY event_data
  `).all(req.params.id);
  res.render('admin/analytics', { page, stats, last14: JSON.stringify(last14), planClicks });
});

module.exports = router;
