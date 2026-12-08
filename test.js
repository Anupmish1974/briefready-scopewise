// Run: node test.js
const assert = require('assert');
const { analyze, buildBrief } = require('./engine.js');
let n = 0, fail = 0;
function t(name, fn) { n++; try { fn(); console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '-', e.message); } }
const get = (r, k) => r.items.find(i => i.key === k);

t('example from the problem statement', () => {
  const r = analyze('Build a modern website quickly');
  assert.strictEqual(get(r, 'website').status, 'Confirmed');
  assert.strictEqual(r.items.filter(i => i.key === 'vague').length, 2);
  for (const k of ['pages', 'content', 'deadline', 'features']) assert(get(r, 'missing-' + k), k);
});
t('every quote matches its character positions', () => {
  const r = analyze('We need a website.\nAdd a gallery, but no blog. Budget is ₹20,000. Launch by 12 January 2027.');
  for (const i of r.items) for (const s of i.spans) assert.strictEqual(r.source.slice(s.start, s.end), s.quote);
});
t('negated feature is excluded, not requested', () => {
  const p = get(analyze('Do not add payments.'), 'payments');
  assert(p.excluded); assert(p.label.startsWith('Excluded'));
});
t('excluded feature stays out of the checklist', () => {
  const b = buildBrief(analyze('We need a website. No login needed.'));
  assert(!b.split('Deliverables checklist')[1].split('Unclear')[0].includes('login'));
});
t('"not needed" after the feature', () => assert(get(analyze('A blog is not needed.'), 'blog').excluded));
t('negation does not cross "but"', () => {
  const r = analyze('No blog but add a gallery.');
  assert(get(r, 'blog').excluded); assert(!get(r, 'gallery').excluded);
});
t('"don\'t forget" is not negation', () => assert(!get(analyze("Don't forget the contact form."), 'contact').excluded));
t('"no rush" is not negation', () => assert(!get(analyze('No rush on the gallery.'), 'gallery').excluded));
t('tentative feature is Unclear', () => assert.strictEqual(get(analyze('Maybe a blog if possible.'), 'blog').status, 'Unclear'));
t('conflict: one page vs About page', () => {
  const r = analyze('One page only. We also want a separate About page.');
  assert.strictEqual(r.conflicts.length, 1); assert.strictEqual(get(r, 'pages').status, 'Unclear'); assert.strictEqual(get(r, 'about').status, 'Unclear');
});
t('conflict: feature asked and ruled out', () => assert.strictEqual(analyze('Add online payments. No payments for now.').conflicts.length, 1));
t('conflict: two page counts', () => assert.strictEqual(analyze('A 3 page website. Make it 5 pages.').conflicts.length, 1));
t('conflict: two dates', () => assert.strictEqual(analyze('Launch on 5 January. Deadline is 20 January.').conflicts.length, 1));
t('no false conflict: same date twice', () => assert.strictEqual(analyze('Launch 5 January. Yes, 5th January.').conflicts.length, 0));
t('no false conflict: 5 pages with About page', () => assert.strictEqual(analyze('A 5 page website with an About page.').conflicts.length, 0));
t('relative date is Unclear', () => assert.strictEqual(get(analyze('Launch next month.'), 'reldate').status, 'Unclear'));
t('content owner detected', () => assert(!get(analyze('We will provide all photos and text.'), 'missing-content')));
t('every question has reason, area and priority', () => {
  for (const q of analyze('Simple site ASAP, maybe a blog.').questions) assert(q.why && q.blocks && [1, 2, 3].includes(q.priority));
});
t('negation stops at ", with"', () => assert(!get(analyze('I need a website, not an app, with login'), 'login').excluded));
t('page range is Unclear', () => assert.strictEqual(get(analyze('Around 5-6 pages.'), 'pages').status, 'Unclear'));
t('tentative blog does not downgrade the website', () => {
  const r = analyze('Need a modern website quickly, maybe a blog, launch next month');
  assert.strictEqual(get(r, 'website').status, 'Confirmed'); assert.strictEqual(get(r, 'blog').status, 'Unclear');
});
t('"Blog, if possible" stays tentative', () => assert.strictEqual(get(analyze('We need a website, a blog, if possible'), 'blog').status, 'Unclear'));
t('no commas: blog tentative, website confirmed', () => {
  const r = analyze('Need a modern website quickly maybe a blog launch next month');
  assert.strictEqual(get(r, 'website').status, 'Confirmed'); assert.strictEqual(get(r, 'blog').status, 'Unclear');
});
t('"a blog if possible" without commas', () => assert.strictEqual(get(analyze('We need a website and a blog if possible'), 'blog').status, 'Unclear'));
t('empty and very long input do not crash', () => { analyze(''); assert(analyze('a '.repeat(5000)).truncated); });
console.log(`\n${n - fail}/${n} passed`); process.exit(fail ? 1 : 0);
