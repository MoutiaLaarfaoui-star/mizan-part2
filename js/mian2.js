import { API_URL, request } from './part2.js';

const container = document.getElementById('products-container');
const titleInput = document.getElementById('input1');
const weightInput = document.getElementById('input2');
const priceInput = document.getElementById('input3');
const refInput = document.getElementById('input4');
const metalInput = document.getElementById('inputMetal');
const errorEl = document.getElementById('titelError');
const saveBtn = document.getElementById('btn');
const searchInput = document.getElementById('searchInput');
const filterSelect = document.getElementById('filterSelect');
const sortSelect = document.getElementById('sortSelect');
const currencySelect = document.getElementById('currency');
const refreshBtn = document.getElementById('refresh');

const RATES_FROM_MAD = {
  MAD: 1,
  USD: 0.1,
  EUR: 0.092
};

const defaultSaveBtnText = saveBtn.textContent;
let allProducts = [];
let editingId = null;

function resetFormState() {
  editingId = null;
  titleInput.value = '';
  weightInput.value = '';
  priceInput.value = '';
  refInput.value = '';
  saveBtn.textContent = defaultSaveBtnText;
  errorEl.classList.add('hidden');
}

function startEditProduct(item) {
  editingId = item.id;

  titleInput.value = item.title ?? '';
  weightInput.value = item.poid ?? '';
  priceInput.value = item.price ?? '';
  refInput.value = item.ref ?? '';
  if (metalInput) {
    metalInput.value = item.metal || detectMetal(item);
  }

  saveBtn.textContent = 'Mettre à jour';
  errorEl.classList.add('hidden');
  titleInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
  titleInput.focus();
}

