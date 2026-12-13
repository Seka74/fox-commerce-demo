(function () {
  'use strict';

  const WA_INTL = '201558565832';
  const VODA_NO = '01055376782';
  const INSTA_URL = 'https://ipn.eg/S/elsayed_allam_699/instapay/1aoivT';

  const SHIPPING_RATES = {
    'القاهرة': 50, 'الجيزة': 50, 'الإسكندرية': 65, 'الدقهلية': 65, 'الشرقية': 65,
    'القليوبية': 60, 'الغربية': 65, 'المنوفية': 65, 'البحيرة': 70, 'كفر الشيخ': 70,
    'دمياط': 70, 'بورسعيد': 70, 'الإسماعيلية': 70, 'السويس': 70,
    'الفيوم': 75, 'بني سويف': 75, 'المنيا': 80, 'أسيوط': 85, 'سوهاج': 85, 'قنا': 90, 'الأقصر': 90, 'أسوان': 95, 'البحر الأحمر': 95
  };

  let PRODUCTS = [];
  let COUPONS = [];
  let CART = JSON.parse(localStorage.getItem('fox_demo_cart') || '[]');
  let activeCat = 'all';
  let activeCoupon = null;
  let selectedVariants = {}; // productId -> { size, color }
  let payMethod = 'cod';
  let receiptDataUrl = '';

  function esc(s) { return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function refreshIcons() { try { if (window.lucide) window.lucide.createIcons(); } catch {} }

  window.toggleTheme = function () {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('fox_comm_theme', next);
  };
  document.documentElement.setAttribute('data-theme', localStorage.getItem('fox_comm_theme') || 'dark');

  function getVisualSvg(v) {
    const MAP = {
      hoodie:    { bg: 'linear-gradient(135deg,#1e293b,#431407)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><path d="M20 14L10 24L16 32L20 28V52H44V28L48 32L54 24L44 14L38 18H26L20 14Z" stroke="#EA580C" stroke-width="2.5" fill="rgba(234,88,12,0.16)"/><path d="M26 18C26 22 38 22 38 18" stroke="#F8FAFC" stroke-width="2"/></svg>` },
      jacket:    { bg: 'linear-gradient(135deg,#0f172a,#1e3a8a)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><path d="M22 12L10 22L15 32L20 28V52H44V28L49 32L54 22L42 12H22Z" stroke="#60A5FA" stroke-width="2.5" fill="rgba(59,130,246,0.15)"/><line x1="32" y1="12" x2="32" y2="52" stroke="#F8FAFC" stroke-width="2"/></svg>` },
      watch:     { bg: 'linear-gradient(135deg,#0f172a,#134e4a)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><rect x="24" y="6" width="16" height="10" rx="2" stroke="#94A3B8" stroke-width="2"/><rect x="24" y="48" width="16" height="10" rx="2" stroke="#94A3B8" stroke-width="2"/><rect x="18" y="16" width="28" height="32" rx="7" stroke="#2DD4BF" stroke-width="2.5" fill="rgba(13,148,136,0.16)"/><path d="M32 24V32L37 35" stroke="#EA580C" stroke-width="2.5" stroke-linecap="round"/></svg>` },
      earbuds:   { bg: 'linear-gradient(135deg,#1e1b4b,#4c1d95)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><rect x="14" y="16" width="36" height="34" rx="10" stroke="#A78BFA" stroke-width="2.5" fill="rgba(167,139,250,0.16)"/><line x1="14" y1="28" x2="50" y2="28" stroke="#F8FAFC" stroke-width="2"/><circle cx="32" cy="37" r="3" fill="#EA580C"/></svg>` },
      sneaker:   { bg: 'linear-gradient(135deg,#18181b,#7c2d12)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><path d="M10 42H54V36C54 32 48 30 42 28L34 18H22L18 28L10 34V42Z" stroke="#FB923C" stroke-width="2.5" fill="rgba(249,115,22,0.16)"/><line x1="10" y1="46" x2="54" y2="46" stroke="#F8FAFC" stroke-width="3" stroke-linecap="round"/></svg>` },
      powerbank: { bg: 'linear-gradient(135deg,#0f172a,#065f46)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><rect x="18" y="10" width="28" height="44" rx="5" stroke="#34D399" stroke-width="2.5" fill="rgba(16,185,129,0.15)"/><path d="M34 22L27 33H33L30 43L38 31H32L34 22Z" fill="#EA580C"/></svg>` },
      bag:       { bg: 'linear-gradient(135deg,#1e293b,#334155)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><rect x="14" y="20" width="36" height="32" rx="6" stroke="#CBD5E1" stroke-width="2.5" fill="rgba(148,163,184,0.14)"/><path d="M24 20V14C24 11 40 11 40 14V20" stroke="#EA580C" stroke-width="2.5"/><line x1="14" y1="33" x2="50" y2="33" stroke="#94A3B8" stroke-width="2"/></svg>` },
      bundle:    { bg: 'linear-gradient(135deg,#1e1b4b,#7c2d12)', svg: `<svg width="86" height="86" viewBox="0 0 64 64" fill="none"><rect x="12" y="22" width="40" height="30" rx="5" stroke="#EA580C" stroke-width="2.5" fill="rgba(234,88,12,0.16)"/><line x1="32" y1="22" x2="32" y2="52" stroke="#F8FAFC" stroke-width="2.5"/><line x1="12" y1="34" x2="52" y2="34" stroke="#F8FAFC" stroke-width="2.5"/></svg>` },
    };
    const c = MAP[v] || MAP.hoodie;
    return `<div style="width:100%;height:100%;background:${c.bg};display:flex;align-items:center;justify-content:center;">${c.svg}</div>`;
  }

  window.setCat = function (c) {
    activeCat = c;
    document.querySelectorAll('.cat-tab').forEach(b => b.classList.toggle('active', b.dataset.c === c));
    renderProducts();
  };

  window.pickSize = function (pid, size) {
    selectedVariants[pid] = { ...(selectedVariants[pid] || {}), size };
    renderProducts();
  };

  window.renderProducts = function () {
    const q = (document.getElementById('q-search')?.value || '').trim().toLowerCase();
    const list = PRODUCTS.filter(p => (activeCat === 'all' || p.category === activeCat) && (!q || (p.name + ' ' + p.desc).toLowerCase().includes(q)));
    const grid = document.getElementById('prod-grid');

    grid.innerHTML = list.map(p => {
      const disc = p.old_price > p.price ? Math.round(((p.old_price - p.price) / p.old_price) * 100) : 0;
      const curSize = selectedVariants[p.id]?.size || (p.sizes?.[0] || '');
      const visualHtml = p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : getVisualSvg(p.visual);
      return `
        <article class="prod-card">
          <div class="prod-visual">
            ${visualHtml}
            ${p.badge ? `<span class="prod-badge">${esc(p.badge)}</span>` : ''}
            ${disc > 0 ? `<span class="prod-disc num">-${disc}%</span>` : ''}
          </div>
          <div class="prod-body">
            <h3>${esc(p.name)}</h3>
            <p class="prod-desc">${esc(p.desc || '')}</p>
            ${p.sizes?.length ? `<div class="opts-row">${p.sizes.map(sz => `<button type="button" class="opt-chip ${curSize===sz?'selected':''}" onclick="pickSize('${p.id}','${esc(sz)}')">${esc(sz)}</button>`).join('')}</div>` : ''}
            <div class="price-row">
              <div>
                <span class="price-now num">${p.price} ج.م</span>
                ${p.old_price > p.price ? `<span class="price-old num">${p.old_price} ج.م</span>` : ''}
              </div>
              <span style="font-size:11.5px;color:${p.stock > 0 ? 'var(--success)' : 'var(--danger)'};font-weight:700;">${p.stock > 0 ? `متوفر (${p.stock})` : 'نفذت الكمية'}</span>
            </div>
            <button type="button" class="btn btn-primary" style="width:100%;" ${p.stock <= 0 ? 'disabled' : ''} onclick="addToCart('${p.id}')">
              <i data-lucide="shopping-bag" width="15" height="15"></i>
              <span>أضف للسلة</span>
            </button>
          </div>
        </article>`;
    }).join('') || '<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--text-muted);">لا توجد منتجات مطابقة</div>';
    refreshIcons();
  };

  function saveCart() {
    localStorage.setItem('fox_demo_cart', JSON.stringify(CART));
    updateCartUI();
  }

  window.addToCart = function (pid) {
    const p = PRODUCTS.find(x => x.id === pid); if (!p) return;
    const size = selectedVariants[pid]?.size || (p.sizes?.[0] || '');
    const ex = CART.find(c => c.id === pid && c.size === size);
    if (ex) ex.qty++;
    else CART.push({ id: pid, name: p.name, price: p.price, size, qty: 1 });
    saveCart();
    openCart();
  };

  window.changeQty = function (idx, delta) {
    if (!CART[idx]) return;
    CART[idx].qty += delta;
    if (CART[idx].qty <= 0) CART.splice(idx, 1);
    saveCart();
  };

  function calcTotals() {
    const sub = CART.reduce((s, c) => s + c.price * c.qty, 0);
    let disc = 0;
    if (activeCoupon) {
      disc = activeCoupon.type === 'percent' ? Math.round(sub * activeCoupon.value / 100) : Math.min(sub, activeCoupon.value);
    }
    return { sub, disc, total: Math.max(0, sub - disc) };
  }

  function updateCartUI() {
    const count = CART.reduce((s, c) => s + c.qty, 0);
    document.getElementById('cart-count').textContent = count;
    const { sub, disc, total } = calcTotals();
    document.getElementById('c-sub').textContent = sub + ' ج.م';
    const dRow = document.getElementById('c-disc-row');
    dRow.hidden = disc <= 0;
    document.getElementById('c-disc').textContent = '-' + disc + ' ج.م';
    document.getElementById('c-tot').textContent = total + ' ج.م';

    document.getElementById('cart-items').innerHTML = CART.map((c, i) => `
      <div class="cart-item">
        <div>
          <strong style="font-size:13.5px;display:block;">${esc(c.name)}</strong>
          <small style="color:var(--text-muted);">${c.size ? 'المقاس: ' + esc(c.size) + ' • ' : ''}<span class="num">${c.price} ج.م</span></small>
        </div>
        <div class="qty-ctrl">
          <button type="button" class="qty-btn" onclick="changeQty(${i},-1)">-</button>
          <strong class="num">${c.qty}</strong>
          <button type="button" class="qty-btn" onclick="changeQty(${i},1)">+</button>
        </div>
      </div>
    `).join('') || '<div style="text-align:center;color:var(--text-muted);padding:40px;">السلة فارغة — أضف منتجات للبدء</div>';
  }

  window.applyCoupon = function () {
    const code = (document.getElementById('coupon-inp').value || '').trim().toUpperCase();
    const msg = document.getElementById('coupon-msg');
    const c = COUPONS.find(x => x.code === code && x.active !== 0);
    if (!c) {
      activeCoupon = null;
      msg.style.color = 'var(--danger)';
      msg.textContent = 'كود الخصم غير صحيح (جرّب FOX15 أو FOX100)';
    } else {
      activeCoupon = c;
      msg.style.color = 'var(--success)';
      msg.textContent = `تم تفعيل الكود ${c.code}: ${c.label || ''}`;
    }
    updateCartUI();
  };

  window.openCart = function () { document.getElementById('cart-drawer').classList.add('open'); };
  window.closeCart = function () { document.getElementById('cart-drawer').classList.remove('open'); };

  window.openCheckout = function () {
    if (!CART.length) return alert('السلة فارغة — أضف منتج واحد على الأقل');
    closeCart();
    payMethod = 'cod';
    receiptDataUrl = '';
    renderCheckoutModal();
    document.getElementById('checkout-modal').classList.add('open');
  };
  window.closeCheckout = function () { document.getElementById('checkout-modal').classList.remove('open'); };

  window.selectPay = function (m) {
    payMethod = m;
    document.querySelectorAll('.pay-opt').forEach(el => el.classList.toggle('active', el.dataset.m === m));
    const box = document.getElementById('online-pay-box');
    if (box) box.style.display = (m === 'cod') ? 'none' : 'block';
  };

  window.updateShipTotal = function () {
    const gov = document.getElementById('co-gov')?.value || 'القاهرة';
    const { total } = calcTotals();
    const ship = total >= 1500 ? 0 : (SHIPPING_RATES[gov] || 65);
    const el = document.getElementById('co-grand');
    if (el) el.innerHTML = `الشحن: <span class="num">${ship === 0 ? 'مجاني!' : ship + ' ج.م'}</span> • الإجمالي النهائي: <strong class="num" style="color:var(--accent);font-size:18px;">${total + ship} ج.م</strong>`;
  };

  window.handleCoReceipt = function (inp) {
    const f = inp.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      receiptDataUrl = r.result;
      document.getElementById('co-rec-lbl').textContent = '✅ تم إرفاق صورة الإيصال: ' + f.name;
    };
    r.readAsDataURL(f);
  };

  function renderCheckoutModal() {
    const govOpts = Object.keys(SHIPPING_RATES).map(g => `<option value="${g}">${g} (${SHIPPING_RATES[g]} ج.م)</option>`).join('');
    document.getElementById('checkout-body').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 style="font-size:18px;font-weight:800;">إتمام الطلب والشحن</h3>
        <button type="button" class="btn btn-ghost" style="padding:4px 10px;" onclick="closeCheckout()">×</button>
      </div>
      <form onsubmit="submitOrder(event)">
        <div class="field"><label>الاسم بالكامل</label><input id="co-name" required placeholder="مثال: أحمد محمد"></div>
        <div class="field"><label>رقم الواتساب (11 رقم)</label><input id="co-phone" class="num" maxlength="11" required placeholder="01xxxxxxxxx"></div>
        <div class="field"><label>المحافظة (حساب الشحن التلقائي)</label><select id="co-gov" onchange="updateShipTotal()">${govOpts}</select></div>
        <div class="field"><label>عنوان التوصيل بالتفصيل</label><textarea id="co-addr" rows="2" required placeholder="المدينة - الشارع - رقم العمارة - الدور"></textarea></div>

        <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:6px;">طريقة الدفع</label>
        <div class="pay-opts">
          <div class="pay-opt active" data-m="cod" onclick="selectPay('cod')">💵 الدفع عند الاستلام</div>
          <div class="pay-opt" data-m="vodafone_cash" onclick="selectPay('vodafone_cash')">🔴 فودافون كاش</div>
          <div class="pay-opt" data-m="instapay" onclick="selectPay('instapay')">🟣 إنستاباي (InstaPay)</div>
        </div>

        <div id="online-pay-box" style="display:none;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:12px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <span style="font-size:12.5px;">فودافون كاش: <strong class="num">${VODA_NO}</strong></span>
            <a href="${INSTA_URL}" target="_blank" style="color:var(--accent);font-size:12.5px;font-weight:700;">رابط إنستاباي المباشر ↗</a>
          </div>
          <input type="file" id="co-rec" accept="image/*" style="display:none;" onchange="handleCoReceipt(this)">
          <button type="button" class="btn btn-ghost" style="width:100%;" onclick="document.getElementById('co-rec').click()" id="co-rec-lbl">📤 ارفع صورة إيصال التحويل</button>
        </div>

        <div id="co-grand" style="background:var(--bg);padding:12px;border-radius:8px;border:1px solid var(--border);margin-bottom:14px;text-align:center;"></div>
        <button type="submit" class="btn btn-primary" id="co-submit" style="width:100%;padding:12px;font-size:15px;">تأكيد الطلب الآن</button>
      </form>
    `;
    updateShipTotal();
  }

  window.submitOrder = async function (e) {
    e.preventDefault();
    const name = document.getElementById('co-name').value.trim();
    const phone = document.getElementById('co-phone').value.trim();
    const gov = document.getElementById('co-gov').value;
    const addr = document.getElementById('co-addr').value.trim();
    if (!/^01[0125]\d{8}$/.test(phone)) return alert('أدخل رقم موبايل مصري صحيح (11 رقم)');
    if (payMethod !== 'cod' && !receiptDataUrl) return alert('يرجى رفع صورة إيصال التحويل أولاً');

    const { sub, disc, total } = calcTotals();
    const shipping = total >= 1500 ? 0 : (SHIPPING_RATES[gov] || 65);
    const grandTotal = total + shipping;

    const btn = document.getElementById('co-submit');
    btn.disabled = true; btn.textContent = 'جاري تسجيل الطلب...';

    const order = await window.FOX_COMMERCE_API.createOrder({
      customer_name: name, customer_phone: phone, governorate: gov, address: addr,
      items: CART, subtotal: sub, discount: disc, coupon: activeCoupon?.code || '',
      shipping, total: grandTotal, payment_method: payMethod, receipt_image: receiptDataUrl
    });

    const itemsTxt = CART.map(c => `• ${c.name} (${c.size || '-'}) × ${c.qty} = ${c.price * c.qty} ج.م`).join('\n');
    const waUrl = `https://wa.me/${WA_INTL}?text=${encodeURIComponent(`طلب جديد من متجر FOX Commerce 🛒\nكود الطلب: ${order.order_code}\nالعميل: ${name} (${phone})\nالعنوان: ${gov} - ${addr}\nطريقة الدفع: ${payMethod}\n\nالمنتجات:\n${itemsTxt}\n\nالإجمالي النهائي: ${grandTotal} ج.م`)}`;

    CART = []; activeCoupon = null; saveCart();
    document.getElementById('checkout-body').innerHTML = `
      <div style="text-align:center;padding:16px 6px;">
        <h3 style="color:var(--success);font-size:20px;margin-bottom:8px;">تم تسجيل طلبك بنجاح!</h3>
        <div style="font-size:24px;font-weight:800;color:var(--teal);margin:10px 0;" class="num" id="fc-order-code">${order.order_code}</div>
        <p style="font-size:13.5px;color:var(--text-muted);margin-bottom:18px;">احتفظ بالكود لمتابعة حالة الشحن في أي وقت.</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <a href="${waUrl}" target="_blank" class="btn btn-wa">تأكيد الطلب على واتساب</a>
          <button type="button" class="btn btn-ghost" onclick="closeCheckout()">متابعة التسوق</button>
        </div>
      </div>
    `;
  };

  window.openTrackModal = function () { document.getElementById('track-modal').classList.add('open'); };
  window.closeTrackModal = function () { document.getElementById('track-modal').classList.remove('open'); };
  window.doTrackOrder = async function () {
    const code = document.getElementById('trk-code').value.trim().toUpperCase();
    const res = document.getElementById('trk-res');
    res.textContent = 'جاري البحث...';
    const o = await window.FOX_COMMERCE_API.trackOrder(code);
    if (!o) { res.innerHTML = '<span style="color:var(--danger);font-weight:700;">رقم الطلب غير موجود</span>'; return; }
    const st = { new: 'طلب جديد قيد المراجعة', confirmed: 'تم التأكيد وجاري التجهيز', shipped: 'تم التسليم لشركة الشحن', delivered: 'تم التسليم بنجاح ✅', cancelled: 'ملغي' };
    res.innerHTML = `<div style="padding:12px;background:var(--bg);border-radius:8px;border:1px solid var(--border);">
      <div><strong>العميل:</strong> ${esc(o.customer_name)}</div>
      <div><strong>الإجمالي:</strong> <span class="num">${o.total} ج.م</span></div>
      <div><strong>الحالة:</strong> <strong style="color:var(--accent);">${st[o.status] || o.status}</strong></div>
      ${o.admin_notes ? `<div><strong>ملاحظة:</strong> ${esc(o.admin_notes)}</div>` : ''}
    </div>`;
  };

  (async () => {
    const [prods, coups] = await Promise.all([
      window.FOX_COMMERCE_API.getProducts(false),
      window.FOX_COMMERCE_API.getCoupons()
    ]);
    PRODUCTS = prods; COUPONS = coups;
    renderProducts();
    updateCartUI();
  })();
})();
