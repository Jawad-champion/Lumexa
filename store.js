/* ============================================================
   Lumexa — Shared Data Layer (localStorage "database")
   Loaded on every page. Persists products, orders, settings,
   homepage content and newsletter signups to localStorage.
   ============================================================ */

const DB = {
  KEYS: {
    products: "lumexa_products",
    orders: "lumexa_orders",
    cart: "lumexa_cart",
    settings: "lumexa_settings",
    subscribers: "lumexa_subscribers",
    seeded: "lumexa_seeded",
  },

  /* ---------- low level helpers ---------- */
  _read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error("DB read error", key, e);
      return fallback;
    }
  },
  _write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      // Usually QuotaExceeded — large images can fill up localStorage
      console.error("DB write error", key, e);
      alert(
        "Could not save data. Storage may be full (large images). " +
          "Please use a smaller image."
      );
      return false;
    }
  },
  _id(prefix) {
    return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  },

  /* ---------- settings (admin password, brand + homepage content) ---------- */
  getSettings() {
    return this._read(this.KEYS.settings, {
      adminPassword: "admin123", // default password — can be changed from the admin panel
      currency: "Rs",
      brandName: "Lumexa",
      brandBlurb: "Premium watches and luxury jewelry, crafted with precision and designed to elevate every moment.",
      heroOverline: "The Lumexa Collection",
      heroTitle: "Timeless Elegance,\nCrafted For You.",
      heroSubtitle: "Lumexa brings together premium men's watches and finely crafted jewelry — designed with precision, made to elevate every moment.",
      heroImage: "",
      ratingValue: "4.9",
      ratingCount: "10,000+ happy customers",
      trust1Title: "Free Shipping",
      trust1Sub: "On all orders over Rs 5,000",
      trust2Title: "Crafted to Last",
      trust2Sub: "Premium materials, precision build",
      trust3Title: "Easy Returns",
      trust3Sub: "7-day hassle-free returns",
      trust4Title: "Gift Wrapping",
      trust4Sub: "Complimentary luxury packaging",
      newsletterTitle: "Join Lumexa",
      newsletterSubtitle: "Get 10% off your first order",
      newsletterBody: "Subscribe for early access to new collections, exclusive offers and styling tips.",
    });
  },
  saveSettings(patch) {
    const s = { ...this.getSettings(), ...patch };
    this._write(this.KEYS.settings, s);
    return s;
  },

  /* ---------- products ---------- */
  getProducts() {
    return this._read(this.KEYS.products, []);
  },
  getProduct(id) {
    return this.getProducts().find((p) => p.id === id) || null;
  },
  addProduct({ name, description, price, image, category, stock, badge, featured, reviews }) {
    const products = this.getProducts();
    const product = {
      id: this._id("prod"),
      name: name.trim(),
      description: (description || "").trim(),
      price: Number(price) || 0,
      image: image || "",
      category: (category || "General").trim(),
      stock: stock === "" || stock == null ? null : Number(stock),
      badge: badge || "",
      featured: !!featured,
      reviews: reviews === "" || reviews == null ? 0 : Number(reviews),
      active: true,
      createdAt: Date.now(),
    };
    products.unshift(product);
    this._write(this.KEYS.products, products);
    return product;
  },
  updateProduct(id, patch) {
    const products = this.getProducts();
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    products[idx] = { ...products[idx], ...patch };
    this._write(this.KEYS.products, products);
    return products[idx];
  },
  deleteProduct(id) {
    const products = this.getProducts().filter((p) => p.id !== id);
    this._write(this.KEYS.products, products);
  },

  /* ---------- cart (browser-side) ---------- */
  getCart() {
    return this._read(this.KEYS.cart, []);
  },
  saveCart(cart) {
    this._write(this.KEYS.cart, cart);
  },
  addToCart(productId, qty = 1) {
    const cart = this.getCart();
    const line = cart.find((c) => c.productId === productId);
    if (line) line.qty += qty;
    else cart.push({ productId, qty });
    this.saveCart(cart);
    return cart;
  },
  setCartQty(productId, qty) {
    let cart = this.getCart();
    if (qty <= 0) cart = cart.filter((c) => c.productId !== productId);
    else {
      const line = cart.find((c) => c.productId === productId);
      if (line) line.qty = qty;
    }
    this.saveCart(cart);
    return cart;
  },
  removeFromCart(productId) {
    const cart = this.getCart().filter((c) => c.productId !== productId);
    this.saveCart(cart);
    return cart;
  },
  clearCart() {
    this.saveCart([]);
  },
  cartCount() {
    return this.getCart().reduce((n, c) => n + c.qty, 0);
  },
  cartDetailed() {
    const products = this.getProducts();
    return this.getCart()
      .map((c) => {
        const p = products.find((x) => x.id === c.productId);
        if (!p) return null;
        return { ...p, qty: c.qty, lineTotal: p.price * c.qty };
      })
      .filter(Boolean);
  },
  cartTotal() {
    return this.cartDetailed().reduce((sum, l) => sum + l.lineTotal, 0);
  },

  /* ---------- orders ---------- */
  getOrders() {
    return this._read(this.KEYS.orders, []);
  },
  createOrder({ customer, payment }) {
    const lines = this.cartDetailed();
    if (!lines.length) return null;
    const order = {
      id: this._id("ord"),
      number: "LMX-" + Date.now().toString().slice(-6),
      items: lines.map((l) => ({
        productId: l.id,
        name: l.name,
        price: l.price,
        qty: l.qty,
        lineTotal: l.lineTotal,
      })),
      total: this.cartTotal(),
      customer, // {name, phone, email, address, city}
      payment, // 'card' | 'cod' (+ masked card info)
      status: "pending", // pending | processing | completed | cancelled
      createdAt: Date.now(),
    };
    const orders = this.getOrders();
    orders.unshift(order);
    this._write(this.KEYS.orders, orders);
    this.clearCart();
    return order;
  },
  updateOrderStatus(id, status) {
    const orders = this.getOrders();
    const o = orders.find((x) => x.id === id);
    if (o) {
      o.status = status;
      this._write(this.KEYS.orders, orders);
    }
    return o;
  },
  deleteOrder(id) {
    this._write(this.KEYS.orders, this.getOrders().filter((o) => o.id !== id));
  },

  /* ---------- newsletter subscribers ---------- */
  getSubscribers() {
    return this._read(this.KEYS.subscribers, []);
  },
  addSubscriber(email) {
    email = (email || "").trim().toLowerCase();
    if (!email) return { ok: false, reason: "empty" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reason: "invalid" };
    const list = this.getSubscribers();
    if (list.some((s) => s.email === email)) return { ok: false, reason: "duplicate" };
    list.unshift({ email, subscribedAt: Date.now() });
    this._write(this.KEYS.subscribers, list);
    return { ok: true };
  },
  deleteSubscriber(email) {
    this._write(this.KEYS.subscribers, this.getSubscribers().filter((s) => s.email !== email));
  },

  /* ---------- stats for admin dashboard ---------- */
  stats() {
    const orders = this.getOrders();
    const revenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.total, 0);
    return {
      totalOrders: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      processing: orders.filter((o) => o.status === "processing").length,
      completed: orders.filter((o) => o.status === "completed").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      revenue,
      products: this.getProducts().length,
      subscribers: this.getSubscribers().length,
    };
  },

  /* ---------- one-time demo seed so the store never looks empty ---------- */
  seedDemoProductsIfEmpty() {
    if (this._read(this.KEYS.seeded, false)) return;
    this._write(this.KEYS.seeded, true);
    if (this.getProducts().length) return;

    const img = (bg, label) =>
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' width='500' height='620'>
           <rect width='100%' height='100%' fill='${bg}'/>
           <text x='50%' y='50%' fill='#f1e4bf' font-family='Georgia' font-size='30'
             text-anchor='middle' dominant-baseline='middle'>${label}</text>
         </svg>`
      );

    const demo = [
      { name: "Prestige Chronograph Watch", category: "Men's Watches", price: 8999, badge: "Bestseller", featured: true, reviews: 128, description: "Premium stainless-steel men's watch with a precision quartz movement and scratch-resistant glass — elegant, durable and built for everyday wear.", image: img("#20242c", "Prestige\\A0Chronograph") },
      { name: "Executive Leather Watch", category: "Men's Watches", price: 6499, badge: "Bestseller", featured: true, reviews: 96, description: "A sophisticated leather-strap watch for business and formal wear, from boardroom to evening event.", image: img("#2a2018", "Executive\\A0Leather") },
      { name: "Golden Bloom Earrings", category: "Earrings", price: 1899, badge: "", featured: true, reviews: 110, description: "Luxury gold-finish earrings inspired by nature, with delicate petals framing the face. Lightweight, all-day comfort.", image: img("#23202a", "Golden Bloom") },
      { name: "Aurora Crystal Necklace", category: "Necklaces", price: 3299, badge: "New", featured: true, reviews: 84, description: "Gold-plated crystal necklace with hand-set crystals that catch the light from every angle — a statement piece.", image: img("#1e2530", "Aurora Crystal") },
      { name: "Luna Pearl Bracelet", category: "Bracelets", price: 2499, badge: "", featured: true, reviews: 72, description: "Premium freshwater pearl bracelet, each pearl selected for its luster — understated everyday luxury.", image: img("#282430", "Luna Pearl") },
      { name: "Royal Charm Ring", category: "Rings", price: 1599, badge: "Limited", featured: true, reviews: 65, description: "Adjustable ring with a timeless setting that suits any occasion and fits every finger.", image: img("#2c241c", "Royal Charm") },
      { name: "Classic Bangle Set", category: "Bangles", price: 2199, badge: "", featured: false, reviews: 41, description: "A stackable set of classic gold-tone bangles, inspired by timeless fashion.", image: img("#241f2a", "Bangle Set") },
    ];
    demo.forEach((d) => this.addProduct(d));
  },
};

/* ---------- helpers global ---------- */
function money(n) {
  const s = DB.getSettings();
  return s.currency + " " + Number(n || 0).toLocaleString("en-PK");
}

function escapeHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function stars(n) {
  n = Math.max(0, Math.min(5, Math.round(n || 5)));
  return "★".repeat(n) + "☆".repeat(5 - n);
}

// placeholder image agar product ki koi image na ho
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'>
      <rect width='100%' height='100%' fill='#141414'/>
      <text x='50%' y='50%' fill='#C9A227' font-family='Georgia' font-size='28'
        text-anchor='middle' dominant-baseline='middle'>LUMEXA</text>
    </svg>`
  );
