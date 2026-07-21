/* ============================================================
   Lumexa — Storefront logic (index.html)
   ============================================================ */

let activeCategory = "All";

document.addEventListener("DOMContentLoaded", () => {
  DB.seedDemoProductsIfEmpty();
  document.getElementById("year").textContent = new Date().getFullYear();
  renderHero();
  renderTrustBar();
  renderCollections();
  renderBestSellers();
  renderFilters();
  renderProducts();
  renderFooterShop();
  renderCart();
  bindCartDrawer();
  bindNewsletter();
});

/* ---------- Hero ---------- */
function renderHero() {
  const s = DB.getSettings();
  document.getElementById("heroOverline").textContent = s.heroOverline;
  document.getElementById("heroTitle").textContent = s.heroTitle;
  document.getElementById("heroSubtitle").textContent = s.heroSubtitle;
  document.getElementById("footerBlurb").textContent = s.brandBlurb;
  document.getElementById("newsletterTitle").textContent = s.newsletterTitle;
  document.getElementById("newsletterSubtitle").textContent = s.newsletterSubtitle;
  document.getElementById("newsletterBody").textContent = s.newsletterBody;
  document.getElementById("heroRating").innerHTML = `
    <span class="stars">★★★★★</span>
    <span class="rv">${escapeHtml(s.ratingValue)} / 5</span>
    <span class="rc">${escapeHtml(s.ratingCount)}</span>
  `;
  if (s.heroImage) {
    document.getElementById("hero").style.backgroundImage =
      `linear-gradient(180deg, rgba(15,18,24,0.72), rgba(15,18,24,0.86)), url('${s.heroImage}')`;
  }
}

/* ---------- Trust bar ---------- */
function renderTrustBar() {
  const s = DB.getSettings();
  const items = [
    ["🚚", s.trust1Title, s.trust1Sub],
    ["✦", s.trust2Title, s.trust2Sub],
    ["↺", s.trust3Title, s.trust3Sub],
    ["🎁", s.trust4Title, s.trust4Sub],
  ];
  document.getElementById("trustGrid").innerHTML = items
    .map(
      ([icon, title, sub]) => `
    <div class="trust-item">
      <div class="dot">${icon}</div>
      <div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(sub)}</span></div>
    </div>`
    )
    .join("");
}

/* ---------- Featured Collections (auto-built from live categories) ---------- */
function renderCollections() {
  const products = DB.getProducts().filter((p) => p.active);
  const cats = [...new Set(products.map((p) => p.category))];
  const grid = document.getElementById("collectionsGrid");

  if (!cats.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>No collections yet</h3><p>Add products from the admin portal to build your collections.</p></div>`;
    return;
  }

  grid.innerHTML = cats
    .map((cat) => {
      const inCat = products.filter((p) => p.category === cat);
      const cover = inCat.find((p) => p.image)?.image || PLACEHOLDER_IMG;
      return `
      <div class="collection-card" data-cat="${escapeHtml(cat)}">
        <img src="${cover}" alt="${escapeHtml(cat)}" loading="lazy" />
        <div class="collection-label">
          <strong>${escapeHtml(cat)}</strong>
          <span>${inCat.length} piece${inCat.length === 1 ? "" : "s"}</span>
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".collection-card").forEach((card) => {
    card.addEventListener("click", () => {
      activeCategory = card.dataset.cat;
      renderFilters();
      renderProducts();
      document.getElementById("products").scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* ---------- Best Sellers rail ---------- */
function renderBestSellers() {
  const active = DB.getProducts().filter((p) => p.active);
  let picks = active.filter((p) => p.featured);
  if (!picks.length) picks = active.slice(0, 6);
  const rail = document.getElementById("bestSellerRail");
  const section = document.getElementById("bestsellers");

  if (!picks.length) {
    section.style.display = "none";
    return;
  }
  section.style.display = "";
  rail.innerHTML = picks.map((p) => productCardHtml(p)).join("");
  bindAddToCart(rail);
}

/* ---------- Product card (shared markup) ---------- */
function productCardHtml(p) {
  const outOfStock = p.stock === 0;
  return `
    <article class="card">
      <div class="card-img">
        ${p.badge ? `<span class="card-badge">${escapeHtml(p.badge)}</span>` : ""}
        <img src="${p.image || PLACEHOLDER_IMG}" alt="${escapeHtml(p.name)}" loading="lazy" />
      </div>
      <div class="card-body">
        <span class="card-cat">${escapeHtml(p.category)}</span>
        <h3 class="card-title">${escapeHtml(p.name)}</h3>
        <p class="card-desc">${escapeHtml(p.description) || "—"}</p>
        ${p.reviews ? `<div class="card-rating">${stars(5)}<span>(${p.reviews})</span></div>` : ""}
        <div class="card-foot">
          <span class="price">${money(p.price)}</span>
          ${
            outOfStock
              ? `<span class="stock-out">Sold out</span>`
              : `<button class="btn btn-outline btn-sm" data-add="${p.id}">Add to Cart</button>`
          }
        </div>
      </div>
    </article>`;
}

function bindAddToCart(scope) {
  scope.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      DB.addToCart(btn.dataset.add, 1);
      const p = DB.getProduct(btn.dataset.add);
      renderCart();
      showToast(`${p.name} added to cart`);
      openDrawer();
    });
  });
}

/* ---------- Filters (categories) ---------- */
function renderFilters() {
  const cats = ["All", ...new Set(DB.getProducts().filter((p) => p.active).map((p) => p.category))];
  const bar = document.getElementById("filterBar");
  if (cats.length <= 1) { bar.innerHTML = ""; return; }
  bar.innerHTML = cats
    .map(
      (c) =>
        `<button class="chip ${c === activeCategory ? "active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
    )
    .join("");
  bar.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      activeCategory = chip.dataset.cat;
      renderFilters();
      renderProducts();
    });
  });
}

/* ---------- Product grid (full catalog) ---------- */
function renderProducts() {
  const grid = document.getElementById("productGrid");
  let products = DB.getProducts().filter((p) => p.active);
  if (activeCategory !== "All") products = products.filter((p) => p.category === activeCategory);

  if (!products.length) {
    grid.innerHTML = `
      <div class="empty" style="grid-column:1/-1">
        <h3>No products yet</h3>
        <p>Products added from the admin portal will appear here.</p>
        <p style="margin-top:20px"><a href="admin.html" class="btn btn-outline">Go to Admin Portal</a></p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => productCardHtml(p)).join("");
  bindAddToCart(grid);
}

/* ---------- Footer shop links (auto category list) ---------- */
function renderFooterShop() {
  const cats = [...new Set(DB.getProducts().filter((p) => p.active).map((p) => p.category))].slice(0, 6);
  const ul = document.getElementById("footerShop");
  ul.innerHTML =
    `<li><a href="#products">All Products</a></li>` +
    cats.map((c) => `<li><a href="#products" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</a></li>`).join("");
  ul.querySelectorAll("[data-cat]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      activeCategory = a.dataset.cat;
      renderFilters();
      renderProducts();
      document.getElementById("products").scrollIntoView({ behavior: "smooth" });
    })
  );
}

