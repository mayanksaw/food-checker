(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; }

  /* ================= tabs ================= */
  function show(n) {
    for (var i = 1; i <= 3; i++) {
      $('p' + i).hidden = n !== i;
      $('t' + i).setAttribute('aria-selected', String(n === i));
    }
  }
  $('t1').onclick = function () { show(1); };
  $('t2').onclick = function () { show(2); };
  $('t3').onclick = function () { show(3); };

  /* ================= licence number (format only) ================= */
  function checkNumber(raw) {
    var n = raw.replace(/[\s-]/g, '');
    var issues = [];
    if (!/^\d+$/.test(n)) issues.push('Contains characters that are not digits.');
    if (n.length !== 14) issues.push('Must be exactly 14 digits (this has ' + n.length + ').');
    if (/^(\d)\1+$/.test(n)) issues.push('All digits are the same, which looks fake.');
    if (n === '12345678901234' || n === '01234567890123') issues.push('Looks like a sample number.');
    return { num: n, ok: issues.length === 0, issues: issues };
  }
  /* verification status is saved in this browser: 'yes' = verified, 'no' = not found on portal */
  var PORTAL = 'https://foscos.fssai.gov.in/';
  function getVer() { try { return JSON.parse(store('fssai_ver') || '{}') || {}; } catch (_) { return {}; } }
  function setVer(num, v) {
    var all = getVer();
    if (v) all[num] = { s: v, t: Date.now() }; else delete all[num];
    store('fssai_ver', JSON.stringify(all));
  }
  function verPill(num) {
    var v = getVer()[num];
    if (v && v.s === 'yes') return '<span class="pill ok">&#10003; FSSAI Verified</span>';
    if (v && v.s === 'no') return '<span class="pill bad">&#10005; Fake</span>';
    return '<span class="pill warn">Not checked yet</span>';
  }
  function renderLic(parts) {
    var html = '<div class="card">';
    parts.forEach(function (p) {
      var r = checkNumber(p);
      var v = r.ok ? getVer()[r.num] : null;
      var msg = !r.ok ? esc(r.issues.join(' '))
        : v && v.s === 'yes' ? 'Confirmed genuine on the official portal on ' + new Date(v.t).toLocaleDateString() + '.'
        : v && v.s === 'no' ? 'Marked FAKE: this number was not found on the official portal. Do not trust it.'
        : 'Format is fine, but it is not checked yet. Tap "Check on FoSCoS", then mark it Verified or Fake.';
      html += '<div class="row"><div><b>' + esc(r.num || p) + '</b><small>' + msg + '</small></div>' +
        '<span style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">' +
        (r.ok ? verPill(r.num) : '<span class="pill bad">&#10005; Fake</span>') + '</span></div>';
      if (r.ok) {
        html += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px">' +
          '<button class="mini vfy" data-num="' + esc(r.num) + '">Check on FoSCoS (copies number)</button>' +
          '<button class="mini setv" data-num="' + esc(r.num) + '" data-v="yes">Mark Verified &#10003;</button>' +
          '<button class="mini setv" data-num="' + esc(r.num) + '" data-v="no">Mark Fake &#10005;</button>' +
          (v ? '<button class="mini setv" data-num="' + esc(r.num) + '" data-v="">Reset</button>' : '') +
          '<button class="mini track" data-num="' + esc(r.num) + '">Track expiry for this number</button></div>';
      }
    });
    $('out1').innerHTML = html + '</div>';
  }
  var lastParts = [];
  $('go1').onclick = function () {
    lastParts = $('lic').value.split(/[\n,;]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 100);
    if (!lastParts.length) { $('out1').innerHTML = ''; return; }
    renderLic(lastParts);
  };
  $('out1').addEventListener('click', function (e) {
    var b = e.target.closest('.track');
    if (b) {
      $('expNum').value = b.getAttribute('data-num');
      show(3);
      $('expDate').focus();
      return;
    }
    b = e.target.closest('.vfy');
    if (b) {
      var num = b.getAttribute('data-num');
      try { navigator.clipboard.writeText(num); } catch (_) {}
      window.open(PORTAL, '_blank', 'noopener');
      b.textContent = 'Number copied. Paste it on the portal, then come back';
      return;
    }
    b = e.target.closest('.setv');
    if (b) {
      setVer(b.getAttribute('data-num'), b.getAttribute('data-v'));
      renderLic(lastParts);
    }
  });
  $('lic').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('go1').click(); });
  $('clr1').onclick = function () { $('lic').value = ''; lastParts = []; $('out1').innerHTML = ''; };

  /* ================= label checker (keyword rules) ================= */
  var RULES = [
    { name: 'FSSAI logo and licence number', must: true, re: /\bfssai\b|lic(?:ense|ence)?\.?\s*no|\b\d{14}\b/i, hint: 'A 14-digit FSSAI licence/registration number with the FSSAI logo.' },
    { name: 'Name of the food', must: true, special: 'name', hint: 'The product name, clearly shown.' },
    { name: 'List of ingredients', must: true, re: /ingredients?|\u0938\u093E\u092E\u0917\u094D\u0930\u0940/i, hint: 'Ingredients listed in descending order of weight.' },
    { name: 'Nutrition information', must: true, re: /nutrition(?:al)?\s*(?:information|facts|value|info)|\bkcal\b|\benergy\b[\s\S]*\bprotein\b|\bprotein\b[\s\S]*\bcarbohydrate/i, hint: 'Energy, protein, carbohydrate (with sugar) and fat per 100 g / 100 ml.' },
    { name: 'Veg / Non-veg declaration', must: true, re: /\bnon[\s-]?veg|\bvegetarian\b|\bveg\b|green\s*(?:dot|symbol|circle)|brown\s*(?:dot|symbol|triangle)/i, hint: 'Green dot (veg) or brown triangle (non-veg) symbol.' },
    { name: 'Net quantity', must: true, re: /net\s*(?:qty|quantity|wt|weight|content|contents|volume)|\b\d+(?:\.\d+)?\s?(?:g|gm|gms|kg|ml|l|ltr|litre)\b/i, hint: 'Net weight or volume, for example 200 g.' },
    { name: 'Manufacturer name and address', must: true, re: /(?:manufactured|marketed|packed|mfd\.?|packaged|imported)\s*(?:by|at)|\baddress\b|\b\d{6}\b/i, hint: 'Name and full address of the manufacturer, packer or marketer.' },
    { name: 'Batch / lot number', must: true, re: /batch|lot\s*(?:no|number)|\bb\.?\s*no\b/i, hint: 'Batch or lot number for traceability.' },
    { name: 'Date marking', must: true, re: /best\s*before|use\s*by|expiry|expires?|\bexp\b|\bmfg\b|manufactur(?:ed|ing)\s*(?:date|on)|packed\s*on|date\s*of\s*(?:manufacture|packing|packaging)/i, hint: 'Manufacture or packing date, and best before / use by date.' },
    { name: 'Allergen declaration', must: false, re: /allergen|may\s*contain|contains\s*(?:milk|soy|wheat|gluten|nuts?|peanuts?|egg|fish|sesame|mustard)/i, hint: 'Needed if the food has common allergens (milk, nuts, soy, wheat, egg, fish...).' },
    { name: 'Food additives declaration', must: false, re: /additive|preservative|colou?r|flavou?r(?:ing)?|emulsifier|stabili[sz]er|antioxidant|\bINS\s?\d+|\bE\s?\d{3}\b/i, hint: 'Needed if additives are used: class name and INS number.' }
  ];
  var SAMPLE = 'CRUNCHY MASALA MUNCH\nVeg (green dot)\nIngredients: Rice flour, Edible vegetable oil (Palm), Spices & condiments, Salt, Permitted natural colour (INS 160c). Contains wheat.\nNutrition Information (per 100 g): Energy 480 kcal, Protein 6 g, Carbohydrate 62 g (Sugar 3 g), Total Fat 22 g\nNet Weight: 150 g\nBatch No: B2417  Mfg: 11/2026  Best before 6 months from packing\nManufactured by: Sharma Foods Pvt. Ltd., Plot 12, Industrial Area, Kanpur - 208001, Uttar Pradesh\nFSSAI Lic. No. 10012345678901';
  var lastLabel = '';

  $('sample').onclick = function () { $('lab').value = SAMPLE; $('go2').click(); };
  $('go2').onclick = function () {
    var t = $('lab').value;
    if (!t.trim()) { $('out2').innerHTML = ''; return; }
    lastLabel = t;
    var found = 0, total = 0, rows = '', missing = [];
    RULES.forEach(function (r) {
      var hit = r.special === 'name' ? t.trim().length > 3 : r.re.test(t);
      var cls, label;
      if (hit) { cls = 'ok'; label = '&#10003; Found'; if (r.must) found++; }
      else if (r.must) { cls = 'bad'; label = '&#10005; Missing'; missing.push(r.name); }
      else { cls = 'warn'; label = '? Check'; }
      if (r.must) total++;
      rows += '<div class="row lbl"><div><b>' + esc(r.name) + (r.must ? '' : ' (if applicable)') + '</b><small>' + esc(r.hint) + '</small></div>' +
        '<span class="pill ' + cls + '">' + label + '</span></div>';
    });
    var pct = Math.round(found / total * 100);
    var verdict = pct === 100 ? 'All main items found' : (pct >= 70 ? 'Almost there' : 'Several items missing');
    var head = '<div class="card"><div class="score-card"><div class="ring" style="--p:' + pct + '"><span>' + found + '/' + total + '</span></div>' +
      '<div><h3>' + verdict + '</h3><p>' + (missing.length ? 'Missing: ' + esc(missing.join(', ')) + '.' : 'Every main mandatory item was spotted in your text.') +
      ' "Check" items depend on the product.</p></div></div>' +
      '<div class="cta"><button class="btn" id="askAbout">Ask AI about this label</button><button class="btn ghost" id="copyRep">Copy report</button></div></div>';
    $('out2').innerHTML = head + '<div class="card">' + rows + '</div>';

    $('askAbout').onclick = function () {
      openPanel();
      addMsg('me', 'Please review my label result and tell me what to fix.');
      ask('Please review my label result. Missing items: ' + (missing.join(', ') || 'none') + '. What should I fix?', true);
    };
    $('copyRep').onclick = function () {
      var rep = 'FSSAI label check: ' + found + '/' + total + ' main items found.' + (missing.length ? '\nMissing: ' + missing.join(', ') : '');
      var done = function () { $('copyRep').textContent = 'Copied!'; setTimeout(function () { $('copyRep').textContent = 'Copy report'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(rep).then(done, function () {}); else done();
    };
    $('out2').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('clr2').onclick = function () { $('lab').value = ''; $('out2').innerHTML = ''; lastLabel = ''; };

  /* ================= expiry tracker ================= */
  var LKEY = 'fssaiLicences';
  var items = [];
  try { items = JSON.parse(store(LKEY) || '[]'); if (!Array.isArray(items)) items = []; } catch (_) { items = []; }
  items = items.filter(function (it) { return it && typeof it.exp === 'string' && parseISO(it.exp); });
  function saveItems() { store(LKEY, JSON.stringify(items)); }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  }
  function todayDate() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function fmtDate(d) { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  function statusOf(expISO) {
    var d = daysBetween(todayDate(), parseISO(expISO));
    if (d < 0) return { cls: 'bad', label: '&#10005; Expired', text: 'Expired ' + plural(-d, 'day') + ' ago', card: 'expired' };
    if (d === 0) return { cls: 'warn', label: '! Expires today', text: 'Expires today', card: 'soon' };
    if (d <= 90) return { cls: 'warn', label: '! Expiring soon', text: plural(d, 'day') + ' left', card: 'soon' };
    return { cls: 'ok', label: '&#10003; Valid', text: plural(d, 'day') + ' left', card: '' };
  }

  function renderItems() {
    var box = $('expList');
    if (!items.length) { box.innerHTML = ''; return; }
    var sorted = items.slice().sort(function (a, b) { return a.exp < b.exp ? -1 : 1; });
    box.innerHTML = sorted.map(function (it) {
      var s = statusOf(it.exp);
      var title = it.name || (it.num ? 'Licence ' + it.num : 'Licence');
      var sub = (it.name && it.num ? it.num + ' &middot; ' : '') + 'Expires ' + esc(fmtDate(parseISO(it.exp))) + ' &middot; ' + esc(s.text);
      return '<div class="card lic-card ' + s.card + '"><div class="lic-item"><div class="meta"><b>' + esc(title) +
        (it.est ? '<span class="est">estimated</span>' : '') + '</b><small>' + sub + '</small></div>' +
        '<div class="right"><span class="pill ' + s.cls + '">' + s.label + '</span>' +
        '<button class="mini" data-act="ics" data-id="' + esc(it.id) + '">Remind me</button>' +
        '<button class="mini del" data-act="del" data-id="' + esc(it.id) + '">Delete</button></div></div></div>';
    }).join('');
  }

  function setMode() {
    var m = $('expMode').value;
    $('boxExp').hidden = m !== 'exp';
    $('boxIss').hidden = m !== 'iss';
    $('boxYrs').hidden = m !== 'iss';
  }
  $('expMode').addEventListener('change', setMode);

  function expErr(msg) { $('expErr').textContent = msg || ''; $('expErr').hidden = !msg; }

  $('expAdd').onclick = function () {
    expErr('');
    var num = $('expNum').value.replace(/[\s-]/g, '');
    if (num) {
      var r = checkNumber(num);
      if (!r.ok) { expErr('Licence number: ' + r.issues.join(' ')); return; }
    }
    var exp, est = false;
    if ($('expMode').value === 'exp') {
      var d = parseISO($('expDate').value);
      if (!d) { expErr('Please choose the expiry date from the certificate.'); return; }
      exp = d;
    } else {
      var iss = parseISO($('issDate').value);
      if (!iss) { expErr('Please choose the issue date.'); return; }
      exp = new Date(iss.getTime());
      exp.setFullYear(exp.getFullYear() + parseInt($('expYears').value, 10));
      est = true;
    }
    if (items.length >= 30) { expErr('You can track up to 30 licences. Delete one first.'); return; }
    items.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), num: num, name: $('expName').value.trim().slice(0, 60), exp: iso(exp), est: est });
    saveItems(); renderItems();
    $('expNum').value = ''; $('expName').value = ''; $('expDate').value = ''; $('issDate').value = '';
    $('expList').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  function icsText(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsDate(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function downloadIcs(it) {
    var e = parseISO(it.exp);
    var r = new Date(e.getTime()); r.setDate(r.getDate() - 30);
    var t = todayDate(); if (r < t) r = t;                 // already inside the last 30 days: remind today
    var end = new Date(r.getTime()); end.setDate(end.getDate() + 1);
    var title = 'Renew FSSAI licence' + (it.num ? ' ' + it.num : '') + (it.name ? ' (' + it.name + ')' : '');
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FSSAI Checker//EN', 'BEGIN:VEVENT',
      'UID:' + it.id + '@fssai-checker', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + icsDate(r), 'DTEND;VALUE=DATE:' + icsDate(end),
      'SUMMARY:' + icsText(title),
      'DESCRIPTION:' + icsText('Licence expires on ' + fmtDate(e) + '. Check renewal steps on https://foscos.fssai.gov.in/'),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(title), 'TRIGGER;RELATED=START:PT9H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'];
    var blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'fssai-renewal-reminder.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  $('expList').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var id = b.getAttribute('data-id');
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    if (b.getAttribute('data-act') === 'del') {
      items = items.filter(function (x) { return x.id !== id; });
      saveItems(); renderItems();
    } else downloadIcs(it);
  });
  renderItems();

  /* ================= draggable AI button ================= */
  var fab = $('aiFab'), panel = $('aiPanel');
  var SIZE = 58, MARGIN = 8;
  var pos = { x: 0, y: 0 };

  function clamp(x, y) {
    return {
      x: Math.min(Math.max(MARGIN, x), window.innerWidth - SIZE - MARGIN),
      y: Math.min(Math.max(MARGIN, y), window.innerHeight - SIZE - MARGIN)
    };
  }
  function place(x, y) {
    pos = clamp(x, y);
    fab.style.left = pos.x + 'px';
    fab.style.top = pos.y + 'px';
    if (!panel.hidden) placePanel();
  }

  function placePanel() {
    if (window.innerWidth <= 560) return;            // bottom sheet on phones (CSS)
    var pw = Math.min(370, window.innerWidth - 20), ph = Math.min(470, window.innerHeight - 20);
    var x = pos.x + SIZE / 2 - pw / 2;
    var y = (pos.y + SIZE / 2 > window.innerHeight / 2) ? pos.y - ph - 12 : pos.y + SIZE + 12;
    x = Math.min(Math.max(10, x), window.innerWidth - pw - 10);
    y = Math.min(Math.max(10, y), window.innerHeight - ph - 10);
    panel.style.left = x + 'px'; panel.style.top = y + 'px';
  }

  var saved = null;
  try { saved = JSON.parse(store('fssaiFab') || 'null'); } catch (_) {}
  if (saved && typeof saved.x === 'number') place(saved.x * window.innerWidth, saved.y * window.innerHeight);
  else place(window.innerWidth - SIZE - 18, window.innerHeight - SIZE - 24);
  window.addEventListener('resize', function () { place(pos.x, pos.y); });

  var drag = null;
  fab.addEventListener('pointerdown', function (e) {
    drag = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
    try { fab.setPointerCapture(e.pointerId); } catch (_) {}
  });
  fab.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; fab.classList.add('dragging'); }
    if (drag.moved) place(drag.ox + dx, drag.oy + dy);
  });
  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    drag = null; fab.classList.remove('dragging');
    if (moved) store('fssaiFab', JSON.stringify({ x: pos.x / window.innerWidth, y: pos.y / window.innerHeight }));
    else togglePanel();
  }
  fab.addEventListener('pointerup', endDrag);
  fab.addEventListener('pointercancel', function () { drag = null; fab.classList.remove('dragging'); });
  fab.addEventListener('click', function (e) { if (e.detail === 0) togglePanel(); });   // keyboard Enter / Space
  fab.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 40 : 14, k = e.key, handled = true;
    if (e.altKey && k === 'ArrowLeft') place(pos.x - step, pos.y);
    else if (e.altKey && k === 'ArrowRight') place(pos.x + step, pos.y);
    else if (e.altKey && k === 'ArrowUp') place(pos.x, pos.y - step);
    else if (e.altKey && k === 'ArrowDown') place(pos.x, pos.y + step);
    else handled = false;
    if (handled) { e.preventDefault(); store('fssaiFab', JSON.stringify({ x: pos.x / window.innerWidth, y: pos.y / window.innerHeight })); }
  });

  /* ================= chat panel ================= */
  var history = [];
  var busy = false;

  function openPanel() {
    panel.hidden = false; placePanel();
    fab.setAttribute('aria-expanded', 'true'); fab.classList.add('open');
    if (!$('aiMsgs').children.length) {
      addMsg('bot', 'Hi! I am the FSSAI helper. Ask me about food labels, licences or the veg / non-veg mark. Short questions work best.');
    }
    setTimeout(function () { $('aiInput').focus(); }, 50);
  }
  function closePanel() { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.classList.remove('open'); }
  function togglePanel() { panel.hidden ? openPanel() : closePanel(); }
  $('aiClose').onclick = closePanel;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) closePanel(); });

  function fmt(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function addMsg(who, text) {
    var d = document.createElement('div');
    d.className = 'm ' + who;
    d.innerHTML = who === 'bot' ? fmt(text) : esc(text);
    $('aiMsgs').appendChild(d);
    $('aiMsgs').scrollTop = $('aiMsgs').scrollHeight;
    return d;
  }
  function ask(text, withLabel) {
    if (busy) return;
    busy = true;
    history.push({ role: 'user', content: text });
    $('aiChips').hidden = true;
    var typing = document.createElement('div');
    typing.className = 'm bot typing'; typing.innerHTML = '<i></i><i></i><i></i>';
    $('aiMsgs').appendChild(typing); $('aiMsgs').scrollTop = $('aiMsgs').scrollHeight;

    var body = { messages: history.slice(-8) };
    if (withLabel && lastLabel) body.context = lastLabel;
    fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { reply: 'Something went wrong. Please try again.' }; }); })
      .then(function (j) {
        typing.remove();
        var reply = (j && j.reply) || 'Sorry, I could not answer that.';
        history.push({ role: 'assistant', content: reply });
        addMsg('bot', reply);
      })
      .catch(function () { typing.remove(); addMsg('bot', 'No connection. Please check your internet and try again.'); })
      .then(function () { busy = false; });
  }
  $('aiForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('aiInput').value.trim();
    if (!v || busy) return;
    $('aiInput').value = '';
    addMsg('me', v);
    ask(v, !!lastLabel && /label|result|missing|fix/i.test(v));
  });
  $('aiChips').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || busy) return;
    addMsg('me', b.textContent);
    ask(b.textContent, false);
  });
})();
