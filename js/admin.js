const AdminPanel = {
  orders: [],
  customers: [],
  activeFilter: "ALL",

  showToast(message) {
    const toast = document.getElementById("toastBox");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
  },

  loadSavedTokenToInput() {
    const input = document.getElementById("ghTokenInput");
    const statusText = document.getElementById("tokenStatusText");
    const saved = LocalStorageHelper.getToken();

    if (input && saved) {
      input.value = saved;
    }
    if (statusText) {
      statusText.textContent = saved
        ? "Token tersimpan di browser ini (siap update status ke GitHub)."
        : "Belum ada token. Masukkan Fine-Grained Token untuk update status ke GitHub.";
    }
  },

  saveToken() {
    const input = document.getElementById("ghTokenInput");
    const token = input ? input.value.trim() : "";
    LocalStorageHelper.saveToken(token);
    this.loadSavedTokenToInput();
    this.showToast(token ? "Token GitHub disimpan." : "Token GitHub dihapus.");
  },

  async fetchAllData() {
    const ordersBox = document.getElementById("adminOrdersList");
    const customersBox = document.getElementById("adminCustomersList");

    if (ordersBox) {
      ordersBox.innerHTML = `<p style="font-size:13px;color:var(--text-muted);">Memuat pesanan dari GitHub...</p>`;
    }

    try {
      const [ordersData, customersData] = await Promise.all([
        GitHubApi.getOrders(),
        GitHubApi.getCustomers().catch(() => [])
      ]);

      this.orders = ordersData;
      this.customers = customersData;

      this.renderOrders();
      this.renderCustomers();
    } catch (err) {
      if (ordersBox) {
        ordersBox.innerHTML = `<p style="font-size:13px;color:var(--brand-red);">Gagal memuat data: ${err.message}</p>`;
      }
      if (customersBox) {
        customersBox.innerHTML = `<p style="font-size:13px;color:var(--text-muted);">Data pelanggan belum dapat dimuat.</p>`;
      }
    }
  },

  renderOrders() {
    const container = document.getElementById("adminOrdersList");
    if (!container) return;

    const filtered =
      this.activeFilter === "ALL"
        ? this.orders
        : this.orders.filter((o) => o.status === this.activeFilter);

    if (filtered.length === 0) {
      container.innerHTML = `<p style="font-size:13px;color:var(--text-muted);">Tidak ada pesanan pada filter ini.</p>`;
      return;
    }

    container.innerHTML = filtered
      .map((order) => {
        const label = STORE_CONFIG.statusLabels[order.status] || order.status;
        const itemsHtml = (order.items || [])
          .map((i) => `<li>${i.name} — ${i.qty}x (${CartManager.formatRupiah(i.price * i.qty)})</li>`)
          .join("");

        let actionButtons = "";
        if (order.status === "PENDING_PAYMENT") {
          actionButtons = `<button type="button" class="btn-action btn-verify" data-order-id="${order.order_id}" data-next-status="VERIFIED">Verifikasi Pembayaran</button>`;
        } else if (order.status === "VERIFIED") {
          actionButtons = `<button type="button" class="btn-action btn-ship" data-order-id="${order.order_id}" data-next-status="SHIPPING">Kirim Pesanan</button>`;
        } else if (order.status === "SHIPPING") {
          actionButtons = `<button type="button" class="btn-action btn-complete" data-order-id="${order.order_id}" data-next-status="COMPLETED">Pesanan Selesai (GitHub)</button>`;
        }

        const waCustomerUrl = `https://wa.me/${GitHubApi.normalizePhone(order.customer?.phone)}?text=${encodeURIComponent(
          `Halo ${order.customer?.name || "Kak"}, pesanan telur ${order.order_id} berstatus: ${label}. Terima kasih sudah belanja di ${STORE_CONFIG.storeName}!`
        )}`;

        return `
          <div class="order-admin-item">
            <div class="order-admin-head">
              <div>
                <strong>${order.order_id}</strong>
                <span style="font-size:12px;color:var(--text-muted);margin-left:6px;">${order.customer?.name || "-"}</span>
              </div>
              <span class="status-pill st-${order.status}">${label}</span>
            </div>
            <div class="order-admin-meta">
              WA: <strong>${order.customer?.phone || "-"}</strong> • Wilayah: <strong>${order.customer?.district || "-"}, ${order.customer?.region || "-"}</strong><br/>
              Alamat: ${order.customer?.address || "-"}
            </div>
            <ul style="padding-left:18px;font-size:12px;margin-bottom:8px;">${itemsHtml}</ul>
            <div style="font-size:13px;font-weight:800;color:var(--brand-red);">
              Total: ${CartManager.formatRupiah(order.total_amount)} (Gratis Ongkir)
            </div>
            <div class="order-admin-actions">
              ${actionButtons}
              <a href="${waCustomerUrl}" target="_blank" rel="noopener" class="btn-pill" style="text-decoration:none;">Chat Pembeli WA</a>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-next-status]").forEach((btn) => {
      btn.addEventListener("click", () =>
        this.changeStatus(btn.dataset.orderId, btn.dataset.nextStatus, btn)
      );
    });
  },

  async changeStatus(orderId, nextStatus, buttonEl) {
    if (!LocalStorageHelper.getToken()) {
      this.showToast("Simpan Token GitHub terlebih dahulu.");
      return;
    }

    const originalText = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = "Menyimpan...";

    try {
      await GitHubApi.updateOrderStatus(orderId, nextStatus);
      this.showToast(`Status ${orderId} diperbarui ke ${nextStatus}`);
      await this.fetchAllData();
    } catch (err) {
      this.showToast("Gagal update: " + err.message);
      buttonEl.disabled = false;
      buttonEl.textContent = originalText;
    }
  },

  renderCustomers() {
    const container = document.getElementById("adminCustomersList");
    if (!container) return;

    if (!this.customers || this.customers.length === 0) {
      container.innerHTML = `<p style="font-size:13px;color:var(--text-muted);">Belum ada data pelanggan selesai order.</p>`;
      return;
    }

    container.innerHTML = this.customers
      .map(
        (c) => `
        <div class="customer-row-card">
          <div>
            <div style="font-weight:800;font-size:13px;">${c.name} <span style="color:var(--text-muted);font-weight:600;">(${c.phone})</span></div>
            <div style="color:var(--text-muted);">${c.district}, ${c.region} • ${c.address}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:800;color:var(--brand-green);">${Number(c.total_orders || 0)}x Order • ${CartManager.formatRupiah(c.total_spent || 0)}</div>
            <button type="button" class="btn-pill" style="margin-top:4px;" data-copy-phone="${c.phone}">Salin No. WA Promo</button>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-copy-phone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.copyPhone).catch(() => {});
        this.showToast(`Nomor ${btn.dataset.copyPhone} disalin`);
      });
    });
  },

  bindEvents() {
    document.getElementById("saveTokenBtn")?.addEventListener("click", () => this.saveToken());
    document.getElementById("refreshDataBtn")?.addEventListener("click", () => this.fetchAllData());

    document.querySelectorAll("[data-filter-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-filter-status]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.activeFilter = btn.dataset.filterStatus;
        this.renderOrders();
      });
    });
  },

  init() {
    document.getElementById("adminBrandLogo").innerHTML = BRAND_ASSETS.logoSvg;
    document.getElementById("adminStoreTitle").textContent = `${STORE_CONFIG.storeName} — Panel Admin`;
    this.loadSavedTokenToInput();
    this.bindEvents();
    this.fetchAllData();
  }
};

document.addEventListener("DOMContentLoaded", () => AdminPanel.init());
