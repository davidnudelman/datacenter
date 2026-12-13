'use strict';
// Display-layer translation. Game logic and saves stay in German; visible text
// (DOM text, a few attributes and canvas labels) is translated on the way out.
// The English dictionary lives in i18n-en.js as German key -> English value.
// `{}` in a key marks a runtime value; values may use `{}` or `{0}`, `{1}` to reorder.
const LANG_KEY = 'campusLang';
const COMPANY_KEY = 'campusCompany';
const LANGS = { de: 'Deutsch', en: 'English' };
let lang = 'de';
try {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved && LANGS[saved]) lang = saved;
  else if (!/^de\b/i.test(navigator.language || '')) lang = 'en';
} catch {}
const WELCOME_KEY = 'campusWelcomed';
const welcomed = () => {
  try {
    return !!localStorage.getItem(WELCOME_KEY);
  } catch {
    return true;
  }
};
const numLocale = () => (lang === 'en' ? 'en-US' : 'de-DE');
const storedCompany = () => {
  try {
    return localStorage.getItem(COMPANY_KEY) || '';
  } catch {
    return '';
  }
};

const i18n = (() => {
  const LETTER = /[A-Za-zÄÖÜäöüß]/;
  const exact = new Map();
  const outputs = new Set();
  const templates = [];
  let phraseRe = null;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  function load(dict) {
    const phrases = [];
    for (const [rawKey, value] of Object.entries(dict)) {
      const key = norm(rawKey);
      if (!key || value == null || key === value) continue;
      outputs.add(norm(value.replace(/\{\d*\}/g, '')));
      if (!key.includes('{}')) {
        exact.set(key, value);
        if (key.length >= 4 && /[A-Za-zÄÖÜäöüß]{3}/.test(key)) phrases.push(key);
        continue;
      }
      const lits = key.split('{}');
      const literal = lits.join('');
      if (!LETTER.test(literal)) continue;
      let i = 0;
      const out = value.replace(/\{(\d*)\}/g, (_, n) => '\u0000' + (n === '' ? i++ : +n) + '\u0000');
      templates.push({
        re: new RegExp('^' + lits.map(esc).join('([\\s\\S]*?)') + '$'),
        anchor: lits.reduce((a, b) => (b.length > a.length ? b : a), ''),
        weight: literal.length,
        out,
      });
      // Leading/trailing placeholders often hold icons that render as markup, not text.
      const bare = key.replace(/^(\{\}\s*)+|(\s*\{\})+$/g, '').trim();
      if (bare && !bare.includes('{}') && !exact.has(bare)) {
        const bareValue = norm(value.replace(/^(\{\d*\}\s*)+|(\s*\{\d*\})+$/g, ''));
        if (bareValue && !/\{\d*\}/.test(bareValue)) exact.set(bare, bareValue);
      }
    }
    templates.sort((a, b) => b.weight - a.weight);
    phrases.sort((a, b) => b.length - a.length);
    if (phrases.length)
      phraseRe = new RegExp('(?<![\\p{L}\\p{N}])(?:' + phrases.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
  }
  const cache = new Map();
  function core(c, depth) {
    if (!LETTER.test(c) || outputs.has(c)) return c;
    const hit = exact.get(c);
    if (hit !== undefined) return hit;
    if (depth > 3) return c;
    for (const t of templates) {
      if (t.anchor && !c.includes(t.anchor)) continue;
      const m = t.re.exec(c);
      if (!m) continue;
      return t.out.replace(/\u0000(\d+)\u0000/g, (_, n) => {
        const v = m[+n + 1] ?? '';
        return v ? tr(v, depth + 1) : v;
      });
    }
    // Emoji/symbol prefixes and trailing punctuation.
    const wrap = /^([^A-Za-zÄÖÜäöüß0-9$+\-(„"]*)([\s\S]*?)([.!?:…]*)$/u.exec(c);
    if (wrap && (wrap[1] || wrap[3]) && wrap[2]) {
      const inner = core(wrap[2], depth + 1);
      if (inner !== wrap[2]) return wrap[1] + inner + wrap[3];
    }
    // Compound labels: "A · B", "A — B", "A: B", "A, B", "A / B".
    const parts = c.split(/( · | — | – |: | \/ | \| |, |\(|\))/);
    if (parts.length > 1) {
      let changed = false;
      const out = parts.map((p, i) => {
        if (i % 2 || !p.trim()) return p;
        const lead = p.match(/^\s*/)[0],
          trail = p.match(/\s*$/)[0];
        const v = core(p.trim(), depth + 1);
        if (v !== p.trim()) changed = true;
        return lead + v + trail;
      });
      if (changed) return out.join('');
    }
    if (phraseRe) {
      const out = c.replace(phraseRe, (w) => exact.get(w) ?? w);
      if (out !== c) return out;
    }
    return c;
  }
  function tr(s, depth = 0) {
    if (lang === 'de' || s == null || s === '') return s;
    s = String(s);
    const cached = cache.get(s);
    if (cached !== undefined) return cached;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    const body = norm(m[2]);
    const res = body ? m[1] + core(body, depth) + m[3] : s;
    if (cache.size > 30000) cache.clear();
    const out = res === m[1] + body + m[3] ? s : res;
    cache.set(s, out);
    return out;
  }

  // ── DOM ──
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const origText = new WeakMap();
  const lastText = new WeakMap();
  const origAttr = new WeakMap();
  const skip = (el) => !!el?.closest?.('[translate="no"],script,style,textarea');
  function textNode(n) {
    const cur = n.data;
    if (lastText.get(n) === cur) return;
    const de = cur;
    origText.set(n, de);
    const en = lang === 'de' ? de : tr(de);
    lastText.set(n, en);
    if (en !== cur) n.data = en;
  }
  function attrs(el) {
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      let store = origAttr.get(el);
      const cur = el.getAttribute(a);
      if (store?.[a] && store[a].en === cur) continue;
      if (!store) origAttr.set(el, (store = {}));
      const en = lang === 'de' ? cur : tr(cur);
      store[a] = { de: cur, en };
      if (en !== cur) el.setAttribute(a, en);
    }
  }
  function walkTree(root) {
    if (root.nodeType === 3) {
      if (!skip(root.parentElement)) textNode(root);
      return;
    }
    if (root.nodeType !== 1 || skip(root)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) =>
        n.nodeType === 1 && n.matches('[translate="no"],script,style,textarea')
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    });
    let n;
    while ((n = w.nextNode())) n.nodeType === 3 ? textNode(n) : attrs(n);
  }
  function restoreTree(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = root;
    do {
      if (n.nodeType === 3) {
        const de = origText.get(n);
        if (de !== undefined && lastText.get(n) === n.data) {
          lastText.set(n, de);
          n.data = de;
        }
      } else if (n.nodeType === 1) {
        const store = origAttr.get(n);
        if (store)
          for (const a in store)
            if (n.getAttribute(a) === store[a].en) {
              n.setAttribute(a, store[a].de);
              store[a].en = store[a].de;
            }
      }
    } while ((n = w.nextNode()));
  }
  const observer = new MutationObserver((records) => {
    if (lang === 'de') return;
    for (const r of records) {
      if (r.type === 'characterData') {
        if (!skip(r.target.parentElement)) textNode(r.target);
      } else if (r.type === 'attributes') {
        if (!skip(r.target)) attrs(r.target);
      } else for (const n of r.addedNodes) walkTree(n);
    }
  });
  function observe() {
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  }

  // ── Canvas ──
  const C2D = CanvasRenderingContext2D.prototype;
  for (const fn of ['fillText', 'strokeText', 'measureText']) {
    const orig = C2D[fn];
    C2D[fn] = function (text, ...rest) {
      return orig.call(this, lang === 'de' ? text : tr(text), ...rest);
    };
  }

  function apply() {
    document.documentElement.lang = lang;
    if (lang === 'de') restoreTree(document.documentElement);
    else walkTree(document.documentElement);
  }
  return { load, tr, apply, observe };
})();
const tr = (s) => i18n.tr(s);

function setLang(next) {
  if (!LANGS[next]) return;
  lang = next;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {}
  i18n.apply();
  if (typeof updateUI === 'function' && typeof studio !== 'undefined' && studio.ready) updateUI();
}
function setCompany(name) {
  try {
    localStorage.setItem(COMPANY_KEY, name);
    localStorage.setItem(WELCOME_KEY, '1');
  } catch {}
}
// Plural suffix: German ending when `many`, English "s".
const pl = (many, de) => (many ? (lang === 'en' ? 's' : de) : '');
