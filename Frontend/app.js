const API_BASE = `http://localhost:3000/api/products`;

// ── DOM refs ──────────────────────────────────────────────────────────────────
const form         = document.getElementById('product-form');
const formTitle    = document.getElementById('form-title');
const submitBtn    = document.getElementById('submit-btn');
const cancelBtn    = document.getElementById('cancel-btn');
const editIdInput  = document.getElementById('edit-id');
const nameInput    = document.getElementById('name');
const priceInput   = document.getElementById('price');
const descInput    = document.getElementById('description');
const productList  = document.getElementById('product-list');
const refreshBtn   = document.getElementById('refresh-btn');
const toast        = document.getElementById('toast');

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(message, type = 'success') {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toastTimer = setTimeout(() => { toast.className = 'toast hidden'; }, 3500);
}

// ── API helpers ───────────────────────────────────────────────────────────────
async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ── Load & render products ────────────────────────────────────────────────────
async function loadProducts() {
  productList.innerHTML = '<p class="empty-state">Loading...</p>';
  try {
    const products = await apiFetch(API_BASE);
    renderProducts(products);
  } catch (err) {
    productList.innerHTML = '<p class="empty-state">Failed to load products.</p>';
    showToast(err.message, 'error');
  }
}

function renderProducts(products) {
  if (!products || products.length === 0) {
    productList.innerHTML = '<p class="empty-state">No products yet. Add one above!</p>';
    return;
  }

  productList.innerHTML = products
    .map((p) => `
      <div class="product-item" data-id="${p.id}">
        <div class="product-info">
          <div class="product-name">${escapeHtml(p.name)}</div>
          ${p.description ? `<div class="product-meta">${escapeHtml(p.description)}</div>` : ''}
        </div>
        <span class="product-price">$${parseFloat(p.price).toFixed(2)}</span>
        <div class="product-actions">
          <button class="btn btn-edit btn-sm" onclick="startEdit('${p.id}', ${JSON.stringify(p).replace(/"/g, '&quot;')})">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p.id}')">Delete</button>
        </div>
      </div>
    `)
    .join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Add product ───────────────────────────────────────────────────────────────
async function addProduct(data) {
  const product = await apiFetch(API_BASE, { method: 'POST', body: JSON.stringify(data) });
  showToast(`"${product.name}" added successfully`);
  await loadProducts();
}

// ── Edit product ──────────────────────────────────────────────────────────────
function startEdit(id, product) {
  editIdInput.value = id;
  nameInput.value   = product.name;
  priceInput.value  = product.price;
  descInput.value   = product.description || '';

  formTitle.textContent   = 'Edit Product';
  submitBtn.textContent   = 'Save Changes';
  cancelBtn.classList.remove('hidden');

  document.getElementById('form-section').scrollIntoView({ behavior: 'smooth' });
  nameInput.focus();
}

function cancelEdit() {
  editIdInput.value = '';
  form.reset();
  formTitle.textContent = 'Add Product';
  submitBtn.textContent = 'Add Product';
  cancelBtn.classList.add('hidden');
}

async function updateProduct(id, data) {
  const product = await apiFetch(`${API_BASE}/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  showToast(`"${product.name}" updated successfully`);
  cancelEdit();
  await loadProducts();
}

// ── Delete product ────────────────────────────────────────────────────────────
async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  try {
    await apiFetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    showToast('Product deleted');
    await loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ── Form submit ───────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = {
    name:        nameInput.value.trim(),
    price:       parseFloat(priceInput.value),
    description: descInput.value.trim(),
  };

  submitBtn.disabled = true;
  try {
    const id = editIdInput.value;
    if (id) {
      await updateProduct(id, data);
    } else {
      await addProduct(data);
      form.reset();
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

cancelBtn.addEventListener('click', cancelEdit);
refreshBtn.addEventListener('click', loadProducts);

// ── Init ──────────────────────────────────────────────────────────────────────
loadProducts();
