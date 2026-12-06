const StoreUI = {
  showToast(message) {
    const toast = document.getElementById("toastBox");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
  },

  openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add("show");
  },

  closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove("show");
  },

  renderStaticStoreInfo() {
    document.title = `${STORE_CONFIG.storeName} — ${STORE_CONFIG.tagline}`;
    document.getElementById("topPromoText").textContent = STORE_CONFIG.topPromoText;
    document.getElementById("brandLogoSlot").innerHTML = BRAND_ASSETS.logoSvg;
    document.getElementById("brandNameText").textContent = STORE_CONFIG.storeName;
    document.getElementById("brandTaglineText").textContent = STORE_CONFIG.tagline;
    document.getElementById("locationLeftText").textContent = STORE_CONFIG.locationNoteLeft;
    document.getElementById("locationRightText").textContent = STORE_CONFIG.locationNoteRight;
    document.getElementById("heroBadgeText").textContent = STORE_CONFIG.heroBadge;
    document.getElementById("heroTitleText").textContent = STORE_CONFIG.heroTitle;
    document.getElementById("heroDescText").textContent = STORE_CONFIG.heroDesc;

    const regionSelect = document.getElementById("custRegion");
    if (regionSelect) {
      regionSelect.innerHTML = STORE_CONFIG.regions
        .map((r) => `<option value="${r}">${r}</option>`)
        .join("");
    }

    const bankBox = document.getElementById("bankListBox");
    if (bankBox) {
      bankBox.innerHTML = STORE_CONFIG.bankAccounts
        .map((b) => `<div>• <strong>${b.bank}</strong>: ${b.number} (a.n. ${b.holder})</div>`)
        .join("");
    }
  },

  renderCategories(selectedCategory, onSelect) {
    const categories = ["Semua", ...new Set(EGG_PRODUCTS.map((p) => p.category))];
    const container = document.getElementById("categoryBar");
    if (!container) return;

    container.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="cat-btn ${selectedCategory === cat ? "active" : ""}"
          data-category="${cat}"
        >${cat}</button>
      `
      )
      .join("");

    container.querySelectorAll(".cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => onSelect(btn.dataset.category));
    });
  },

  renderProducts(products, cartState, onQtyChange) {
    const grid = document.getElementById("productGrid");
    const countLabel = document.getElementById("productCountLabel");
    if (!grid) return;

    if (countLabel) {
      countLabel.textContent = `${products.length} produk`;
    }

    if (products.length === 0) {
      grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:24px 0;font-size:13px;">Jenis telur tidak ditemukan.</p>`;
      return;
    }

    grid.innerHTML = products
      .map((product) => {
        const qty = cartState[product.id] || 0;
        const oldPriceHtml = product.oldPrice
          ? `<div class="price-old">${CartManager.formatRupiah(product.oldPrice)}</div>`
          : `<div class="price-old" style="visibility:hidden;">-</div>`;

        const actionHtml =
          qty === 0
            ? `<button type="button" class="btn-add" data-add-id="${product.id}">+ Tambah</button>`
            : `
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-dec-id="${product.id}">−</button>
                <span class="qty-val">${qty}</span>
                <button type="button" class="qty-btn" data-inc-id="${product.id}">+</button>
              </div>
            `;

        return `
          <article class="product-card">
            ${product.badge ? `<span class="promo-badge">${product.badge}</span>` : ""}
            <div class="thumb-box">${BRAND_ASSETS.renderEggIllustration(product.type)}</div>
            <div>
              <h3 class="prod-name">${product.name}</h3>
              <div class="prod-unit">${product.unit}</div>
              ${oldPriceHtml}
              <div class="price-now">${CartManager.formatRupiah(product.price)}</div>
            </div>
            ${actionHtml}
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-add-id]").forEach((btn) => {
      btn.addEventListener("click", () => onQtyChange(btn.dataset.addId, 1));
    });
    grid.querySelectorAll("[data-inc-id]").forEach((btn) => {
      btn.addEventListener("click", () => onQtyChange(btn.dataset.incId, 1));
    });
    grid.querySelectorAll("[data-dec-id]").forEach((btn) => {
      btn.addEventListener("click", () => onQtyChange(btn.dataset.decId, -1));
    });
  },

  renderFloatingCart(summary) {
    const badge = document.getElementById("cartBadge");
    const bar = document.getElementById("floatingCart");
    if (badge) badge.textContent = summary.totalQty;
    if (!bar) return;

    if (summary.totalQty === 0) {
      bar.style.display = "none";
    } else {
      bar.style.display = "flex";
      document.getElementById("floatingItemText").textContent = `${summary.totalQty} item • Gratis Ongkir Se-Lombok`;
      document.getElementById("floatingTotalText").textContent = CartManager.formatRupiah(summary.totalAmount);
    }
  },

  renderCheckoutModal(summary, lastBuyer) {
    const itemsBox = document.getElementById("cartItemsBox");
    const summaryBox = document.getElementById("cartSummaryBox");
    const form = document.getElementById("checkoutForm");

    if (lastBuyer) {
      document.getElementById("custName").value = lastBuyer.name || "";
      document.getElementById("custPhone").value = lastBuyer.phone || "";
      document.getElementById("custRegion").value = lastBuyer.region || STORE_CONFIG.regions[0];
      document.getElementById("custDistrict").value = lastBuyer.district || "";
      document.getElementById("custAddress").value = lastBuyer.address || "";
    }

    if (summary.totalQty === 0) {
      itemsBox.innerHTML = `<p style="font-size:13px;color:var(--text-muted);text-align:center;padding:16px 0;">Keranjang masih kosong. Pilih jenis telur terlebih dahulu.</p>`;
      summaryBox.innerHTML = "";
      form.style.display = "none";
      return;
    }

    form.style.display = "block";
    itemsBox.innerHTML = summary.items
      .map(
        (item) => `
        <div class="summary-row">
          <div>
            <div style="font-weight:700;">${item.name}</div>
            <div style="font-size:11px;color:var(--text-muted);">${item.qty} x ${CartManager.formatRupiah(item.price)}</div>
          </div>
          <div style="font-weight:700;">${CartManager.formatRupiah(item.subtotal)}</div>
        </div>
      `
      )
      .join("");

    summaryBox.innerHTML = `
      <div class="summary-row">
        <span>Ongkos Kirim Se-Lombok</span>
        <strong style="color:var(--brand-green);">GRATIS (Rp 0)</strong>
      </div>
      <div class="summary-row total">
        <span>Total Transfer</span>
        <span>${CartManager.formatRupiah(summary.totalAmount)}</span>
      </div>
    `;
  },

  renderOrdersList(orders) {
    const container = document.getElementById("ordersListBox");
    if (!container) return;

    if (!orders || orders.length === 0) {
      container.innerHTML = `<p style="font-size:13px;color:var(--text-muted);">Belum ada pesanan ditemukan.</p>`;
      return;
    }

    container.innerHTML = orders
      .map((order) => {
        const label = STORE_CONFIG.statusLabels[order.status] || order.status;
        const itemSummary = (order.items || []).map((i) => `${i.name} (${i.qty}x)`).join(", ");
        return `
          <div class="order-history-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong>${order.order_id}</strong>
              <span class="status-pill st-${order.status}">${label}</span>
            </div>
            <div style="margin-bottom:4px;">Pembeli: <strong>${order.customer?.name || "-"}</strong> (${order.customer?.region || ""})</div>
            <div style="color:var(--text-muted);margin-bottom:6px;">${itemSummary}</div>
            <div style="display:flex;justify-content:space-between;font-weight:700;">
              <span>Gratis Ongkir</span>
              <span style="color:var(--brand-red);">${CartManager.formatRupiah(order.total_amount)}</span>
            </div>
          </div>
        `;
      })
      .join("");
  }
};
