const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

router.post('/track', (req, res) => {
  const { page_id, event_type, event_data } = req.body;
  if (!page_id || !event_type) return res.json({ ok: false });
  let session_id = req.session.sid;
  if (!session_id) {
    session_id = uuidv4();
    req.session.sid = session_id;
  }
  db.prepare('INSERT INTO analytics (page_id, event_type, event_data, session_id) VALUES (?,?,?,?)')
    .run(page_id, event_type, JSON.stringify(event_data || {}), session_id);
  res.json({ ok: true });
});

module.exports = router;