function formatPrice(priceInMad) {
  const currency = currencySelect.value;
  const rate = RATES_FROM_MAD[currency] ?? 1;
  const numeric = Number(priceInMad) || 0;
  const converted = (numeric * rate).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${converted} ${currency}`;
}

function detectMetal(item) {
  const rawMetal = String(item.metal ?? '').toLowerCase();
  const text = `${item.title ?? ''} ${item.ref ?? ''}`.toLowerCase();
  if (rawMetal.includes('silver') || rawMetal.includes('argent') || text.includes('argent') || text.includes('silver')) {
    return 'silver';
  }
  return 'gold';
}

function createProductCard(item) {
  const metal = detectMetal(item);
  const isSilver = metal === 'silver';

  const card = document.createElement('div');
  card.className = 'bg-white border border-line rounded-2xl p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition group';

  const topSection = document.createElement('div');
  topSection.className = 'flex flex-col gap-4';

  const visualBox = document.createElement('div');
  visualBox.className = 'h-44 bg-paper rounded-xl flex items-center justify-center border border-line/60 relative overflow-hidden';

  const badge = document.createElement('span');
  badge.className = isSilver
    ? 'absolute top-3 left-3 bg-slate-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase'
    : 'absolute top-3 left-3 bg-gold text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase';
  badge.textContent = isSilver ? 'Argent Pur' : 'Or Pur 24K';

  const ingot = document.createElement('div');
  ingot.className = isSilver
    ? 'w-16 h-24 bg-gradient-to-br from-slate-300 to-slate-500 rounded shadow-md transform group-hover:scale-105 transition duration-300 flex items-center justify-center text-ink font-serif font-bold text-xs'
    : 'w-16 h-24 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded shadow-md transform group-hover:scale-105 transition duration-300 flex items-center justify-center text-white font-serif font-bold text-xs';
  ingot.textContent = `${item.poid ?? ''}g`;

  visualBox.append(badge, ingot);

  const infoBox = document.createElement('div');

  const title = document.createElement('h3');
  title.className = 'font-serif text-lg font-bold text-ink';
  title.textContent = item.title ?? 'Sans titre';

  const details = document.createElement('p');
  details.className = 'text-xs text-gray-500 mt-1';
  details.textContent = `Poids : ${item.poid ?? ''} Grammes • Ref: ${item.ref ?? ''}`;

  infoBox.append(title, details);
  topSection.append(visualBox, infoBox);

  const footer = document.createElement('div');
  footer.className = 'mt-6 pt-4 border-t border-line flex items-center justify-between gap-2';

  const priceBox = document.createElement('div');

  const priceLabel = document.createElement('span');
  priceLabel.className = 'text-[10px] uppercase text-gray-400 block font-semibold';
  priceLabel.textContent = 'Prix estimé';

  const priceValue = document.createElement('span');
  priceValue.className = 'font-serif text-lg font-bold text-gold';
  priceValue.textContent = formatPrice(item.price);

  priceBox.append(priceLabel, priceValue);

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'bg-green-500 hover:bg-green-600 text-white text-xs px-4 py-2.5 rounded-xl transition font-medium';
  editBtn.textContent = 'modifier';
  editBtn.addEventListener('click', () => startEditProduct(item));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'bg-red-500 hover:bg-red-600 text-white text-xs px-4 py-2.5 rounded-xl transition font-medium';
  deleteBtn.textContent = 'supprimer';
  deleteBtn.addEventListener('click', () => handleDeleteProduct(item.id));

  footer.append(priceBox, deleteBtn, editBtn);
  card.append(topSection, footer);

  return card;
}

function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const filterValue = filterSelect.value;
  const sortValue = sortSelect.value;

  let filtered = allProducts.filter((item) => {
    const metal = detectMetal(item);
    const matchesFilter = filterValue === 'all' || metal === filterValue;
    const matchesQuery =
      !query ||
      String(item.title ?? '').toLowerCase().includes(query) ||
      String(item.ref ?? '').toLowerCase().includes(query) ||
      String(item.poid ?? '').toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });

  if (sortValue === 'price-asc') {
    filtered = [...filtered].sort((a, b) => Number(a.price ?? 0) - Number(b.price ?? 0));
  } else if (sortValue === 'price-desc') {
    filtered = [...filtered].sort((a, b) => Number(b.price ?? 0) - Number(a.price ?? 0));
  } else if (sortValue === 'name') {
    filtered = [...filtered].sort((a, b) =>
      String(a.title ?? '').localeCompare(String(b.title ?? ''), 'fr')
    );
  }

  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'col-span-full text-center text-sm text-gray-500 py-8';
    empty.textContent = 'Aucun produit trouvé.';
    container.replaceChildren(empty);
    return;
  }

  container.replaceChildren(...filtered.map(createProductCard));
}

function getFriendlyErrorMessage(err, fallback) {
  if (err?.type === 'timeout') return 'La requête a expiré (délai dépassé).';
  if (err?.type === 'network') return 'Impossible de contacter le serveur (vérifiez le port 3000).';
  if (err?.type === 'parse') return 'Réponse invalide reçue du serveur.';
  if (err?.type === 'http') return `${fallback} (HTTP ${err.status}).`;
  return fallback;
}

async function loadProducts() {
  try {
    const data = await request(API_URL);
    allProducts = Array.isArray(data) ? data : [];
    renderProducts();
  } catch (err) {
    console.error('Load error:', err);
    const errMsg = document.createElement('p');
    errMsg.className = 'col-span-full text-center text-sm text-red-500 py-8';
    errMsg.textContent = getFriendlyErrorMessage(
      err,
      'Impossible de charger les produits (vérifiez le serveur sur le port 3000).'
    );
    container.replaceChildren(errMsg);
  }
}

async function handleSaveProduct() {
  const title = titleInput.value.trim();
  const poid = parseFloat(weightInput.value);
  const price = parseFloat(priceInput.value);
  const ref = refInput.value.trim();
  const metal = metalInput ? metalInput.value : undefined;

  if (!title || Number.isNaN(poid) || poid <= 0 || Number.isNaN(price) || price <= 0) {
    errorEl.textContent = 'Veuillez remplir correctement les champs obligatoires.';
    errorEl.classList.remove('hidden');
    return;
  }

  errorEl.classList.add('hidden');

  const payload = { title, poid, price, ref, ...(metal ? { metal } : {}) };
  const isEditing = editingId !== null;
  const url = isEditing ? `${API_URL}/${editingId}` : API_URL;
  const method = isEditing ? 'PUT' : 'POST';

  try {
    saveBtn.disabled = true;
    await request(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    resetFormState();
    await loadProducts();
  } catch (err) {
    console.error(isEditing ? 'Update error:' : 'Create error:', err);
    errorEl.textContent = getFriendlyErrorMessage(
      err,
      isEditing
        ? 'Erreur lors de la modification du produit.'
        : "Erreur lors de l'enregistrement du produit."
    );
    errorEl.classList.remove('hidden');
  } finally {
    saveBtn.disabled = false;
  }
}

async function handleDeleteProduct(id) {
  if (!id) return;
  try {
    await request(`${API_URL}/${id}`, { method: 'DELETE' });
    if (editingId === id) {
      resetFormState();
    }
    await loadProducts();
  } catch (err) {
    console.error('Delete error:', err);
    errorEl.textContent = getFriendlyErrorMessage(err, 'Erreur lors de la suppression du produit.');
    errorEl.classList.remove('hidden');
  }
}

saveBtn.addEventListener('click', handleSaveProduct);
searchInput.addEventListener('input', renderProducts);
filterSelect.addEventListener('change', renderProducts);
sortSelect.addEventListener('change', renderProducts);
currencySelect.addEventListener('change', renderProducts);
refreshBtn.addEventListener('click', loadProducts);

loadProducts();