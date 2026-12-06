const StoreApp = {
  selectedCategory: "Semua",

  getFilteredProducts() {
    const keyword = (document.getElementById("searchInput")?.value || "").toLowerCase().trim();
    return EGG_PRODUCTS.filter((product) => {
      const matchCategory =
        this.selectedCategory === "Semua" || product.category === this.selectedCategory;
      const matchKeyword =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.unit.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword);
      return matchCategory && matchKeyword;
    });
  },

  refreshCatalog() {
    StoreUI.renderCategories(this.selectedCategory, (cat) => {
      this.selectedCategory = cat;
      this.refreshCatalog();
    });

    StoreUI.renderProducts(this.getFilteredProducts(), CartManager.state, (productId, delta) => {
      CartManager.updateQty(productId, delta);
      this.refreshCatalog();
      StoreUI.renderFloatingCart(CartManager.getSummary());
    });
  },

  openCart() {
    StoreUI.renderCheckoutModal(CartManager.getSummary(), LocalStorageHelper.getLastBuyer());
    StoreUI.openModal("cartModal");
  },

  async openOrders() {
    const lastBuyer = LocalStorageHelper.getLastBuyer();
    const phoneInput = document.getElementById("trackPhoneInput");
    if (lastBuyer?.phone && phoneInput && !phoneInput.value) {
      phoneInput.value = lastBuyer.phone;
    }
    StoreUI.openModal("ordersModal");
    await this.loadOrders();
  },

  async loadOrders() {
    const box = document.getElementById("ordersListBox");
    if (box) {
      box.innerHTML = `<p style="font-size:13px;color:var(--text-muted);">Mengambil status pesanan...</p>`;
    }

    try {
      const orders = await GitHubApi.getOrders();
      const rawPhone = document.getElementById("trackPhoneInput")?.value.trim() || "";
      const normPhone = rawPhone ? GitHubApi.normalizePhone(rawPhone) : "";
      const filtered = normPhone
        ? orders.filter((o) => GitHubApi.normalizePhone(o.customer?.phone) === normPhone)
        : orders.slice(0, 6);

      StoreUI.renderOrdersList(filtered);
    } catch (err) {
      if (box) {
        box.innerHTML = `<p style="font-size:13px;color:var(--brand-red);">Gagal memuat pesanan: ${err.message}</p>`;
      }
    }
  },

  async submitCheckout(event) {
    event.preventDefault();
    const summary = CartManager.getSummary();
    if (summary.totalQty === 0) return;

    const buyerInput = {
      name: document.getElementById("custName").value.trim(),
      phone: GitHubApi.normalizePhone(document.getElementById("custPhone").value.trim()),
      region: document.getElementById("custRegion").value,
      district: document.getElementById("custDistrict").value.trim(),
      address: document.getElementById("custAddress").value.trim()
    };

    LocalStorageHelper.saveLastBuyer(buyerInput);

    const submitBtn = document.getElementById("checkoutWaBtn");
    submitBtn.disabled = true;
    submitBtn.textContent = "Menyiapkan pesan WhatsApp...";

    const orderId = CartManager.generateOrderId();
    const orderRecord = CartManager.buildOrderRecord(orderId, buyerInput, summary);

    try {
      if (LocalStorageHelper.getToken()) {
        await GitHubApi.createOrder(orderRecord);
      }
    } catch (err) {
      StoreUI.showToast("Catatan: " + err.message);
    }

    const waUrl = CartManager.buildWhatsAppUrl(orderId, buyerInput, summary);

    CartManager.clear();
    this.refreshCatalog();
    StoreUI.renderFloatingCart(CartManager.getSummary());
    StoreUI.closeModal("cartModal");

    submitBtn.disabled = false;
    submitBtn.textContent = "Kirim Pesanan Otomatis ke WhatsApp";

    window.open(waUrl, "_blank");
  },

  bindEvents() {
    document.getElementById("searchInput")?.addEventListener("input", () => this.refreshCatalog());
    document.getElementById("openCartBtn")?.addEventListener("click", () => this.openCart());
    document.getElementById("floatingCheckoutBtn")?.addEventListener("click", () => this.openCart());
    document.getElementById("closeCartBtn")?.addEventListener("click", () => StoreUI.closeModal("cartModal"));
    document.getElementById("checkoutForm")?.addEventListener("submit", (e) => this.submitCheckout(e));

    document.getElementById("openOrdersBtn")?.addEventListener("click", () => this.openOrders());
    document.getElementById("closeOrdersBtn")?.addEventListener("click", () => StoreUI.closeModal("ordersModal"));
    document.getElementById("searchTrackBtn")?.addEventListener("click", () => this.loadOrders());
  },

  init() {
    StoreUI.renderStaticStoreInfo();
    this.bindEvents();
    this.refreshCatalog();
    StoreUI.renderFloatingCart(CartManager.getSummary());
  }
};

document.addEventListener("DOMContentLoaded", () => StoreApp.init());
