'use strict';
/* products.js - product table (search/filter/sort/pagination), view/edit/delete, add form */
(() => {
  const mount = document.getElementById('productsMount');
  const isDashboard = mount && mount.dataset.mode === 'dashboard';
  const state = {
    all: [], items: [], search: '', category: '', status: '', sort: 'newest', page: 1,
    pageSize: isDashboard ? 5 : getSettings().pageSize
  };
  let viewModal, editModal, deleteModal;
  let pendingDelete = null;

  /* ---------- table shell ---------- */
  function renderShell() {
    mount.innerHTML = `
    <div class="panel fade-in">
      <div class="panel-head">
        <div><h2 class="panel-title">${isDashboard ? 'Recent Products' : 'All Products'}</h2><p class="panel-sub" id="resultCount">Loading...</p></div>
        ${isDashboard
          ? '<a href="products.html" class="btn btn-outline-primary btn-sm">View all <i class="bi bi-arrow-right ms-1"></i></a>'
          : '<a href="products.html#add" class="btn btn-primary btn-sm"><i class="bi bi-plus-lg me-1"></i>Add Product</a>'}
      </div>
      <div class="toolbar row g-2">
        <div class="col-12 col-lg-4"><div class="input-group"><span class="input-group-text"><i class="bi bi-search"></i></span>
          <input type="search" id="fSearch" class="form-control" placeholder="Search by product name" aria-label="Search by product name"></div></div>
        <div class="col-6 col-lg-3"><select id="fCategory" class="form-select" aria-label="Filter by category"><option value="">All categories</option></select></div>
        <div class="col-6 col-lg-2"><select id="fStatus" class="form-select" aria-label="Filter by stock status">
          <option value="">All stock</option><option value="IN_STOCK">In Stock</option><option value="LOW_STOCK">Low Stock</option><option value="OUT_OF_STOCK">Out of Stock</option></select></div>
        <div class="col-12 col-lg-3"><select id="fSort" class="form-select" aria-label="Sort products">
          <option value="newest">Newest first</option><option value="nameAsc">Name: A to Z</option><option value="nameDesc">Name: Z to A</option>
          <option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option></select></div>
      </div>
      <div class="table-responsive"><table class="table table-hover pms-table">
        <thead><tr><th>ID</th><th>Product Name</th><th>Category</th><th class="d-none d-xl-table-cell">Description</th>
          <th class="num">Price</th><th class="num">Qty</th><th>Stock Status</th><th class="text-end">Actions</th></tr></thead>
        <tbody id="tBody"><tr><td colspan="8" class="text-center text-muted py-5"><span class="spinner-border spinner-border-sm me-2"></span>Loading products...</td></tr></tbody>
      </table></div>
      <div id="emptyState" class="empty-state d-none"></div>
      <div class="panel-foot d-flex justify-content-between align-items-center flex-wrap gap-2">
        <small class="text-muted" id="pageInfo"></small>
        <nav aria-label="Product pages"><ul class="pagination pagination-sm mb-0" id="pager"></ul></nav>
      </div>
    </div>`;
    document.getElementById('fSearch').value = state.search;
    document.getElementById('fSearch').addEventListener('input', debounce(onSearch, 300));
    document.getElementById('fCategory').addEventListener('change', e => { state.category = e.target.value; state.page = 1; render(); });
    document.getElementById('fStatus').addEventListener('change', e => { state.status = e.target.value; state.page = 1; render(); });
    document.getElementById('fSort').addEventListener('change', e => { state.sort = e.target.value; state.page = 1; render(); });
    document.getElementById('tBody').addEventListener('click', onRowAction);
    document.getElementById('pager').addEventListener('click', e => {
      const a = e.target.closest('[data-page]'); if (!a) return; e.preventDefault();
      const p = Number(a.dataset.page); if (p >= 1) { state.page = p; render(); }
    });
  }

  /* ---------- data ---------- */
  async function loadAll() {
    state.all = await apiFetch(API_BASE);
    const cats = distinctCategories(state.all);
    const sel = document.getElementById('fCategory');
    if (sel) {
      sel.innerHTML = '<option value="">All categories</option>' + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      sel.value = cats.includes(state.category) ? state.category : '';
      state.category = sel.value;
    }
    fillCategoryLists(cats);
  }
  async function runSearch() {
    state.items = await apiFetch(`${API_BASE}/search?name=${encodeURIComponent(state.search)}`);
  }
  async function refresh() {
    try {
      await loadAll();
      if (state.search) await runSearch(); else state.items = state.all;
      render();
    } catch (e) { showLoadError(e); }
  }
  async function onSearch(e) {
    state.search = e.target.value.trim(); state.page = 1;
    try {
      if (state.search) await runSearch(); else state.items = state.all;
      render();
    } catch (err) { showLoadError(err); }
  }
  function showLoadError(e) {
    document.getElementById('tBody').innerHTML = '';
    const es = document.getElementById('emptyState');
    es.classList.remove('d-none');
    es.innerHTML = `<i class="bi bi-wifi-off"></i><h3>Unable to load products</h3><p>${escapeHtml(e.message)}</p>
      <button class="btn btn-outline-primary btn-sm" id="retryBtn">Try again</button>`;
    document.getElementById('retryBtn').addEventListener('click', refresh);
    document.getElementById('resultCount').textContent = 'Error loading data';
  }

  /* ---------- render ---------- */
  function filtered() {
    let list = state.items.filter(p =>
      (!state.category || p.category.toLowerCase() === state.category.toLowerCase()) &&
      (!state.status || p.stockStatus === state.status));
    const cmpName = (a, b) => a.productName.localeCompare(b.productName, undefined, { sensitivity: 'base' });
    const sorters = {
      newest: (a, b) => b.productId - a.productId,
      nameAsc: cmpName, nameDesc: (a, b) => cmpName(b, a),
      priceAsc: (a, b) => a.price - b.price, priceDesc: (a, b) => b.price - a.price
    };
    return list.sort(sorters[state.sort]);
  }
  function render() {
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / state.pageSize));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * state.pageSize;
    const slice = list.slice(start, start + state.pageSize);
    const body = document.getElementById('tBody'), es = document.getElementById('emptyState');

    document.getElementById('resultCount').textContent = `${list.length} product${list.length === 1 ? '' : 's'} found`;
    body.innerHTML = slice.map(p => `
      <tr>
        <td class="id-cell">#${p.productId}</td>
        <td class="name-cell">${escapeHtml(p.productName)}</td>
        <td><span class="cat-chip">${escapeHtml(p.category)}</span></td>
        <td class="desc-cell d-none d-xl-table-cell" title="${escapeHtml(p.description || '')}">${escapeHtml(p.description || '-')}</td>
        <td class="num">${formatCurrency(p.price)}</td>
        <td class="num">${p.quantity}</td>
        <td>${stockBadge(p.stockStatus)}</td>
        <td class="text-end text-nowrap">
          <button class="action-btn" data-action="view" data-id="${p.productId}" aria-label="View ${escapeHtml(p.productName)}" title="View"><i class="bi bi-eye"></i></button>
          <button class="action-btn" data-action="edit" data-id="${p.productId}" aria-label="Edit ${escapeHtml(p.productName)}" title="Edit"><i class="bi bi-pencil-square"></i></button>
          <button class="action-btn danger" data-action="delete" data-id="${p.productId}" aria-label="Delete ${escapeHtml(p.productName)}" title="Delete"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`).join('');

    if (list.length === 0) {
      const hasFilters = state.search || state.category || state.status;
      es.classList.remove('d-none');
      es.innerHTML = hasFilters
        ? '<i class="bi bi-search"></i><h3>No matching products</h3><p>Try changing your search or filters.</p>'
        : '<i class="bi bi-box-seam"></i><h3>No products yet</h3><p>Add your first product to get started.</p><a class="btn btn-primary btn-sm" href="products.html#add">Add Product</a>';
    } else { es.classList.add('d-none'); es.innerHTML = ''; }

    document.getElementById('pageInfo').textContent = list.length
      ? `Showing ${start + 1}-${Math.min(start + state.pageSize, list.length)} of ${list.length}` : '';
    renderPager(pages);
  }
  function renderPager(pages) {
    const el = document.getElementById('pager');
    if (pages <= 1) { el.innerHTML = ''; return; }
    const nums = [];
    for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - state.page) <= 1) nums.push(i);
    let html = `<li class="page-item ${state.page === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${state.page - 1}" aria-label="Previous">&laquo;</a></li>`;
    let prev = 0;
    nums.forEach(n => {
      if (n - prev > 1) html += '<li class="page-item disabled"><span class="page-link">&hellip;</span></li>';
      html += `<li class="page-item ${n === state.page ? 'active' : ''}"><a class="page-link" href="#" data-page="${n}">${n}</a></li>`;
      prev = n;
    });
    html += `<li class="page-item ${state.page === pages ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${state.page + 1}" aria-label="Next">&raquo;</a></li>`;
    el.innerHTML = html;
  }

  /* ---------- row actions ---------- */
  async function onRowAction(e) {
    const btn = e.target.closest('[data-action]'); if (!btn) return;
    const id = Number(btn.dataset.id);
    try {
      if (btn.dataset.action === 'view') {
        const p = await apiFetch(`${API_BASE}/${id}`);
        document.getElementById('viewBody').innerHTML = `
          <dl class="detail-grid mb-0">
            <dt>Product ID</dt><dd>#${p.productId}</dd>
            <dt>Name</dt><dd class="fw-semibold">${escapeHtml(p.productName)}</dd>
            <dt>Category</dt><dd><span class="cat-chip">${escapeHtml(p.category)}</span></dd>
            <dt>Description</dt><dd>${escapeHtml(p.description || '-')}</dd>
            <dt>Price</dt><dd>${formatCurrency(p.price)}</dd>
            <dt>Quantity</dt><dd>${p.quantity}</dd>
            <dt>Stock Status</dt><dd>${stockBadge(p.stockStatus)}</dd>
            <dt>Inventory Value</dt><dd>${formatCurrency(itemValue(p))}</dd>
            <dt>Created</dt><dd>${formatDate(p.createdAt)}</dd>
          </dl>`;
        viewModal.show();
      } else if (btn.dataset.action === 'edit') {
        const p = await apiFetch(`${API_BASE}/${id}`);
        clearFormErrors('edit');
        document.getElementById('editId').value = p.productId;
        document.getElementById('editIdLabel').textContent = `#${p.productId}`;
        fillProductForm('edit', p);
        editModal.show();
      } else if (btn.dataset.action === 'delete') {
        const p = state.all.find(x => x.productId === id) || state.items.find(x => x.productId === id);
        if (!p) return;
        pendingDelete = p;
        document.getElementById('delId').textContent = '#' + p.productId;
        document.getElementById('delName').textContent = p.productName;
        deleteModal.show();
      }
    } catch (err) {
      toast(err.message, 'error');
      if (err.status === 404) refresh();
    }
  }
  async function saveEdit() {
    if (!validateProductForm('edit')) return;
    const id = document.getElementById('editId').value;
    const btn = document.getElementById('editSave'); btn.disabled = true;
    try {
      await apiFetch(`${API_BASE}/${id}`, { method: 'PUT', body: JSON.stringify(readProductForm('edit')) });
      editModal.hide(); toast('Product updated successfully.');
      await refresh(); emitProductsChanged();
    } catch (err) { showServerErrors('edit', err); }
    finally { btn.disabled = false; }
  }
  async function confirmDelete() {
    if (!pendingDelete) return;
    const btn = document.getElementById('confirmDeleteBtn'); btn.disabled = true;
    try {
      await apiFetch(`${API_BASE}/${pendingDelete.productId}`, { method: 'DELETE' });
      deleteModal.hide(); toast(`Product "${pendingDelete.productName}" deleted.`);
      pendingDelete = null; await refresh(); emitProductsChanged();
    } catch (err) { deleteModal.hide(); toast(err.message, 'error'); await refresh(); }
    finally { btn.disabled = false; }
  }

  /* ---------- add form (products.html) ---------- */
  function initAddForm() {
    const host = document.getElementById('addFormFields'); if (!host) return;
    host.innerHTML = productFormFields('add');
    bindProductForm('add');
    document.getElementById('addForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (!validateProductForm('add')) return;
      const btn = document.getElementById('addSave'); btn.disabled = true;
      try {
        const saved = await apiFetch(API_BASE, { method: 'POST', body: JSON.stringify(readProductForm('add')) });
        toast(`Product "${saved.productName}" added (ID #${saved.productId}).`);
        resetProductForm('add');
        await refresh(); emitProductsChanged();
        location.hash = '#list';
      } catch (err) { showServerErrors('add', err); }
      finally { btn.disabled = false; }
    });
    document.getElementById('addReset').addEventListener('click', () => resetProductForm('add'));
    document.getElementById('addCancel').addEventListener('click', () => { resetProductForm('add'); location.hash = '#list'; });
  }
  function syncView() {
    const add = document.getElementById('viewAdd'), list = document.getElementById('viewList');
    if (!add || !list) return;
    const showAdd = location.hash === '#add';
    add.classList.toggle('d-none', !showAdd); list.classList.toggle('d-none', showAdd);
    if (showAdd) document.getElementById('addName').focus();
  }

  /* ---------- init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    viewModal = new bootstrap.Modal(document.getElementById('viewModal'));
    editModal = new bootstrap.Modal(document.getElementById('editModal'));
    deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
    document.getElementById('editSave').addEventListener('click', saveEdit);
    document.getElementById('confirmDeleteBtn').addEventListener('click', confirmDelete);
    if (mount) {
      state.search = new URLSearchParams(location.search).get('search') || '';
      renderShell();
      document.addEventListener('settings:changed', () => { if (!isDashboard) { state.pageSize = getSettings().pageSize; state.page = 1; render(); } });
      refresh();
    } else {
      apiFetch(API_BASE).then(l => fillCategoryLists(distinctCategories(l))).catch(() => {});
    }
    initAddForm(); syncView();
    window.addEventListener('hashchange', syncView);
  });
})();
