const STORAGE_KEY = 'mizan-products';
const DATABASE_URL = new URL('../db.json', import.meta.url);
export const API_URL = 'product';

async function readProducts() {
  const savedProducts = localStorage.getItem(STORAGE_KEY);
  if (savedProducts !== null) {
    return JSON.parse(savedProducts);
  }

  const response = await fetch(DATABASE_URL);
  if (!response.ok) {
    throw new Error('Impossible de charger db.json.');
  }

  const database = await response.json();
  const products = Array.isArray(database.product) ? database.product : [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  return products;
}

function saveProducts(products) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

// A small local data layer: db.json provides the initial data and browser
// storage keeps changes made from the page. No JSON Server/API is required.
export async function request(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const idPart = url.split('/').filter(Boolean).at(-1);
  const id = idPart && idPart !== 'product' ? Number(idPart) : null;
  let products = await readProducts();

  if (method === 'GET') {
    return id === null ? products : products.find((product) => product.id === id) ?? null;
  }

  if (method === 'POST') {
    const product = { ...JSON.parse(options.body), id: Date.now() };
    products.push(product);
    saveProducts(products);
    return product;
  }

  if (method === 'PUT') {
    const updatedProduct = { ...JSON.parse(options.body), id };
    products = products.map((product) => product.id === id ? updatedProduct : product);
    saveProducts(products);
    return updatedProduct;
  }

  if (method === 'DELETE') {
    products = products.filter((product) => product.id !== id);
    saveProducts(products);
    return null;
  }

  throw new Error(`Unsupported method: ${method}`);
}