/* ---------- Cart drawer ---------- */
function renderCart() {
  const lines = DB.cartDetailed();
  document.getElementById("cartBadge").textContent = DB.cartCount();
  document.getElementById("cartTotal").textContent = money(DB.cartTotal());
  const body = document.getElementById("cartBody");
  const checkoutBtn = document.getElementById("checkoutBtn");

  if (!lines.length) {
    body.innerHTML = `<p style="color:var(--muted);text-align:center;padding:50px 0">Your cart is empty.</p>`;
    checkoutBtn.style.pointerEvents = "none";
    checkoutBtn.style.opacity = "0.5";
    return;
  }
  checkoutBtn.style.pointerEvents = "auto";
  checkoutBtn.style.opacity = "1";

  body.innerHTML = lines
    .map(
      (l) => `
    <div class="cart-line">
      <img src="${l.image || PLACEHOLDER_IMG}" alt="${escapeHtml(l.name)}" />
      <div class="cart-line-info">
        <h4>${escapeHtml(l.name)}</h4>
        <div class="price">${money(l.price)}</div>
        <div class="qty">
          <button data-dec="${l.id}">−</button>
          <span>${l.qty}</span>
          <button data-inc="${l.id}">+</button>
        </div>
        <button class="link-remove" data-rm="${l.id}">Remove</button>
      </div>
      <div class="price">${money(l.lineTotal)}</div>
    </div>`
    )
    .join("");

  body.querySelectorAll("[data-inc]").forEach((b) =>
    b.addEventListener("click", () => { DB.addToCart(b.dataset.inc, 1); renderCart(); })
  );
  body.querySelectorAll("[data-dec]").forEach((b) =>
    b.addEventListener("click", () => {
      const line = DB.getCart().find((c) => c.productId === b.dataset.dec);
      DB.setCartQty(b.dataset.dec, (line ? line.qty : 1) - 1);
      renderCart();
    })
  );
  body.querySelectorAll("[data-rm]").forEach((b) =>
    b.addEventListener("click", () => { DB.removeFromCart(b.dataset.rm); renderCart(); })
  );
}

/* ---------- Drawer open/close ---------- */
function bindCartDrawer() {
  document.getElementById("openCart").addEventListener("click", openDrawer);
  document.getElementById("closeCart").addEventListener("click", closeDrawer);
  document.getElementById("drawerOverlay").addEventListener("click", closeDrawer);
}
function openDrawer() {
  document.getElementById("cartDrawer").classList.add("open");
  document.getElementById("drawerOverlay").classList.add("open");
}
function closeDrawer() {
  document.getElementById("cartDrawer").classList.remove("open");
  document.getElementById("drawerOverlay").classList.remove("open");
}

/* ---------- Newsletter ---------- */
function bindNewsletter() {
  const form = document.getElementById("newsletterForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = form.email.value;
    const res = DB.addSubscriber(email);
    if (res.ok) {
      showToast("Subscribed! 10% off code is on its way.");
      form.reset();
    } else if (res.reason === "duplicate") {
      showToast("You're already subscribed.");
    } else {
      showToast("Please enter a valid email address.");
    }
  });
}

/* ---------- Toast ---------- */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
}
