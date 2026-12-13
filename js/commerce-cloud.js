/**
 * FOX Commerce Demo — Real-Time Firebase Firestore Cloud Bridge
 * Collections: fox_commerce_products, fox_commerce_orders, fox_commerce_coupons
 */
(function () {
  'use strict';

  const FB_BASE = 'https://firestore.googleapis.com/v1/projects/fox-systems-store/databases/(default)/documents';
  const ADMIN_PIN = '1234';

  const SEED_PRODUCTS = [
    {
      id: 'prd-hoodie-01', category: 'fashion', badge: 'الأكثر مبيعاً',
      name: 'هودي FOX Oversized قطن ميلتون ثقيل',
      price: 690, old_price: 890, stock: 24,
      sizes: ['M', 'L', 'XL', 'XXL'], colors: ['أسود مطفي', 'رمادي فحمي', 'أوف وايت'],
      desc: 'خامة قطن ميلتون 100% مبطن شتوي عالي الجودة مع طباعة فينيل حراري لا تتأثر بالغسيل.',
      visual: 'hoodie', active: 1, sort_order: 1
    },
    {
      id: 'prd-jacket-02', category: 'fashion', badge: 'خصم 20%',
      name: 'جاكيت بامب شتوي ضد الماء — إصدار محدود',
      price: 1150, old_price: 1450, stock: 12,
      sizes: ['L', 'XL', 'XXL'], colors: ['أسود', 'كحلي غامق', 'زيتي'],
      desc: 'جاكيت بامب ووتر بروف خفيف الوزن بتدفئة عالية وجيوب بسوستة محكمة.',
      visual: 'jacket', active: 1, sort_order: 2
    },
    {
      id: 'prd-watch-03', category: 'watches', badge: 'جديد 2026',
      name: 'ساعة ذكية FOX Pro AMOLED + مكالمات بلوتوث',
      price: 1490, old_price: 1850, stock: 18,
      sizes: ['45mm', '49mm'], colors: ['تيتانيوم', 'أسود مطفي'],
      desc: 'شاشة AMOLED فائقة الوضوح، مقاومة للماء IP68، بطارية تدوم 7 أيام، وقياس نبضات القلب.',
      visual: 'watch', active: 1, sort_order: 3
    },
    {
      id: 'prd-buds-04', category: 'tech', badge: 'عزل ضوضاء ANC',
      name: 'سماعة لاسلكية FOX Air Pro عزل ضوضاء نشط',
      price: 950, old_price: 1250, stock: 30,
      sizes: ['Standard'], colors: ['أبيض لؤلؤي', 'أسود مطفي'],
      desc: 'صوت نقي بـ Bass عميق، مايك مزدوج للمكالمات الواضحة، وشحن سريع Type-C حتى 30 ساعة.',
      visual: 'earbuds', active: 1, sort_order: 4
    },
    {
      id: 'prd-sneaker-05', category: 'fashion', badge: 'راحة فائقة',
      name: 'سنيكرز رياضي خفيف نعل طبي ميموري فوم',
      price: 850, old_price: 1050, stock: 15,
      sizes: ['41', '42', '43', '44', '45'], colors: ['أسود × برتقالي', 'أبيض × رمادي'],
      desc: 'تصميم عصري مناسب للمشي اليومي والجيم بنعل مرن ممتص للصدمات وتهوية ممتازة.',
      visual: 'sneaker', active: 1, sort_order: 5
    },
    {
      id: 'prd-power-06', category: 'tech', badge: 'شحن سريع 22.5W',
      name: 'باور بانك 20,000mAh شاشة ديجيتال + كابلات مدمجة',
      price: 780, old_price: 980, stock: 22,
      sizes: ['20000mAh'], colors: ['أسود', 'كحلي'],
      desc: 'يدعم الشحن السريع PD وQC3.0 مع حماية ذكية للبطارية وشاشة LED لعرض النسبة.',
      visual: 'powerbank', active: 1, sort_order: 6
    },
    {
      id: 'prd-bag-07', category: 'watches', badge: 'ضد السرقة',
      name: 'شنطة لابتوب وظهر بيزنس مقاومة للماء + USB',
      price: 640, old_price: 820, stock: 19,
      sizes: ['حتى 16 بوصة'], colors: ['رمادي غامق', 'أسود'],
      desc: 'جيب مبطن للابتوب، منفذ USB خارجي للشحن، وسوست مخفية لحماية متعلقاتك.',
      visual: 'bag', active: 1, sort_order: 7
    },
    {
      id: 'prd-bundle-08', category: 'bundles', badge: 'عرض التوفير',
      name: 'باقة الأناقة الذكية (ساعة AMOLED + سماعة Air Pro)',
      price: 2150, old_price: 2650, stock: 10,
      sizes: ['باقة كاملة'], colors: ['أسود × تيتانيوم'],
      desc: 'وفر 500 ج.م واحصل على الساعة الذكية والسماعة اللاسلكية معاً + شحن مجاني!',
      visual: 'bundle', active: 1, sort_order: 8
    }
  ];

  const SEED_COUPONS = [
    { code: 'FOX15', type: 'percent', value: 15, active: 1, label: 'خصم 15% على كل المنتجات' },
    { code: 'FOX100', type: 'fixed', value: 100, active: 1, label: 'خصم 100 ج.م فوري' },
  ];

  function nowStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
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
    const r = await fetch(`${FB_BASE}/${col}?pageSize=${size}`, { cache: 'no-store' });
    if (!r.ok) return [];
    const j = await r.json();
    const out = [];
    for (const d of (j.documents || [])) {
      try { if (d.fields?.payload?.stringValue) out.push(JSON.parse(d.fields.payload.stringValue)); } catch {}
    }
    return out;
  }

  window.FOX_COMMERCE_API = {
    ADMIN_PIN,
    async getProducts(includeHidden = false) {
      let list = await fbList('fox_commerce_products');
      if (!list.length) {
        list = SEED_PRODUCTS;
        await Promise.all(list.map(p => fbPut('fox_commerce_products', p.id, p).catch(() => {})));
      }
      list.sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
      return includeHidden ? list : list.filter(p => p.active !== 0);
    },
    async saveProduct(p) {
      const id = p.id || ('prd-' + Date.now().toString(36));
      const doc = { ...p, id, price: Number(p.price || 0), old_price: Number(p.old_price || 0), stock: Number(p.stock || 0), active: p.active !== 0 ? 1 : 0 };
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

    async createOrder(order) {
      const code = 'FC-' + Math.random().toString(16).slice(2, 8).toUpperCase();
      const doc = { ...order, id: Date.now(), order_code: code, status: 'new', admin_notes: '', created_at: nowStr() };
      await fbPut('fox_commerce_orders', code, doc);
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
  };
})();
