'use strict';
/* inventory.js - stock overview, category summary, quick stock adjustment */
(() => {
  let all = [], filter = '', adjustModal, current = null;

  function renderStats() {
    const units = all.reduce((s, p) => s + p.quantity, 0);
    const count = s => all.filter(p => p.stockStatus === s).length;
    document.getElementById('iUnits').textContent = units.toLocaleString(CURRENCY.locale);
    document.getElementById('iIn').textContent = count('IN_STOCK');
    document.getElementById('iLow').textContent = count('LOW_STOCK');
    document.getElementById('iOut').textContent = count('OUT_OF_STOCK');
  }
  function renderCategories() {
    const body = document.getElementById('catBody');
    const cats = distinctCategories(all);
    if (!cats.length) { body.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">No categories yet.</td></tr>'; return; }
    body.innerHTML = cats.map(c => {
      const items = all.filter(p => p.category.toLowerCase() === c.toLowerCase());
      return `<tr><td class="name-cell">${escapeHtml(c)}</td><td class="num">${items.length}</td>
        <td class="num">${items.reduce((s, p) => s + p.quantity, 0)}</td>
        <td class="num">${formatCurrency(items.reduce((s, p) => s + itemValue(p), 0))}</td></tr>`;
    }).join('');
  }
  function renderStock() {
    const body = document.getElementById('stockBody'), es = document.getElementById('stockEmpty');
    const list = all.filter(p => !filter || p.stockStatus === filter).sort((a, b) => a.quantity - b.quantity);
    const max = Math.max(20, ...all.map(p => p.quantity));
    body.innerHTML = list.map(p => {
      const color = p.stockStatus === 'IN_STOCK' ? 'var(--success)' : p.stockStatus === 'LOW_STOCK' ? 'var(--warning)' : 'var(--danger)';
      return `<tr><td class="id-cell">#${p.productId}</td><td class="name-cell">${escapeHtml(p.productName)}</td>
        <td><span class="cat-chip">${escapeHtml(p.category)}</span></td>
        <td class="num">${p.quantity}</td>
        <td style="min-width:110px"><div class="qty-bar"><span style="width:${Math.min(100, p.quantity / max * 100)}%;background:${color}"></span></div></td>
        <td>${stockBadge(p.stockStatus)}</td><td class="num">${formatCurrency(itemValue(p))}</td>
        <td class="text-end"><button class="btn btn-outline-primary btn-sm" data-id="${p.productId}"><i class="bi bi-arrow-repeat me-1"></i>Adjust</button></td></tr>`;
    }).join('');
    es.classList.toggle('d-none', list.length > 0);
    document.getElementById('stockCount').textContent = `${list.length} item${list.length === 1 ? '' : 's'}`;
  }
  async function load() {
    try { all = await apiFetch(API_BASE); renderStats(); renderCategories(); renderStock(); }
    catch (e) { toast(e.message, 'error'); document.getElementById('stockBody').innerHTML = `<tr><td colspan="8" class="text-center text-danger py-4">${escapeHtml(e.message)}</td></tr>`; }
  }
  document.addEventListener('DOMContentLoaded', () => {
    adjustModal = new bootstrap.Modal(document.getElementById('adjustModal'));
    document.getElementById('iFilter').addEventListener('change', e => { filter = e.target.value; renderStock(); });
    document.getElementById('stockBody').addEventListener('click', e => {
      const b = e.target.closest('button[data-id]'); if (!b) return;
      current = all.find(p => p.productId === Number(b.dataset.id)); if (!current) return;
      document.getElementById('adjName').textContent = `#${current.productId} - ${current.productName}`;
      document.getElementById('adjQty').value = current.quantity;
      document.getElementById('adjQty').classList.remove('is-invalid');
      document.getElementById('adjPreview').innerHTML = stockBadge(current.stockStatus);
      adjustModal.show();
    });
    document.getElementById('adjQty').addEventListener('input', e => {
      const v = e.target.value;
      document.getElementById('adjPreview').innerHTML = (v === '' || Number(v) < 0 || !Number.isInteger(Number(v))) ? '-' : stockBadge(computeStatus(v));
    });
    document.getElementById('adjSave').addEventListener('click', async () => {
      const el = document.getElementById('adjQty'), v = el.value, q = Number(v);
      if (v === '' || !Number.isInteger(q) || q < 0) { el.classList.add('is-invalid'); return; }
      el.classList.remove('is-invalid');
      const btn = document.getElementById('adjSave'); btn.disabled = true;
      try {
        await apiFetch(`${API_BASE}/${current.productId}`, { method: 'PUT', body: JSON.stringify({
          productName: current.productName, category: current.category, description: current.description,
          price: current.price, quantity: q }) });
        adjustModal.hide(); toast('Stock updated.'); await load(); emitProductsChanged();
      } catch (err) { adjustModal.hide(); toast(err.message, 'error'); }
      finally { btn.disabled = false; }
    });
    load();
  });
})();
