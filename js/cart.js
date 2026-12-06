const CartManager = {
  state: LocalStorageHelper.getCart(),

  formatRupiah(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  },

  updateQty(productId, delta) {
    const nextQty = (this.state[productId] || 0) + delta;
    if (nextQty <= 0) {
      delete this.state[productId];
    } else {
      this.state[productId] = nextQty;
    }
    LocalStorageHelper.saveCart(this.state);
    return this.state;
  },

  clear() {
    this.state = {};
    LocalStorageHelper.clearCart();
  },

  getItems() {
    return Object.entries(this.state)
      .map(([productId, qty]) => {
        const product = EGG_PRODUCTS.find((p) => p.id === productId);
        if (!product || qty <= 0) return null;
        return {
          ...product,
          qty,
          subtotal: product.price * qty
        };
      })
      .filter(Boolean);
  },

  getSummary() {
    const items = this.getItems();
    const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    return {
      items,
      totalQty,
      shippingFee: 0,
      totalAmount
    };
  },

  generateOrderId() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const code = String(Math.floor(100 + Math.random() * 900));
    return `LMB-${yyyy}${mm}${dd}-${code}`;
  },

  buildOrderRecord(orderId, buyerInput, summary) {
    const nowIso = new Date().toISOString();
    return {
      order_id: orderId,
      created_at: nowIso,
      customer: {
        name: buyerInput.name,
        phone: GitHubApi.normalizePhone(buyerInput.phone),
        region: buyerInput.region,
        district: buyerInput.district,
        address: buyerInput.address
      },
      items: summary.items.map((item) => ({
        id: item.id,
        name: item.name,
        unit: item.unit,
        price: item.price,
        qty: item.qty
      })),
      shipping_fee: summary.shippingFee,
      total_amount: summary.totalAmount,
      status: "PENDING_PAYMENT",
      updated_at: nowIso
    };
  },

  buildWhatsAppUrl(orderId, buyerInput, summary) {
    const phone = GitHubApi.normalizePhone(buyerInput.phone);
    const lines = summary.items
      .map((item, i) => `${i + 1}. ${item.name} x${item.qty} = ${this.formatRupiah(item.subtotal)}`)
      .join("\n");

    const message = [
      `Halo Admin ${STORE_CONFIG.storeName}, saya mau pesan telur:`,
      "",
      `*ID Order:* ${orderId}`,
      `*Nama:* ${buyerInput.name}`,
      `*No. WA:* ${phone}`,
      `*Wilayah:* ${buyerInput.district}, ${buyerInput.region}`,
      `*Alamat:* ${buyerInput.address}`,
      "",
      `*Detail Pesanan:*`,
      lines,
      "",
      `*Ongkir:* GRATIS (Se-Lombok)`,
      `*Total Transfer:* *${this.formatRupiah(summary.totalAmount)}*`,
      "",
      "Saya akan segera kirim bukti transfer di chat ini. Terima kasih!"
    ].join("\n");

    return `https://wa.me/${STORE_CONFIG.adminWhatsapp}?text=${encodeURIComponent(message)}`;
  }
};
