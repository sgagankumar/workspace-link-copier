/*
 * Test harness for mock Gmail / Sheets pages. Loaded before the extension scripts.
 * Pages call __expect(...) and finally __finish(); tests/run.py reads the <pre id="out"> block.
 */

// Headless --dump-dom never runs animation frames; shim for the harness only.
window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);

window.__out = [];
window.__log = (k, v) => window.__out.push(`INFO ${k} => ${typeof v === 'string' ? v : JSON.stringify(v)}`);
window.__expect = (name, actual, expected) => {
  const ok = typeof expected === 'function' ? expected(actual) : Object.is(actual, expected);
  window.__out.push(
    ok ? `PASS ${name}` : `FAIL ${name}: got ${JSON.stringify(actual)}, expected ${typeof expected === 'function' ? expected.toString() : JSON.stringify(expected)}`
  );
};

// Capture clipboard writes instead of touching the real clipboard.
// __clip: text/plain of every copy. __html: its text/html, or null for a plain-text-only copy.
// Set __richFails = true to make the rich write throw (a browser without rich clipboard support).
window.__clip = [];
window.__html = [];
window.__richFails = false;
// Reading a Blob is async I/O that --virtual-time-budget doesn't wait for; remember string parts.
const NativeBlob = window.Blob;
window.Blob = class extends NativeBlob {
  constructor(parts = [], opts) {
    super(parts, opts);
    this.__text = parts.every((p) => typeof p === 'string') ? parts.join('') : null;
  }
};
Object.defineProperty(navigator, 'clipboard', {
  configurable: true,
  value: {
    writeText: async (t) => { window.__clip.push(t); window.__html.push(null); },
    write: async (items) => {
      if (window.__richFails) throw new DOMException('Rich clipboard not allowed', 'NotAllowedError');
      const item = items[0];
      const read = async (type) => {
        if (!item.types.includes(type)) return null;
        const blob = await item.getType(type);
        return blob.__text ?? blob.text();
      };
      window.__clip.push(await read('text/plain'));
      window.__html.push(await read('text/html'));
    },
  },
});

// Capture [WLC] console warnings.
window.__warns = [];
const origWarn = console.warn;
console.warn = (...args) => {
  window.__warns.push(args.map(String).join(' '));
  origWarn.apply(console, args);
};

window.__sleep = (ms) => new Promise((r) => setTimeout(r, ms));
window.__toastEl = () => document.querySelector('.wlc-toast');
window.__toast = () => window.__toastEl()?.textContent ?? '(none)';
window.__finish = () => {
  const pre = document.createElement('pre');
  pre.id = 'out';
  pre.textContent = '\n' + window.__out.join('\n') + '\n';
  document.body.appendChild(pre);
};
window.__fail = (e) => {
  window.__out.push(`FAIL uncaught: ${String((e && e.stack) || e)}`);
  window.__finish();
};
window.__load = (srcs) =>
  srcs.reduce(
    (p, src) =>
      p.then(
        () =>
          new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = res;
            s.onerror = () => rej(new Error(`failed to load ${src}`));
            document.body.appendChild(s);
          })
      ),
    Promise.resolve()
  );
window.addEventListener('error', (e) => window.__out.push(`FAIL page error: ${e.message}`));
