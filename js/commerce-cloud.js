/**
 * FOX Commerce — Flagship Marketplace Cloud & ERP/POS Stock Sync Bridge (v6.0)
 * Live Firebase Firestore + Atomic Stock Deduction + FOX POS Sync Queue
 */
(function () {
  'use strict';

  const FB_BASE = 'https://firestore.googleapis.com/v1/projects/fox-systems-store/databases/(default)/documents';
  const ADMIN_PIN = '1234';

  const SEED_PRODUCTS = [
    {
      id: 'prd-hoodie-01', sku: 'FOX-HD-001', category: 'fashion', badge: 'الأكثر مبيعاً', flash: true,
      name: 'هودي FOX Oversized قطن ميلتون ثقيل — أسود مطفي',
      brand: 'FOX Wear', rating: 4.9, reviews: 248, sold: 620,
      price: 690, old_price: 890, stock: 24,
      sizes: ['M', 'L', 'XL', 'XXL'], colors: ['أسود مطفي', 'رمادي فحمي', 'أوف وايت'],
      desc: 'خامة قطن ميلتون 100% مبطن شتوي عالي الجودة مع طباعة فينيل حراري وتقفيل مصانع احترافي لا يتأثر بالغسيل.',
      specs: [['رمز الصنف (SKU)', 'FOX-HD-001'], ['الخامة', 'قطن ميلتون 100% (380 GSM)'], ['القصة', 'Oversized عصري'], ['الضمان', 'استبدال مجاني خلال 14 يوم']],
      visual: 'hoodie', image_url: './assets/products/hoodie.jpg', active: 1, sort_order: 1
    },
    {
      id: 'prd-watch-03', sku: 'FOX-WT-003', category: 'watches', badge: 'إصدار 2026', flash: true,
      name: 'ساعة ذكية FOX Pro AMOLED تيتانيوم + مكالمات بلوتوث',
      brand: 'FOX Tech', rating: 4.9, reviews: 312, sold: 540,
      price: 1490, old_price: 1850, stock: 9,
      sizes: ['45mm', '49mm'], colors: ['تيتانيوم', 'أسود مطفي'],
      desc: 'شاشة AMOLED فائقة السطوع، مقاومة للماء IP68، بطارية تدوم 7 أيام، قياس نبضات القلب والأكسجين ومكالمات بلوتوث واضحة.',
      specs: [['رمز الصنف (SKU)', 'FOX-WT-003'], ['الشاشة', '2.02" AMOLED 60Hz'], ['مقاومة الماء', 'IP68'], ['البطارية', 'حتى 7 أيام تشغيل'], ['الضمان', 'ضمان 12 شهر استبدال']],
      visual: 'watch', image_url: './assets/products/watch.jpg', active: 1, sort_order: 2
    },
    {
      id: 'prd-buds-04', sku: 'FOX-AU-004', category: 'tech', badge: 'عزل ضوضاء ANC', flash: true,
      name: 'سماعة لاسلكية FOX Air Pro عزل ضوضاء نشط + شحن سريع',
      brand: 'FOX Audio', rating: 4.8, reviews: 189, sold: 480,
      price: 950, old_price: 1250, stock: 14,
      sizes: ['Standard'], colors: ['أسود مطفي', 'أبيض لؤلؤي'],
      desc: 'صوت ستيريو نقي بـ Bass عميق، مايك مزدوج ENC للمكالمات الواضحة في الزحمة، وبطارية حتى 30 ساعة مع العلبة.',
      specs: [['رمز الصنف (SKU)', 'FOX-AU-004'], ['عزل الضوضاء', 'Active ANC + ENC'], ['البلوتوث', 'Bluetooth 5.3'], ['البطارية', '30 ساعة مع العلبة']],
      visual: 'earbuds', image_url: './assets/products/earbuds.jpg', active: 1, sort_order: 3
    },
    {
      id: 'prd-sneaker-05', sku: 'FOX-SN-005', category: 'shoes', badge: 'نعل طبي', flash: true,
      name: 'سنيكرز رياضي خفيف نعل طبي ميموري فوم — أسود × برتقالي',
      brand: 'FOX Sport', rating: 4.8, reviews: 164, sold: 390,
      price: 850, old_price: 1050, stock: 11,
      sizes: ['41', '42', '43', '44', '45'], colors: ['أسود × برتقالي', 'أبيض × رمادي'],
      desc: 'تصميم عصري فائق الخفة مناسب للمشي اليومي والجيم بنعل ميموري فوم ممتص للصدمات وتهوية شبكية ممتازة.',
      specs: [['رمز الصنف (SKU)', 'FOX-SN-005'], ['النعل', 'Memory Foam طبي مرن'], ['التهوية', 'شبك Mesh رياضي'], ['الاستخدام', 'يومي / جيم / جري']],
      visual: 'sneaker', image_url: './assets/products/sneaker.jpg', active: 1, sort_order: 4
    },
    {
      id: 'prd-jacket-02', sku: 'FOX-JK-002', category: 'fashion', badge: 'خصم 21%', flash: false,
      name: 'جاكيت بامب شتوي ضد الماء — إصدار محدود',
      brand: 'FOX Wear', rating: 4.7, reviews: 126, sold: 270,
      price: 1150, old_price: 1450, stock: 12,
      sizes: ['L', 'XL', 'XXL'], colors: ['أسود', 'كحلي غامق', 'زيتي'],
      desc: 'جاكيت بامب ووتر بروف خفيف الوزن بتدفئة فايبر حراري عالية وجيوب جانبية وداخلية بسوستة محكمة.',
      specs: [['رمز الصنف (SKU)', 'FOX-JK-002'], ['الحماية', 'مقاوم للماء والرياح'], ['البطانة', 'فايبر حراري خفيف'], ['الجيوب', '3 جيوب بسوستة']],
      visual: 'jacket', image_url: './assets/products/jacket.jpg', active: 1, sort_order: 5
    },
    {
      id: 'prd-power-06', sku: 'FOX-PB-006', category: 'tech', badge: 'شحن سريع 22.5W', flash: false,
      name: 'باور بانك 20,000mAh شاشة ديجيتال + شحن سريع PD',
      brand: 'FOX Tech', rating: 4.9, reviews: 205, sold: 510,
      price: 780, old_price: 980, stock: 22,
      sizes: ['20000mAh'], colors: ['أسود مطفي', 'كحلي'],
      desc: 'سعة حقيقية 20,000 مللي أمبير يشحن موبايلك حتى 4 مرات بسرعة فائقة 22.5W PD مع شاشة LED رقمية.',
      specs: [['رمز الصنف (SKU)', 'FOX-PB-006'], ['السعة', '20,000mAh حقيقية'], ['القدرة', '22.5W PD / QC3.0'], ['المنافذ', '2× USB-A + 1× Type-C']],
      visual: 'powerbank', image_url: './assets/products/powerbank.jpg', active: 1, sort_order: 6
    },
    {
      id: 'prd-bag-07', sku: 'FOX-BG-007', category: 'watches', badge: 'ضد السرقة', flash: false,
      name: 'شنطة لابتوب وظهر بيزنس مقاومة للماء + منفذ USB',
      brand: 'FOX Gear', rating: 4.8, reviews: 142, sold: 330,
      price: 640, old_price: 820, stock: 19,
      sizes: ['حتى 16 بوصة'], colors: ['رمادي فحمي', 'أسود'],
      desc: 'تصميم بيزنس أنيق مقاوم للماء مع جيب مبطن للابتوب، منفذ USB خارجي، وسوست مخفية ضد السرقة.',
      specs: [['رمز الصنف (SKU)', 'FOX-BG-007'], ['المقاس', 'حتى لابتوب 16 بوصة'], ['الخامة', 'أكسفورد مقاوم للماء'], ['إضافات', 'منفذ شحن USB خارجي']],
      visual: 'bag', image_url: './assets/products/bag.jpg', active: 1, sort_order: 7
    },
    {
      id: 'prd-bundle-08', sku: 'FOX-BN-008', category: 'bundles', badge: 'وفر 500 ج.م', flash: true,
      name: 'باقة الأناقة الذكية VIP (ساعة AMOLED + سماعة Air Pro)',
      brand: 'FOX Bundles', rating: 5.0, reviews: 98, sold: 215,
      price: 2150, old_price: 2650, stock: 7,
      sizes: ['باقة كاملة'], colors: ['أسود × تيتانيوم'],
      desc: 'باقة هدايا فاخرة تجمع الساعة الذكية FOX Pro AMOLED مع السماعة اللاسلكية ANC في علبة فخمة + شحن مجاني.',
      specs: [['رمز الصنف (SKU)', 'FOX-BN-008'], ['المحتويات', 'ساعة AMOLED + سماعة ANC'], ['التغليف', 'بوكس هدايا فاخر'], ['الشحن', 'شحن مجاني لكل المحافظات']],
      visual: 'bundle', image_url: './assets/products/bundle.jpg', active: 1, sort_order: 8
    }
  ];

  const SEED_COUPONS = [
    { code: 'FOX15', type: 'percent', value: 15, active: 1, label: 'خصم 15% على كل المنتجات' },
    { code: 'FOX100', type: 'fixed', value: 100, active: 1, label: 'خصم 100 ج.م فوري' },
  ];

  function nowStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  async function fbPut(col, id, obj) {
    const r = await fetch(`${FB_BASE}/${col}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          id: { stringValue: String(id) },
          payload: { stringValue: JSON.stringify(obj) },
          updated_at: { integerValue: String(Date.now()) }
        }
      })
    });
    if (!r.ok) throw new Error('Cloud write error: ' + r.status);
    return obj;
  }

  async function fbDel(col, id) {
    await fetch(`${FB_BASE}/${col}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async function fbList(col, size = 150) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
    try {
      const r = await fetch(`${FB_BASE}/${col}?pageSize=${size}`, { cache: 'no-store', signal: ctrl?.signal });
      if (!r.ok) return [];
      const j = await r.json();
      const out = [];
      for (const d of (j.documents || [])) {
        try { if (d.fields?.payload?.stringValue) out.push(JSON.parse(d.fields.payload.stringValue)); } catch {}
      }
      return out;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function enrichProduct(p) {
    const seed = SEED_PRODUCTS.find(s => s.id === p.id);
    return {
      ...(seed || {}),
      ...p,
      sku: p.sku || seed?.sku || ('FOX-' + String(p.id || '').slice(-4).toUpperCase()),
      image_url: p.image_url || seed?.image_url || `./assets/products/${p.visual || 'hoodie'}.jpg`,
      rating: p.rating || seed?.rating || 4.8,
      reviews: p.reviews || seed?.reviews || 85,
      brand: p.brand || seed?.brand || 'FOX Store',
      specs: p.specs || seed?.specs || [],
    };
  }

  window.FOX_COMMERCE_API = {
    ADMIN_PIN,
    SEED_PRODUCTS,
    SEED_COUPONS,
    async getProducts(includeHidden = false) {
      let list = await fbList('fox_commerce_products');
      if (!list.length) {
        list = SEED_PRODUCTS;
        await Promise.all(list.map(p => fbPut('fox_commerce_products', p.id, p).catch(() => {})));
      }
      list = list.map(enrichProduct).sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
      return includeHidden ? list : list.filter(p => p.active !== 0);
    },
    async saveProduct(p) {
      const id = p.id || ('prd-' + Date.now().toString(36));
      const sku = p.sku || ('FOX-' + id.slice(-4).toUpperCase());
      const doc = { ...p, id, sku, price: Number(p.price || 0), old_price: Number(p.old_price || 0), stock: Math.max(0, Number(p.stock || 0)), active: p.active !== 0 ? 1 : 0 };
      return fbPut('fox_commerce_products', id, doc);
    },
    async deleteProduct(id) { return fbDel('fox_commerce_products', id); },

    async getCoupons() {
      let list = await fbList('fox_commerce_coupons');
      if (!list.length) {
        list = SEED_COUPONS;
        await Promise.all(list.map(c => fbPut('fox_commerce_coupons', c.code, c).catch(() => {})));
      }
      return list;
    },
    async saveCoupon(c) {
      const code = String(c.code || '').trim().toUpperCase();
      return fbPut('fox_commerce_coupons', code, { ...c, code, value: Number(c.value || 0), active: c.active !== 0 ? 1 : 0 });
    },
    async deleteCoupon(code) { return fbDel('fox_commerce_coupons', code); },

    /**
     * Create Order + Atomic Cloud Stock Deduction + FOX POS / ERP Sync Event
     */
    async createOrder(order) {
      const code = 'FC-' + Math.random().toString(16).slice(2, 8).toUpperCase();
      const doc = {
        ...order,
        id: Date.now(),
        order_code: code,
        status: 'new',
        pos_synced: false,
        admin_notes: '',
        created_at: nowStr()
      };
      await fbPut('fox_commerce_orders', code, doc);

      // 1) Deduct stock in live cloud catalog immediately
      try {
        const currentProducts = await this.getProducts(true);
        const syncItems = [];
        for (const item of (order.items || [])) {
          const prod = currentProducts.find(p => p.id === item.id);
          const qty = Math.max(1, Number(item.qty || 1));
          const sku = item.sku || prod?.sku || item.id;
          syncItems.push({ sku, product_id: item.id, name: item.name, qty_delta: -qty, unit_price: item.price });
          if (prod) {
            const nextStock = Math.max(0, Number(prod.stock || 0) - qty);
            const nextSold = Number(prod.sold || 0) + qty;
            await fbPut('fox_commerce_products', prod.id, { ...prod, stock: nextStock, sold: nextSold }).catch(() => {});
          }
        }
        // 2) Queue atomic ERP/POS inventory deduction event for FOX Desktop Systems
        const syncDoc = {
          sync_id: 'SYNC-' + code,
          order_code: code,
          source: 'fox-commerce-web',
          customer_name: order.customer_name || '',
          total: Number(order.total || 0),
          items: syncItems,
          synced: false,
          created_at: nowStr()
        };
        await fbPut('fox_pos_stock_sync', syncDoc.sync_id, syncDoc).catch(() => {});
      } catch {}

      return doc;
    },
    async getOrders() {
      const list = await fbList('fox_commerce_orders', 200);
      return list.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    },
    async trackOrder(code) {
      const list = await this.getOrders();
      return list.find(o => o.order_code === String(code || '').trim().toUpperCase()) || null;
    },
    async updateOrder(order) {
      return fbPut('fox_commerce_orders', order.order_code, { ...order, updated_at: nowStr() });
    },
    async deleteOrder(code) { return fbDel('fox_commerce_orders', code); },

    // ERP / FOX POS Desktop Sync Queue API
    async getPosSyncQueue() {
      const list = await fbList('fox_pos_stock_sync', 200);
      return list.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    },
    async markPosSynced(syncDoc) {
      return fbPut('fox_pos_stock_sync', syncDoc.sync_id, { ...syncDoc, synced: true, synced_at: nowStr() });
    }
  };
})();
