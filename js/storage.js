const STORAGE_KEYS = {
  cart: "lombok_egg_cart_v2",
  lastBuyer: "lombok_egg_last_buyer_v2",
  ghToken: "lombok_egg_gh_token_v2"
};

const LocalStorageHelper = {
  getCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "{}");
    } catch (_) {
      return {};
    }
  },

  saveCart(cartObj) {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartObj || {}));
  },

  clearCart() {
    localStorage.removeItem(STORAGE_KEYS.cart);
  },

  getLastBuyer() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.lastBuyer) || "null");
    } catch (_) {
      return null;
    }
  },

  saveLastBuyer(buyerObj) {
    localStorage.setItem(STORAGE_KEYS.lastBuyer, JSON.stringify(buyerObj || null));
  },

  getToken() {
    return localStorage.getItem(STORAGE_KEYS.ghToken) || "";
  },

  saveToken(token) {
    if (token && token.trim()) {
      localStorage.setItem(STORAGE_KEYS.ghToken, token.trim());
    } else {
      localStorage.removeItem(STORAGE_KEYS.ghToken);
    }
  }
};

const GitHubApi = {
  normalizePhone(phone) {
    let clean = String(phone || "").replace(/\D/g, "");
    if (clean.startsWith("0")) {
      clean = "62" + clean.slice(1);
    } else if (clean.startsWith("8")) {
      clean = "62" + clean;
    }
    return clean;
  },

  encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  },

  decodeBase64Utf8(base64Str) {
    const cleanBase64 = String(base64Str || "").replace(/\n/g, "");
    const binary = atob(cleanBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  },

  async fetchJsonFile(filePath) {
    const { githubOwner, githubRepo, githubBranch } = STORE_CONFIG;
    const url = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/${filePath}?ref=${githubBranch}&t=${Date.now()}`;
    const headers = {
      Accept: "application/vnd.github+json"
    };

    const token = LocalStorageHelper.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`Gagal membaca ${filePath} (${res.status})`);
    }

    const payload = await res.json();
    const rawText = this.decodeBase64Utf8(payload.content);
    let parsed = [];
    try {
      parsed = JSON.parse(rawText);
    } catch (_) {
      parsed = [];
    }

    return {
      data: Array.isArray(parsed) ? parsed : [],
      sha: payload.sha
    };
  },

  async writeJsonFile(filePath, arrayData, commitMessage) {
    const token = LocalStorageHelper.getToken();
    if (!token) {
      throw new Error("Token GitHub belum diatur di panel Admin.");
    }

    const { githubOwner, githubRepo, githubBranch } = STORE_CONFIG;
    const current = await this.fetchJsonFile(filePath);
    const url = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/${filePath}`;
    const formatted = JSON.stringify(arrayData, null, 2) + "\n";

    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: commitMessage,
        content: this.encodeBase64Utf8(formatted),
        sha: current.sha,
        branch: githubBranch
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Gagal menyimpan ${filePath} (${res.status})`);
    }

    return await res.json();
  },

  async getOrders() {
    const res = await this.fetchJsonFile(STORE_CONFIG.ordersPath);
    return res.data;
  },

  async getCustomers() {
    const res = await this.fetchJsonFile(STORE_CONFIG.customersPath);
    return res.data;
  },

  async createOrder(orderRecord) {
    const orders = await this.getOrders();
    orders.unshift(orderRecord);
    await this.writeJsonFile(
      STORE_CONFIG.ordersPath,
      orders,
      `Order baru ${orderRecord.order_id} (${orderRecord.customer.name})`
    );
    return orderRecord;
  },

  async updateOrderStatus(orderId, nextStatus) {
    const orders = await this.getOrders();
    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx < 0) {
      throw new Error(`Pesanan ${orderId} tidak ditemukan.`);
    }

    const prevStatus = orders[idx].status;
    const nowIso = new Date().toISOString();

    orders[idx] = {
      ...orders[idx],
      status: nextStatus,
      updated_at: nowIso
    };

    await this.writeJsonFile(
      STORE_CONFIG.ordersPath,
      orders,
      `Update status ${orderId} -> ${nextStatus}`
    );

    // Saat status menjadi COMPLETED, catat & perbarui data pelanggan di customers.json untuk promo
    if (nextStatus === "COMPLETED" && prevStatus !== "COMPLETED") {
      await this.upsertCustomerFromCompletedOrder(orders[idx]);
    }

    return orders[idx];
  },

  async upsertCustomerFromCompletedOrder(order) {
    const customers = await this.getCustomers();
    const buyer = order.customer || {};
    const phone = this.normalizePhone(buyer.phone);
    if (!phone) return;

    const nowIso = order.updated_at || new Date().toISOString();
    const idx = customers.findIndex((c) => this.normalizePhone(c.phone) === phone);

    if (idx >= 0) {
      const existing = customers[idx];
      customers[idx] = {
        ...existing,
        name: buyer.name || existing.name,
        phone,
        region: buyer.region || existing.region,
        district: buyer.district || existing.district,
        address: buyer.address || existing.address,
        total_orders: Number(existing.total_orders || 0) + 1,
        total_spent: Number(existing.total_spent || 0) + Number(order.total_amount || 0),
        last_order_at: nowIso
      };
    } else {
      const nextNum = String(customers.length + 1).padStart(4, "0");
      customers.push({
        customer_id: `CUST-${nextNum}`,
        name: buyer.name || "Pelanggan Lombok",
        phone,
        region: buyer.region || "Kota Mataram",
        district: buyer.district || "-",
        address: buyer.address || "-",
        joined_at: nowIso,
        total_orders: 1,
        total_spent: Number(order.total_amount || 0),
        last_order_at: nowIso
      });
    }

    await this.writeJsonFile(
      STORE_CONFIG.customersPath,
      customers,
      `Rekap pelanggan selesai order ${order.order_id}`
    );
  }
};
