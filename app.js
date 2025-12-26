// =========================
// FIREBASE SETUP
// =========================
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCgKIPEz5F6sY1dMeOZ9Rbt_QUlR8CaLYo",
  authDomain: "ropatop-6f837.firebaseapp.com",
  projectId: "ropatop-6f837",
  storageBucket: "ropatop-6f837.appspot.com",
  messagingSenderId: "893050753580",
  appId: "1:893050753580:web:9827c5610137214812f789"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// =========================
// VARIABLES GLOBALES
// =========================
let products = [];
let cart = [];
const ADMIN_KEY = "admin_logged";
let shopFilters = { category: 'all' };
const defaultCategories = ["chandals", "abrigos", "zapatillas"];

// =========================
// UTILIDADES GENERALES
// =========================
function finalPrice(p) {
  return p.price - (p.price * (p.offer || 0)) / 100;
}

function updateCartCount() {
  document.getElementById("count").textContent = cart.reduce((acc, i) => acc + i.qty, 0);
}

function formatCurrency(value) {
  return `$${value.toFixed(2)}`;
}

function findProductById(id) {
  return products.find(p => p.id === id);
}

// =========================
// NAVEGACIÓN ENTRE PÁGINAS
// =========================
function show(pageId) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const page = document.getElementById(pageId);
  if (!page) return;
  page.classList.add("active");

  if (pageId === "shop") loadProducts();
  if (pageId === "cart") renderCart();
  if (pageId === "admin") {
    localStorage.getItem(ADMIN_KEY) === "1" ? renderAdminPanel() : renderAdminLogin();
  }
}
window.show = show;

// =========================
// CARGAR PRODUCTOS DESDE FIRESTORE
// =========================
async function loadProducts() {
  try {
    const snap = await getDocs(collection(db, "products"));
    products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderShop();
  } catch (err) {
    console.error("Error cargando productos:", err);
  }
}

// =========================
// FUNCIONES DEL SHOP
// =========================
function createProductCard(p) {
  const card = document.createElement("div");
  card.className = "product-card";

  const sizes = Object.entries(p.stock || {})
    .filter(([_, q]) => q > 0)
    .map(([s, q]) => `<option value="${s}">${s} (${q})</option>`)
    .join("");

  card.innerHTML = `
    <img class="main-img" src="${p.images?.[0] || ''}" style="transition:0.3s">
    <div class="thumbs">
      ${(p.images || []).map(img =>
        `<img src="${img}" onclick="this.parentNode.previousElementSibling.src='${img}'">`
      ).join("")}
    </div>
    <h3>${p.name}</h3>
    <p>${formatCurrency(finalPrice(p))}</p>
    ${sizes ? `<select id="size-${p.id}">${sizes}</select>` : ''}
    <input type="number" id="qty-${p.id}" value="1" min="1">
    <button onclick="addToCart('${p.id}')">Añadir</button>
  `;

  return card;
}

function renderShop() {
  const shop = document.getElementById("shop");
  if (!shop) return;

  // Barra de categorías
  const catBar = document.getElementById("category-bar") || createCategoryBar(shop);

  shop.innerHTML = "";

  products
    .filter(p => p.active !== false)
    .filter(p => shopFilters.category === 'all' || p.category === shopFilters.category)
    .forEach(p => shop.appendChild(createProductCard(p)));

  updateCartCount();
}

function createCategoryBar(shopDiv) {
  const bar = document.createElement("div");
  bar.id = "category-bar";
  bar.style = "display:flex;gap:10px;margin-bottom:15px;flex-wrap:wrap";

  ["all", ...defaultCategories].forEach(c => {
    const btn = document.createElement("button");
    btn.textContent = c === 'all' ? 'Todas' : c.charAt(0).toUpperCase() + c.slice(1);
    btn.dataset.cat = c;
    btn.onclick = () => {
      shopFilters.category = c;
      renderShop();
      document.querySelectorAll("#category-bar button").forEach(b => {
        b.style.background = '';
        b.style.color = '';
      });
      btn.style.background = '#333';
      btn.style.color = '#fff';
    };
    bar.appendChild(btn);
  });

  shopDiv.parentElement.insertBefore(bar, shopDiv);
  bar.querySelector("button[data-cat='all']").click();
  return bar;
}

// =========================
// FUNCIONES DEL CARRITO
// =========================
function addToCart(id) {
  const p = findProductById(id);
  if (!p) return;

  const size = document.getElementById("size-" + id)?.value;
  const qty = parseInt(document.getElementById("qty-" + id)?.value || 1);

  if (!p.stock?.[size] || p.stock[size] < qty) {
    alert("Stock insuficiente");
    return;
  }

  p.stock[size] -= qty;

  const existing = cart.find(i => i.id === id && i.size === size);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id, name: p.name, price: p.price, offer: p.offer, size, qty });
  }

  updateCartCount();
  renderShop();
}
window.addToCart = addToCart;

