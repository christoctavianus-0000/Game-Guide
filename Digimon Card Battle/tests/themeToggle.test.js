'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function createDigimonTestEnv(initialStorage = {}) {
  const store = new Map(Object.entries(initialStorage));
  const htmlAttributes = {};
  const listeners = {};

  const documentElement = {
    setAttribute(key, val) { htmlAttributes[key] = String(val); },
    getAttribute(key) { return htmlAttributes[key] || null; },
    removeAttribute(key) { delete htmlAttributes[key]; }
  };

  const themeIcon = {
    tagName: 'SPAN',
    textContent: '☀️',
    attributes: { class: 'theme-icon' },
    closest(sel) { return themeBtn.closest(sel); }
  };

  const themeLabel = {
    tagName: 'SPAN',
    textContent: 'Light',
    attributes: { class: 'theme-label' }
  };

  const themeBtn = {
    tagName: 'BUTTON',
    attributes: { id: 'theme-toggle-btn', class: 'theme-toggle-btn' },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] || null; },
    querySelector(sel) {
      if (sel === '.theme-icon') return themeIcon;
      if (sel === '.theme-label') return themeLabel;
      return null;
    },
    closest(selector) {
      return (selector.includes('theme-toggle-btn') || selector.includes('#theme-toggle-btn')) ? this : null;
    }
  };

  const document = {
    documentElement,
    readyState: 'complete',
    cookie: '',
    querySelectorAll(selector) {
      if (selector.includes('theme-toggle-btn')) return [themeBtn];
      return [];
    },
    addEventListener(type, fn) {
      (listeners[type] = listeners[type] || []).push(fn);
    },
    dispatch(type, event) {
      (listeners[type] || []).forEach(fn => fn(event));
    }
  };

  const windowListeners = {};
  const windowObj = {
    name: '',
    document,
    localStorage: {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); },
      removeItem(k) { store.delete(k); }
    },
    addEventListener(type, fn) {
      (windowListeners[type] = windowListeners[type] || []).push(fn);
    },
    dispatch(type, event) {
      (windowListeners[type] || []).forEach(fn => fn(event));
    }
  };

  const context = vm.createContext({
    window: windowObj,
    document,
    localStorage: windowObj.localStorage,
    RegExp
  });

  const code = fs.readFileSync(path.join(ROOT, 'themeToggle.js'), 'utf8');
  vm.runInContext(code, context);

  return { context, window: windowObj, document, themeBtn, themeIcon, themeLabel, store, htmlAttributes };
}

test('Digimon themeToggle: starts with dark theme by default', () => {
  const env = createDigimonTestEnv();
  assert.equal(env.document.documentElement.getAttribute('data-theme'), null);
  assert.equal(env.themeIcon.textContent, '☀️');
  assert.equal(env.themeBtn.getAttribute('aria-pressed'), 'false');
});

