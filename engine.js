/* BriefReady rule engine v3. Pure functions, no network, no AI model. Runs in the browser and in Node.
   Handles English, Hinglish (Roman Hindi) and Hindi (Devanagari). Every quote is checked against the source text. */
(function (root) {
  'use strict';
  const MAX = 5000;
  const NB0 = '(?<![\\p{L}\\p{M}\\p{N}_])', NB1 = '(?![\\p{L}\\p{M}\\p{N}_])';
  const W = (src, g) => new RegExp(NB0 + '(?:' + src + ')' + NB1, 'iu' + (g ? 'g' : ''));
  const NUKTA = { 'क़': 'क', 'ख़': 'ख', 'ग़': 'ग', 'ज़': 'ज', 'ड़': 'ड', 'ढ़': 'ढ', 'फ़': 'फ', 'य़': 'य' };
  // Same length as the input, so character positions stay valid for quotes.
  const norm = s => s.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966)).replace(/[क़-य़]/g, c => NUKTA[c]);

  const DELIVERABLES = [
    ['website', 'Website', W(String.raw`web\s?sites?|web\s?pages?|portfolio site|वेब\s?साइट|वेबसाइट|(?:a|an|ek|nayi|naya|new|एक|नई|नया)\s+(?:site|साइट)|साइट`, 1)],
    ['landing', 'Landing page', W(String.raw`landing page|लैंडिंग\s?पेज`, 1)],
    ['app', 'Mobile app', W(String.raw`mobile app|android app|ios app|(?:a|an|ek)\s+app|मोबाइल\s?(?:ऐप|एप)|ऐप|एप`, 1)],
    ['store', 'Online store', W(String.raw`online store|online shop|e-?commerce|dukaan|ऑनलाइन\s?(?:स्टोर|शॉप|दुकान)|ई-?कॉमर्स|दुकान`, 1)],
    ['dashboard', 'Dashboard', W(String.raw`dashboard|डैशबोर्ड`, 1)],
    ['logo', 'Logo design', W(String.raw`logo design|design (?:a |the |our )?logo|logo (?:banana|banao|banwana)|लोगो\s?(?:डिज़ाइन|डिजाइन|बनाना|बनवाना)`, 1)]
  ];
  const FEATURES = [
    ['contact', 'Contact form / page', W(String.raw`contact (?:form|page|us|section)|inquiry form|enquiry form|संपर्क\s?(?:फॉर्म|पेज)|कॉन्टैक्ट\s?(?:फॉर्म|पेज)`, 1)],
    ['booking', 'Booking / appointments', W(String.raw`book(?:ing|ings)?|appointments?|reservations?|बुकिंग|अपॉइंटमेंट`, 1)],
    ['payments', 'Online payments', W(String.raw`payments?|checkout|pay online|upi|razorpay|stripe|paytm|पेमेंट|यूपीआई`, 1)],
    ['cod', 'Cash on delivery', W(String.raw`cod|cash on delivery|कैश\s?ऑन\s?डिलीवरी`, 1)],
    ['cart', 'Shopping cart', W(String.raw`cart|shopping cart|कार्ट`, 1)],
    ['login', 'User login / accounts', W(String.raw`log\s?in|sign\s?up|sign\s?in|user accounts?|लॉगिन|साइन\s?अप`, 1)],
    ['blog', 'Blog', W(String.raw`blogs?(?: posts?| section)?|ब्लॉग`, 1)],
    ['gallery', 'Photo gallery', W(String.raw`gallery|portfolio section|गैलरी`, 1)],
    ['about', 'About page / section', W(String.raw`about(?: us)? (?:page|section)|about us|हमारे बारे में|अबाउट\s?(?:अस|पेज)`, 1)],
    ['home', 'Home page', W(String.raw`home\s?page|होम\s?पेज`, 1)],
    ['search', 'Search', W(String.raw`search(?: bar| feature| option)?|सर्च`, 1)],
    ['admin', 'Admin panel', W(String.raw`admin (?:panel|dashboard|page)|एडमिन\s?पैनल`, 1)],
    ['chat', 'Chat / WhatsApp', W(String.raw`live chat|chat\s?bot|whatsapp(?: button| chat)?|व्हाट्सएप|व्हाट्सऐप|व्हाट्सअप`, 1)],
    ['newsletter', 'Newsletter signup', W(String.raw`newsletter|न्यूज़लेटर|न्यूजलेटर`, 1)],
    ['map', 'Map / location', W(String.raw`google maps?|location map|गूगल\s?मैप`, 1)],
    ['mobile', 'Works on mobile', W(String.raw`mobile[- ]friendly|responsive|(?:work|works|look|looks)(?: well)? on (?:mobiles?|phones?)|mobile (?:pe|par|me|mein)|मोबाइल (?:पर|में|पे)|फोन (?:पर|में)`, 1)],
    ['seo', 'Search engine optimisation', W(String.raw`SEO|एसईओ`, 1)],
    ['language', 'Multiple languages', W(String.raw`multi-?lingual|multiple languages|hindi and english|english and hindi|hindi aur english|हिंदी और (?:अंग्रेज़ी|अंग्रेजी|इंग्लिश)`, 1)],
    ['schedule', 'Schedule display', W(String.raw`(?:class )?schedules?|time\s?table|टाइम\s?टेबल|शेड्यूल`, 1)],
    ['profiles', 'People profiles', W(String.raw`(?:trainer|team|staff|member|doctor|teacher) (?:profiles?|page|section)|ट्रेनर\s?प्रोफ़?ाइल`, 1)],
    ['catalog', 'Product / service list', W(String.raw`products? (?:list|catalog(?:ue)?|page)s?|menu page|services? (?:page|section|list)|प्रोडक्ट\s?(?:लिस्ट|पेज)`, 1)],
    ['testimonials', 'Testimonials', W(String.raw`testimonials?|reviews section|रिव्यू`, 1)]
  ];
  // [pattern, class, note]
  const VAGUE = [
    [String.raw`modern|मॉडर्न|आधुनिक`, 'design', 'Visual style is not defined. Ask for example sites.'],
    [String.raw`simple|सिंपल|सिम्पल|aasan|आसान|sadharan|साधारण`, 'scope', 'Scope limit is not defined.'],
    [String.raw`clean|saaf[- ]suthra|साफ़?[- ]सुथरा`, 'design', 'Visual preference is not measurable.'],
    [String.raw`beautiful|nice|sundar|सुंदर|खूबसूरत|khoobsurat`, 'design', 'Visual preference is not measurable.'],
    [String.raw`attractive|आकर्षक`, 'design', 'Visual preference is not measurable.'],
    [String.raw`professional|प्रोफेशनल`, 'design', 'Style expectation is not defined.'],
    [String.raw`user[- ]friendly|यूज़र फ्रेंडली`, 'design', 'No usability target is given.'],
    [String.raw`good|achha|accha|achchha|acha|अच्छा|अच्छी|अच्छे|badhiya|बढ़िया|mast|मस्त`, 'design', 'Quality expectation is not measurable.'],
    [String.raw`fast|tez|तेज़|तेज`, 'timing', 'No speed target or date is given.'],
    [String.raw`quickly|quick|jaldi|jaldi se|jald|जल्दी|जल्द|fatafat|फटाफट|turant|तुरंत`, 'timing', 'No date or duration is given.'],
    [String.raw`asap|urgent(?:ly)?`, 'timing', 'Urgent, but no date is given.'],
    [String.raw`soon`, 'timing', 'No date is given.'],
    [String.raw`some|few|kuch|कुछ|thoda|thodi|थोड़ा|थोड़ी|थोड़े`, 'scope', 'Quantity is not stated.'],
    [String.raw`etc|and so on|waghera|vagairah|वगैरह|वगैरा`, 'scope', 'The list is open-ended.'],
    [String.raw`basic|minimal|बेसिक|मिनिमल`, 'scope', 'Scope limit is not defined.'],
    [String.raw`cheap|affordable|low[- ]budget|sasta|sasti|सस्ता|सस्ती|kam budget|कम बजट|budget kam|बजट कम|reasonable`, 'budget', 'No amount is given.']
  ].map(([src, cls, note]) => ({ re: W(src, 1), cls, note }));

  const TENT = W(String.raw`maybe|perhaps|if possible|might|may be|possibly|not sure|thinking (?:of|about)|could (?:also )?(?:add|have)|nice to have|later|optionally|optional|shayad|ho sake to|ho sakta hai|agar ho sake|baad me|baad mein|dekhenge|soch rahe|soch raha|ya phir|budget ho to|शायद|हो सके तो|अगर हो सके|बाद में|बाद मे|देखेंगे|सोच रहे|सोच रहा|वैकल्पिक|या फिर`, 1);
  const TENT_AFTER = /^\s*(?:\S+\s){0,2}?(?:if possible|if time|if budget|optional|would be nice|nice to have|later|ho sake to|ho sakta|baad me|baad mein|agar ho sake|बाद में|हो सके तो|अगर हो सके)/iu;
  const DEFER_AFTER = /^\s*(?:\S+\s){0,3}?(?:abhi nahi|abhi nahin|abhi nhi|अभी नहीं|अभी नही|not now|not yet|for now)/iu;
  const NEGB = W(String.raw`no(?![- ]?(?:code|rush|problem|doubt))|not(?! only)|don['’]?t(?! forget| miss)|do not(?! forget| miss)|without|exclude|excluding|skip|never|remove|delete|drop|bina|बिना`, 1);
  const NEGA = W(String.raw`nahi|nahin|nhi|नहीं|नही|mat|मत|not needed|not required|not necessary|no need|hata do|hata dena|hatao|hata dein|हटा दो|हटा दें|हटाओ|हटाना|skip karo|chhod do|छोड़ दो|excluded`, 1);
  const NEG_STOP = W(String.raw`chahiye|चाहिए|चाहिये|banao|बनाओ|banana|बनाना|add|dalo|डालो|aur|और|and|hona`);
  const RESTART = /\b(?:we|i) (?:need|want)\b|\bonly\b|\bjust\b|,\s*(?:please )?(?:add|include|with|also|we)\b/i;
  const MON = [
    ['jan(?:uary)?|janwari|जनवरी'], ['feb(?:ruary)?|farwari|फरवरी'], ['mar(?:ch)?|maarch|मार्च'], ['apr(?:il)?|अप्रैल'], ['may|मई'], ['june?|joon|जून'],
    ['july?|julai|जुलाई'], ['aug(?:ust)?|agast|अगस्त'], ['sep(?:t(?:ember)?)?|sitambar|सितंबर|सितम्बर'], ['oct(?:ober)?|aktoobar|अक्टूबर|अक्तूबर'], ['nov(?:ember)?|navambar|नवंबर|नवम्बर'], ['dec(?:ember)?|disambar|दिसंबर|दिसम्बर']
  ].map(a => a[0]);
  const MONTH = '(?:' + MON.join('|') + ')';
  const FIXED_DATE = W(String.raw`\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?${MONTH}(?:\s+\d{4})?|${MONTH}\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}`, 1);
  const PART_DATE = W(String.raw`\d{1,2}\s*(?:tareekh|tarikh|date|तारीख|तारीख़)`, 1);
  const NUMW = String.raw`\d+|ek|do|teen|char|chaar|paanch|panch|एक|दो|तीन|चार|पाँच|पांच|a|one|two|three|four`;
  const REL_DATE = W(String.raw`(?:next|this) (?:week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:in|within) (?:${NUMW}) (?:days?|weeks?|months?)|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|diwali|new year)|end of (?:the )?(?:week|month|year)|tomorrow|agle (?:mahine|hafte|saal|week)|is (?:mahine|hafte|saal)|kal|parso|aaj(?: hi)?|(?:mahine|hafte) ke (?:end|ant|aakhir) tak|diwali tak|अगले (?:महीने|हफ्ते|हफ़्ते|साल)|इस (?:महीने|हफ्ते|साल)|कल|परसों|आज|महीने के अंत तक|दिवाली तक|(?:${NUMW})\s*(?:din|hafte|mahine|mahina|दिन|हफ्ते|महीने|महीना)\s*(?:me|mein|mai|में|मे|ke andar|के अंदर)`, 1);
  const NUM = String.raw`\d(?:[\d,]*\d)?(?:\.\d+)?`, MULT = String.raw`(?:k|lakhs?|lacs?|thousand|hazaar|hajar|हज़ार|हजार|लाख|crore|करोड़|करोड)`;
  const BUDGETS = [
    W(String.raw`(?:₹|rs\.?|inr|\$|usd)\s?${NUM}(?:\s?${MULT})?`, 1),
    W(String.raw`${NUM}(?:\s?${MULT})?\s?(?:₹|rupees|rupaye|rupay|rs\.?|inr|dollars|usd|रुपये|रुपए|रूपये|रुपया)`, 1),
    W(String.raw`(?:budget|बजट)\s*(?:is|of|hai|है|:|-)?\s*(?:around |about |lagbhag |करीब )?${NUM}(?:\s?${MULT})?`, 1)
  ];
  const PAGES = W(String.raw`(\d{1,3}|one|single|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|एक|दो|तीन|चार|पाँच|पांच|छह|छः|सात|आठ|नौ|दस)[- ]?(?:pages?|pej|panne|पेज|पेजेस|पन्ने)`, 1);
  const PAGE_RANGE = W(String.raw`\d+\s*(?:-|to|or|se|ya|से|या)\s*\d+\s*(?:pages?|पेज|पन्ने)`);
  const PAGE_NUM = { one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10 };
  const SEPARATE_PAGE = W(String.raw`separate [a-z]+ page|(?:about|contact|blog|gallery|services) page|alag\s+(?:se\s+)?[a-z]+\s+page|अलग\s+(?:से\s+)?\S+\s+पेज`, 1);
  const TECH = W(String.raw`wordpress|shopify|wix|webflow|react|next\.js|flutter|php|django`, 1);
  const OWNER = new RegExp(NB0 + '(?:(?:we|i|you|our team|the client)(?:[\'’]ll| will| can| shall| must| should|[\'’]?re going to| are going to)\\s+(?:not )?(?:provide|send|share|give|write|supply|create|handle|manage|upload|host|buy|design)|(?:hum|ham|main|mai|aap|client|हम|मैं|आप)\\s[^.!?;\\n।]{0,50}?(?:denge|dunga|dengi|degi|bhejenge|bhejunga|karenge|banayenge|dega|देंगे|दूँगा|दूंगा|भेजेंगे|करेंगे|बनाएंगे|देना))\\b[^.!?;\\n।]*', 'giu');
  const CONTENT = W(String.raw`content|copy|text|photos?|images?|pictures?|logo|brand(?:ing)? (?:assets|colou?rs)|matter|फोटो|कंटेंट|कॉन्टेंट|लोगो|इमेज|तस्वीर|टेक्स्ट|सामग्री`);
  const ACCEPT = W(String.raw`definition of done|acceptance|considered (?:done|complete)|sign[- ]?off|approved when|done when`);
  const AUDIENCE = W(String.raw`target (?:audience|users|customers)|our (?:customers|users|audience|students|patients) are|aimed at|goal is|so that|taaki|ताकि|hamare (?:customers|grahak|users)|हमारे (?:ग्राहक|कस्टमर|यूज़र)`);
  const REF = /https?:\/\/\S+|\b[\w-]+\.(?:com|in|io|co|org|net)\b|similar to|reference|refer to|jaisa|jaisi|जैसा|जैसी/iu;
  const HINGLISH = /\b(?:hai|hain|chahiye|nahi|nahin|hum|ham|aap|karna|banana|banao|jaldi|mahine|mujhe|humein|hume|kripya|denge|dena|lagana|rakhna|dalna|tareekh|wala|wali)\b/giu;

  const lastComma = (t, i) => t.lastIndexOf(',', Math.max(i, 0));
  function all(re, s) { return [...s.matchAll(re)]; }

  /* Clauses keep character offsets, so every quote can be traced back to the source. */
  function clauses(text) {
    const out = [];
    const sentence = /(?:[^.!?;\n।]|\.(?=[\p{L}\p{N}]))+/gu;
    const cut = new RegExp(NB0 + '(?:but|however|lekin|magar|parantu|लेकिन|मगर|परंतु)' + NB1 + '|,\\s*(?:par|पर)(?=\\s)', 'giu');
    let m;
    while ((m = sentence.exec(text))) {
      let from = 0;
      const pieces = [];
      for (const c of all(cut, m[0])) { pieces.push([from, c.index]); from = c.index + c[0].length; }
      pieces.push([from, m[0].length]);
      for (const [a, b] of pieces) {
        const seg = m[0].slice(a, b), lead = seg.length - seg.trimStart().length, t = seg.trim();
        if (t) out.push({ text: t, start: m.index + a + lead, end: m.index + a + lead + t.length });
      }
    }
    return out;
  }

  /* One mention: is it asked for ('yes'), ruled out ('neg') or tentative ('tent')? Returns the phrase that shows it. */
  function hitInfo(t, at, len) {
    let a = at, b = at + len;
    const k0 = at + len, lead = /^\s*,/.exec(t.slice(k0)), k = k0 + (lead ? lead[0].length : 0);
    const rest = t.slice(k).split(',')[0];
    let m = DEFER_AFTER.exec(rest);
    if (m) return { s: 'tent', a, b: k + m[0].length };
    const before = t.slice(0, at);
    const nb = all(NEGB, before).pop();
    if (nb) {
      const gap = before.slice(nb.index + nb[0].length);
      const bina = /^(?:bina|बिना)$/i.test(nb[0]);
      const ended = bina ? (gap.length > 20 || /(?:^|\s)(?:ke|ki|के|की)(?:\s|$)/i.test(gap)) : (RESTART.test(gap) || gap.length >= 60);
      if (!ended) return { s: 'neg', a: nb.index, b };
    }
    const win = rest.slice(0, 28);
    const na = new RegExp(NEGA.source, 'iu').exec(win), ex = /^[^,]{0,20}?\b(?:is |are )?(?:not (?:needed|required|necessary|wanted)|excluded)\b/i.exec(rest);
    if (na && !NEG_STOP.test(win.slice(0, na.index))) return { s: 'neg', a, b: k + na.index + na[0].length };
    if (ex) return { s: 'neg', a, b: k + ex[0].length };
    const tb = all(TENT, t.slice(Math.max(lastComma(t, at - 1) + 1, at - 30), at)).pop();
    if (tb) return { s: 'tent', a: Math.max(lastComma(t, at - 1) + 1, at - 30) + tb.index, b };
    m = TENT_AFTER.exec(rest);
    if (m) return { s: 'tent', a, b: k + m[0].length };
    return { s: 'yes', a, b };
  }

  function parseBudget(t) {
    const num = parseFloat((/\d(?:[\d,]*\d)?(?:\.\d+)?/.exec(t) || ['0'])[0].replace(/,/g, ''));
    const l = t.toLowerCase();
    const mult = /crore|करोड/.test(l) ? 1e7 : /lakh|lac|लाख/.test(l) ? 1e5 : /\dk\b|\d\s?k\b|thousand|hazaar|hajar|हज़ार|हजार/.test(l) ? 1e3 : 1;
    return (/\$|usd|dollar/.test(l) ? 'USD ' : 'INR ') + Math.round(num * mult);
  }
  function parseDate(t) {
    const l = t.toLowerCase();
    let d, mo;
    const num = /(\d{1,2})[/-](\d{1,2})[/-]\d{2,4}/.exec(l);
    if (num) { d = +num[1]; mo = +num[2]; } else {
      d = +(/\d{1,2}/.exec(l) || [0])[0];
      MON.forEach((src, i) => { if (new RegExp(NB0 + '(?:' + src + ')' + NB1, 'iu').test(l)) mo = i + 1; });
    }
    return d + '/' + mo;
  }
  const pageWord = w => PAGE_NUM[w.toLowerCase()] || Number(w);

  function newState(source) {
    return { messages: [source], items: [], conflicts: [], log: [], nextId: 1, lang: 'en', truncated: false };
  }

  function analyze(input) {
    const raw = String(input == null ? '' : input);
    const source = raw.slice(0, MAX);
    const n = norm(source);
    const cl = clauses(n);
    const S = newState(source);
    S.truncated = raw.length > MAX;
    S.lang = /[ऀ-ॿ]/.test(source) || (source.match(HINGLISH) || []).length >= 2 ? 'hi' : 'en';
    const span = (a, b) => ({ msg: 0, start: a, end: b, quote: source.slice(a, b) });
    const add = o => { o.id = 'i' + S.nextId++; o.spans = o.spans || []; o.origin = o.origin || 'auto'; S.items.push(o); return o; };
    const dedupe = list => [...new Map(list.map(s => [s.start + ':' + s.end, s])).values()];
    const found = {};

    function mentions(re, filter) {
      const out = [];
      for (const c of cl) for (const m of all(re, c.text)) {
        if (filter && !filter(m, c)) continue;
        const h = hitInfo(c.text, m.index, m[0].length);
        out.push({ m, c, raw: source.slice(c.start + m.index, c.start + m.index + m[0].length), s: h.s, sp: span(c.start + h.a, c.start + h.b) });
      }
      return out;
    }
    function scan(list, category) {
      for (const [key, label, re] of list) {
        const hits = mentions(re);
        if (!hits.length) continue;
        const spans = dedupe(hits.map(h => h.sp));
        const yes = hits.some(h => h.s === 'yes'), no = hits.some(h => h.s === 'neg');
        let status = 'Confirmed', note = 'Stated in the request.';
        if (yes && no) {
          status = 'Unclear'; note = 'The request both asks for this and rules it out.';
          S.conflicts.push({ key, text: label + ': both requested and ruled out.', spans });
        } else if (no) { status = 'Ruled out'; note = 'The request says this is not wanted.'; }
        else if (!yes && hits.every(h => h.s === 'tent')) { status = 'Unclear'; note = 'Mentioned tentatively. Not agreed scope.'; }
        found[key] = add({ key, category, label, status, note, spans });
      }
    }
    scan(DELIVERABLES, 'Deliverable');
    scan(FEATURES, 'Feature');

    function single(key, label, hits, valueOf, conflictText) {
      if (!hits.length) return null;
      const values = hits.map(h => String(valueOf(h.m[0])));
      const distinct = [...new Set(values)];
      const spans = dedupe(hits.map(h => h.sp));
      let status = 'Confirmed', note = 'Stated in the request.';
      if (distinct.length > 1) {
        status = 'Unclear'; note = 'Different values are given.';
        S.conflicts.push({ key, text: conflictText + ' ' + hits.map(h => h.sp.quote).join(' vs '), spans });
      } else if (hits.some(h => h.s !== 'yes')) { status = 'Unclear'; note = 'Stated tentatively or negatively. Check the meaning.'; }
      return add({ key, category: 'Constraint', label: label + ': ' + [...new Set(hits.map(h => h.raw))].join(' / '), status, note, spans, value: distinct.length === 1 ? distinct[0] : distinct.join(' | ') });
    }

    const pageHits = mentions(PAGES);
    let pages = single('pages', 'Page count', pageHits, t => pageWord(/^\S+/.exec(t)[0].replace(/[- ]?(?:pages?|pej|panne|पेज.*|पन्ने)$/i, '')), 'Page count:');
    if (pages && pageHits.some(h => pageWord(/^[^\s-]+/.exec(h.m[0])[0]) === 1)) {
      const extra = mentions(SEPARATE_PAGE).filter(h => h.s !== 'neg').map(h => h.sp);
      if (extra.length) {
        pages.status = 'Unclear'; pages.note = 'Conflicts with a separately named page.';
        pages.spans = dedupe(pages.spans.concat(extra));
        S.conflicts.push({ key: 'pages', text: 'One page is requested, but a separate page is also mentioned.', spans: pages.spans });
        for (const it of S.items) if (['about', 'contact', 'blog', 'gallery', 'catalog'].includes(it.key) && it.status === 'Confirmed' && it.spans.some(s => extra.some(e => e.start >= s.start && e.end <= s.end) || extra.some(e => s.start >= e.start && s.end <= e.end))) {
          it.status = 'Unclear'; it.note = 'Conflicts with the one-page requirement.';
        }
      }
    }
    let range = PAGE_RANGE.exec(n);
    if (pages && range) { pages.status = 'Unclear'; pages.label = 'Page count: ' + source.slice(range.index, range.index + range[0].length); pages.note = 'A range is given, not a number.'; pages.spans = [span(range.index, range.index + range[0].length)]; pages.value = 'range'; }
    else if (!pages && (range = PAGE_RANGE.exec(n))) pages = add({ key: 'pages', category: 'Constraint', label: 'Page count: ' + source.slice(range.index, range.index + range[0].length), status: 'Unclear', note: 'A range is given, not a number.', spans: [span(range.index, range.index + range[0].length)], value: 'range' });

    const date = single('date', 'Date', mentions(FIXED_DATE), parseDate, 'Dates:');
    const partial = mentions(PART_DATE).map(h => { const a = h.c.start + h.m.index; h.sp = span(a, a + h.m[0].length); return h; });
    if (partial.length && !date) add({ key: 'partdate', category: 'Date', label: 'Date without month: ' + partial.map(h => h.sp.quote).join(' / '), status: 'Unclear', note: 'The month is not stated.', spans: dedupe(partial.map(h => h.sp)) });
    const rel = mentions(REL_DATE).map(h => { const a = h.c.start + h.m.index; h.sp = span(a, a + h.m[0].length); return h; });
    if (rel.length) add({ key: 'reldate', category: 'Date', label: 'Relative timing: ' + [...new Set(rel.map(h => h.sp.quote))].join(' / '), status: 'Unclear', note: 'Needs a calendar date.', spans: dedupe(rel.map(h => h.sp)) });

    const bm = [];
    for (const c of cl) for (const re of BUDGETS) for (const m of all(re, c.text)) bm.push({ m, c, at: m.index });
    bm.sort((x, y) => x.c.start + x.at - (y.c.start + y.at) || y.m[0].length - x.m[0].length);
    const bh = []; let lastEnd = -1;
    for (const x of bm) {
      const a = x.c.start + x.at;
      if (a < lastEnd) continue;
      lastEnd = a + x.m[0].length;
      const h = hitInfo(x.c.text, x.at, x.m[0].length);
      bh.push({ m: x.m, raw: source.slice(x.c.start + x.at, x.c.start + x.at + x.m[0].length), s: h.s, sp: span(x.c.start + h.a, x.c.start + h.b) });
    }
    const budget = single('budget', 'Budget', bh, parseBudget, 'Budgets:');

    const seen = new Set();
    for (const h of mentions(TECH)) {
      const k = h.m[0].toLowerCase();
      if (seen.has(k)) continue; seen.add(k);
      add({ key: 'tech-' + k, category: 'Constraint', label: 'Technology: ' + h.raw, status: h.s === 'neg' ? 'Ruled out' : h.s === 'tent' ? 'Unclear' : 'Confirmed', note: h.s === 'neg' ? 'The request says this is not wanted.' : h.s === 'tent' ? 'Mentioned tentatively.' : 'Stated in the request.', spans: [h.sp] });
    }

    let contentOwner = false;
    for (const c of cl) for (const m of all(OWNER, c.text)) {
      const tent = hitInfo(c.text, m.index, m[0].length).s === 'tent';
      const denied = /\bnot\b|\bnahi\b|\bnahin\b|नहीं|नही/i.test(m[0]);
      const content = CONTENT.test(m[0]);
      if (content && !tent && !denied) contentOwner = true;
      add({ key: 'owner', category: 'Responsibility', label: 'Responsibility: ' + m[0].trim(), status: tent ? 'Unclear' : 'Confirmed', note: tent ? 'Stated tentatively.' : 'Stated in the request. Check who "we" or "you" refers to.', spans: [span(c.start + m.index, c.start + m.index + m[0].trimEnd().length)], content: content && !denied });
    }

    for (const v of VAGUE) {
      const hits = all(v.re, n);
      if (hits.length) add({ key: 'vague', category: 'Vague wording', label: 'Vague term: "' + source.slice(hits[0].index, hits[0].index + hits[0][0].length) + '"', term: source.slice(hits[0].index, hits[0].index + hits[0][0].length), vclass: v.cls, status: 'Unclear', note: v.note, spans: hits.map(m => span(m.index, m.index + m[0].length)) });
    }

    const clauseOf = re => { for (const c of cl) { const m = re.exec(c.text); if (m) return span(c.start, c.end); } return null; };
    const done = clauseOf(ACCEPT); if (done) add({ key: 'done', category: 'Acceptance', label: 'Definition of done is stated', status: 'Confirmed', note: 'Stated in the request.', spans: [done] });
    const aud = clauseOf(AUDIENCE); if (aud) add({ key: 'audience', category: 'Audience', label: 'Goal or audience is stated', status: 'Confirmed', note: 'Stated in the request.', spans: [aud] });

    const has = k => Boolean(found[k]);
    const isSite = has('website') || has('store') || has('app') || has('landing') || !DELIVERABLES.some(d => has(d[0]));
    const missing = (key, label, note) => add({ key: 'missing-' + key, category: 'Missing decision', label, status: 'Missing', note });
    if (!DELIVERABLES.some(d => has(d[0]))) missing('deliverable', 'What is to be delivered', 'No recognised deliverable is named.');
    if (isSite && !pages && !has('landing')) missing('pages', 'Number of pages or screens', 'Not stated.');
    if (isSite && !FEATURES.some(f => has(f[0]) && found[f[0]].status !== 'Ruled out' && f[0] !== 'mobile')) missing('features', 'Features the product must have', 'No specific feature is recognised.');
    if (!contentOwner) missing('content', 'Who provides text, images and brand assets', 'Not stated.');
    if (!date) missing('deadline', 'Calendar deadline', 'No fixed date is stated.');
    if (!budget) missing('budget', 'Budget', 'No amount is stated.');
    if (!done) missing('done', 'Definition of done', 'No acceptance condition is stated.');
    if (!aud) missing('audience', 'Goal and target audience', 'Not stated.');
    return finalize(S);
  }

  /* Evidence gate: an item cannot be Confirmed or Ruled out unless every quote still matches its message. */
  function spanOk(S, s) { const t = S.messages[s.msg]; return typeof t === 'string' && s.quote && t.slice(s.start, s.end) === s.quote; }
  function finalize(S) {
    for (const it of S.items) {
      const ok = it.spans.length > 0 && it.spans.every(s => spanOk(S, s));
      if ((it.status === 'Confirmed' || it.status === 'Ruled out') && !ok) { it.status = 'Unclear'; it.note = 'The quote could not be verified.'; }
    }
    return S;
  }
  const clone = S => JSON.parse(JSON.stringify(S));
  const sig = (S, sp) => sp.map(s => s.msg + ':' + s.start).join(',');

  /* ---------- Client reply merge ---------- */
  const ANSWER_KEYS = { 'missing-pages': ['pages'], 'missing-deadline': ['date'], 'missing-budget': ['budget'], 'missing-done': ['done'], 'missing-audience': ['audience'] };
  const CLOSES = { timing: ['date'], budget: ['budget'], scope: ['pages', '@features'], design: ['@ref'], quality: ['@ref'] };

  function mergeReply(state, replyInput) {
    const text = String(replyInput == null ? '' : replyInput).slice(0, MAX);
    if (!text.trim()) return { ok: false, error: 'empty', state };
    if (state.messages.slice(1).some(m => m.trim() === text.trim())) return { ok: false, error: 'duplicate', state };
    const S = clone(state), idx = S.messages.length;
    const R = analyze(text);
    const remap = sp => sp.map(s => Object.assign({}, s, { msg: idx }));
    const changes = [];
    S.messages.push(text);
    const rItem = k => R.items.find(i => i.key === k && i.status !== 'Missing');
    const rFeatures = () => R.items.filter(i => i.category === 'Feature' && i.key !== 'mobile' && i.status !== 'Unclear');
    const newId = () => 'i' + S.nextId++;
    const log = (kind, it, from, to, extra) => changes.push(Object.assign({ kind, itemId: it.id, label: it.label, from, to, requestSpans: (extra && extra.keepSpans) || [], replySpans: [] }, extra));
    function resolve(it, answer, kind, label) {
      const from = it.status, reqSpans = it.spans.slice();
      it.history = (it.history || []).concat([{ by: 'reply ' + idx, text: from + ' → ' + answer.status }]);
      it.status = answer.status; it.label = label || answer.label; it.note = kind === 'decided' ? 'Decided in the client reply.' : 'Answered in the client reply.';
      it.spans = reqSpans.concat(remap(answer.spans)); it.key = answer.key; it.category = answer.category || it.category;
      if (answer.value !== undefined) it.value = answer.value; else delete it.value;
      it.origin = it.origin === 'user' ? 'user' : it.origin; it.resolvedBy = idx;
      changes.push({ kind, itemId: it.id, label: it.label, from, to: answer.status, requestSpans: reqSpans, replySpans: remap(answer.spans) });
    }
    const consumed = new Set();
    for (const it of S.items.slice()) {
      if (it.resolvedBy === idx) continue;
      if (ANSWER_KEYS[it.key]) {
        const a = ANSWER_KEYS[it.key].map(rItem).find(Boolean);
        if (a) { consumed.add(a.id); resolve(it, a, 'answered'); }
      } else if (it.key === 'missing-content') {
        const a = R.items.find(i => i.key === 'owner' && i.content && i.status === 'Confirmed');
        if (a) { consumed.add(a.id); resolve(it, a, 'answered'); }
      } else if (it.key === 'missing-features') {
        const fs = rFeatures();
        if (fs.length) {
                    const first = fs[0];
          changes.push({ kind: 'answered', itemId: it.id, label: it.label, from: 'Missing', to: 'Confirmed', requestSpans: [], replySpans: remap(first.spans) });
          S.items = S.items.filter(x => x !== it);
        }
      } else if (it.key === 'missing-deliverable') {
        const a = R.items.find(i => i.category === 'Deliverable' && i.status === 'Confirmed');
        if (a) { consumed.add(a.id); resolve(it, a, 'answered'); }
      } else if (it.key === 'reldate' || it.key === 'partdate' || (it.key === 'date' && it.status === 'Unclear' && it.value && it.value.includes('|'))) {
        const a = rItem('date');
        if (a && a.status === 'Confirmed') { consumed.add(a.id); resolve(it, a, 'decided'); }
      } else if (it.key === 'pages' && it.status === 'Unclear') {
        const a = rItem('pages');
        if (a && a.status === 'Confirmed') { consumed.add(a.id); resolve(it, a, 'decided'); }
      } else if (it.key === 'budget' && it.status === 'Unclear' && it.value && it.value.includes('|')) {
        const a = rItem('budget');
        if (a && a.status === 'Confirmed') { consumed.add(a.id); resolve(it, a, 'decided'); }
      } else if (it.key === 'vague' && it.status === 'Unclear') {
        for (const want of CLOSES[it.vclass] || []) {
          let a = null;
          if (want === '@features') { const fs = rFeatures(); a = fs[0] ? Object.assign({}, fs[0], { key: 'vague' }) : null; }
          else if (want === '@ref') { const m = REF.exec(text); a = m ? { status: 'Confirmed', label: 'reference given', spans: [{ msg: 0, start: m.index, end: m.index + m[0].length, quote: text.slice(m.index, m.index + m[0].length) }], key: 'vague', category: 'Vague wording' } : null; }
          else { a = rItem(want); if (a && a.status !== 'Confirmed') a = null; }
          if (a) { resolve(it, Object.assign({}, a, { key: 'vague' }), 'answered', 'Clarified: "' + it.term + '" → ' + a.label.replace(/^[^:]+: /, '')); break; }
        }
      } else if (it.category === 'Feature' || it.category === 'Deliverable') {
        const a = R.items.find(i => i.key === it.key && i.status !== 'Missing');
        if (a) {
          consumed.add(a.id);
          const open = it.status === 'Unclear', same = a.status === it.status;
          if (open && (a.status === 'Confirmed' || a.status === 'Ruled out')) resolve(it, a, 'decided', it.label);
          else if (!open && !same && (a.status === 'Confirmed' || a.status === 'Ruled out') && (it.status === 'Confirmed' || it.status === 'Ruled out')) {
            const from = it.status, req = it.spans.slice();
            it.status = 'Unclear'; it.note = 'The reply differs from the earlier message. Needs confirmation.'; it.spans = req.concat(remap(a.spans)); it.resolvedBy = idx;
            it.history = (it.history || []).concat([{ by: 'reply ' + idx, text: 'Conflict: ' + from + ' earlier, ' + a.status + ' in the reply' }]);
            S.conflicts.push({ key: it.key, text: it.label + ': earlier message and reply differ.', spans: it.spans });
            changes.push({ kind: 'conflict', itemId: it.id, label: it.label, from, to: 'Unclear', requestSpans: req, replySpans: remap(a.spans) });
          }
        }
      }
    }
    // One answer should not appear twice (e.g. "next month" and the Missing deadline both answered by the same date).
    for (const key of ['date', 'budget', 'pages']) {
      const same = S.items.filter(i => i.key === key && i.resolvedBy === idx && i.status === 'Confirmed');
      if (same.length > 1) {
        const drop = same.find(i => changes.some(c => c.itemId === i.id && c.from === 'Missing')) || same[same.length - 1];
        S.items = S.items.filter(i => i !== drop);
        const k = changes.findIndex(c => c.itemId === drop.id);
        if (k >= 0) changes.splice(k, 1);
      }
    }
    // Same key, different values: pages, date, budget.
    for (const key of ['pages', 'date', 'budget']) {
      const it = S.items.find(i => i.key === key && i.resolvedBy !== idx && i.status === 'Confirmed' && i.value !== undefined);
      const a = rItem(key);
      if (it && a && a.status === 'Confirmed' && a.value !== it.value && !consumed.has(a.id)) {
        consumed.add(a.id);
        const req = it.spans.slice();
        it.status = 'Unclear'; it.note = 'The reply gives a different value. Needs confirmation.'; it.spans = req.concat(remap(a.spans)); it.resolvedBy = idx;
        it.history = (it.history || []).concat([{ by: 'reply ' + idx, text: 'Conflict: ' + it.value + ' earlier, ' + a.value + ' in the reply' }]);
        it.value = it.value + ' | ' + a.value;
        S.conflicts.push({ key, text: it.label.split(':')[0] + ': earlier message and reply differ.', spans: it.spans });
        changes.push({ kind: 'conflict', itemId: it.id, label: it.label, from: 'Confirmed', to: 'Unclear', requestSpans: req, replySpans: remap(a.spans) });
      } else if (it && a && a.value === it.value) consumed.add(a.id);
    }
    // New information in the reply.
    for (const a of R.items) {
      if (a.status === 'Missing' || consumed.has(a.id)) continue;
      if (a.key === 'vague' && S.items.some(i => i.key === 'vague' && i.term.toLowerCase() === a.term.toLowerCase())) continue;
      if (a.key !== 'vague' && a.key !== 'owner' && S.items.some(i => i.key === a.key && i.resolvedBy !== idx)) continue;
      if (a.key === 'owner' && S.items.some(i => i.key === 'owner' && i.spans.some(s => s.msg === idx))) continue;
      const it = Object.assign({}, a, { id: newId(), spans: remap(a.spans), origin: 'reply', resolvedBy: idx });
      it.note = it.note.replace('the request', 'reply ' + idx);
      S.items.push(it);
      changes.push({ kind: 'new', itemId: it.id, label: it.label, from: '', to: it.status, requestSpans: [], replySpans: it.spans });
    }
    for (const c of R.conflicts) S.conflicts.push({ key: c.key, text: c.text, spans: remap(c.spans) });
    S.lang = state.lang === 'hi' || R.lang === 'hi' ? 'hi' : 'en';
    S.log.push({ reply: idx, changes });
    finalize(S);
    return { ok: true, state: S, changes };
  }

  /* ---------- Human correction ---------- */
  const STATUSES = ['Confirmed', 'Unclear', 'Missing', 'Ruled out'];
  function findQuote(S, quote) {
    const q = String(quote || '').trim();
    if (!q) return null;
    for (let m = 0; m < S.messages.length; m++) {
      let i = S.messages[m].indexOf(q);
      if (i < 0) i = S.messages[m].toLowerCase().indexOf(q.toLowerCase());
      if (i >= 0) return { msg: m, start: i, end: i + q.length, quote: S.messages[m].slice(i, i + q.length) };
    }
    return null;
  }
  function userEdit(it, text) { it.origin = it.origin === 'user' ? 'user' : it.origin; it.edited = true; it.history = (it.history || []).concat([{ by: 'you', text }]); }

  function setStatus(state, id, status, quote) {
    if (!STATUSES.includes(status)) return { ok: false, error: 'status', state };
    const S = clone(state), it = S.items.find(i => i.id === id);
    if (!it) return { ok: false, error: 'missing-item', state };
    if (it.status === status && !quote) return { ok: true, state };
    const from = it.status;
    if (status !== 'Missing' && !it.spans.length) {
      const q = findQuote(S, quote);
      if (!quote || !String(quote).trim()) return { ok: false, error: 'quote-required', state };
      if (!q) return { ok: false, error: 'quote-not-found', state };
      it.spans = [q];
    } else if (quote && String(quote).trim()) {
      const q = findQuote(S, quote);
      if (!q) return { ok: false, error: 'quote-not-found', state };
      it.spans = [q];
    }
    if (status === 'Missing') it.spans = [];
    it.status = status; it.note = 'Set by you.';
    userEdit(it, 'Status: ' + from + ' → ' + status);
    S.conflicts = S.conflicts.filter(c => c.key !== it.key || status === 'Unclear');
    return { ok: true, state: finalize(S) };
  }
  function editItem(state, id, patch) {
    const S = clone(state), it = S.items.find(i => i.id === id);
    if (!it) return { ok: false, error: 'missing-item', state };
    const label = String(patch.label == null ? it.label : patch.label).trim().slice(0, 120);
    if (!label) return { ok: false, error: 'label-required', state };
    if (patch.quote && String(patch.quote).trim()) {
      const q = findQuote(S, patch.quote);
      if (!q) return { ok: false, error: 'quote-not-found', state };
      it.spans = [q];
    }
    if (label !== it.label) { userEdit(it, 'Label changed'); it.label = label; }
    if (patch.note != null) it.note = String(patch.note).trim().slice(0, 200);
    if (patch.quote) userEdit(it, 'Quote changed');
    return { ok: true, state: finalize(S) };
  }
  function addItem(state, o) {
    const S = clone(state);
    const label = String(o.label || '').trim().slice(0, 120);
    if (!label) return { ok: false, error: 'label-required', state };
    const status = STATUSES.includes(o.status) ? o.status : 'Unclear';
    const it = { id: 'i' + S.nextId++, key: 'user-' + S.nextId, category: o.category || 'Feature', label, status, note: 'Added by you.', spans: [], origin: 'user', edited: true, history: [{ by: 'you', text: 'Item added' }] };
    if (status !== 'Missing') {
      if (!o.quote || !String(o.quote).trim()) return { ok: false, error: 'quote-required', state };
      const q = findQuote(S, o.quote);
      if (!q) return { ok: false, error: 'quote-not-found', state };
      it.spans = [q];
    }
    S.items.push(it);
    return { ok: true, state: finalize(S) };
  }
  function removeItem(state, id) {
    if (!state.items.some(i => i.id === id)) return { ok: false, error: 'missing-item', state };
    const S = clone(state);
    const it = S.items.find(i => i.id === id);
    S.items = S.items.filter(i => i.id !== id);
    S.conflicts = S.conflicts.filter(c => c.key !== it.key);
    return { ok: true, state: S };
  }
  const visibleConflicts = S => S.conflicts.filter(c => S.items.some(i => i.key === c.key && i.status === 'Unclear'));

  /* ---------- Questions and brief ---------- */
  const T = {
    en: { Scope: 'Scope', Acceptance: 'Acceptance', Schedule: 'Schedule', Content: 'Content', Budget: 'Budget', High: 'High', Medium: 'Medium', Low: 'Low' },
    hi: { Scope: 'दायरा', Acceptance: 'स्वीकृति', Schedule: 'समय-सीमा', Content: 'कंटेंट', Budget: 'बजट', High: 'उच्च', Medium: 'मध्यम', Low: 'कम' }
  };
  const MQ = {
    deliverable: [['What exactly should be delivered?', 'Scope', 1, 'Nothing can be planned without it.'], ['आपको ठीक-ठीक क्या बनवाना है (वेबसाइट, ऐप या कुछ और)?', 'Scope', 1, 'इसके बिना योजना नहीं बन सकती।']],
    pages: [['How many pages or screens are needed, and what are they?', 'Scope', 1, 'It decides how much work there is.'], ['कितने पेज या स्क्रीन चाहिए, और कौन-कौन से?', 'Scope', 1, 'इससे काम की मात्रा तय होती है।']],
    features: [['What must visitors or users be able to do?', 'Scope', 1, 'Features drive design and build effort.'], ['विज़िटर या यूज़र को क्या-क्या कर पाना चाहिए?', 'Scope', 1, 'फ़ीचर से डिज़ाइन और काम की मात्रा तय होती है।']],
    done: [['What has to be true for you to accept the work as complete?', 'Acceptance', 1, 'Without it, sign-off can be disputed.'], ['काम पूरा मानने के लिए क्या-क्या सही होना चाहिए?', 'Acceptance', 1, 'इसके बिना साइन-ऑफ़ पर विवाद हो सकता है।']],
    deadline: [['What is the exact date you need this by?', 'Schedule', 1, 'A schedule cannot be set without a date.'], ['आपको यह ठीक किस तारीख़ तक चाहिए?', 'Schedule', 1, 'तारीख़ के बिना शेड्यूल नहीं बन सकता।']],
    content: [['Who will provide the text, images, logo and brand colours, and by when?', 'Content', 2, 'Late or missing content stalls the build.'], ['टेक्स्ट, फोटो, लोगो और ब्रांड रंग कौन देगा, और कब तक?', 'Content', 2, 'कंटेंट देर से मिले तो काम रुक जाता है।']],
    budget: [['What budget range should this fit?', 'Budget', 2, 'It limits what can be included.'], ['इसके लिए बजट की सीमा क्या है?', 'Budget', 2, 'बजट तय करता है कि क्या शामिल हो सकता है।']],
    audience: [['Who is this for, and what should it achieve for you?', 'Scope', 3, 'It guides design and wording choices.'], ['यह किनके लिए है, और इससे आपको क्या हासिल करना है?', 'Scope', 3, 'इससे डिज़ाइन और भाषा के फ़ैसले आसान होते हैं।']]
  };
  const firstQuote = it => (it.spans[0] ? it.spans[0].quote : it.label);

  function questionList(S, lang) {
    const L = lang === 'hi' ? 1 : 0, tr = T[lang === 'hi' ? 'hi' : 'en'];
    const q = [], seen = new Set();
    const push = (text, blocks, priority, why, id) => { if (!seen.has(text)) { seen.add(text); q.push({ text, blocks: tr[blocks] || blocks, priority, why, itemId: id }); } };
    const conflictKeys = new Set(visibleConflicts(S).map(c => c.key));
    for (const c of visibleConflicts(S)) {
      const quote = c.spans[0] ? c.spans[0].quote : c.text;
      push(L ? 'आपके संदेशों में "' + quote + '" को लेकर अलग-अलग बातें हैं। कौन सी सही है?' : 'Your messages say different things about "' + quote + '". Which is correct?',
        c.key === 'date' ? 'Schedule' : c.key === 'budget' ? 'Budget' : 'Scope', 1, L ? 'टकराती बातों पर काम करने से दोबारा काम करना पड़ सकता है।' : 'Building on conflicting statements risks rework.');
    }
    for (const it of S.items) {
      if (it.status === 'Missing') {
        const m = MQ[it.key.slice(8)];
        const dateAsked = S.items.some(x => x.status === 'Unclear' && (x.key === 'reldate' || x.key === 'partdate' || x.key === 'date'));
        if (m && !(it.key === 'missing-deadline' && (conflictKeys.has('date') || dateAsked))) push(m[L][0], m[L][1], m[L][2], m[L][3], it.id);
      } else if (it.status === 'Unclear' && !conflictKeys.has(it.key)) {
        const quote = firstQuote(it);
        if (it.key === 'vague') {
          const time = it.vclass === 'timing', qty = /^(?:some|few|kuch|कुछ|thoda|thodi|थोड़ा|थोड़ी|etc|waghera|वगैरह)/i.test(it.term);
          const tail = L ? (time ? 'कृपया तारीख़ बताइए।' : qty ? 'कृपया ठीक-ठीक बताइए क्या शामिल है।' : 'कृपया कोई उदाहरण या नापने लायक लक्ष्य बताइए।')
            : (time ? 'Please give a date.' : qty ? 'Please list exactly what is included.' : 'Please share an example or a measurable target.');
          push((L ? 'आपके "' + it.term + '" से क्या मतलब है? ' : 'What do you mean by "' + it.term + '"? ') + tail, time ? 'Schedule' : qty ? 'Scope' : 'Acceptance', time ? 1 : 2, L ? 'यह शब्द अलग-अलग तरह से समझा जा सकता है।' : it.note, it.id);
        } else if (it.key === 'partdate' && S.items.some(x => x.key === 'reldate' && x.status === 'Unclear')) { /* one date question is enough */
        } else if (it.key === 'reldate' || it.key === 'partdate') push(L ? 'आपने "' + quote + '" लिखा है। यह ठीक कौन सी तारीख़ है?' : 'You mentioned "' + quote + '". Which calendar date is that?', 'Schedule', 1, L ? 'ऐसे समय को लोग अलग-अलग तरह से समझते हैं।' : 'Relative timing can be read differently.', it.id);
        else if (it.key === 'pages') push(L ? 'आपने "' + quote + '" लिखा है। ठीक कितने पेज चाहिए?' : 'You wrote "' + quote + '". Exactly how many pages do you want?', 'Scope', 1, L ? 'इससे काम की मात्रा तय होती है।' : 'It decides how much work there is.', it.id);
        else if (it.note.startsWith('Conflicts with the one-page')) { /* covered by the page conflict */ }
        else push(L ? 'आपने "' + quote + '" लिखा है। क्या यह पहले वर्ज़न में शामिल होना चाहिए?' : 'You wrote "' + quote + '". Should this be part of the first version?', 'Scope', 2, L ? 'अनिश्चित शब्द का मतलब तय दायरा नहीं होता।' : 'Tentative wording is not agreed scope.', it.id);
      }
    }
    return q.sort((a, b) => a.priority - b.priority);
  }
  const PRIORITY = { 1: 'High', 2: 'Medium', 3: 'Low' };
  const questionText = (S, lang) => questionList(S, lang).map((q, i) => (i + 1) + '. ' + q.text).join('\n');

  function buildBrief(S) {
    const by = s => S.items.filter(i => i.status === s);
    const quote = i => i.spans.map(s => (s.msg ? 'reply ' + s.msg + ': ' : '') + '"' + s.quote + '"').join('; ');
    const mark = i => (i.edited ? ' [edited by you]' : i.origin === 'user' ? ' [added by you]' : '');
    const lines = a => a.length ? a.join('\n') : '- To be confirmed';
    const cat = c => by('Confirmed').filter(i => i.category === c).map(i => '- ' + i.label + ' (client wrote: ' + quote(i) + ')' + mark(i));
    const checklist = by('Confirmed').filter(i => i.category === 'Deliverable' || i.category === 'Feature').map(i => '[ ] ' + i.label + mark(i));
    const out = ['PROJECT BRIEF (DRAFT)', '', 'Original request:', '"' + S.messages[0].trim() + '"', ''];
    S.messages.slice(1).forEach((m, i) => out.push('Client reply ' + (i + 1) + ':', '"' + m.trim() + '"', ''));
    out.push('Deliverables:', lines(cat('Deliverable')), '', 'Features:', lines(cat('Feature')), '', 'Constraints:', lines(cat('Constraint')), '',
      'Dates:', lines(cat('Date')), '', 'Responsibilities:', lines(cat('Responsibility')), '',
      'Deliverables checklist (confirmed only):', lines(checklist), '',
      'Ruled out by the client:', by('Ruled out').length ? by('Ruled out').map(i => '- ' + i.label + ' (client wrote: ' + quote(i) + ')' + mark(i)).join('\n') : '- None', '',
      'Unclear (not agreed):', by('Unclear').length ? by('Unclear').map(i => '- ' + i.label + ': To be confirmed' + mark(i)).join('\n') : '- None detected', '',
      'Missing decisions:', by('Missing').length ? by('Missing').map(i => '- ' + i.label + ': To be confirmed' + mark(i)).join('\n') : '- None detected');
    const ch = S.log.flatMap(l => l.changes.map(c => '- Reply ' + l.reply + ': ' + c.label + ' (' + (c.from || 'new') + ' → ' + c.to + ')' + (c.replySpans[0] ? ', client wrote: "' + c.replySpans[0].quote + '"' : '')));
    if (ch.length) out.push('', 'Changes from client replies:', ch.join('\n'));
    return out.join('\n');
  }

  const api = { analyze, mergeReply, setStatus, editItem, addItem, removeItem, findQuote, visibleConflicts, questionList, questionText, buildBrief, PRIORITY, MAX, STATUSES, spanOk, finalize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BriefReady = api;
})(typeof self !== 'undefined' ? self : this);
