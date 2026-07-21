/* ============================================================
   Lumexa — Admin Portal logic
   ============================================================ */

const SESSION_KEY = "lumexa_admin_session";
let pendingImage = ""; // base64 image before saving product

document.addEventListener("DOMContentLoaded", () => {
  DB.seedDemoProductsIfEmpty();
  if (sessionStorage.getItem(SESSION_KEY) === "yes") showAdmin();
  bindLogin();
});

/* ---------- Auth ---------- */
function bindLogin() {
  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("loginPass").value;
    if (pass === DB.getSettings().adminPassword) {
      sessionStorage.setItem(SESSION_KEY, "yes");
      showAdmin();
    } else {
      toast("Incorrect password. Please try again.");
    }
  });
}

function showAdmin() {
  document.getElementById("loginWrap").style.display = "none";
  document.getElementById("adminShell").style.display = "grid";
  bindNav();
  bindProductForm();
  bindHomepageForm();
  bindSettings();
  bindOrderFilter();
  document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.reload();
  });
  renderAll();
}

function renderAll() {
  renderDashboard();
  renderOrders();
  renderProductsTable();
  renderSubscribers();
  loadSettingsForm();
  loadHomepageForm();
  refreshCatList();
}

/* ---------- Navigation ---------- */
function bindNav() {
  document.querySelectorAll(".side-link[data-view]").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".side-link[data-view]").forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      const view = link.dataset.view;
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      document.getElementById("view-" + view).classList.add("active");
      if (view === "dashboard") renderDashboard();
      if (view === "orders") renderOrders();
      if (view === "products") renderProductsTable();
      if (view === "newsletter") renderSubscribers();
      if (view === "homepage") loadHomepageForm();
    });
  });
}