function renderCart() {
  const c = document.getElementById("cart");
  if (!c) return;
  c.innerHTML = '<h2>Carrito</h2>';
  let total = 0;

  if (cart.length === 0) {
    c.innerHTML += '<p>El carrito está vacío</p>';
    return;
  }

  cart.forEach(i => {
    const price = finalPrice(i) * i.qty;
    total += price;
    c.innerHTML += `<p>${i.name} (${i.size}) x${i.qty} - ${formatCurrency(price)}</p>`;
  });

  c.innerHTML += `
    <h3>Total: ${formatCurrency(total)}</h3>
    <a target="_blank" href="https://wa.me/XXXXXXXXX?text=Pedido%20${encodeURIComponent(formatCurrency(total))}">Pedir por WhatsApp</a>
  `;
}

// =========================
// ADMIN LOGIN
// =========================
function renderAdminLogin() {
  const a = document.getElementById("admin");
  a.innerHTML = `
    <h2>Admin</h2>
    <input id="email" placeholder="Email">
    <input id="pass" type="password" placeholder="Clave">
    <button onclick="adminLogin()">Entrar</button>
  `;
}

function adminLogin() {
  const emailVal = document.getElementById("email").value;
  const passVal = document.getElementById("pass").value;
  if (emailVal === "admin@admin.com" && passVal === "1234") {
    localStorage.setItem(ADMIN_KEY, "1");
    renderAdminPanel();
  } else alert("Acceso denegado");
}
window.adminLogin = adminLogin;

function logout() {
  localStorage.removeItem(ADMIN_KEY);
  renderAdminLogin();
}
window.logout = logout;

// =========================
// ADMIN PANEL Y FUNCIONES
// =========================
function renderAdminPanel() {
  const a = document.getElementById("admin");
  a.innerHTML = `
    <h2>Panel Admin</h2>
    <button onclick="addProductAdmin()">➕ Producto</button>
    <button onclick="logout()">Salir</button>
    <div id="admin-products"></div>
  `;

  const container = document.getElementById("admin-products");
  products.forEach(p => container.appendChild(createAdminProductRow(p)));
}

function createAdminProductRow(p) {
  const d = document.createElement("div");
  d.className = "admin-product";

  d.innerHTML = `
    <input value="${p.name}" onchange="upd('${p.id}','name',this.value)">
    <input type="number" value="${p.price}" onchange="upd('${p.id}','price',this.value)">
    <input type="number" value="${p.offer || 0}" onchange="upd('${p.id}','offer',this.value)">
    <div id="imgs-${p.id}">
      ${(p.images || []).map(img => `<input value="${img}" onchange="saveImages('${p.id}')">`).join('')}
    </div>
    <button onclick="addImage('${p.id}')">➕ Imagen</button>
    <button onclick="removeProduct('${p.id}')">❌</button>
    <label>Categoría: </label>
  `;

  const sel = document.createElement("select");
  sel.className = "category-select";
  defaultCategories.forEach(c => {
    const o = document.createElement("option");
    o.value = c;
    o.textContent = c.charAt(0).toUpperCase() + c.slice(1);
    if (p.category === c) o.selected = true;
    sel.appendChild(o);
  });

  sel.onchange = async () => {
    await updateDoc(doc(db,"products",p.id), { category: sel.value });
    loadProducts();
  };

  d.appendChild(sel);
  d.appendChild(document.createElement('hr'));
  return d;
}

window.upd = async (id, field, value) => {
  await updateDoc(doc(db, "products", id), { [field]: field === 'price' || field === 'offer' ? Number(value) : value });
};

window.addProductAdmin = async () => {
  await addDoc(collection(db, "products"), {
    name: "Nuevo producto",
    price: 0,
    offer: 0,
    images: ["https://via.placeholder.com/300"],
    stock: { S:5, M:5, L:5 },
    active: true,
    category: defaultCategories[0]
  });
  loadProducts();
};

window.addImage = (id) => {
  const input = document.createElement("input");
  input.placeholder = "URL imagen";
  input.onchange = () => saveImages(id);
  document.getElementById(`imgs-${id}`).appendChild(input);
};

window.saveImages = async (id) => {
  const imgs = [...document.querySelectorAll(`#imgs-${id} input`)].map(i => i.value.trim()).filter(Boolean);
  await updateDoc(doc(db, "products", id), { images: imgs });
};

window.removeProduct = async (id) => {
  if(confirm('¿Eliminar producto?')){
    await deleteDoc(doc(db,"products",id));
    loadProducts();
  }
};

// =========================
// INICIO
// =========================
show('shop');
