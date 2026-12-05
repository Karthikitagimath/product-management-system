'use strict';
/* reports.js - category / price / stock reports */
(() => {
  function table(list) {
    if (!list.length) return '<div class="empty-state"><i class="bi bi-clipboard-x"></i><h3>No matching products</h3><p>No records match these criteria.</p></div>';
    const total = list.reduce((s, p) => s + itemValue(p), 0);
    return `<div class="summary-strip"><span>Products: <strong>${list.length}</strong></span>
        <span>Total units: <strong>${list.reduce((s, p) => s + p.quantity, 0)}</strong></span>
        <span>Inventory value: <strong>${formatCurrency(total)}</strong></span></div>
      <div class="table-responsive"><table class="table table-hover pms-table"><thead><tr>
        <th>ID</th><th>Product Name</th><th>Category</th><th class="num">Price</th><th class="num">Qty</th><th>Stock Status</th></tr></thead><tbody>
        ${list.map(p => `<tr><td class="id-cell">#${p.productId}</td><td class="name-cell">${escapeHtml(p.productName)}</td>
          <td><span class="cat-chip">${escapeHtml(p.category)}</span></td><td class="num">${formatCurrency(p.price)}</td>
          <td class="num">${p.quantity}</td><td>${stockBadge(p.stockStatus)}</td></tr>`).join('')}
        </tbody></table></div>`;
  }
  async function run(btn, out, url) {
    btn.disabled = true;
    out.innerHTML = '<div class="p-4 text-center text-muted"><span class="spinner-border spinner-border-sm me-2"></span>Generating report...</div>';
    try { out.innerHTML = table(await apiFetch(url)); out.classList.add('fade-in'); }
    catch (e) { out.innerHTML = `<div class="alert alert-danger m-3" role="alert">${escapeHtml(e.message)}</div>`; }
    finally { btn.disabled = false; }
  }
  document.addEventListener('DOMContentLoaded', async () => {
    const sel = document.getElementById('rCategory');
    try {
      const cats = distinctCategories(await apiFetch(API_BASE));
      sel.innerHTML = '<option value="">Select a category</option>' + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    } catch (e) { toast(e.message, 'error'); }

    document.getElementById('catForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!sel.value) { sel.classList.add('is-invalid'); return; }
      sel.classList.remove('is-invalid');
      run(document.getElementById('catBtn'), document.getElementById('catOut'), `${API_BASE}/reports/category?category=${encodeURIComponent(sel.value)}`);
    });
    sel.addEventListener('change', () => sel.classList.remove('is-invalid'));

    document.getElementById('priceForm').addEventListener('submit', e => {
      e.preventDefault();
      const minEl = document.getElementById('rMin'), maxEl = document.getElementById('rMax');
      [minEl, maxEl].forEach(x => x.classList.remove('is-invalid'));
      const min = minEl.value, max = maxEl.value; let ok = true;
      if (min === '' || Number(min) < 0) { minEl.classList.add('is-invalid'); ok = false; }
      if (max === '' || Number(max) < 0) { maxEl.classList.add('is-invalid'); ok = false; }
      if (ok && Number(min) > Number(max)) { minEl.classList.add('is-invalid'); maxEl.classList.add('is-invalid');
        document.getElementById('priceErr').textContent = 'Minimum price cannot exceed maximum price.'; ok = false; }
      else document.getElementById('priceErr').textContent = 'Enter a valid price.';
      if (!ok) return;
      run(document.getElementById('priceBtn'), document.getElementById('priceOut'),
        `${API_BASE}/reports/price?minPrice=${encodeURIComponent(min)}&maxPrice=${encodeURIComponent(max)}`);
    });

    document.getElementById('stockForm').addEventListener('submit', e => {
      e.preventDefault();
      run(document.getElementById('stockBtn'), document.getElementById('stockOut'),
        `${API_BASE}/reports/stock?status=${encodeURIComponent(document.getElementById('rStatus').value)}`);
    });
  });
})();