/* ---------- Dashboard ---------- */
function renderDashboard() {
  const s = DB.stats();
  document.getElementById("statsGrid").innerHTML = `
    <div class="stat"><div class="label">Total Revenue</div><div class="value gold">${money(s.revenue)}</div><div class="foot">excludes cancelled orders</div></div>
    <div class="stat"><div class="label">Total Orders</div><div class="value">${s.totalOrders}</div><div class="foot">all orders</div></div>
    <div class="stat"><div class="label">Pending</div><div class="value blue">${s.pending}</div><div class="foot">awaiting processing</div></div>
    <div class="stat"><div class="label">Completed</div><div class="value green">${s.completed}</div><div class="foot">delivered</div></div>
    <div class="stat"><div class="label">Products Live</div><div class="value">${s.products}</div><div class="foot">on the store</div></div>
    <div class="stat"><div class="label">Newsletter Subscribers</div><div class="value gold">${s.subscribers}</div><div class="foot">homepage signups</div></div>
  `;

  const orders = DB.getOrders().slice(0, 6);
  const tbody = document.querySelector("#recentOrdersTable tbody");
  if (!orders.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px">No orders yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = orders
    .map(
      (o) => `
    <tr>
      <td>${o.number}</td>
      <td>${escapeHtml(o.customer.name)}</td>
      <td>${money(o.total)}</td>
      <td>${o.payment.method === "cod" ? "COD" : "Card"}</td>
      <td><span class="badge ${o.status}">${o.status}</span></td>
      <td>${fmtDate(o.createdAt)}</td>
    </tr>`
    )
    .join("");
}

/* ---------- Orders ---------- */
function bindOrderFilter() {
  document.getElementById("orderFilter").addEventListener("change", renderOrders);
}
function renderOrders() {
  const filter = document.getElementById("orderFilter").value;
  let orders = DB.getOrders();
  if (filter !== "all") orders = orders.filter((o) => o.status === filter);
  const tbody = document.querySelector("#ordersTable tbody");

  if (!orders.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:30px">No orders found.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders
    .map((o) => {
      const items = o.items.reduce((n, i) => n + i.qty, 0);
      return `
      <tr>
        <td><button class="btn btn-ghost" data-detail="${o.id}" style="padding:0;color:var(--gold)">${o.number}</button></td>
        <td>${escapeHtml(o.customer.name)}<br><small style="color:var(--muted)">${escapeHtml(o.customer.phone)}</small></td>
        <td>${items} item(s)</td>
        <td>${money(o.total)}</td>
        <td>${o.payment.method === "cod" ? "COD" : "Card"}</td>
        <td><span class="badge ${o.status}">${o.status}</span></td>
        <td>
          <select class="status-select" data-status="${o.id}">
            ${["pending", "processing", "completed", "cancelled"]
              .map((s) => `<option value="${s}" ${s === o.status ? "selected" : ""}>${s}</option>`)
              .join("")}
          </select>
        </td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("[data-status]").forEach((sel) =>
    sel.addEventListener("change", () => {
      DB.updateOrderStatus(sel.dataset.status, sel.value);
      renderOrders();
      renderDashboard();
      toast("Order status updated");
    })
  );
  tbody.querySelectorAll("[data-detail]").forEach((b) =>
    b.addEventListener("click", () => openOrderModal(b.dataset.detail))
  );
}

function openOrderModal(id) {
  const o = DB.getOrders().find((x) => x.id === id);
  if (!o) return;
  const itemsHtml = o.items
    .map((i) => `<div class="kv"><span>${escapeHtml(i.name)} × ${i.qty}</span><span>${money(i.lineTotal)}</span></div>`)
    .join("");
  document.getElementById("orderModalBody").innerHTML = `
    <button class="close-x" id="closeModal">&times;</button>
    <h3>${o.number}</h3>
    <p class="muted" style="margin-bottom:16px">${fmtDate(o.createdAt)}</p>
    <div class="kv"><span>Name</span><span>${escapeHtml(o.customer.name)}</span></div>
    <div class="kv"><span>Phone</span><span>${escapeHtml(o.customer.phone)}</span></div>
    <div class="kv"><span>Email</span><span>${escapeHtml(o.customer.email) || "—"}</span></div>
    <div class="kv"><span>City</span><span>${escapeHtml(o.customer.city)}</span></div>
    <div class="kv"><span>Address</span><span style="text-align:right;max-width:60%">${escapeHtml(o.customer.address)}</span></div>
    <div class="kv"><span>Payment</span><span>${o.payment.method === "cod" ? "Cash on Delivery" : "Card ****" + (o.payment.cardLast4 || "")}</span></div>
    <div class="kv"><span>Status</span><span><span class="badge ${o.status}">${o.status}</span></span></div>
    <h3 style="font-size:1.1rem;margin:18px 0 6px">Items</h3>
    ${itemsHtml}
    <div class="kv" style="font-weight:700;font-size:1.05rem"><span>Total</span><span style="color:var(--gold)">${money(o.total)}</span></div>
    <button class="btn btn-danger" id="delOrder" style="margin-top:18px">Delete Order</button>
  `;
  document.getElementById("orderModal").classList.add("open");
  document.getElementById("closeModal").addEventListener("click", closeOrderModal);
  document.getElementById("orderModal").addEventListener("click", (e) => {
    if (e.target.id === "orderModal") closeOrderModal();
  });
  document.getElementById("delOrder").addEventListener("click", () => {
    if (confirm("Delete this order?")) {
      DB.deleteOrder(id);
      closeOrderModal();
      renderOrders();
      renderDashboard();
      toast("Order deleted");
    }
  });
}
function closeOrderModal() {
  document.getElementById("orderModal").classList.remove("open");
}

/* ---------- Add / edit product ---------- */
function bindProductForm() {
  const dz = document.getElementById("dropzone");
  const input = document.getElementById("imageInput");
  dz.addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024)
      return toast("Image is too large (please use one under 2MB).");
    const reader = new FileReader();
    reader.onload = () => {
      pendingImage = reader.result;
      document.getElementById("previewImg").src = pendingImage;
      document.getElementById("imgPreview").style.display = "block";
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("productForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.name.value.trim()) return toast("Product name is required.");
    if (f.price.value === "" || Number(f.price.value) < 0) return toast("Please enter a valid price.");
    DB.addProduct({
      name: f.name.value,
      description: f.description.value,
      price: f.price.value,
      category: f.category.value || "General",
      stock: f.stock.value,
      image: pendingImage,
      badge: f.badge.value,
      featured: f.featured.checked,
      reviews: f.reviews.value,
    });
    f.reset();
    pendingImage = "";
    document.getElementById("imgPreview").style.display = "none";
    refreshCatList();
    renderProductsTable();
    renderDashboard();
    toast("Product published — now live on the store.");
  });
}

function refreshCatList() {
  const cats = [...new Set(DB.getProducts().map((p) => p.category))];
  document.getElementById("catList").innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}">`).join("");
}

/* ---------- Manage products table ---------- */
function renderProductsTable() {
  const products = DB.getProducts();
  const tbody = document.querySelector("#productsTable tbody");
  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:30px">No products yet. Start with "Add Product".</td></tr>`;
    return;
  }
  tbody.innerHTML = products
    .map(
      (p) => `
    <tr>
      <td><div class="prod-mini"><img src="${p.image || PLACEHOLDER_IMG}" alt="" /><span>${escapeHtml(p.name)}${p.badge ? ` <span class="badge pending" style="margin-left:6px">${escapeHtml(p.badge)}</span>` : ""}</span></div></td>
      <td>${escapeHtml(p.category)}</td>
      <td>${money(p.price)}</td>
      <td>${p.stock == null ? "∞" : p.stock}</td>
      <td><span class="badge ${p.active ? "completed" : "cancelled"}">${p.active ? "Live" : "Hidden"}</span></td>
      <td>
        <div class="manage-actions">
          <button class="icon-btn" data-feature="${p.id}">${p.featured ? "Unfeature" : "Feature"}</button>
        </div>
      </td>
      <td>
        <div class="manage-actions">
          <button class="icon-btn" data-toggle="${p.id}">${p.active ? "Hide" : "Show"}</button>
          <button class="icon-btn del" data-del="${p.id}">Delete</button>
        </div>
      </td>
    </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-toggle]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = DB.getProduct(b.dataset.toggle);
      DB.updateProduct(b.dataset.toggle, { active: !p.active });
      renderProductsTable();
      renderDashboard();
    })
  );
  tbody.querySelectorAll("[data-feature]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = DB.getProduct(b.dataset.feature);
      DB.updateProduct(b.dataset.feature, { featured: !p.featured });
      renderProductsTable();
      toast(p.featured ? "Removed from Best Sellers" : "Added to Best Sellers");
    })
  );
  tbody.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => {
      if (confirm("Delete this product?")) {
        DB.deleteProduct(b.dataset.del);
        renderProductsTable();
        renderDashboard();
        refreshCatList();
        toast("Product deleted");
      }
    })
  );
}

/* ---------- Homepage content editor ---------- */
function loadHomepageForm() {
  const s = DB.getSettings();
  const f = document.getElementById("homepageForm");
  Object.keys(s).forEach((key) => {
    if (f[key] !== undefined) f[key].value = s[key];
  });
}
function bindHomepageForm() {
  document.getElementById("homepageForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const fields = [
      "heroOverline", "heroTitle", "heroSubtitle", "heroImage",
      "ratingValue", "ratingCount",
      "trust1Title", "trust1Sub", "trust2Title", "trust2Sub",
      "trust3Title", "trust3Sub", "trust4Title", "trust4Sub",
      "newsletterTitle", "newsletterSubtitle", "newsletterBody",
      "brandBlurb",
    ];
    const patch = {};
    fields.forEach((key) => (patch[key] = f[key].value));
    DB.saveSettings(patch);
    toast("Homepage updated — refresh the storefront to see it live.");
  });
}

/* ---------- Newsletter subscribers ---------- */
function renderSubscribers() {
  const subs = DB.getSubscribers();
  document.getElementById("subCount").textContent = `${subs.length} subscriber${subs.length === 1 ? "" : "s"}`;
  const tbody = document.querySelector("#subscribersTable tbody");
  if (!subs.length) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:30px">No subscribers yet — signups from the homepage newsletter form will appear here.</td></tr>`;
    return;
  }
  tbody.innerHTML = subs
    .map(
      (s) => `
    <tr>
      <td>${escapeHtml(s.email)}</td>
      <td>${fmtDate(s.subscribedAt)}</td>
      <td><button class="icon-btn del" data-unsub="${escapeHtml(s.email)}">Remove</button></td>
    </tr>`
    )
    .join("");
  tbody.querySelectorAll("[data-unsub]").forEach((b) =>
    b.addEventListener("click", () => {
      DB.deleteSubscriber(b.dataset.unsub);
      renderSubscribers();
      renderDashboard();
    })
  );
}

/* ---------- Settings ---------- */
function loadSettingsForm() {
  const s = DB.getSettings();
  document.querySelector('#settingsForm [name="currency"]').value = s.currency;
}
function bindSettings() {
  document.getElementById("settingsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const patch = { currency: f.currency.value.trim() || "Rs" };
    if (f.newPassword.value.trim()) patch.adminPassword = f.newPassword.value.trim();
    DB.saveSettings(patch);
    f.newPassword.value = "";
    renderAll();
    toast("Settings saved");
  });
  document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("Are you sure? All products and orders will be permanently deleted.")) {
      localStorage.removeItem(DB.KEYS.products);
      localStorage.removeItem(DB.KEYS.orders);
      localStorage.removeItem(DB.KEYS.cart);
      localStorage.removeItem(DB.KEYS.seeded);
      renderAll();
      toast("All data has been reset");
    }
  });
}

/* ---------- Helpers ---------- */
function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-GB") + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
let tTimer;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(tTimer);
  tTimer = setTimeout(() => t.classList.remove("show"), 2800);
}
