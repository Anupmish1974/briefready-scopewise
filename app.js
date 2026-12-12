(function () {
  'use strict';
  const B = window.BriefReady, $ = id => document.getElementById(id);
  const KEY = 'briefready.v3';
  const SAMPLES = [
    'Need a modern website quickly, maybe a blog. Launch next month.',
    'We need a one page website with a separate about page. Budget is 20000 rupees, no wait, 50000 rupees. Launch on 5 March. Actually launch on 10 April. Do not add payments, but we need a cart.',
    'Mujhe ek simple website chahiye jaldi, 5 pages ka. Payment nahi chahiye, shayad blog baad me. Budget 25 hazaar hai. Photos aur logo hum denge. 15 tareekh tak chahiye.',
    'मुझे एक अच्छी वेबसाइट चाहिए, ३ पेज की। ब्लॉग नहीं चाहिए। बजट ५० हजार है। अगले महीने तक चाहिए।'
  ];
  let state = null, history = [], selected = null, filter = 'All', briefDirty = false, qsDirty = false, lang = 'en', msgTimer = null;

  const say = (t, bad) => { const m = $('msg'); m.textContent = t || ''; m.className = bad ? 'toast bad' : 'toast'; clearTimeout(msgTimer); if (t && !bad) msgTimer = setTimeout(() => { m.textContent = ''; }, 6000); };
  const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); return true; } catch (e) { return false; } }, del() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } } };
  function save() {
    if (!state) return;
    if (!$('persist').checked) { store.del(); return; }
    store.set(JSON.stringify({ v: 3, state, lang, briefText: briefDirty ? $('brief').value : null, qsText: qsDirty ? $('qs').value : null, persist: true }));
  }
  function load() {
    const raw = store.get();
    if (!raw) return false;
    try {
      const d = JSON.parse(raw);
      if (d.v !== 3 || !d.state || !Array.isArray(d.state.messages) || !Array.isArray(d.state.items)) throw new Error('bad');
      state = B.finalize(d.state); lang = d.lang === 'hi' ? 'hi' : 'en';
      $('lang').value = lang; $('req').value = state.messages[0]; $('count').textContent = state.messages[0].length;
      render(true);
      if (d.briefText != null) { $('brief').value = d.briefText; briefDirty = true; $('edited').hidden = false; }
      if (d.qsText != null) { $('qs').value = d.qsText; qsDirty = true; }
      return true;
    } catch (e) { store.del(); return false; }
  }
  function commit(next, keepHistory) {
    if (state && !keepHistory) { history.push(JSON.stringify(state)); if (history.length > 20) history.shift(); }
    state = next; render(); save();
  }
  function undo() {
    if (!history.length) { say('Nothing to undo.', true); return; }
    state = JSON.parse(history.pop()); render(); save(); say('Undone.');
  }
  $('undo').addEventListener('click', undo);
  $('undo2').addEventListener('click', undo);

  function el(tag, props, kids) {
    const e = document.createElement(tag);
    if (props) for (const k in props) { if (k === 'text') e.textContent = props[k]; else if (k === 'class') e.className = props[k]; else e.setAttribute(k, props[k]); }
    (kids || []).forEach(k => e.appendChild(k));
    return e;
  }

  function renderSource() {
    const box = $('source'); box.textContent = '';
    state.messages.forEach((txt, m) => {
      const marks = [];
      if (selected) (state.items.find(i => i.id === selected) || { spans: [] }).spans.forEach(s => { if (s.msg === m) marks.push(s); });
      const conf = $('conflicts').dataset.sel;
      if (conf) state.conflicts.filter(c => c.key + '|' + c.text === conf).forEach(c => c.spans.forEach(s => { if (s.msg === m) marks.push(s); }));
      marks.sort((a, b) => a.start - b.start);
      const d = el('div', { class: 'msgbox' });
      d.appendChild(el('strong', { text: m === 0 ? 'Request' : 'Reply ' + m })); d.appendChild(document.createElement('br'));
      let pos = 0;
      marks.forEach(s => { if (s.start < pos) return; d.appendChild(document.createTextNode(txt.slice(pos, s.start))); d.appendChild(el('mark', { class: m === 0 ? 'req' : 'rep', text: txt.slice(s.start, s.end) })); pos = s.end; });
      d.appendChild(document.createTextNode(txt.slice(pos)));
      box.appendChild(d);
    });
    if (state.truncated) box.appendChild(el('p', { class: 'flag', text: 'The request was longer than 5000 characters and was cut.' }));
  }
  function renderConflicts() {
    const box = $('conflicts'); box.textContent = '';
    const vis = B.visibleConflicts(state);
    if (box.dataset.sel && !vis.some(c => c.key + '|' + c.text === box.dataset.sel)) delete box.dataset.sel;
    vis.forEach(c => {
      const id = c.key + '|' + c.text;
      const b = el('button', { class: 'conflict', 'aria-pressed': String(box.dataset.sel === id), text: 'Conflict: ' + c.text });
      b.addEventListener('click', () => { if (box.dataset.sel === id) delete box.dataset.sel; else box.dataset.sel = id; selected = null; renderSource(); renderConflicts(); renderItems(); });
      box.appendChild(b);
    });
  }
  function itemForm(it) {
    const d = el('details', { class: 'edit' }, [el('summary', { text: 'Correct this item' })]);
    const label = el('input', { value: it.label, maxlength: '120', 'aria-label': 'Label' });
    label.value = it.label;
    const status = el('select', { 'aria-label': 'Status' });
    B.STATUSES.forEach(s => { const o = el('option', { text: s }); if (s === it.status) o.selected = true; status.appendChild(o); });
    const quote = el('input', { placeholder: 'Quote from the messages (needed to confirm or rule out)', 'aria-label': 'Quote' });
    if (it.spans[0]) quote.value = it.spans[0].quote;
    const apply = el('button', { text: 'Apply' }), del = el('button', { text: 'Remove' });
    apply.addEventListener('click', () => {
      let s = state, ok = true, err = '';
      const q = quote.value;
      if (label.value.trim() !== it.label) { const r = B.editItem(s, it.id, { label: label.value }); if (!r.ok) { ok = false; err = r.error; } else s = r.state; }
      if (ok && (status.value !== it.status || (q.trim() && (!it.spans[0] || it.spans[0].quote !== q)))) {
        const r = status.value !== it.status ? B.setStatus(s, it.id, status.value, q) : B.editItem(s, it.id, { quote: q });
        if (!r.ok) { ok = false; err = r.error; } else s = r.state;
      }
      if (!ok) { say(({ 'quote-required': 'Add a quote from the messages to confirm, rule out, or mark this unclear.', 'quote-not-found': 'That quote is not in the request or replies. Copy it exactly.', 'label-required': 'The label cannot be empty.' })[err] || 'Could not apply.', true); return; }
      if (s !== state) { commit(s); say('Item updated. Use Undo to reverse it.'); } else say('No change to apply. Edit the label, status or quote first.', true);
    });
    del.addEventListener('click', () => { const r = B.removeItem(state, it.id); if (r.ok) { if (selected === it.id) selected = null; commit(r.state); say('Item removed. Undo is available.'); } });
    d.appendChild(el('div', { class: 'form' }, [el('label', { text: 'Label ' }, [label]), el('label', { text: 'Status ' }, [status]), el('label', { text: 'Quote ' }, [quote]), el('div', { class: 'row' }, [apply, del])]));
    return d;
  }
  function renderItems() {
    const ul = $('items'); ul.textContent = '';
    const f = $('filters'); f.textContent = '';
    ['All'].concat(B.STATUSES).forEach(s => {
      const n = s === 'All' ? state.items.length : state.items.filter(i => i.status === s).length;
      const b = el('button', { 'aria-pressed': String(filter === s), text: s + ' (' + n + ')' });
      b.addEventListener('click', () => { filter = s; renderItems(); }); f.appendChild(b);
    });
    const shown = state.items.filter(i => filter === 'All' || i.status === filter);
    if (!shown.length) ul.appendChild(el('li', { class: 'hint', text: 'No items in this group.' }));
    shown.forEach(it => {
      const quote = it.spans.length ? ' "' + it.spans[0].quote + '"' + (it.spans.length > 1 ? ' +' + (it.spans.length - 1) : '') : '';
      const b = el('button', { class: 'item ' + it.status.split(' ')[0], 'aria-pressed': String(selected === it.id) });
      b.appendChild(el('strong', { text: it.status + ' · ' + it.label }));
      if (it.edited) b.appendChild(el('span', { class: 'tag', text: it.origin === 'user' ? 'added by you' : 'edited by you' }));
      if (it.origin === 'reply') b.appendChild(el('span', { class: 'tag', text: 'from reply' }));
      b.appendChild(el('small', { text: it.note + quote }));
      b.addEventListener('click', () => { selected = selected === it.id ? null : it.id; $('conflicts').dataset.sel = ''; delete $('conflicts').dataset.sel; renderSource(); renderItems(); renderConflicts(); });
      ul.appendChild(el('li', { class: 'item-wrap' }, [b, itemForm(it)]));
    });
  }
  function renderChanges() {
    const ul = $('changes'); ul.textContent = '';
    state.log.slice().reverse().forEach(l => l.changes.forEach(c => {
      const li = el('li', { class: c.kind === 'conflict' ? 'conflict' : '' });
      li.appendChild(el('strong', { text: 'Reply ' + l.reply + ' · ' + ({ answered: 'Answered', decided: 'Decided', conflict: 'Conflict', new: 'New' })[c.kind] + ': ' + c.label }));
      li.appendChild(document.createElement('br'));
      li.appendChild(document.createTextNode((c.from || 'new') + ' → ' + c.to + (c.requestSpans[0] ? '. Request: "' + c.requestSpans[0].quote + '"' : '') + (c.replySpans[0] ? '. Reply: "' + c.replySpans[0].quote + '"' : '')));
      ul.appendChild(li);
    }));
    if (!ul.children.length) ul.appendChild(el('li', { class: 'hint', text: 'No replies merged yet.' }));
  }
  function renderOutputs(force) {
    if (!briefDirty || force) { $('brief').value = B.buildBrief(state); briefDirty = false; $('edited').hidden = true; }
    const ql = B.questionList(state, lang), why = $('why'); why.textContent = '';
    if (!ql.length) why.appendChild(el('li', { class: 'hint', text: lang === 'hi' ? 'कोई सवाल बाकी नहीं।' : 'No open questions.' }));
    ql.forEach(q => why.appendChild(el('li', { text: q.text + ' (' + (lang === 'hi' ? { High: 'उच्च', Medium: 'मध्यम', Low: 'कम' }[B.PRIORITY[q.priority]] : B.PRIORITY[q.priority]) + ' · ' + q.blocks + ') ' + q.why })));
    if (!qsDirty || force) { $('qs').value = B.questionText(state, lang); qsDirty = false; }
  }
  function render(skipSave) {
    $('out').hidden = false; $('undo').disabled = $('undo2').disabled = !history.length;
    renderConflicts(); renderSource(); renderItems(); renderChanges(); renderOutputs(false);
    if (!skipSave) save();
  }

  function run(text) {
    if (!text.trim()) { say('Paste a request first.', true); return; }
    const S = B.analyze(text);
    lang = S.lang; $('lang').value = lang; selected = null; delete $('conflicts').dataset.sel; briefDirty = false; qsDirty = false;
    commit(S);
    say(S.truncated ? 'Only the first 5000 characters were used.' : 'Review ready.', S.truncated);
  }
  $('go').addEventListener('click', () => run($('req').value));
  document.querySelectorAll('[data-sample]').forEach(b => b.addEventListener('click', () => { $('req').value = SAMPLES[+b.dataset.sample]; $('count').textContent = $('req').value.length; run($('req').value); }));
  $('req').addEventListener('input', () => { $('count').textContent = $('req').value.length; });
  $('merge').addEventListener('click', () => {
    if (!state) { say('Review a request first.', true); return; }
    const r = B.mergeReply(state, $('reply').value);
    if (!r.ok) { say(r.error === 'duplicate' ? 'This reply is already merged.' : 'Paste the client reply first.', true); return; }
    $('reply').value = ''; commit(r.state); say(r.changes.length ? r.changes.length + ' change(s) from the reply.' : 'Reply added. Nothing in it matched an open item.');
  });
  $('addBtn').addEventListener('click', () => {
    if (!state) { say('Review a request first.', true); return; }
    const r = B.addItem(state, { label: $('addLabel').value, status: $('addStatus').value, quote: $('addQuote').value });
    if (!r.ok) { say(({ 'label-required': 'Give the item a label.', 'quote-required': 'Add a quote from the messages for this status.', 'quote-not-found': 'That quote is not in the request or replies. Copy it exactly.' })[r.error] || 'Could not add.', true); return; }
    $('addLabel').value = ''; $('addQuote').value = ''; commit(r.state); say('Item added.');
  });
  $('brief').addEventListener('input', () => { briefDirty = true; $('edited').hidden = false; save(); });
  $('qs').addEventListener('input', () => { qsDirty = true; save(); });
  $('regenBrief').addEventListener('click', () => { if (state) { renderOutputs(true); save(); say('Brief regenerated from the review.'); } });
  $('regenQs').addEventListener('click', () => { if (state) { qsDirty = false; renderOutputs(true); save(); } });
  $('lang').addEventListener('change', () => { lang = $('lang').value; if (state) { qsDirty = false; renderOutputs(false); save(); } });
  $('persist').addEventListener('change', () => { if ($('persist').checked) save(); else { store.del(); say('Saved data cleared from this browser.'); } });
  function copy(id) {
    const t = $(id).value, done = () => say('Copied.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fb); else fb();
    function fb() { $(id).select(); try { document.execCommand('copy'); done(); } catch (e) { say('Copy failed. Select the text and copy it yourself.', true); } }
  }
  $('copyBrief').addEventListener('click', () => copy('brief'));
  $('copyQs').addEventListener('click', () => copy('qs'));
  $('download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([$('brief').value], { type: 'text/plain;charset=utf-8' }));
    const a = el('a', { href: url, download: 'project-brief.txt' }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('reset').addEventListener('click', () => {
    state = null; history = []; selected = null; briefDirty = qsDirty = false; filter = 'All'; store.del();
    $('req').value = ''; $('reply').value = ''; $('count').textContent = '0'; $('out').hidden = true; $('undo').disabled = $('undo2').disabled = true; say('Everything cleared, including saved data.');
  });
  load();
})();
