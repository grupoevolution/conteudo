(function () {
  var PAGE_ID   = window.PAGE_ID;
  var PAGE_SLUG = window.PAGE_SLUG || '';
  var EXIT_CONFIG = window.EXIT_CONFIG || {};

  // ── Analytics ──────────────────────────────────────────────
  function track(type, data) {
    var payload = { page_id: PAGE_ID, event_type: type, event_data: data || {} };
    if (type === 'view') {
      var params = new URLSearchParams(window.location.search);
      ['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function(k) {
        if (params.get(k)) payload.event_data[k] = params.get(k);
      });
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(function () {});
  }
  track('view');

  // ── Anti-copy ──────────────────────────────────────────────
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if (e.ctrlKey && (k==='s'||k==='p'||k==='u'||k==='a')) e.preventDefault();
    if (e.ctrlKey && e.shiftKey && (k==='i'||k==='j'||k==='c')) e.preventDefault();
    if (e.key === 'F12') e.preventDefault();
  });
  document.querySelectorAll('img').forEach(function(el) {
    el.addEventListener('dragstart', function(e){ e.preventDefault(); });
  });

  // ── Sticky bottom bar (after 20 s) ────────────────────────
  var stickyBar = document.getElementById('stickyBar');
  if (stickyBar) setTimeout(function(){ stickyBar.classList.add('visible'); }, 20000);

  // ── Exit intent ───────────────────────────────────────────
  var exitOverlay = document.getElementById('exitOverlay');
  if (!exitOverlay) return;

  var EXIT_KEY  = PAGE_SLUG + '_exit_shown';
  var exitShown = false;

  function showExit() {
    if (exitShown || EXIT_CONFIG.enabled !== true) return;
    // sessionStorage: shows once per browser session (not once per device forever)
    try { if (sessionStorage.getItem(EXIT_KEY)) return; } catch(e) {}
    exitShown = true;
    track('exit_show');
    exitOverlay.classList.add('open');
    initRoleta();
    try { sessionStorage.setItem(EXIT_KEY, '1'); } catch(e) {}
  }

  // Desktop: mouse leaves top of page
  document.addEventListener('mouseleave', function(e) {
    if (e.clientY <= 0) setTimeout(showExit, 300);
  });
  // Mobile: back button interception
  history.pushState(null, null, window.location.href);
  window.addEventListener('popstate', function() {
    history.pushState(null, null, window.location.href);
    setTimeout(showExit, 100);
  });
  // Mobile: minimize / switch app
  document.addEventListener('visibilitychange', function() {
    if (document.hidden) setTimeout(showExit, 300);
  });
  // Mobile: scroll back to top quickly (sign of leaving intent)
  var lastSY = 0;
  window.addEventListener('scroll', function() {
    var sy = window.scrollY;
    if (lastSY - sy > 100 && sy < 150) setTimeout(showExit, 250);
    lastSY = sy;
  }, { passive: true });
  // Fallback timer: show after 50s if user is still on page (didn't trigger other events)
  setTimeout(showExit, 50000);

  // ── /presente link: force popup open immediately, bypass enabled check
  if (window.AUTO_POPUP) {
    setTimeout(function() {
      if (exitShown) return;
      exitShown = true;
      track('exit_show');
      exitOverlay.classList.add('open');
      initRoleta();
    }, 700);
  }

  document.getElementById('exitClose').addEventListener('click', function(){
    exitOverlay.classList.remove('open');
  });
  document.getElementById('skipBtn').addEventListener('click', function(){
    exitOverlay.classList.remove('open');
  });

  // ── Roleta — dinâmica, suporta N prêmios ─────────────────────
  var PRIZE_KEY = PAGE_SLUG + '_prize_won';

  var wheelCanvas   = document.getElementById('wheelCanvas');
  var spinBtn       = document.getElementById('spinBtn');
  var prizeResult   = document.getElementById('prizeResult');
  var prizeNameEl   = document.getElementById('prizeResultName');
  var wppCtaBtn     = document.getElementById('wppCtaBtn');

  if (!wheelCanvas || !spinBtn) return;

  // Se já ganhou um prêmio antes, mostrar direto sem rodar a roleta
  try {
    var saved = localStorage.getItem(PRIZE_KEY);
    if (saved) {
      var won = JSON.parse(saved);
      if (prizeResult) prizeResult.classList.add('show');
      if (prizeNameEl) prizeNameEl.textContent = won.name;
      // Trocar label do resultado
      var lbl = prizeResult ? prizeResult.querySelector('.prize-result-label') : null;
      if (lbl) lbl.textContent = '🎁 Seu presente te espera!';
      if (spinBtn) spinBtn.style.display = 'none';
      if (wppCtaBtn) {
        wppCtaBtn.classList.add('show');
        if (won.link) wppCtaBtn.href = won.link;
        else { wppCtaBtn.removeAttribute('href'); wppCtaBtn.style.opacity='0.6'; wppCtaBtn.style.cursor='default'; }
      }
    }
  } catch(e) {}

  var NUM_SEG   = 8;
  var SEG_ANGLE = (Math.PI * 2) / NUM_SEG;
  var NEEDLE    = -Math.PI / 2;
  var spinning  = false;
  var currentRot = 0;

  var PRIZE_COLORS = ['#C41E3A','#8B1323','#A0203A','#6E1020','#B52535'];
  var DECOY_COLOR  = '#C9A84C';
  var DECOY_LABEL  = '⭐ VIP Completo';

  function getPrizes() {
    var p = EXIT_CONFIG.prizes || [];
    if (!p.length) return [{ name: 'Pack Grátis', link: '' }];
    return p;
  }

  function getSegPrizeIdx(segIdx, prizes) {
    var N = prizes.length;
    if (N >= 5) return segIdx % N;
    if (segIdx % 2 === 1) return -1; // decoy
    return (segIdx / 2) % N;
  }

  function getSegColor(segIdx, prizes) {
    var pi = getSegPrizeIdx(segIdx, prizes);
    if (pi === -1) return DECOY_COLOR;
    return PRIZE_COLORS[pi % PRIZE_COLORS.length];
  }

  function getSegLabel(segIdx, prizes) {
    var pi = getSegPrizeIdx(segIdx, prizes);
    if (pi === -1) return DECOY_LABEL;
    return prizes[pi].name || ('Prêmio ' + (pi+1));
  }

  function drawWheel(rot) {
    var ctx = wheelCanvas.getContext('2d');
    var W = wheelCanvas.width, H = wheelCanvas.height;
    var cx = W / 2, cy = H / 2, r = cx - 6;
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r+4, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fill();
    ctx.restore();

    var prizes = getPrizes();
    for (var i = 0; i < NUM_SEG; i++) {
      var a0 = rot + i * SEG_ANGLE;
      var a1 = a0 + SEG_ANGLE;
      var isDecoy = getSegPrizeIdx(i, prizes) === -1;

      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
      ctx.fillStyle = getSegColor(i, prizes); ctx.fill();

      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
      ctx.fillStyle = isDecoy ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)'; ctx.fill();

      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r*Math.cos(a0), cy + r*Math.sin(a0));
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();

      var mid = a0 + SEG_ANGLE / 2;
      ctx.save();
      ctx.translate(cx + r*0.62*Math.cos(mid), cy + r*0.62*Math.sin(mid));
      ctx.rotate(mid + Math.PI/2);
      ctx.textAlign = 'center';
      ctx.fillStyle = isDecoy ? '#4a2e00' : '#fff';
      // Split label into two lines if long
      var label = getSegLabel(i, prizes);
      var words = label.replace(/^[^\w]+ ?/, '').split(' ');
      var line1 = words.slice(0, Math.ceil(words.length/2)).join(' ');
      var line2 = words.slice(Math.ceil(words.length/2)).join(' ');
      var emoji = label.match(/^[^\w]+/);
      if (emoji) { line1 = emoji[0] + line1; }
      ctx.font = 'bold 10px Inter,sans-serif';
      if (line2) {
        ctx.fillText(line1, 0, -6);
        ctx.fillText(line2, 0, 7);
      } else {
        ctx.fillText(label.length > 12 ? label.substring(0,11)+'…' : label, 0, 0);
      }
      ctx.restore();
    }

    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.stroke();

    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI*2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI*2);
    ctx.fillStyle = '#C41E3A'; ctx.fill();
  }

  drawWheel(currentRot);

  spinBtn.addEventListener('click', function() {
    if (spinning) return;
    spinning = true;
    spinBtn.disabled = true;

    var prizes = getPrizes();
    var winnerIdx = Math.floor(Math.random() * prizes.length);
    var winner = prizes[winnerIdx];

    var validSegs = [];
    for (var s = 0; s < NUM_SEG; s++) {
      if (getSegPrizeIdx(s, prizes) === winnerIdx) validSegs.push(s);
    }
    if (!validSegs.length) validSegs = [0];
    var targetSeg = validSegs[Math.floor(Math.random() * validSegs.length)];
    var segCenter = targetSeg * SEG_ANGLE + SEG_ANGLE / 2;
    segCenter += (Math.random() - 0.5) * SEG_ANGLE * 0.5;

    var rawSpin = ((NEEDLE - segCenter - currentRot) % (Math.PI*2) + Math.PI*2) % (Math.PI*2);
    var minSpin = Math.PI * 10;
    if (rawSpin < minSpin) rawSpin += Math.PI*2 * Math.ceil((minSpin - rawSpin) / (Math.PI*2));

    var startRot  = currentRot;
    var targetRot = currentRot + rawSpin;
    var duration  = 4500;
    var startTime = null;

    function easeOut(t) { return 1 - Math.pow(1 - t, 4); }

    function step(now) {
      if (!startTime) startTime = now;
      var p = Math.min((now - startTime) / duration, 1);
      currentRot = startRot + easeOut(p) * (targetRot - startRot);
      drawWheel(currentRot);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        currentRot = targetRot % (Math.PI * 2);
        spinning = false;
        onSpinDone(winner);
      }
    }
    requestAnimationFrame(step);
  });

  function onSpinDone(winner) {
    track('prize_select', { prize: winner.name });
    try { localStorage.setItem(PRIZE_KEY, JSON.stringify({ name: winner.name, link: winner.link || '' })); } catch(e) {}

    if (prizeResult)  { prizeResult.classList.add('show'); }
    if (prizeNameEl)  { prizeNameEl.textContent = winner.name; }

    if (wppCtaBtn) {
      wppCtaBtn.classList.add('show');
      if (winner.link) {
        wppCtaBtn.href = winner.link;
      } else {
        wppCtaBtn.removeAttribute('href');
        wppCtaBtn.style.opacity = '0.6';
        wppCtaBtn.style.cursor  = 'default';
      }
    }
    if (spinBtn) spinBtn.style.display = 'none';
  }

})();
