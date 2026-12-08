/* BriefReady rule engine. Pure functions, no network, no AI model. Runs in browser and Node. */
(function (root) {
  'use strict';
  const MAX = 5000;
  const DELIVERABLES = [
    ['website', 'Website', /\b(web\s?site|web\s?page|portfolio site)\b/i],
    ['landing', 'Landing page', /\blanding page\b/i],
    ['app', 'Mobile app', /\b(mobile app|android app|ios app)\b/i],
    ['store', 'Online store', /\b(online store|online shop|e-?commerce)\b/i],
    ['dashboard', 'Dashboard', /\bdashboard\b/i],
    ['logo', 'Logo design', /\blogo (design)?(?=\b)/i]
  ];
  const FEATURES = [
    ['contact', 'Contact form / page', /\b(contact (form|page|us|section)|inquiry form|enquiry form)\b/i],
    ['booking', 'Booking / appointments', /\b(book(ing|ings)?|appointments?|reservations?)\b/i],
    ['payments', 'Online payments', /\b(payments?|checkout|pay online|upi|razorpay|stripe)\b/i],
    ['login', 'User login / accounts', /\b(log\s?in|sign\s?up|sign\s?in|user accounts?)\b/i],
    ['blog', 'Blog', /\bblogs?( posts?| section)?\b/i],
    ['gallery', 'Photo gallery', /\b(gallery|portfolio section)\b/i],
    ['about', 'About page / section', /\babout( us)? (page|section)\b/i],
    ['home', 'Home page', /\bhome\s?page\b/i],
    ['search', 'Search', /\bsearch( bar| feature| option)?\b/i],
    ['admin', 'Admin panel', /\badmin (panel|dashboard|page)\b/i],
    ['chat', 'Chat support', /\b(live chat|chat\s?bot|whatsapp (button|chat))\b/i],
    ['newsletter', 'Newsletter signup', /\bnewsletter\b/i],
    ['map', 'Map / location', /\b(google maps?|location map)\b/i],
    ['mobile', 'Works on mobile', /\b(mobile[- ]friendly|responsive|(work|works|look|looks)( well)? on (mobiles?|phones?))\b/i],
    ['seo', 'Search engine optimisation', /\bSEO\b/i],
    ['language', 'Multiple languages', /\b(multi-?lingual|multiple languages|hindi and english|english and hindi)\b/i],
    ['schedule', 'Schedule display', /\b((class )?schedules?|time\s?table)\b/i],
    ['profiles', 'People profiles', /\b((trainer|team|staff|member|doctor|teacher) (profiles?|page|section))\b/i],
    ['catalog', 'Product / service list', /\b(product (list|catalog(ue)?|page)s?|menu page|services? (page|section|list))\b/i],
    ['testimonials', 'Testimonials', /\b(testimonials?|reviews section)\b/i]
  ];
  const VAGUE = [
    ['modern', 'Visual style is not defined. Ask for example sites.'],
    ['simple', 'Scope limit is not defined.'],
    ['clean', 'Visual preference is not measurable.'],
    ['beautiful', 'Visual preference is not measurable.'],
    ['attractive', 'Visual preference is not measurable.'],
    ['professional', 'Style expectation is not defined.'],
    ['user[- ]friendly', 'No usability target is given.'],
    ['fast', 'No speed target or date is given.'],
    ['quickly', 'No date or duration is given.'],
    ['quick', 'No date or duration is given.'],
    ['asap', 'Urgent, but no date is given.'],
    ['soon', 'No date is given.'],
    ['urgent(ly)?', 'Urgent, but no date is given.'],
    ['some', 'Quantity is not stated.'],
    ['few', 'Quantity is not stated.'],
    ['etc', 'The list is open-ended.'],
    ['and so on', 'The list is open-ended.'],
    ['basic', 'Scope limit is not defined.'],
    ['good', 'Quality expectation is not measurable.']
  ];
  const TENTATIVE = /\b(maybe|perhaps|if possible|might|may be|possibly|not sure|thinking (of|about)|could (also )?(add|have)|nice to have|later|optional(ly)?)\b/i;
  const NEGATOR = /\b(no(?![- ]?(code|rush|problem|doubt))|not|don['’]?t(?! forget| miss)|do not(?! forget| miss)|without|exclude|excluding|skip|never)\b/gi;
  const NEG_AFTER = /^[^,]{0,20}?\b(is |are )?(not (needed|required|necessary|wanted)|excluded)\b/i;
  const MONTH = '(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)';
  const FIXED_DATE = new RegExp('\\b(\\d{1,2}(st|nd|rd|th)?\\s+' + MONTH + '(\\s+\\d{4})?|' + MONTH + '\\s+\\d{1,2}(st|nd|rd|th)?(,?\\s+\\d{4})?|\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4})\\b', 'gi');
  const REL_DATE = /\b((next|this) (week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(in|within) (\d+|a|one|two|three|four) (days?|weeks?|months?)|by (monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|diwali|new year)|end of (the )?(week|month|year)|tomorrow)\b/gi;
  const BUDGET = /((₹|\$|\brs\.?|\binr\b)\s?\d[\d,]*(\.\d+)?\s?(k\b|lakhs?\b)?|\b\d[\d,]*\s?(rupees|dollars|inr\b)|\bbudget (is |of )?(around |about )?\d[\d,]*\s?(k\b|lakhs?\b)?)/gi;
  const PAGES = /\b(\d{1,3}|one|single|two|three|four|five|six|seven|eight|nine|ten)[- ]pages?\b/gi;
  const NUM = { one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const TECH = /\b(wordpress|shopify|wix|webflow|react|next\.js|flutter|php|django)\b/gi;
  const OWNER = /\b(we|i|you|our team|the client)(['’]ll| will| can| shall| must| should|['’]?re going to| are going to)\s+(not )?(provide|send|share|give|write|supply|create|handle|manage|upload|host|buy|design)\b[^.!?;\n]*/gi;
  const CONTENT = /\b(content|copy|text|photos?|images?|pictures?|logo|brand(ing)? (assets|colou?rs))\b/i;
  const ACCEPT = /\b(definition of done|acceptance|considered (done|complete)|sign[- ]?off|approved when|done when)\b/i;
  const AUDIENCE = /\b(target (audience|users|customers)|our (customers|users|audience|students|patients) are|aimed at|goal is|so that)\b/i;

  /* Clauses keep their character offsets so every quote can be traced back. */
  function clauses(text) {
    const out = [];
    const re = /(?:[^.!?;\n]|\.(?=\w))+/g;
    let m;
    while ((m = re.exec(text))) {
      let from = 0;
      const parts = m[0].split(/(\bbut\b|\bhowever\b)/i);
      for (const p of parts) {
        const lead = p.length - p.trimStart().length;
        const t = p.trim();
        if (t && !/^(but|however)$/i.test(t)) out.push({ text: t, start: m.index + from + lead, end: m.index + from + lead + t.length });
        from += p.length;
      }
    }
    return out;
  }

  // Tentative wording counts only if it sits just before the match (same comma part) or directly after it.
  function tentAt(text, at, len) {
    const from = Math.max(text.lastIndexOf(',', Math.max(at - 1, 0)) + 1, at - 30);
    if (TENTATIVE.test(text.slice(from, at))) return true;
    const rest = text.slice(at + (len || 0)).replace(/^\s*,/, '').split(',')[0];
    return /^\s*(\w+\s)?(if possible|if time|if budget|optional|would be nice|nice to have|later)/i.test(rest);
  }

  function isNegated(clause, at, len) {
    const before = clause.slice(0, at);
    let last = null, m;
    NEGATOR.lastIndex = 0;
    while ((m = NEGATOR.exec(before))) last = m;
    if (last) {
      const gap = before.slice(last.index + last[0].length);
      // A new request verb or "only" between the negator and the feature ends the negation.
      const restarted = /\b(we|i) (need|want)\b|\bonly\b|\bjust\b|,\s*(please )?(add|include|with|also|we)\b/i.test(gap);
      if (!restarted && gap.length < 60) return true;
    }
    return NEG_AFTER.test(clause.slice(at + len));
  }

  function all(re, s) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    return [...s.matchAll(g)];
  }

  function analyze(input) {
    const source = String(input || '').slice(0, MAX);
    const cl = clauses(source);
    const items = [], conflicts = [];
    const span = (start, len) => ({ start, end: start + len, quote: source.slice(start, start + len) });
    const add = (o) => { o.id = 'i' + (items.length + 1); o.spans = o.spans || []; items.push(o); return o; };
    const found = {};

    function scan(list, category) {
      for (const [key, label, re] of list) {
        const hits = [];
        for (const c of cl) for (const m of all(re, c.text)) {
          hits.push({ c, neg: isNegated(c.text, m.index, m[0].length), tent: tentAt(c.text, m.index, m[0].length) });
        }
        if (!hits.length) continue;
        const spans = [...new Map(hits.map(h => [h.c.start, span(h.c.start, h.c.text.length)])).values()];
        const yes = hits.some(h => !h.neg), no = hits.some(h => h.neg);
        let status = 'Confirmed', name = label, note = 'Stated in the request.', excluded = false;
        if (yes && no) {
          status = 'Unclear'; note = 'The request both asks for this and rules it out.';
          conflicts.push({ key, text: label + ': both requested and ruled out.', spans });
        } else if (no) { excluded = true; name = 'Excluded: ' + label; note = 'The request says this is not wanted.'; }
        else if (hits.every(h => h.tent)) { status = 'Unclear'; note = 'Mentioned tentatively. Not agreed scope.'; }
        found[key] = add({ key, category, label: name, status, note, excluded, spans });
      }
    }
    scan(DELIVERABLES, 'Deliverable');
    scan(FEATURES, 'Feature');

    function values(re, norm) {
      const out = [];
      for (const c of cl) for (const m of all(re, c.text)) {
        out.push({ value: norm(m), sp: span(c.start + m.index, m[0].length), tent: tentAt(c.text, m.index, m[0].length), neg: isNegated(c.text, m.index, m[0].length) });
      }
      return out;
    }
    function single(key, category, label, hits, conflictText) {
      if (!hits.length) return null;
      const distinct = [...new Set(hits.map(h => h.value))];
      const spans = hits.map(h => h.sp);
      let status = 'Confirmed', note = 'Stated in the request.';
      if (distinct.length > 1) {
        status = 'Unclear'; note = 'Different values are given.';
        conflicts.push({ key, text: conflictText + ' ' + distinct.join(' vs '), spans });
      } else if (hits.some(h => h.tent || h.neg)) { status = 'Unclear'; note = 'Stated tentatively or negatively. Check the meaning.'; }
      return add({ key, category, label: label + ': ' + hits.map(h => h.sp.quote).filter((v, i, a) => a.indexOf(v) === i).join(' / '), status, note, spans });
    }

    const pageHits = values(PAGES, m => NUM[m[1].toLowerCase()] || Number(m[1]));
    const pages = single('pages', 'Constraint', 'Page count', pageHits, 'Page count:');
    // "One page only" cannot also have separately named pages.
    if (pages && pageHits.some(h => h.value === 1)) {
      const extra = [];
      for (const c of cl) for (const m of all(/\b(separate [a-z]+ page|(about|contact|blog|gallery|services) page)\b/i, c.text)) {
        if (!isNegated(c.text, m.index, m[0].length)) extra.push(span(c.start + m.index, m[0].length));
      }
      if (extra.length) {
        pages.status = 'Unclear'; pages.note = 'Conflicts with a separately named page.';
        conflicts.push({ key: 'pages', text: 'One page is requested, but a separate page is also mentioned.', spans: pages.spans.concat(extra) });
        for (const it of items) if (['about', 'contact', 'blog', 'gallery', 'catalog'].includes(it.key) && !it.excluded && it.spans.some(s => extra.some(e => e.start >= s.start && e.end <= s.end))) {
          it.status = 'Unclear'; it.note = 'Conflicts with the one-page requirement.';
        }
      }
    }

    const range = /\b\d+\s*(-|to|or)\s*\d+\s*pages?\b/i.exec(source);
    if (pages && range) { pages.status = 'Unclear'; pages.label = 'Page count: ' + range[0]; pages.note = 'A range is given, not a number.'; pages.spans = [span(range.index, range[0].length)]; }

    const fixed = values(FIXED_DATE, m => m[0].toLowerCase().replace(/(\d)(st|nd|rd|th)/, '$1'));
    const date = single('date', 'Date', 'Date', fixed, 'Dates:');
    const rel = values(REL_DATE, m => m[0].toLowerCase());
    if (rel.length) add({ key: 'reldate', category: 'Date', label: 'Relative timing: ' + rel.map(h => h.sp.quote).join(' / '), status: 'Unclear', note: 'Needs a calendar date.', spans: rel.map(h => h.sp) });
    const budget = single('budget', 'Constraint', 'Budget', values(BUDGET, m => m[0].replace(/budget|is|of|around|about|rs\.?|inr|rupees|₹|[\s,]/gi, '').toLowerCase()), 'Budgets:');

    for (const h of values(TECH, m => m[0])) {
      if (items.some(i => i.key === 'tech-' + h.value.toLowerCase())) continue;
      add({ key: 'tech-' + h.value.toLowerCase(), category: 'Constraint', label: (h.neg ? 'Excluded technology: ' : 'Technology: ') + h.value, excluded: h.neg, status: h.tent ? 'Unclear' : 'Confirmed', note: h.tent ? 'Mentioned tentatively.' : 'Stated in the request.', spans: [h.sp] });
    }

    let contentOwner = false;
    for (const c of cl) for (const m of all(OWNER, c.text)) {
      const tent = tentAt(c.text, m.index, m[0].length);
      if (CONTENT.test(m[0]) && !tent && !m[3]) contentOwner = true;
      add({ key: 'owner', category: 'Responsibility', label: 'Responsibility: ' + m[0], status: tent ? 'Unclear' : 'Confirmed', note: tent ? 'Stated tentatively.' : 'Stated in the request. Check who "we" or "you" refers to.', spans: [span(c.start + m.index, m[0].length)] });
    }

    for (const [word, note] of VAGUE) {
      const hits = all(new RegExp('\\b(' + word + ')\\b', 'i'), source);
      if (hits.length) add({ key: 'vague', category: 'Vague wording', label: 'Vague term: "' + hits[0][0] + '"', term: hits[0][0], status: 'Unclear', note, spans: hits.map(m => span(m.index, m[0].length)) });
    }

    const has = k => Boolean(found[k]);
    const isSite = has('website') || has('store') || has('app') || has('landing') || !DELIVERABLES.some(d => has(d[0]));
    const missing = (key, label, note) => add({ key: 'missing-' + key, category: 'Missing decision', label, status: 'Missing', note });
    if (!DELIVERABLES.some(d => has(d[0]))) missing('deliverable', 'What is to be delivered', 'No recognised deliverable is named.');
    if (isSite && !pages && !has('landing')) missing('pages', 'Number of pages or screens', 'Not stated.');
    if (isSite && !FEATURES.some(f => has(f[0]) && !found[f[0]].excluded && f[0] !== 'mobile')) missing('features', 'Features the product must have', 'No specific feature is recognised.');
    if (!contentOwner) missing('content', 'Who provides text, images and brand assets', 'Not stated.');
    if (!date) missing('deadline', 'Calendar deadline', 'No fixed date is stated.');
    if (!budget) missing('budget', 'Budget', 'No amount is stated.');
    if (!ACCEPT.test(source)) missing('done', 'Definition of done', 'No acceptance condition is stated.');
    if (!AUDIENCE.test(source)) missing('audience', 'Goal and target audience', 'Not stated.');

    // Evidence gate: no item stays Confirmed unless every quote matches the source at its offsets.
    for (const it of items) {
      const ok = it.spans.length > 0 && it.spans.every(s => s.quote && source.slice(s.start, s.end) === s.quote);
      if (it.status === 'Confirmed' && !ok) it.status = 'Unclear';
    }
    return { source, items, conflicts, questions: questions(items, conflicts), truncated: String(input || '').length > MAX };
  }

  const MISSING_Q = {
    deliverable: ['What exactly should be delivered?', 'Scope', 1, 'Nothing can be planned without it.'],
    pages: ['How many pages or screens are needed, and what are they?', 'Scope', 1, 'It decides how much work there is.'],
    features: ['What must visitors or users be able to do?', 'Scope', 1, 'Features drive design and build effort.'],
    done: ['What has to be true for you to accept the work as complete?', 'Acceptance', 1, 'Without it, sign-off can be disputed.'],
    deadline: ['What is the exact date you need this by?', 'Schedule', 1, 'A schedule cannot be set without a date.'],
    content: ['Who will provide the text, images, logo and brand colours, and by when?', 'Content', 2, 'Late or missing content stalls the build.'],
    budget: ['What budget range should this fit?', 'Budget', 2, 'It limits what can be included.'],
    audience: ['Who is this for, and what should it achieve for you?', 'Scope', 3, 'It guides design and wording choices.']
  };

  function questions(items, conflicts) {
    const q = [];
    const push = (text, blocks, priority, why) => q.push({ text, blocks, priority, why });
    for (const c of conflicts) push('Your message has a conflict (' + c.text.replace(/\.$/, '') + '). Which is correct?', c.key === 'date' || c.key === 'budget' ? (c.key === 'date' ? 'Schedule' : 'Budget') : 'Scope', 1, 'Building on conflicting statements risks rework.');
    const clash = new Set(conflicts.map(c => c.key));
    for (const it of items) {
      if (it.status === 'Missing') { const m = MISSING_Q[it.key.slice(8)]; if (!(it.key === 'missing-deadline' && clash.has('date'))) push(...m); }
      else if (it.status === 'Unclear' && !clash.has(it.key) && it.note !== 'Conflicts with the one-page requirement.') {
        const quote = it.spans[0] ? it.spans[0].quote : '';
        if (it.key === 'vague') {
          const t = it.term.toLowerCase();
          const time = /quick|asap|soon|urgent/.test(t), qty = /some|few|etc|so on/.test(t);
          push('What do you mean by "' + it.term + '"? ' + (time ? 'Please give a date.' : qty ? 'Please list exactly what is included.' : 'Please share an example or a measurable target.'), time ? 'Schedule' : qty ? 'Scope' : 'Acceptance', 2, it.note);
        } else if (it.key === 'reldate') push('You mentioned "' + quote + '". Which calendar date is that?', 'Schedule', 1, 'Relative timing can be read differently.');
        else push('You wrote "' + quote + '". Should this be part of the first version?', 'Scope', 2, 'Tentative wording is not agreed scope.');
      }
    }
    const unique = [...new Map(q.map(x => [x.text, x])).values()];
    return unique.sort((a, b) => a.priority - b.priority);
  }

  const PRIORITY = { 1: 'High', 2: 'Medium', 3: 'Low' };

  function buildBrief(r) {
    const by = s => r.items.filter(i => i.status === s);
    const lines = a => a.length ? a.join('\n') : '- To be confirmed';
    const cat = c => by('Confirmed').filter(i => i.category === c).map(i => '- ' + i.label + ' (client wrote: "' + i.spans[0].quote + '")');
    const checklist = by('Confirmed').filter(i => !i.excluded && (i.category === 'Deliverable' || i.category === 'Feature')).map(i => '[ ] ' + i.label);
    return ['PROJECT BRIEF (DRAFT)', '',
      'Original request:', '"' + r.source.trim() + '"', '',
      'Deliverables:', lines(cat('Deliverable')), '',
      'Features:', lines(cat('Feature')), '',
      'Constraints:', lines(cat('Constraint')), '',
      'Dates:', lines(cat('Date')), '',
      'Responsibilities:', lines(cat('Responsibility')), '',
      'Deliverables checklist (confirmed only):', lines(checklist), '',
      'Unclear (not agreed):', by('Unclear').length ? by('Unclear').map(i => '- ' + i.label + ': To be confirmed').join('\n') : '- None detected', '',
      'Missing decisions:', by('Missing').length ? by('Missing').map(i => '- ' + i.label + ': To be confirmed').join('\n') : '- None detected'
    ].join('\n');
  }

  const questionText = r => r.questions.map((q, i) => (i + 1) + '. ' + q.text).join('\n');

  const api = { analyze, buildBrief, questionText, PRIORITY, MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BriefReady = api;
})(this);
