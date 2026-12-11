/* InvoiceKit business module: invoices CRUD (line items / tax / currency) + overdue reminder drafting
   (Gemini BYOK, 3 tones) + CSV accounting export + print-ready HTML export + soft limits.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   ctx.db / ctx.gemini / ctx.settings / ctx.limit are attached by earlier factory modules.
   Manual-entry and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'invoices',
  title: 'Invoices',
  order: 70,
  async init(ctx) {
    const api = makeInvoices(ctx.config, ctx);
    ctx.invoices = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeInvoices(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'invoicekit_manual_', max: cfg.manualMax || 5 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'invoicekit_ai_', max: 20 });
  let editingId = null;

  const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
  const STATUSES = ['draft', 'sent', 'paid', 'overdue'];
  const TONES = ['gentle', 'firm', 'urgent'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function n(v) { const x = Number(v); return isFinite(x) ? x : 0; }
  function sym(cur) { return cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : (cur || 'USD') + ' '; }
  function money(v, cur) { return sym(cur) + (Number(v) || 0).toFixed(2); }
  function nextNumber() { return 'INV-' + String(Date.now()).slice(-8); }

  function calcTotals(rec) {
    const subtotal = (rec.lines || []).reduce((a, l) => a + n(l.qty) * n(l.rate), 0);
    const tax = subtotal * (n(rec.taxRate) / 100);
    const discount = n(rec.discount);
    return { subtotal, tax, discount, total: subtotal + tax - discount };
  }

  async function list() {
    const rows = await ctx.db.getAll('invoices');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function add(rec) {
    if (!ctx.pro.isPro() && !manualLimit.canUse()) {
      return { ok: false, error: 'Manual-entry limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
    }
    rec = Object.assign({ source: 'manual', status: 'draft', issueDate: today(), createdAt: nowIso(), updatedAt: nowIso() }, rec);
    const t = calcTotals(rec);
    rec.subtotal = t.subtotal; rec.tax = t.tax; rec.total = t.total;
    if (!rec.number) rec.number = nextNumber();
    const id = await ctx.db.add('invoices', rec);
    manualLimit.recordUsage();
    return { ok: true, id };
  }

  async function update(id, changes) {
    changes.updatedAt = nowIso();
    const t = calcTotals(changes);
    changes.subtotal = t.subtotal; changes.tax = t.tax; changes.total = t.total;
    return ctx.db.update('invoices', id, changes);
  }

  async function remove(id) { return ctx.db.remove('invoices', id); }

  async function generate(rec, tone, opts) {
    opts = opts || {};
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI generation limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const input = 'Tone: ' + tone + '.\nInvoice ' + rec.number + ' to ' + (rec.client || 'client') +
      ', total ' + money(rec.total, rec.currency) + ', due ' + rec.dueDate + '.';
    const r = await ctx.gemini.extract(input, { apiKey: key, mock: !!opts.mock, provider: 'gemini' });
    if (!r.ok) return r;
    aiLimit.recordUsage();
    return r;
  }

  async function testKey() {
    return (ctx.settings && ctx.settings.getKey())
      ? ctx.gemini.testConnection(ctx.settings.getKey())
      : { ok: false, message: 'No key. Add your Gemini key in Settings.' };
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>Invoices</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($19)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3 data-x="formTitle">New invoice</h3>' +
        '<div class="grid2">' +
          '<label><span>Client</span><input data-x="client" placeholder="Acme Studio" /></label>' +
          '<label><span>Client email</span><input data-x="clientEmail" placeholder="billing@acme.com" /></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Currency</span><select data-x="currency">' + CURRENCIES.map((c) => '<option value="' + c + '">' + c + '</option>').join('') + '</select></label>' +
          '<label><span>Status</span><select data-x="status">' + STATUSES.map((s) => '<option value="' + s + '">' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>').join('') + '</select></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Issue date</span><input data-x="issueDate" type="date" /></label>' +
          '<label><span>Due date</span><input data-x="dueDate" type="date" /></label>' +
        '</div>' +
        '<label><span>Line items</span></label>' +
        '<div class="lines" data-x="lines"></div>' +
        '<button class="ghost" data-x="addLine">Add line</button>' +
        '<div class="grid2">' +
          '<label><span>Tax rate (%)</span><input data-x="taxRate" type="number" min="0" step="0.01" value="0" /></label>' +
          '<label><span>Discount (amount)</span><input data-x="discount" type="number" min="0" step="0.01" value="0" /></label>' +
        '</div>' +
        '<label><span>Notes</span><textarea data-x="notes" rows="2" placeholder="Payment terms, bank details..."></textarea></label>' +
        '<div class="row"><span class="muted small" data-x="calc"></span></div>' +
        '<div class="row"><button class="primary" data-x="save">Save invoice</button>' +
        '<button class="ghost" data-x="cancel" hidden>Cancel edit</button></div>' +
        '<p class="muted small" data-x="formNote"></p>' +
      '</div>' +
      '<div class="panel narrow add-form" data-x="reminderBox" hidden>' +
        '<h3>Overdue reminder draft</h3>' +
        '<label><span>Tone</span><select data-x="tone">' + TONES.map((t) => '<option value="' + t + '">' + t.charAt(0).toUpperCase() + t.slice(1) + '</option>').join('') + '</select></label>' +
        '<label><span>Subject</span><input data-x="subject" /></label>' +
        '<label><span>Body</span><textarea data-x="body" rows="4"></textarea></label>' +
        '<div class="row"><button class="primary" data-x="copy">Copy email</button>' +
        '<button class="ghost" data-x="closeReminder">Close</button></div>' +
        '<p class="muted small" data-x="reminderNote"></p>' +
      '</div>' +
      '<div class="panel narrow"><h3>Invoice list</h3><div data-x="list"></div></div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    const refresh = () => { renderLimits(); renderList(); };
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — manual: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const linesBox = q('lines');
    const addLineRow = (l) => {
      l = l || {};
      const row = document.createElement('div');
      row.className = 'line-row';
      row.innerHTML = '<input data-l="desc" placeholder="Description" value="' + esc(l.desc || '') + '" />' +
        '<input data-l="qty" type="number" min="0" step="0.01" placeholder="Qty" value="' + esc(l.qty != null ? l.qty : 1) + '" />' +
        '<input data-l="rate" type="number" min="0" step="0.01" placeholder="Rate" value="' + esc(l.rate != null ? l.rate : '') + '" />' +
        '<button class="ghost" data-l="rm" title="Remove line">x</button>';
      row.querySelector('[data-l="rm"]').addEventListener('click', () => { row.remove(); renderCalc(); });
      for (const inp of row.querySelectorAll('input')) inp.addEventListener('input', renderCalc);
      linesBox.appendChild(row);
    };
    const collectLines = () => Array.from(linesBox.querySelectorAll('.line-row')).map((row) => ({
      desc: row.querySelector('[data-l="desc"]').value.trim(),
      qty: n(row.querySelector('[data-l="qty"]').value),
      rate: n(row.querySelector('[data-l="rate"]').value)
    })).filter((l) => l.desc || l.qty || l.rate);
    const renderCalc = () => {
      const t = calcTotals({ lines: collectLines(), taxRate: n(q('taxRate').value), discount: n(q('discount').value) });
      q('calc').textContent = 'Subtotal ' + money(t.subtotal, q('currency').value) + ' · Tax ' + money(t.tax, q('currency').value) +
        ' · Discount ' + money(t.discount, q('currency').value) + ' · Total ' + money(t.total, q('currency').value);
    };
    const clearForm = () => {
      q('client').value = ''; q('clientEmail').value = ''; q('currency').value = 'USD';
      q('status').value = 'draft'; q('issueDate').value = today(); q('dueDate').value = today();
      q('taxRate').value = '0'; q('discount').value = '0'; q('notes').value = '';
      linesBox.innerHTML = ''; addLineRow(); renderCalc();
      q('formTitle').textContent = 'New invoice'; q('cancel').hidden = true; q('formNote').textContent = ''; editingId = null;
    };
    const fillForm = (r) => {
      q('client').value = r.client || ''; q('clientEmail').value = r.clientEmail || '';
      q('currency').value = r.currency || 'USD'; q('status').value = r.status || 'draft';
      q('issueDate').value = r.issueDate || today(); q('dueDate').value = r.dueDate || today();
      q('taxRate').value = r.taxRate != null ? r.taxRate : 0; q('discount').value = r.discount != null ? r.discount : 0;
      q('notes').value = r.notes || '';
      linesBox.innerHTML = '';
      const ls = r.lines && r.lines.length ? r.lines : [{}];
      ls.forEach(addLineRow);
      renderCalc();
    };
    const save = async () => {
      const rec = {
        client: q('client').value.trim(), clientEmail: q('clientEmail').value.trim(),
        currency: q('currency').value, status: q('status').value,
        issueDate: q('issueDate').value || today(), dueDate: q('dueDate').value || today(),
        taxRate: n(q('taxRate').value), discount: n(q('discount').value), notes: q('notes').value.trim(),
        lines: collectLines()
      };
      if (!rec.client) { q('formNote').textContent = 'Enter a client name.'; return; }
      if (!rec.lines.length) { q('formNote').textContent = 'Add at least one line item.'; return; }
      if (editingId != null) { await update(editingId, rec); q('formNote').textContent = 'Updated.'; }
      else {
        const r = await add(rec);
        if (!r.ok) { q('formNote').textContent = r.error; return; }
        q('formNote').textContent = 'Saved.';
      }
      clearForm(); refresh();
    };
    const printHtml = (r) => {
      const t = calcTotals(r);
      const rowsHtml = (r.lines || []).map((l) => '<tr><td>' + esc(l.desc) + '</td><td class="num">' + n(l.qty) + '</td><td class="num">' + money(n(l.rate), r.currency) + '</td><td class="num">' + money(n(l.qty) * n(l.rate), r.currency) + '</td></tr>').join('');
      const doc = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Invoice ' + esc(r.number) + '</title>' +
        '<style>body{font-family:Segoe UI,Arial,sans-serif;max-width:720px;margin:40px auto;color:#111}h1{font-size:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}td.num{text-align:right}th.num{text-align:right}.tot{margin-top:12px;text-align:right;line-height:1.6}</style></head><body>' +
        '<h1>Invoice ' + esc(r.number) + '</h1>' +
        '<p><strong>' + esc(r.client) + '</strong><br>' + esc(r.clientEmail || '') + '</p>' +
        '<p>Issued: ' + esc(r.issueDate) + ' · Due: ' + esc(r.dueDate) + ' · Status: ' + esc(r.status) + '</p>' +
        '<table><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>' +
        rowsHtml + '</tbody></table>' +
        '<div class="tot">Subtotal: ' + money(t.subtotal, r.currency) + '<br>Tax (' + n(r.taxRate) + '%): ' + money(t.tax, r.currency) +
        '<br>Discount: ' + money(t.discount, r.currency) + '<br><strong>Total: ' + money(t.total, r.currency) + '</strong></div>' +
        (r.notes ? '<p><em>' + esc(r.notes) + '</em></p>' : '') +
        '</body></html>';
      const blob = new Blob([doc], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'invoice-' + (r.number || 'export') + '.html';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const renderList = async () => {
      const rows = await list();
      const box = q('list');
      if (!rows.length) { box.innerHTML = '<p class="empty">No invoices yet. Add one above.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>Number</th><th>Client</th><th>Total</th><th>Status</th><th>Due</th><th></th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td>' + esc(r.number) + '</td><td>' + esc(r.client) + '</td><td>' + money(r.total, r.currency) +
          '</td><td>' + esc(r.status) + '</td><td>' + esc(r.dueDate) + '</td>' +
          '<td><button class="btn-inline" data-edit="' + r.id + '">Edit</button>' +
          (r.status === 'overdue' ? '<button class="btn-inline" data-remind="' + r.id + '">Reminder</button>' : '') +
          '<button class="btn-inline" data-print="' + r.id + '">HTML</button>' +
          '<button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', async () => {
        const r = await ctx.db.get('invoices', Number(b.dataset.edit));
        if (!r) return;
        editingId = Number(b.dataset.edit); fillForm(r);
        q('formTitle').textContent = 'Edit invoice #' + r.id; q('cancel').hidden = false;
        el.scrollIntoView({ behavior: 'smooth' });
      }));
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this invoice?')) return;
        await remove(Number(b.dataset.del)); refresh();
      }));
      box.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', async () => {
        const r = await ctx.db.get('invoices', Number(b.dataset.print));
        if (r) printHtml(r);
      }));
      box.querySelectorAll('[data-remind]').forEach((b) => b.addEventListener('click', async () => {
        const r = await ctx.db.get('invoices', Number(b.dataset.remind));
        if (!r) return;
        q('reminderBox').hidden = false;
        q('reminderNote').textContent = 'Drafting (tone: ' + q('tone').value + ')...';
        const res = await generate(r, q('tone').value, { mock: false });
        if (!res.ok) { q('reminderNote').textContent = res.error; return; }
        q('subject').value = res.data.subject || '';
        q('body').value = res.data.body || '';
        q('reminderNote').textContent = 'Drafted. Edit if needed, then copy.';
      }));
    };

    q('addLine').addEventListener('click', () => { addLineRow(); renderCalc(); });
    q('taxRate').addEventListener('input', renderCalc);
    q('discount').addEventListener('input', renderCalc);
    q('currency').addEventListener('change', renderCalc);
    q('save').addEventListener('click', save);
    q('cancel').addEventListener('click', () => { clearForm(); });
    q('closeReminder').addEventListener('click', () => { q('reminderBox').hidden = true; });
    q('copy').addEventListener('click', async () => {
      const text = 'Subject: ' + q('subject').value + '\n\n' + q('body').value;
      try { await navigator.clipboard.writeText(text); q('reminderNote').textContent = 'Copied to clipboard.'; }
      catch (e) { q('reminderNote').textContent = 'Copy failed — select and copy manually.'; }
    });
    clearForm();
    refresh();
  }

  return { list, add, update, remove, generate, testKey, render, calcTotals, limits: { manual: manualLimit, ai: aiLimit } };
}
