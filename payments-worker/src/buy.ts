// Checkout page for LinkLasso Pro (linklasso.fodylabs.com/buy): the only page that loads Paddle.js.
import { PRO_PRICE_USD } from './pay';

const PRICE = `$${PRO_PRICE_USD}`;

export function buyPage(o: { configured: boolean; clientToken?: string; priceId?: string; environment?: string }): string {
  const live = o.configured;
  const cfg = JSON.stringify({ token: o.clientToken, price: o.priceId, env: o.environment }).replace(/</g, '\\u003c');

  const script = live
    ? `<script src="https://cdn.paddle.com/paddle/v2/paddle.js"></script>
<script>
(function () {
  var C = ${cfg};
  var msg = document.getElementById('msg'), payBtn = document.getElementById('payBtn'), box = document.getElementById('payBox');
  function say(t) { msg.textContent = t; }
  function el(tag, text, cls) { var e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; }
  function renderKey(token, already) {
    var h = el('h2', already ? 'You already have Pro' : 'Your Pro license');
    var p = el('p', already ? 'Your license key — copy it into the extension if you ever need to re-activate:' : 'Copy this key into the LinkLasso extension (Options → Pro).');
    var code = el('code', token), cp = el('button', 'Copy key');
    code.style.cssText = 'display:block;word-break:break-all;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:10px 0';
    cp.className = 'btn primary'; cp.onclick = function () { try { navigator.clipboard.writeText(token); cp.textContent = 'Copied'; } catch (e) {} };
    box.replaceChildren(h, p, code, cp);
    box.style.visibility = 'visible';
  }
  function done(txn, token) {
    try { if (txn) localStorage.setItem('linklasso_txn', txn); if (token) localStorage.setItem('linklasso_license', token); } catch (e) {}
    renderKey(token, false);
  }
  var claimed = false, pendingTxn = null;
  function claim(txn, tries) {
    if (claimed) return;
    say('Claiming your license…');
    fetch('/api/claim?txn=' + encodeURIComponent(txn)).then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); }).then(function (x) {
      if (x.s === 200 && x.d.token) { claimed = true; done(txn, x.d.token); return; }
      if ((x.s === 202 || x.s === 502) && tries < 20) { setTimeout(function () { claim(txn, tries + 1); }, 2000); return; }
      say('Could not claim the license. Use Restore below with your transaction id (' + txn + ').');
    }).catch(function (err) { console.error('[linklasso] claim error', err); if (tries < 20) { setTimeout(function () { claim(txn, tries + 1); }, 2000); } else { say('Could not claim the license. Use Restore below.'); } });
  }
  function txnOf(e) { return (e && e.data && (e.data.transaction_id || (e.data.transaction && e.data.transaction.id))) || null; }
  if (window.Paddle) {
    if (C.env === 'sandbox') Paddle.Environment.set('sandbox');
    Paddle.Initialize({ token: C.token, eventCallback: function (e) {
      try { console.log('[linklasso] event', e && e.name, e && e.data && e.data.status, e && e.data && e.data.transaction_id); } catch (err) {}
      if (!e) return;
      var tx = txnOf(e);
      if (e.name === 'checkout.completed') {
        if (tx) { pendingTxn = tx; try { localStorage.setItem('linklasso_txn', tx); } catch (err) {} claim(tx, 0); }
      } else if (e.name === 'checkout.updated' && e.data && e.data.status === 'completed') {
        if (tx && !pendingTxn) { pendingTxn = tx; try { localStorage.setItem('linklasso_txn', tx); } catch (err) {} claim(tx, 0); }
      } else if (e.name === 'checkout.closed') {
        if (pendingTxn && !claimed) claim(pendingTxn, 0);
      }
    } });
  }
  payBtn.onclick = function () {
    if (!window.Paddle) { say('Checkout failed to load. Refresh and try again.'); return; }
    Paddle.Checkout.open({ items: [{ priceId: C.price, quantity: 1 }], settings: { displayMode: 'overlay' } });
  };
  document.getElementById('restoreBtn').onclick = function () { var v = document.getElementById('txn').value.trim(); if (/^txn_[a-z0-9]+$/.test(v)) claim(v, 0); else say('Enter a transaction id (txn_…).'); };
  // Chrome Web Store extension id (matches the OAuth client "Item ID"); update on publish.
  var EXT_ID = 'hkigdobahblmmpdljalljhopecbagiei';
  function renderAlreadyPro() {
    var h = el('h2', 'You already have Pro');
    var p = el('p', 'LinkLasso Pro is already active in this browser — no need to buy again.');
    box.replaceChildren(h, p);
    box.style.visibility = 'visible';
  }
  function showBuy() { box.style.visibility = 'visible'; }
  try {
    var savedKey = localStorage.getItem('linklasso_license');
    if (savedKey) {
      renderKey(savedKey, true);
    } else if (window.chrome && window.chrome.runtime && window.chrome.runtime.sendMessage) {
      window.chrome.runtime.sendMessage(EXT_ID, { type: 'pro-status' }, function (resp) {
        if (window.chrome && window.chrome.runtime && window.chrome.runtime.lastError) { showBuy(); return; }
        if (resp && resp.pro) renderAlreadyPro();
        else showBuy();
      });
    } else {
      showBuy();
    }
  } catch (e) { showBuy(); }
})();
</script>`
    : '';

  const main = `<main>
    <span class="eyebrow">LinkLasso Pro</span>
    <h1>Unlock LinkLasso Pro</h1>
    <p class="lead">Metadata enrichment, advanced filters, smart queue, and JSON / Google Sheets export — everything for SEO research. One-time payment, lifetime license.</p>
    <div class="box">
      ${!live
        ? `<p>Payments are not configured yet.</p><p><a class="btn" href="https://linklasso.fodylabs.com/">← Back to LinkLasso</a></p>`
        : `<div id="payBox" style="visibility:hidden">
        <p class="price">${PRICE} <small>USD · one-time</small></p>
        <button class="btn primary" id="payBtn" type="button">Buy Pro — ${PRICE}</button>
        <p id="msg" role="status"></p>
        <p class="muted">Payments handled by Paddle (merchant of record). No account required.</p>
        <h2>Already paid?</h2>
        <p class="muted">Enter your Paddle transaction id to restore your license key.</p>
        <p><input id="txn" type="text" placeholder="txn_…" autocomplete="off"><button class="btn" id="restoreBtn" type="button">Restore</button></p>
      </div>`}
    </div>
  </main>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Buy Pro — LinkLasso</title>
<link rel="icon" href="https://linklasso.fodylabs.com/favicon.svg" type="image/svg+xml">
<style>
:root{--ink:#111827;--muted:#6b7280;--line:#e5e7eb;--accent:#16a34a;--accent-2:#15803d;--bg:#f9fafb;--card:#fff}
*{box-sizing:border-box}
body{margin:0;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased}
main{max-width:640px;margin:0 auto;padding:48px 20px 64px}
.eyebrow{display:inline-block;font-size:13px;font-weight:600;color:var(--accent-2);background:#ecfdf3;padding:5px 12px;border-radius:999px}
h1{font-size:clamp(28px,5vw,40px);line-height:1.1;letter-spacing:-.02em;margin:14px 0 10px}
.lead{font-size:17px;color:var(--muted);margin:0 0 22px}
.box{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px;box-shadow:0 18px 40px rgba(15,23,42,.08)}
.price{font-size:40px;font-weight:800;margin:0 0 14px}
.price small{font-size:14px;font-weight:600;color:var(--muted)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:12px 20px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;cursor:pointer;text-decoration:none;margin:0 8px 8px 0}
.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.primary:hover{background:var(--accent-2)}
a{color:var(--accent-2)}
#msg{font-weight:600;min-height:1.5em}
.muted{color:var(--muted);font-size:14px}
input{font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);max-width:100%;width:300px;margin-right:8px}
h2{font-size:18px;margin:26px 0 6px}
</style>
</head>
<body>
${main}
${script}
</body>
</html>`;
}

