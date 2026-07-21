/* ============================================================
   Lumexa — Checkout logic
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  // If the cart is empty, show a prompt to return to the shop
  if (!DB.cartDetailed().length) {
    document.querySelector(".checkout-grid").innerHTML =
      `<div class="empty" style="grid-column:1/-1">
         <h3>Your cart is empty</h3>
         <p>Add a product before proceeding to checkout.</p>
         <p style="margin-top:20px"><a href="index.html" class="btn btn-gold">Return to Shop</a></p>
       </div>`;
    document.querySelector(".checkout-grid").style.gridTemplateColumns = "1fr";
    return;
  }

  renderSummary();
  renderTrust();
  bindPaymentToggle();
  bindCardFormatting();
  bindSubmit();
});

/* ---------- Trust reassurance ---------- */
function renderTrust() {
  const s = DB.getSettings();
  const box = document.getElementById("checkoutTrust");
  if (!box) return;
  const lines = [
    [s.trust1Title, s.trust1Sub],
    [s.trust2Title, s.trust2Sub],
    [s.trust3Title, s.trust3Sub],
  ];
  box.innerHTML = lines
    .map(([t, sub]) => `<div>✦ <strong style="color:var(--text)">${escapeHtml(t)}</strong> — ${escapeHtml(sub)}</div>`)
    .join("");
}

/* ---------- Order summary ---------- */
function renderSummary() {
  const lines = DB.cartDetailed();
  document.getElementById("summaryItems").innerHTML = lines
    .map(
      (l) => `
      <div class="summary-line">
        <span>${escapeHtml(l.name)} × ${l.qty}</span>
        <span>${money(l.lineTotal)}</span>
      </div>`
    )
    .join("");
  document.getElementById("summaryTotal").textContent = money(DB.cartTotal());
}

/* ---------- Payment toggle ---------- */
function bindPaymentToggle() {
  const opts = document.querySelectorAll(".pay-opt");
  const cardFields = document.getElementById("cardFields");
  document.querySelectorAll('input[name="payment"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      opts.forEach((o) => o.classList.remove("active"));
      radio.closest(".pay-opt").classList.add("active");
      cardFields.classList.toggle("hidden", radio.value !== "card");
    });
  });
}

/* ---------- Card input formatting ---------- */
function bindCardFormatting() {
  const num = document.querySelector('[name="cardNumber"]');
  const exp = document.querySelector('[name="cardExpiry"]');
  const cvv = document.querySelector('[name="cardCvv"]');
  if (num)
    num.addEventListener("input", () => {
      let v = num.value.replace(/\D/g, "").slice(0, 16);
      num.value = v.replace(/(.{4})/g, "$1 ").trim();
    });
  if (exp)
    exp.addEventListener("input", () => {
      let v = exp.value.replace(/\D/g, "").slice(0, 4);
      if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
      exp.value = v;
    });
  if (cvv) cvv.addEventListener("input", () => (cvv.value = cvv.value.replace(/\D/g, "")));
}

/* ---------- Submit / place order ---------- */
function bindSubmit() {
  document.getElementById("checkoutForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const payment = f.payment.value;

    // Card validation (demo)
    if (payment === "card") {
      const cn = f.cardNumber.value.replace(/\s/g, "");
      if (cn.length < 13 || !/^\d+$/.test(cn)) return toast("Please enter a valid card number.");
      if (!/^\d{2}\/\d{2}$/.test(f.cardExpiry.value)) return toast("Please enter expiry as MM/YY.");
      if (f.cardCvv.value.length < 3) return toast("Please enter a valid CVV.");
    }

    const customer = {
      name: f.name.value.trim(),
      phone: f.phone.value.trim(),
      email: f.email.value.trim(),
      address: f.address.value.trim(),
      city: f.city.value.trim(),
    };

    const paymentInfo =
      payment === "card"
        ? { method: "card", cardLast4: f.cardNumber.value.replace(/\s/g, "").slice(-4) }
        : { method: "cod" };

    const btn = document.getElementById("placeOrderBtn");
    btn.disabled = true;
    btn.textContent = "Processing...";

    // small "processing" delay for a more realistic feel
    setTimeout(() => {
      const order = DB.createOrder({ customer, payment: paymentInfo });
      if (!order) {
        btn.disabled = false;
        btn.textContent = "Place Order";
        return toast("Could not place order. Please try again.");
      }
      showSuccess(order);
    }, 700);
  });
}

function showSuccess(order) {
  document.getElementById("checkoutView").style.display = "none";
  document.getElementById("successView").style.display = "block";
  document.getElementById("orderNumber").textContent = order.number;
  document.getElementById("orderNote").textContent =
    order.payment.method === "cod"
      ? "Payment: Cash on Delivery — pay in cash when your order arrives."
      : "Payment: Card (demo) — recorded on card ending " + order.payment.cardLast4 + ".";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

let tTimer;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(tTimer);
  tTimer = setTimeout(() => t.classList.remove("show"), 2800);
}
