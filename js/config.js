const STORE_CONFIG = {
  storeName: "Lombok Egg",
  tagline: "Katalog Telur • Free Ongkir",
  topPromoText: "GRATIS ONGKIR SE-PULAU LOMBOK • Mataram, Lobar, Loteng, Lotim & KLU",
  heroBadge: "PESAN OTOMATIS KE WHATSAPP",
  heroTitle: "Pilih Telur, Isi Alamat, Langsung Kirim ke WA",
  heroDesc: "Tanpa ribet daftar akun. Pilih produk yang diinginkan, isi data pengiriman saat checkout, transfer manual, lalu pesanan diproses & dicatat hingga selesai.",
  locationNoteLeft: "Pengiriman ke seluruh wilayah Pulau Lombok • Gratis Ongkir",
  locationNoteRight: "Checkout Langsung WA",

    // Pengaturan Repository GitHub
  githubOwner: "ilhamkhan416",
  githubRepo: "TELUR-LOMBOK",
  githubBranch: "main", // ubah ke "master" jika branch utama repo memakai master
  customersPath: "data/customers.json",
  ordersPath: "data/orders.json",


  // Kontak Admin & Rekening Transfer Manual
  adminWhatsapp: "6283842552028",
  bankAccounts: [
    { bank: "BCA", number: "1234567890", holder: "Lombok Egg Official" },
    { bank: "BRI", number: "0987654321", holder: "Lombok Egg Official" }
  ],

  // Wilayah Pengiriman di Pulau Lombok
  regions: [
    "Kota Mataram",
    "Lombok Barat",
    "Lombok Tengah",
    "Lombok Timur",
    "Lombok Utara (KLU)"
  ],

  // Label Status Pesanan
  statusLabels: {
    PENDING_PAYMENT: "Menunggu Pembayaran",
    VERIFIED: "Terverifikasi",
    SHIPPING: "Sedang Dikirim",
    COMPLETED: "Selesai"
  }
};