test('Digimon themeToggle: toggles to light theme on document click delegation', () => {
  const env = createDigimonTestEnv();

  env.document.dispatch('click', {
    target: env.themeIcon, // clicking child icon bubbles to button
    preventDefault: () => {}
  });

  assert.equal(env.document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(env.themeIcon.textContent, '🌙');
  assert.equal(env.themeBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(env.store.get('game_guide_theme'), 'light');
  assert.equal(env.store.get('digimon_codex_theme'), 'light');
});

test('Digimon themeToggle: persists theme across simulated page navigation', () => {
  // Page 1: user toggles to light
  const page1 = createDigimonTestEnv();
  page1.document.dispatch('click', { target: page1.themeBtn, preventDefault: () => {} });
  assert.equal(page1.document.documentElement.getAttribute('data-theme'), 'light');

  // Page 2: user opens fusion.html with shared store
  const storedTheme = Object.fromEntries(page1.store.entries());
  const page2 = createDigimonTestEnv(storedTheme);

  assert.equal(page2.document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(page2.themeIcon.textContent, '🌙');
  assert.equal(page2.themeBtn.getAttribute('aria-pressed'), 'true');

  // Clicking on Page 2 toggles back to dark
  page2.document.dispatch('click', { target: page2.themeBtn, preventDefault: () => {} });
  assert.equal(page2.document.documentElement.getAttribute('data-theme'), null);
  assert.equal(page2.themeIcon.textContent, '☀️');
  assert.equal(page2.themeBtn.getAttribute('aria-pressed'), 'false');
  assert.equal(page2.store.get('game_guide_theme'), 'dark');
});

test('Digimon pages: include responsive viewport meta and mobile + desktop-on-mobile CSS rules', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const fusionHtml = fs.readFileSync(path.join(ROOT, 'fusion.html'), 'utf8');
  const stylesCss = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const fusionCss = fs.readFileSync(path.join(ROOT, 'fusion.css'), 'utf8');

  assert.match(indexHtml, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1(?:\.0)?,\s*viewport-fit=cover"/i);
  assert.match(fusionHtml, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1(?:\.0)?,\s*viewport-fit=cover"/i);

  // Mobile (<760px), Desktop-on-Mobile (761px-1180px), and Coarse Pointer support
  assert.match(stylesCss, /@media\s*\(max-width:\s*760px\)/);
  assert.match(stylesCss, /@media\s*\(min-width:\s*761px\)\s*and\s*\(max-width:\s*1180px\)/);
  assert.match(stylesCss, /@media\s*\(pointer:\s*coarse\)/);
  assert.match(stylesCss, /touch-action:\s*manipulation/);
  assert.match(fusionCss, /@media\s*\(pointer:\s*coarse\)/);
});

test('Digimon pages: include uniform rail World link, vector search icon, theme-color meta, and footer', () => {
  for (const file of ['index.html', 'fusion.html']) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(html, /<meta\s+name="theme-color"/i, `${file} missing meta theme-color`);

    const railMatch = html.match(/<aside[^>]*class="[^"]*site-rail[^"]*"[\s\S]*?<\/aside>/i);
    assert.ok(railMatch, `${file} missing .site-rail`);
    assert.match(railMatch[0], /<a[^>]*href="\.\.\/index\.html"[^>]*>/i, `${file} .site-rail must include clickable ../index.html World link`);
    assert.match(railMatch[0], /site-rail-divider/, `${file} .site-rail missing divider`);

    assert.match(html, /<svg[^>]*class="search-icon"[^>]*aria-hidden="true"[^>]*stroke-linecap="round"[^>]*stroke-linejoin="round"/i, `${file} .search-icon SVG must include stroke-linecap="round" stroke-linejoin="round"`);
    assert.doesNotMatch(html, /id="theme-toggle-btn"/i, `${file} must not include duplicate id="theme-toggle-btn"`);
    assert.doesNotMatch(html, /<input[^>]+type="text"/i, `${file} search inputs should use type="search"`);
    assert.match(html, /<footer\s+class="site-footer">/i, `${file} missing .site-footer`);
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /id="clearCardSearch"/i, 'index.html missing #clearCardSearch button');
  assert.match(indexHtml, /id="resetCardFilters"/i, 'index.html missing #resetCardFilters button');

  const fusionHtml = fs.readFileSync(path.join(ROOT, 'fusion.html'), 'utf8');
  assert.match(fusionHtml, /id="resetFusionFilters"/i, 'fusion.html missing #resetFusionFilters button');
  for (const clearId of ['clearFusionSearch', 'clearMat1Search', 'clearMat2Search', 'clearSpecialMatSearch', 'clearSpecialResultSearch']) {
    assert.match(fusionHtml, new RegExp(`id="${clearId}"`, 'i'), `fusion.html missing #${clearId} button`);
  }

  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert.match(appJs, /e\.key === 'Escape'/, 'app.js must support Escape-to-clear');
  assert.match(appJs, /id="resetEmptyCardFilters"/, 'app.js empty state must include Clear All Filters CTA');

  const fusionJs = fs.readFileSync(path.join(ROOT, 'fusion.js'), 'utf8');
  assert.match(fusionJs, /e\.key === 'Escape'/, 'fusion.js must support Escape-to-clear');
  assert.match(fusionJs, /resetFusionFilters/, 'fusion.js must wire resetFusionFilters');

  const fusionCss = fs.readFileSync(path.join(ROOT, 'fusion.css'), 'utf8');
  assert.match(fusionCss, /@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/, 'fusion.css must guard :hover rules under @media (hover: hover) and (pointer: fine)');
  const unguardedHoverLines = fusionCss
    .replace(/@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)\s*\{[\s\S]*?\n\}/g, '')
    .split('\n')
    .filter(line => line.includes(':hover'));
  assert.equal(unguardedHoverLines.length, 0, `fusion.css must not have unguarded :hover rules: ${unguardedHoverLines.join('; ')}`);

  const metaEl = {
    attributes: { content: '#050a14' },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] || null; }
  };
  const env = createDigimonTestEnv();
  env.document.querySelector = (sel) => (sel === 'meta[name="theme-color"]' ? metaEl : null);
  env.context.window.__themeToggle.applyTheme('light');
  assert.equal(metaEl.getAttribute('content'), '#e2ecf7');
  env.context.window.__themeToggle.applyTheme('dark');
  assert.equal(metaEl.getAttribute('content'), '#050a14');
});

