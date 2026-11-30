'use strict';
/* ==========================================================
   app.js - shared layout, API helper, toasts, form helpers,
   dashboard statistics.
   ========================================================== */
const API_BASE = '/api/v1/products';          // relative path: same Spring Boot server
const CURRENCY = { locale: 'en-IN', code: 'INR' };
const FIELD_MAP = { productName: 'Name', category: 'Category', description: 'Description', price: 'Price', quantity: 'Quantity' };

/* ---------------- Loading indicator ---------------- */
let loadingCount = 0;
function showLoading(on) {
  loadingCount = Math.max(0, loadingCount + (on ? 1 : -1));
  const el = document.getElementById('loader');
  if (el) el.classList.toggle('d-none', loadingCount === 0);
}

/* ---------------- Fetch wrapper ---------------- */
async function apiFetch(url, options = {}) {
  showLoading(true);
  try {
    const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
    if (res.status === 204) return null;
    const text = await res.text();
    let body = null;
    if (text) { try { body = JSON.parse(text); } catch (e) { body = null; } }
    if (!res.ok) {
      const err = new Error((body && body.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.fieldErrors = (body && body.errors) || null;
      throw err;
    }
    return body;
  } catch (e) {
    if (e instanceof TypeError) {            // network failure
      const err = new Error('Cannot reach the server. Please check that the application is running.');
      err.status = 0;
      throw err;
    }
    throw e;
  } finally {
    showLoading(false);
  }
}

/* ---------------- Helpers ---------------- */
function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function formatCurrency(n) {
  return new Intl.NumberFormat(CURRENCY.locale, { style: 'currency', currency: CURRENCY.code, minimumFractionDigits: 2 }).format(Number(n) || 0);
}
function formatDate(s) {
  if (!s) return '-';
  const d = new Date(s);
  return isNaN(d) ? '-' : d.toLocaleString(CURRENCY.locale, { dateStyle: 'medium', timeStyle: 'short' });
}
function computeStatus(q) {                   // preview only - the server is the source of truth
  q = Number(q);
  if (q > 10) return 'IN_STOCK';
  if (q >= 1) return 'LOW_STOCK';
  return 'OUT_OF_STOCK';
}
function stockBadge(status) {
  const map = { IN_STOCK: ['stock-in', 'In Stock'], LOW_STOCK: ['stock-low', 'Low Stock'], OUT_OF_STOCK: ['stock-out', 'Out of Stock'] };
  const [cls, label] = map[status] || ['stock-low', status || '-'];
  return `<span class="stock-badge ${cls}">${label}</span>`;
}
function itemValue(p) { return Math.round(Number(p.price) * 100) * Number(p.quantity) / 100; }
function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function distinctCategories(list) {
  return [...new Set(list.map(p => p.category))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}
function getSettings() {
  try { return { pageSize: 10, ...(JSON.parse(localStorage.getItem('pms.settings')) || {}) }; }
  catch (e) { return { pageSize: 10 }; }
}
function emitProductsChanged() { document.dispatchEvent(new CustomEvent('products:changed')); }

/* ---------------- Toasts ---------------- */
function toast(message, type = 'success') {
  const host = document.getElementById('toastHost');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast align-items-center ${type === 'success' ? 'toast-ok' : 'toast-err'}`;
  el.setAttribute('role', type === 'success' ? 'status' : 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body d-flex gap-2 align-items-start">
    <i class="bi ${type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'}"></i><span>${escapeHtml(message)}</span></div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  host.appendChild(el);
  const t = new bootstrap.Toast(el, { delay: type === 'success' ? 3500 : 6000 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
}

/* ---------------- Product form (shared by add form + edit modal) ---------------- */
function productFormFields(p) {
  return `
  <div class="row g-3">
    <div class="col-md-6">
      <label class="form-label" for="${p}Name">Product Name <span class="text-danger">*</span></label>
      <input id="${p}Name" class="form-control" maxlength="100" placeholder="e.g. Wireless Ergonomic Mouse" autocomplete="off" required>
      <div class="invalid-feedback"></div>
    </div>
    <div class="col-md-6">
      <label class="form-label" for="${p}Category">Category <span class="text-danger">*</span></label>
      <input id="${p}Category" class="form-control" list="${p}CategoryList" maxlength="100" placeholder="e.g. Electronics" autocomplete="off" required>
      <datalist id="${p}CategoryList"></datalist>
      <div class="invalid-feedback"></div>
    </div>
    <div class="col-12">
      <label class="form-label" for="${p}Description">Description</label>
      <textarea id="${p}Description" class="form-control" rows="3" maxlength="500" placeholder="Short description of the product (optional)"></textarea>
      <div class="d-flex justify-content-between"><div class="invalid-feedback d-block"></div><div class="form-text"><span id="${p}DescCount">0</span>/500</div></div>
    </div>
    <div class="col-md-4">
      <label class="form-label" for="${p}Price">Price <span class="text-danger">*</span></label>
      <div class="input-group has-validation">
        <span class="input-group-text">&#8377;</span>
        <input id="${p}Price" type="number" class="form-control" min="0.01" step="0.01" placeholder="0.00" inputmode="decimal" required>
        <div class="invalid-feedback"></div>
      </div>
    </div>
    <div class="col-md-4">
      <label class="form-label" for="${p}Quantity">Quantity <span class="text-danger">*</span></label>
      <input id="${p}Quantity" type="number" class="form-control" min="0" step="1" placeholder="0" inputmode="numeric" required>
      <div class="invalid-feedback"></div>
    </div>
    <div class="col-md-4">
      <label class="form-label">Stock Status <span class="form-text">(automatic)</span></label>
      <div class="status-preview" id="${p}StatusPreview" aria-live="polite"><span class="text-muted">Enter quantity</span></div>
    </div>
  </div>
  <div class="alert alert-danger d-none mt-3 mb-0" id="${p}Alert" role="alert"></div>`;
}
function fieldEl(prefix, key) { return document.getElementById(prefix + FIELD_MAP[key]); }
function bindProductForm(prefix) {
  const q = document.getElementById(prefix + 'Quantity');
  const d = document.getElementById(prefix + 'Description');
  q.addEventListener('input', () => updateStatusPreview(prefix));
  d.addEventListener('input', () => { document.getElementById(prefix + 'DescCount').textContent = d.value.length; });
  Object.keys(FIELD_MAP).forEach(k => fieldEl(prefix, k).addEventListener('input', () => clearFieldError(prefix, k)));
}
function updateStatusPreview(prefix) {
  const v = document.getElementById(prefix + 'Quantity').value;
  const el = document.getElementById(prefix + 'StatusPreview');
  el.innerHTML = (v === '' || isNaN(v) || Number(v) < 0) ? '<span class="text-muted">Enter quantity</span>' : stockBadge(computeStatus(v));
}
function readProductForm(prefix) {
  const price = document.getElementById(prefix + 'Price').value;
  const qty = document.getElementById(prefix + 'Quantity').value;
  return {
    productName: document.getElementById(prefix + 'Name').value.trim(),
    category: document.getElementById(prefix + 'Category').value.trim(),
    description: document.getElementById(prefix + 'Description').value.trim() || null,
    price: price === '' ? null : Number(price),
    quantity: qty === '' ? null : Number(qty)
  };
}
function fillProductForm(prefix, p) {
  document.getElementById(prefix + 'Name').value = p.productName ?? '';
  document.getElementById(prefix + 'Category').value = p.category ?? '';
  document.getElementById(prefix + 'Description').value = p.description ?? '';
  document.getElementById(prefix + 'Price').value = p.price ?? '';
  document.getElementById(prefix + 'Quantity').value = p.quantity ?? '';
  document.getElementById(prefix + 'DescCount').textContent = (p.description || '').length;
  updateStatusPreview(prefix);
}
function setFieldError(prefix, key, msg) {
  const el = fieldEl(prefix, key);
  el.classList.add('is-invalid');
  const fb = el.parentElement.querySelector('.invalid-feedback') || el.closest('.col-md-4, .col-md-6, .col-12').querySelector('.invalid-feedback');
  if (fb) fb.textContent = msg;
}
function clearFieldError(prefix, key) { fieldEl(prefix, key).classList.remove('is-invalid'); }
function clearFormErrors(prefix) {
  Object.keys(FIELD_MAP).forEach(k => clearFieldError(prefix, k));
  const a = document.getElementById(prefix + 'Alert'); if (a) a.classList.add('d-none');
}
function showFormAlert(prefix, msg) {
  const a = document.getElementById(prefix + 'Alert'); a.textContent = msg; a.classList.remove('d-none');
}
function resetProductForm(prefix) {
  ['Name', 'Category', 'Description', 'Price', 'Quantity'].forEach(s => document.getElementById(prefix + s).value = '');
  document.getElementById(prefix + 'DescCount').textContent = '0';
  clearFormErrors(prefix); updateStatusPreview(prefix);
}
/** Client-side validation (the server enforces the same rules again). Returns true when valid. */
function validateProductForm(prefix) {
  clearFormErrors(prefix);
  const v = readProductForm(prefix);
  let first = null;
  const fail = (k, m) => { setFieldError(prefix, k, m); first = first || fieldEl(prefix, k); };
  if (!v.productName) fail('productName', 'Product name is required.');
  else if (v.productName.length > 100) fail('productName', 'Product name must not exceed 100 characters.');
  if (!v.category) fail('category', 'Category is required.');
  else if (v.category.length > 100) fail('category', 'Category must not exceed 100 characters.');
  if (v.description && v.description.length > 500) fail('description', 'Description must not exceed 500 characters.');
  const rawPrice = document.getElementById(prefix + 'Price').value;
  if (v.price === null || isNaN(v.price)) fail('price', 'Price is required.');
  else if (v.price <= 0) fail('price', 'Price must be greater than zero.');
  else if (!/^\d+(\.\d{1,2})?$/.test(rawPrice)) fail('price', 'Use at most 2 decimal places.');
  else if (v.price > 99999999.99) fail('price', 'Price is too large.');
  if (v.quantity === null || isNaN(v.quantity)) fail('quantity', 'Quantity is required.');
  else if (!Number.isInteger(v.quantity)) fail('quantity', 'Quantity must be a whole number.');
  else if (v.quantity < 0) fail('quantity', 'Quantity cannot be negative.');
  if (first) first.focus();
  return !first;
}
/** Maps a server error (400 field errors / 409 duplicate) onto the form. */
function showServerErrors(prefix, err) {
  if (err.fieldErrors) {
    Object.entries(err.fieldErrors).forEach(([k, m]) => { if (FIELD_MAP[k]) setFieldError(prefix, k, m); });
  }
  if (err.status === 409) setFieldError(prefix, 'productName', err.message);
  showFormAlert(prefix, err.message);
}
function fillCategoryLists(categories) {
  document.querySelectorAll('datalist[id$="CategoryList"]').forEach(dl => {
    dl.innerHTML = categories.map(c => `<option value="${escapeHtml(c)}"></option>`).join('');
  });
}

/* ---------------- Layout (sidebar, topbar, modals) ---------------- */
const NAV = [
  { key: 'dashboard', href: 'index.html', icon: 'bi-grid-1x2', label: 'Dashboard' },
  { key: 'products', href: 'products.html', icon: 'bi-box-seam', label: 'All Products' },
  { key: 'add', href: 'products.html#add', icon: 'bi-plus-circle', label: 'Add New Product' },
  { key: 'categories', href: 'inventory.html#categories', icon: 'bi-tags', label: 'Categories' },
  { key: 'inventory', href: 'inventory.html', icon: 'bi-boxes', label: 'Inventory' },
  { key: 'reports', href: 'reports.html', icon: 'bi-bar-chart-line', label: 'Product Reports' }
];
function activeKey() {
  const page = document.body.dataset.page, h = location.hash;
  if (page === 'products' && h === '#add') return 'add';
  if (page === 'inventory' && h === '#categories') return 'categories';
  return page;
}
function renderSidebar() {
  const sb = document.getElementById('sidebar'); if (!sb) return;
  const active = activeKey();
  sb.innerHTML = `
    <a class="sidebar-brand" href="index.html" aria-label="Product Management home">
      <span class="brand-mark"><i class="bi bi-gem"></i></span>
      <span><span class="brand-name d-block">Inventra</span><span class="brand-sub">Product Management</span></span>
    </a>
    <div class="sidebar-label">Menu</div>
    <nav class="sidebar-nav" aria-label="Main navigation">
      ${NAV.map(n => `<a class="nav-item-link ${n.key === active ? 'active' : ''}" href="${n.href}" ${n.key === active ? 'aria-current="page"' : ''}>
        <i class="bi ${n.icon}"></i><span>${n.label}</span></a>`).join('')}
      <div class="sidebar-label px-2 pt-3">System</div>
      <button type="button" class="nav-item-link" data-bs-toggle="modal" data-bs-target="#settingsModal"><i class="bi bi-gear"></i><span>Settings</span></button>
    </nav>
    <div class="sidebar-footer">&copy; ${new Date().getFullYear()} Inventra &middot; v1.0</div>`;
}
function renderTopbar() {
  const tb = document.getElementById('topbar'); if (!tb) return;
  const title = document.body.dataset.title || 'Dashboard';
  const crumb = document.body.dataset.crumb || title;
  tb.innerHTML = `
    <button class="icon-btn d-lg-none" id="menuToggle" aria-label="Toggle navigation menu"><i class="bi bi-list fs-5"></i></button>
    <div class="me-auto">
      <h1 class="topbar-title">${escapeHtml(title)}</h1>
      <nav aria-label="breadcrumb"><ol class="breadcrumb">
        <li class="breadcrumb-item"><a href="index.html">Home</a></li>
        <li class="breadcrumb-item active" aria-current="page">${escapeHtml(crumb)}</li></ol></nav>
    </div>
    <form class="topbar-search" id="topSearchForm" role="search">
      <i class="bi bi-search"></i>
      <input type="search" id="topSearch" class="form-control" placeholder="Search products" aria-label="Search products">
      <span class="kbd">Ctrl K</span>
    </form>
    <div class="dropdown">
      <button class="icon-btn" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-label="Notifications" id="notifBtn">
        <i class="bi bi-bell"></i><span class="notif-dot d-none" id="notifCount">0</span></button>
      <div class="dropdown-menu dropdown-menu-end p-0" style="width:320px">
        <div class="px-3 py-2 border-bottom fw-semibold" style="color:var(--forest)">Stock alerts</div>
        <div id="notifList" class="list-group list-group-flush"><div class="p-3 text-muted small">Loading...</div></div>
      </div>
    </div>
    <div class="profile">
      <div class="avatar" aria-hidden="true">AD</div>
      <div class="profile-meta"><div class="profile-name">Administrator</div><div class="profile-role">Store Admin</div></div>
    </div>`;
  document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
  document.getElementById('topSearchForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('topSearch').value.trim();
    location.href = 'products.html' + (v ? '?search=' + encodeURIComponent(v) : '');
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); document.getElementById('topSearch').focus(); }
  });
}
async function loadNotifications() {
  const list = document.getElementById('notifList'); if (!list) return;
  try {
    const all = await apiFetch(API_BASE);
    const alerts = all.filter(p => p.stockStatus !== 'IN_STOCK').sort((a, b) => a.quantity - b.quantity);
    const badge = document.getElementById('notifCount');
    badge.textContent = alerts.length > 99 ? '99+' : alerts.length;
    badge.classList.toggle('d-none', alerts.length === 0);
    list.innerHTML = alerts.length === 0
      ? '<div class="p-3 text-muted small">All products are well stocked.</div>'
      : alerts.slice(0, 6).map(p => `<a class="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2" href="inventory.html">
          <span class="text-truncate">${escapeHtml(p.productName)}</span>${stockBadge(p.stockStatus)}</a>`).join('') +
        (alerts.length > 6 ? `<a class="list-group-item text-center small" href="reports.html">View all ${alerts.length} alerts</a>` : '');
  } catch (e) {
    list.innerHTML = `<div class="p-3 text-danger small">${escapeHtml(e.message)}</div>`;
  }
}
function injectGlobalUI() {
  document.body.insertAdjacentHTML('beforeend', `
    <div class="loader d-none" id="loader" role="progressbar" aria-label="Loading"></div>
    <div class="toast-container position-fixed top-0 end-0 p-3" id="toastHost" style="z-index:2100"></div>

    <div class="modal fade" id="settingsModal" tabindex="-1" aria-labelledby="settingsTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
        <div class="modal-header"><h2 class="modal-title fs-5" id="settingsTitle">Settings</h2><button class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body">
          <label class="form-label" for="setPageSize">Rows per page (product tables)</label>
          <select class="form-select" id="setPageSize"><option>5</option><option>10</option><option>20</option><option>50</option></select>
          <div class="form-text mt-2">Stored in this browser only.</div>
        </div>
        <div class="modal-footer"><button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" id="saveSettings">Save</button></div>
      </div></div>
    </div>

    <div class="modal fade" id="viewModal" tabindex="-1" aria-labelledby="viewTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
        <div class="modal-header"><h2 class="modal-title fs-5" id="viewTitle">Product Details</h2><button class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body" id="viewBody"></div>
        <div class="modal-footer"><button class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button></div>
      </div></div>
    </div>

    <div class="modal fade" id="editModal" tabindex="-1" aria-labelledby="editTitle" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"><div class="modal-content">
        <div class="modal-header"><h2 class="modal-title fs-5" id="editTitle">Edit Product <span class="text-muted" id="editIdLabel"></span></h2><button class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body"><input type="hidden" id="editId">${productFormFields('edit')}</div>
        <div class="modal-footer"><button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="editSave"><i class="bi bi-check2-circle me-1"></i>Update Product</button></div>
      </div></div>
    </div>

    <div class="modal fade" id="deleteModal" tabindex="-1" aria-labelledby="deleteTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
        <div class="modal-header"><h2 class="modal-title fs-5" id="deleteTitle">Delete Product</h2><button class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body">
          <p class="mb-3">Are you sure you want to permanently delete this product? This action cannot be undone.</p>
          <div class="del-box"><div><span class="text-muted">Product ID:</span> <strong id="delId"></strong></div>
            <div><span class="text-muted">Product Name:</span> <strong id="delName"></strong></div></div>
        </div>
        <div class="modal-footer"><button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-danger" id="confirmDeleteBtn"><i class="bi bi-trash3 me-1"></i>Delete</button></div>
      </div></div>
    </div>`);
  const sel = document.getElementById('setPageSize');
  sel.value = String(getSettings().pageSize);
  document.getElementById('saveSettings').addEventListener('click', () => {
    localStorage.setItem('pms.settings', JSON.stringify({ pageSize: Number(sel.value) }));
    bootstrap.Modal.getInstance(document.getElementById('settingsModal')).hide();
    document.dispatchEvent(new CustomEvent('settings:changed'));
    toast('Settings saved.');
  });
  bindProductForm('edit');
}

/* ---------------- Dashboard statistics ---------------- */
async function loadDashboardStats() {
  const total = document.getElementById('statTotal'); if (!total) return;
  try {
    const all = await apiFetch(API_BASE);
    const value = all.reduce((s, p) => s + itemValue(p), 0);
    total.textContent = all.length;
    document.getElementById('statCategories').textContent = distinctCategories(all).length;
    const low = all.filter(p => p.stockStatus === 'LOW_STOCK').length;
    const out = all.filter(p => p.stockStatus === 'OUT_OF_STOCK').length;
    document.getElementById('statLow').textContent = low;
    document.getElementById('statLowSub').textContent = `${out} out of stock`;
    document.getElementById('statValue').textContent = formatCurrency(value);
    document.getElementById('statTotalSub').textContent = `${all.filter(p => p.stockStatus === 'IN_STOCK').length} well stocked`;
  } catch (e) {
    ['statTotal', 'statCategories', 'statLow', 'statValue'].forEach(id => document.getElementById(id).textContent = '-');
    toast('Could not load dashboard statistics: ' + e.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderSidebar();
  renderTopbar();
  injectGlobalUI();
  loadNotifications();
  loadDashboardStats();
  document.addEventListener('products:changed', () => { loadNotifications(); loadDashboardStats(); });
  window.addEventListener('hashchange', renderSidebar);
  document.addEventListener('click', e => {
    if (window.innerWidth < 992 && e.target.closest('.sidebar-nav a')) document.getElementById('sidebar').classList.remove('open');
  });
  const bd = document.getElementById('sidebarBackdrop');
  if (bd) bd.addEventListener('click', () => document.getElementById('sidebar').classList.remove('open'));
});
