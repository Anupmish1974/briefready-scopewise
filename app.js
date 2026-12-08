(function () {
  'use strict';
  const B = window.BriefReady;
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const SAMPLES = [
    'Hi, we need a modern website for our fitness studio quickly. It should look clean and work well on mobile. We want class schedules, trainer profiles and booking for trial sessions. Maybe a blog if possible. Do not add online payments. Launch next month.',
    'We need a one page website only. Please also make a separate About page. Add online payments, but no payments in the first version. Launch on 10 January. The final deadline is 25 January.',
    'Build a 4 page website with a contact form and a photo gallery. No login needed. We will provide all text and photos. Budget is ₹25,000. Launch by 15 February 2027.'
  ];
  let result = null, filter = 'All';

  function highlight(spans) {
    const box = $('source'), src = result.source;
    box.textContent = '';
    let at = 0;
    for (const s of [...spans].sort((a, b) => a.start - b.start)) {
      if (s.end <= at) continue;
      const start = Math.max(s.start, at);
      box.append(src.slice(at, start), el('mark', src.slice(start, s.end)));
      at = s.end;
    }
    box.append(src.slice(at));
    const m = box.querySelector('mark');
    if (m) m.scrollIntoView({ block: 'nearest' });
  }

  function select(button, spans) {
    document.querySelectorAll('.item,.conflict').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    highlight(spans);
  }

  function renderItems() {
    const list = $('items'); list.textContent = '';
    for (const it of result.items.filter(i => filter === 'All' || i.status === filter)) {
      const b = el('button', '', 'item ' + it.status);
      b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.append(el('strong', it.status + ' · ' + it.label), el('small', it.category + '. ' + it.note));
      for (const q of [...new Set(it.spans.map(s => s.quote))]) b.append(el('small', 'Quote: “' + q + '”'));
      b.onclick = () => select(b, it.spans);
      const li = el('li'); li.append(b); list.append(li);
    }
    const f = $('filters'); f.textContent = '';
    for (const name of ['All', 'Confirmed', 'Unclear', 'Missing']) {
      const n = name === 'All' ? result.items.length : result.items.filter(i => i.status === name).length;
      const b = el('button', name + ' (' + n + ')'); b.type = 'button';
      b.setAttribute('aria-pressed', String(filter === name));
      b.onclick = () => { filter = name; highlight([]); renderItems(); };
      f.append(b);
    }
  }

  function run() {
    const text = $('req').value;
    if (!text.trim()) { $('msg').textContent = 'Paste a request first.'; $('out').hidden = true; return; }
    if (result && !$('edited').hidden && !confirm('Replace your edited brief and questions?')) return;
    $('msg').textContent = '';
    result = B.analyze(text); filter = 'All';
    $('out').hidden = false; $('edited').hidden = true;
    highlight([]); renderItems();
    const c = $('conflicts'); c.textContent = '';
    for (const x of result.conflicts) {
      const b = el('button', 'Conflict: ' + x.text, 'conflict'); b.type = 'button';
      b.setAttribute('aria-pressed', 'false'); b.onclick = () => select(b, x.spans); c.append(b);
    }
    $('brief').value = B.buildBrief(result);
    $('qs').value = result.questions.length ? B.questionText(result) : 'No open question was detected. Please still confirm this brief is correct.';
    const why = $('why'); why.textContent = '';
    for (const q of result.questions) {
      const li = el('li', q.text);
      li.append(el('small', B.PRIORITY[q.priority] + ' priority · Blocks: ' + q.blocks + ' · Why: ' + q.why));
      why.append(li);
    }
    $('out').scrollIntoView();
  }

  function clearOutput() { result = null; $('out').hidden = true; $('edited').hidden = true; }

  async function copy(id, button) {
    const box = $(id);
    let text = box.value;
    if (id === 'brief' && !$('edited').hidden) text += '\n\nNote: this draft was edited by the preparer and is not yet client-confirmed.';
    const label = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
    catch (e) { box.select(); button.textContent = 'Press Ctrl+C or long-press to copy'; }
    setTimeout(() => { button.textContent = label; }, 2000);
  }

  $('go').onclick = run;
  $('reset').onclick = () => { $('req').value = ''; $('count').textContent = '0'; $('msg').textContent = ''; clearOutput(); };
  $('req').oninput = () => {
    $('count').textContent = $('req').value.length;
    if (result) $('msg').textContent = $('req').value === result.source ? '' : 'The request changed. Select "Review request" to update the results below.';
  };
  document.querySelectorAll('[data-sample]').forEach(b => { b.onclick = () => { $('req').value = SAMPLES[b.dataset.sample]; $('count').textContent = $('req').value.length; run(); }; });
  $('brief').oninput = $('qs').oninput = () => { $('edited').hidden = false; };
  $('copyBrief').onclick = e => copy('brief', e.target);
  $('copyQs').onclick = e => copy('qs', e.target);
  $('download').onclick = () => {
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([$('brief').value + ($('edited').hidden ? '' : '\n\nNote: edited by the preparer, not yet client-confirmed.')], { type: 'text/plain' }));
    a.download = 'BriefReady-brief.txt'; a.click(); URL.revokeObjectURL(a.href);
  };
})();
