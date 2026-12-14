/**
 * FOX Market — Amazon / Noon Grade Marketplace Storefront Engine v5.0
 */
(function () {
  'use strict';

  const API = window.FOX_COMMERCE_API;
  const WA_SALES = '201558565832';
  const VFCASH_NUM = '01055376782';
  const INSTAPAY_URL = 'https://ipn.eg/S/elsayed_allam_699/instapay/1aoivT';
  const FREE_SHIP_THRESHOLD = 1500;

  const state = {
    products: [],
    coupons: [],
    cart: JSON.parse(localStorage.getItem('fox_mp_cart') || '[]'),
    wishlist: JSON.parse(localStorage.getItem('fox_mp_wish') || '[]'),
    appliedCoupon: null,
    gov: { name: 'القاهرة والجيزة', fee: 60 },
    payMethod: 'cod',
    filters: { cat: 'all', price: 'all', minRate: 0, flashOnly: false, q: '', sort: 'featured' },
    slideIdx: 0,
  };

  const $ = id => document.getElementById(id);
  const fmt = n => Number(n || 0).toLocaleString('en-US');

  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.style.display = 'none'; }, 2800);
  }

  function saveLocal() {
    localStorage.setItem('fox_mp_cart', JSON.stringify(state.cart));
    localStorage.setItem('fox_mp_wish', JSON.stringify(state.wishlist));
    updateBadges();
  }

  function updateBadges() {
    const cartQty = state.cart.reduce((s, i) => s + i.qty, 0);
    $('cartBadge').textContent = cartQty;
    $('cartHeadCount').textContent = cartQty;
    $('wishBadge').textContent = state.wishlist.length;
  }

  function discountPct(p) {
    if (!p.old_price || p.old_price <= p.price) return 0;
    return Math.round(((p.old_price - p.price) / p.old_price) * 100);
  }

  function productCardHTML(p) {
    const disc = discountPct(p);
    const liked = state.wishlist.includes(p.id);
    const stockPct = Math.min(100, Math.max(18, Math.round((Number(p.stock || 10) / 30) * 100)));
    return `
      <article class="prod-card">
        <div class="prod-img-wrap" onclick="FOX_STORE.openProduct('${p.id}')">
          <img src="${p.image_url}" alt="${p.name}" loading="lazy" />
          ${disc > 0 ? `<span class="disc-pill num">-${disc}%</span>` : ''}
          <button class="wish-btn ${liked ? 'liked' : ''}" type="button" title="أضف للمفضلة"
            onclick="event.stopPropagation();FOX_STORE.toggleWish('${p.id}')">♥</button>
          <span class="express-tag">⚡ FOX Express</span>
        </div>
        <div class="prod-info">
          <div class="prod-brand">${p.brand || 'FOX Store'} • ${p.badge || 'أصلي 100%'}</div>
          <h3 class="prod-title" onclick="FOX_STORE.openProduct('${p.id}')">${p.name}</h3>
          <div class="rating-row">
            <span class="star-pill num">★ ${Number(p.rating || 4.8).toFixed(1)}</span>
            <span style="color:var(--text-muted)">(<span class="num">${p.reviews || 90}</span> تقييم)</span>
          </div>
          <div class="price-block">
            <span class="price-now num">${fmt(p.price)}</span> <span style="font-size:12px;font-weight:700">ج.م</span>
            ${p.old_price > p.price ? `<span class="price-old num">${fmt(p.old_price)} ج.م</span>` : ''}
          </div>
          <div class="stock-bar" title="المتاح في المخزون"><div class="stock-fill" style="width:${stockPct}%"></div></div>
          <div style="display:flex;gap:7px;margin-top:auto">
            <button class="btn btn-primary" style="flex:1;padding:8px 10px;font-size:12.5px" onclick="FOX_STORE.quickAdd('${p.id}')">🛒 أضف للسلة</button>
            <button class="btn btn-ghost" style="padding:8px 10px;font-size:12.5px" onclick="FOX_STORE.openProduct('${p.id}')">التفاصيل</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderFlashDeals() {
    const rail = $('flashRail');
    const flashItems = state.products.filter(p => p.flash || discountPct(p) >= 20);
    rail.innerHTML = flashItems.length
      ? flashItems.map(productCardHTML).join('')
      : '<div style="padding:16px;color:var(--text-muted)">لا توجد عروض فلاش حالياً.</div>';
  }

  function renderGrid() {
    let list = [...state.products];
    const f = state.filters;

    if (f.cat === 'flash') list = list.filter(p => p.flash || discountPct(p) >= 20);
    else if (f.cat !== 'all') list = list.filter(p => p.category === f.cat);

    if (f.flashOnly) list = list.filter(p => p.flash);
    if (f.price === 'under800') list = list.filter(p => p.price < 800);
    else if (f.price === '800to1500') list = list.filter(p => p.price >= 800 && p.price <= 1500);
    else if (f.price === 'over1500') list = list.filter(p => p.price > 1500);

    if (f.minRate > 0) list = list.filter(p => Number(p.rating || 0) >= f.minRate);

    if (f.q.trim()) {
      const q = f.q.trim().toLowerCase();
      list = list.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.desc || '').toLowerCase().includes(q)
      );
    }

    if (f.sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (f.sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (f.sort === 'discount') list.sort((a, b) => discountPct(b) - discountPct(a));
    else if (f.sort === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    else list.sort((a, b) => (b.sold || 0) - (a.sold || 0));

    $('resultsCount').innerHTML = `عرض <strong class="num">${list.length}</strong> من <strong class="num">${state.products.length}</strong> منتج`;
    $('prodGrid').innerHTML = list.length
      ? list.map(productCardHTML).join('')
      : `<div style="grid-column:1/-1;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:34px;text-align:center">
           <div style="font-size:32px;margin-bottom:8px">🔎</div>
           <strong>لم نجد منتجات مطابقة للبحث</strong>
           <p style="font-size:13px;color:var(--text-muted);margin:6px 0 12px">جرب تعديل الفلاتر أو البحث بكلمة أخرى.</p>
           <button class="btn btn-primary" onclick="FOX_STORE.resetFilters()">عرض كل المنتجات</button>
         </div>`;
  }

  function renderSuggest(q) {
    const box = $('searchSuggest');
    const clean = q.trim().toLowerCase();
    if (!clean) { box.classList.remove('open'); return; }
    const cat = $('searchCat').value;
    const matches = state.products.filter(p =>
      (cat === 'all' || p.category === cat) &&
      ((p.name || '').toLowerCase().includes(clean) || (p.brand || '').toLowerCase().includes(clean))
    ).slice(0, 5);

    if (!matches.length) {
      box.innerHTML = `<div style="padding:12px 14px;font-size:13px;color:var(--text-muted)">لا توجد نتائج لـ "${q}"</div>`;
      box.classList.add('open');
      return;
    }
    box.innerHTML = matches.map(p => `
      <div class="sug-row" onclick="FOX_STORE.openProduct('${p.id}');document.getElementById('searchSuggest').classList.remove('open')">
        <img src="${p.image_url}" alt="${p.name}" />
        <div style="flex:1">
          <div style="font-size:13px;font-weight:700">${p.name}</div>
          <div style="font-size:11.5px;color:var(--text-muted)">${p.brand} • ★ <span class="num">${p.rating}</span></div>
        </div>
        <strong class="num" style="color:var(--accent);font-size:13.5px">${fmt(p.price)} ج.م</strong>
      </div>
    `).join('');
    box.classList.add('open');
  }

  function calcTotals() {
    const sub = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    let disc = 0;
    if (state.appliedCoupon) {
      disc = state.appliedCoupon.type === 'percent'
        ? Math.round(sub * (state.appliedCoupon.value / 100))
        : Math.min(sub, state.appliedCoupon.value);
    }
    const afterDisc = Math.max(0, sub - disc);
    const hasFreeBundle = state.cart.some(i => i.id === 'prd-bundle-08');
    const ship = sub === 0 ? 0 : (afterDisc >= FREE_SHIP_THRESHOLD || hasFreeBundle ? 0 : state.gov.fee);
    return { sub, disc, ship, total: afterDisc + ship };
  }

  function renderCart() {
    const body = $('cartBody');
    if (!state.cart.length) {
      body.innerHTML = `<div style="text-align:center;padding:42px 10px;color:var(--text-muted)">
        <div style="font-size:40px;margin-bottom:8px">🛒</div>
        <strong>السلة فارغة حالياً</strong>
        <p style="font-size:12.5px;margin-top:6px">أضف منتجاتك المفضلة واستمتع بالشحن السريع.</p>
      </div>`;
    } else {
      body.innerHTML = state.cart.map((item, idx) => `
        <div style="display:flex;gap:11px;padding:11px 0;border-bottom:1px solid var(--border);align-items:center">
          <img src="${item.image_url}" alt="${item.name}" style="width:62px;height:62px;border-radius:8px;object-fit:cover;background:#F4F5F7;border:1px solid var(--border)" />
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:700;line-height:1.35">${item.name}</div>
            <div style="font-size:11.5px;color:var(--text-muted);margin:2px 0">${item.size} • ${item.color}</div>
            <div class="num" style="font-size:13.5px;font-weight:800;color:var(--accent)">${fmt(item.price)} ج.م</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:5px">
            <div style="display:flex;align-items:center;gap:5px">
              <button class="opt-chip" style="padding:2px 8px" onclick="FOX_STORE.chgQty(${idx}, -1)">-</button>
              <strong class="num" style="min-width:18px;text-align:center">${item.qty}</strong>
              <button class="opt-chip" style="padding:2px 8px" onclick="FOX_STORE.chgQty(${idx}, 1)">+</button>
            </div>
            <button style="background:none;border:none;color:var(--danger);font-size:11.5px;cursor:pointer;font-family:inherit" onclick="FOX_STORE.removeCart(${idx})">حذف</button>
          </div>
        </div>
      `).join('');
    }

    const t = calcTotals();
    $('cartSub').textContent = `${fmt(t.sub)} ج.م`;
    $('cartDiscRow').hidden = t.disc <= 0;
    $('cartDisc').textContent = `-${fmt(t.disc)} ج.م`;
    $('cartGovName').textContent = state.gov.name;
    $('cartShip').textContent = t.ship === 0 && t.sub > 0 ? 'مجاني 🎉' : `${fmt(t.ship)} ج.م`;
    $('cartTotal').textContent = `${fmt(t.total)} ج.م`;
    $('coFinalTotal').textContent = `${fmt(t.total)} ج.م`;
  }

  function renderWishlist() {
    const body = $('wishBody');
    const items = state.products.filter(p => state.wishlist.includes(p.id));
    if (!items.length) {
      body.innerHTML = `<div style="text-align:center;padding:42px 10px;color:var(--text-muted)">
        <div style="font-size:38px;margin-bottom:8px">♥</div>
        <strong>قائمة المفضلة فارغة</strong>
        <p style="font-size:12.5px;margin-top:6px">اضغط على أيقونة القلب لحفظ أي منتج للرجوع إليه لاحقاً.</p>
      </div>`;
      return;
    }
    body.innerHTML = items.map(p => `
      <div style="display:flex;gap:11px;padding:11px 0;border-bottom:1px solid var(--border);align-items:center">
        <img src="${p.image_url}" alt="${p.name}" style="width:60px;height:60px;border-radius:8px;object-fit:cover;background:#F4F5F7" />
        <div style="flex:1">
          <div style="font-size:13px;font-weight:700;cursor:pointer" onclick="FOX_STORE.closeDrawers();FOX_STORE.openProduct('${p.id}')">${p.name}</div>
          <div class="num" style="font-size:13.5px;font-weight:800;color:var(--accent);margin-top:2px">${fmt(p.price)} ج.م</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px">
          <button class="btn btn-primary" style="padding:5px 10px;font-size:11.5px" onclick="FOX_STORE.quickAdd('${p.id}')">للسلة</button>
          <button class="btn btn-ghost" style="padding:4px 8px;font-size:11px" onclick="FOX_STORE.toggleWish('${p.id}')">إزالة</button>
        </div>
      </div>
    `).join('');
  }

  function openProduct(id) {
    const p = state.products.find(x => x.id === id);
    if (!p) return;
    const disc = discountPct(p);
    let selSize = (p.sizes && p.sizes[0]) || 'Standard';
    let selColor = (p.colors && p.colors[0]) || 'قياسي';
    let qty = 1;

    const specsRows = (p.specs || []).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
    const modal = $('pdpModalContent');
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <span style="font-size:12px;font-weight:700;color:var(--teal)">${p.brand || 'FOX Store'} • ${p.badge || 'أصلي 100%'}</span>
        <button class="btn btn-ghost" style="padding:4px 10px" onclick="FOX_STORE.closeModals()">✕</button>
      </div>
      <div class="pdp-grid">
        <div>
          <img class="pdp-img" src="${p.image_url}" alt="${p.name}" />
        </div>
        <div>
          <h2 style="font-size:19px;font-weight:800;line-height:1.35;margin-bottom:8px">${p.name}</h2>
          <div class="rating-row" style="margin-bottom:12px">
            <span class="star-pill num">★ ${Number(p.rating || 4.8).toFixed(1)}</span>
            <span style="color:var(--text-muted)">(<span class="num">${p.reviews || 90}</span> تقييم موثق • تم بيع +<span class="num">${p.sold || 200}</span>)</span>
          </div>
          <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:9px;padding:12px 14px;margin-bottom:14px">
            <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">
              <strong class="num" style="font-size:26px;color:var(--accent)">${fmt(p.price)}</strong>
              <span style="font-weight:800">ج.م</span>
              ${p.old_price > p.price ? `<span class="price-old num" style="font-size:15px">${fmt(p.old_price)} ج.م</span>
                <span style="background:#DCFCE7;color:#15803D;font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:5px">وفر ${fmt(p.old_price - p.price)} ج.م (${disc}%)</span>` : ''}
            </div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:4px">⚡ توصيل FOX Express إلى <strong>${state.gov.name}</strong> • متاح <strong class="num">${p.stock}</strong> قطعة</div>
          </div>

          <p style="font-size:13.5px;color:var(--text-muted);margin-bottom:12px">${p.desc}</p>

          <div style="margin-bottom:11px">
            <div style="font-size:12.5px;font-weight:700;margin-bottom:6px">المقاس / الإصدار:</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap" id="pdpSizes">
              ${(p.sizes || ['Standard']).map((s, i) => `<button type="button" class="opt-chip ${i === 0 ? 'selected' : ''}" data-val="${s}">${s}</button>`).join('')}
            </div>
          </div>

          <div style="margin-bottom:13px">
            <div style="font-size:12.5px;font-weight:700;margin-bottom:6px">اللون:</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap" id="pdpColors">
              ${(p.colors || ['قياسي']).map((c, i) => `<button type="button" class="opt-chip ${i === 0 ? 'selected' : ''}" data-val="${c}">${c}</button>`).join('')}
            </div>
          </div>

          ${specsRows ? `<table class="specs-tbl">${specsRows}</table>` : ''}

          <div style="display:flex;gap:9px;align-items:center;margin-top:14px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:6px;border:1.5px solid var(--border-strong);border-radius:7px;padding:4px 8px">
              <button type="button" class="opt-chip" style="border:none" id="pdpQtyMinus">-</button>
              <strong class="num" id="pdpQtyVal" style="min-width:22px;text-align:center">1</strong>
              <button type="button" class="opt-chip" style="border:none" id="pdpQtyPlus">+</button>
            </div>
            <button type="button" class="btn btn-primary" style="flex:1;padding:11px" id="pdpAddBtn">🛒 أضف للسلة</button>
            <button type="button" class="btn btn-wa" style="padding:11px 16px" id="pdpBuyNowBtn">⚡ اشترِ الآن</button>
          </div>
        </div>
      </div>
    `;

    modal.querySelectorAll('#pdpSizes .opt-chip').forEach(btn => btn.addEventListener('click', () => {
      modal.querySelectorAll('#pdpSizes .opt-chip').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); selSize = btn.dataset.val;
    }));
    modal.querySelectorAll('#pdpColors .opt-chip').forEach(btn => btn.addEventListener('click', () => {
      modal.querySelectorAll('#pdpColors .opt-chip').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); selColor = btn.dataset.val;
    }));
    modal.querySelector('#pdpQtyMinus').addEventListener('click', () => { qty = Math.max(1, qty - 1); modal.querySelector('#pdpQtyVal').textContent = qty; });
    modal.querySelector('#pdpQtyPlus').addEventListener('click', () => { qty = Math.min(10, qty + 1); modal.querySelector('#pdpQtyVal').textContent = qty; });
    modal.querySelector('#pdpAddBtn').addEventListener('click', () => {
      addToCart(p, selSize, selColor, qty);
      closeModals();
      openCart();
    });
    modal.querySelector('#pdpBuyNowBtn').addEventListener('click', () => {
      addToCart(p, selSize, selColor, qty);
      closeModals();
      openCheckout();
    });

    $('pdpModalBg').classList.add('open');
  }

  function addToCart(p, size, color, qty = 1) {
    const existing = state.cart.find(i => i.id === p.id && i.size === size && i.color === color);
    if (existing) existing.qty += qty;
    else state.cart.push({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, size, color, qty });
    saveLocal();
    renderCart();
    toast(`✅ تم إضافة "${p.name.slice(0, 28)}..." للسلة`);
  }

  function quickAdd(id) {
    const p = state.products.find(x => x.id === id);
    if (!p) return;
    addToCart(p, (p.sizes && p.sizes[0]) || 'Standard', (p.colors && p.colors[0]) || 'قياسي', 1);
  }

  function toggleWish(id) {
    const idx = state.wishlist.indexOf(id);
    if (idx >= 0) { state.wishlist.splice(idx, 1); toast('تمت الإزالة من المفضلة'); }
    else { state.wishlist.push(id); toast('♥ تمت الإضافة لقائمة المفضلة'); }
    saveLocal();
    renderFlashDeals();
    renderGrid();
    renderWishlist();
  }

  function closeDrawers() {
    $('cartDrawerBg').classList.remove('open');
    $('wishDrawerBg').classList.remove('open');
  }
  function closeModals() {
    ['pdpModalBg', 'checkoutModalBg', 'govModalBg', 'trackModalBg'].forEach(id => $(id).classList.remove('open'));
  }
  function openCart() { renderCart(); $('cartDrawerBg').classList.add('open'); }
  function openCheckout() {
    if (!state.cart.length) { toast('السلة فارغة — أضف منتجاً أولاً'); return; }
    closeDrawers();
    renderCart();
    $('checkoutForm').style.display = 'block';
    $('coSuccessBox').style.display = 'none';
    $('checkoutModalBg').classList.add('open');
  }

  function startCarousel() {
    const slides = document.querySelectorAll('#heroCarousel .slide');
    const dots = document.querySelectorAll('#carDots .car-dot');
    const go = idx => {
      state.slideIdx = idx % slides.length;
      slides.forEach((s, i) => s.classList.toggle('active', i === state.slideIdx));
      dots.forEach((d, i) => d.classList.toggle('active', i === state.slideIdx));
    };
    dots.forEach(d => d.addEventListener('click', () => go(Number(d.dataset.idx))));
    setInterval(() => go(state.slideIdx + 1), 5200);
  }

  function startFlashTimer() {
    let sec = 4 * 3600 + 59 * 60 + 59;
    const tick = () => {
      const h = String(Math.floor(sec / 3600)).padStart(2, '0');
      const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      const el = $('flashTimer');
      if (el) el.textContent = `ينتهي خلال ${h}:${m}:${s}`;
      sec = sec > 0 ? sec - 1 : 4 * 3600 + 59 * 60;
    };
    tick();
    setInterval(tick, 1000);
  }

  function bindEvents() {
    // Theme toggle
    const savedTheme = localStorage.getItem('fox_mp_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    $('themeBtn').textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    $('themeBtn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('fox_mp_theme', next);
      $('themeBtn').textContent = next === 'dark' ? '☀️' : '🌙';
    });

    // Drawers & Modals
    $('cartOpenBtn').addEventListener('click', openCart);
    $('wishOpenBtn').addEventListener('click', () => { renderWishlist(); $('wishDrawerBg').classList.add('open'); });
    $('deliverBtn').addEventListener('click', () => $('govModalBg').classList.add('open'));
    $('trackOpenBtn').addEventListener('click', () => $('trackModalBg').classList.add('open'));
    $('goCheckoutBtn').addEventListener('click', openCheckout);

    ['cartDrawerBg', 'wishDrawerBg', 'pdpModalBg', 'checkoutModalBg', 'govModalBg', 'trackModalBg'].forEach(id => {
      $(id).addEventListener('click', e => { if (e.target === $(id)) { closeDrawers(); closeModals(); } });
    });

    // Dept Nav
    document.querySelectorAll('#deptNav .dept-link[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => FOX_STORE.selectCategory(btn.dataset.cat));
    });

    // Search
    $('searchInput').addEventListener('input', e => {
      state.filters.q = e.target.value;
      renderSuggest(e.target.value);
      renderGrid();
    });
    $('searchBtn').addEventListener('click', () => {
      state.filters.q = $('searchInput').value;
      state.filters.cat = $('searchCat').value;
      $('searchSuggest').classList.remove('open');
      renderGrid();
      $('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });
    document.addEventListener('click', e => {
      if (!$('megaSearchWrap').contains(e.target)) $('searchSuggest').classList.remove('open');
    });

    // Sidebar Filters
    document.querySelectorAll('input[name="fCat"]').forEach(r => r.addEventListener('change', e => { state.filters.cat = e.target.value; renderGrid(); }));
    document.querySelectorAll('input[name="fPrice"]').forEach(r => r.addEventListener('change', e => { state.filters.price = e.target.value; renderGrid(); }));
    document.querySelectorAll('input[name="fRate"]').forEach(r => r.addEventListener('change', e => { state.filters.minRate = Number(e.target.value); renderGrid(); }));
    $('fFlashOnly').addEventListener('change', e => { state.filters.flashOnly = e.target.checked; renderGrid(); });
    $('sortSelect').addEventListener('change', e => { state.filters.sort = e.target.value; renderGrid(); });
    $('resetFiltersBtn').addEventListener('click', () => FOX_STORE.resetFilters());

    // Coupon
    $('applyCouponBtn').addEventListener('click', () => {
      const code = $('couponInput').value.trim().toUpperCase();
      const found = state.coupons.find(c => c.code === code && c.active !== 0);
      if (!found) {
        state.appliedCoupon = null;
        $('couponMsg').style.color = 'var(--danger)';
        $('couponMsg').textContent = '❌ كود الخصم غير صحيح أو منتهي (جرب FOX15 أو FOX100)';
      } else {
        state.appliedCoupon = found;
        $('couponMsg').style.color = 'var(--success)';
        $('couponMsg').textContent = `✅ تم تطبيق ${found.code} — ${found.label || ''}`;
      }
      renderCart();
    });

    // Checkout Governorate sync
    $('coGov').addEventListener('change', e => {
      const [name, fee] = e.target.value.split('|');
      state.gov = { name, fee: Number(fee) };
      $('deliverGovLabel').textContent = `${name} ▾`;
      renderCart();
    });

    // Payment method tabs
    document.querySelectorAll('#payOpts .pay-opt').forEach(el => {
      el.addEventListener('click', () => {
        document.querySelectorAll('#payOpts .pay-opt').forEach(x => x.classList.remove('active'));
        el.classList.add('active');
        state.payMethod = el.dataset.pay;
        const h = $('payHint');
        if (state.payMethod === 'cod') {
          h.innerHTML = 'الدفع نقداً لمندوب <strong>FOX Express</strong> عند استلام ومعاينة الأوردر.';
        } else if (state.payMethod === 'vfcash') {
          h.innerHTML = `حول الإجمالي على رقم فودافون كاش: <strong class="num" style="color:var(--accent)">${VFCASH_NUM}</strong> ثم أرسل سكرين شوت الإيصال على واتساب بعد تأكيد الطلب.`;
        } else {
          h.innerHTML = `حول فوري عبر <a href="${INSTAPAY_URL}" target="_blank" style="color:var(--accent);font-weight:800">رابط إنستا باي الرسمي (IPN)</a> ثم أكد الطلب هنا (يدعم أيضاً الربط بـ Paymob / Kashier).`;
        }
      });
    });

    // Checkout submit -> Live Firebase Firestore
    $('checkoutForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('coSubmitBtn');
      btn.disabled = true; btn.textContent = 'جاري تسجيل الطلب سحابياً...';
      try {
        const t = calcTotals();
        const order = await API.createOrder({
          customer_name: $('coName').value.trim(),
          phone: $('coPhone').value.trim(),
          governorate: state.gov.name,
          address: $('coAddr').value.trim(),
          notes: $('coNotes').value.trim(),
          payment_method: state.payMethod,
          coupon: state.appliedCoupon ? state.appliedCoupon.code : '',
          subtotal: t.sub, discount: t.disc, shipping: t.ship, total: t.total,
          items: state.cart
        });
        const waText = encodeURIComponent(
          `أهلاً FOX Market، قمت بتأكيد طلب جديد:\n` +
          `كود الطلب: ${order.order_code}\n` +
          `الاسم: ${order.customer_name}\n` +
          `المحافظة: ${order.governorate}\n` +
          `الإجمالي: ${fmt(order.total)} ج.م\n` +
          `الدفع: ${order.payment_method}`
        );
        state.cart = [];
        state.appliedCoupon = null;
        saveLocal();
        renderCart();
        $('checkoutForm').style.display = 'none';
        $('coSuccessBox').style.display = 'block';
        $('coSuccessBox').innerHTML = `
          <div style="font-size:46px;margin-bottom:8px">🎉</div>
          <h3 style="font-size:20px;font-weight:800;margin-bottom:6px">تم تسجيل طلبك بنجاح!</h3>
          <p style="font-size:13.5px;color:var(--text-muted);margin-bottom:12px">كود تتبع الطلب الخاص بك:</p>
          <div class="num" style="display:inline-block;background:var(--surface-2);border:2px dashed var(--accent);padding:8px 22px;border-radius:8px;font-size:20px;font-weight:800;color:var(--accent);margin-bottom:16px">${order.order_code}</div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <a class="btn btn-wa" href="https://wa.me/${WA_SALES}?text=${waText}" target="_blank">💬 تأكيد الطلب وإرسال الإيصال واتساب</a>
            <button class="btn btn-ghost" onclick="FOX_STORE.closeModals()">متابعة التسوق</button>
          </div>
        `;
      } catch (err) {
        toast('حدث خطأ أثناء الاتصال بالسحابة — حاول مجدداً');
      } finally {
        btn.disabled = false; btn.textContent = '✅ تأكيد الطلب وإرساله الآن';
      }
    });

    // Track Order
    $('trackSearchBtn').addEventListener('click', async () => {
      const code = $('trackCodeInput').value.trim().toUpperCase();
      if (!code) return;
      $('trackResult').innerHTML = 'جاري البحث في السحابة...';
      const ord = await API.trackOrder(code);
      if (!ord) {
        $('trackResult').innerHTML = `<span style="color:var(--danger);font-weight:700">❌ لم نجد طلباً بالكود ${code}</span>`;
        return;
      }
      const map = { new: '🆕 طلب جديد (قيد المراجعة)', processing: '📦 جاري التجهيز والتغليف', shipped: '🚚 تم الشحن مع المندوب', delivered: '✅ تم التسليم بنجاح', cancelled: '❌ ملغي' };
      $('trackResult').innerHTML = `
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:9px;padding:12px">
          <div style="font-weight:800;font-size:15px;margin-bottom:6px">${map[ord.status] || ord.status}</div>
          <div>العميل: <strong>${ord.customer_name}</strong></div>
          <div>الإجمالي: <strong class="num" style="color:var(--accent)">${fmt(ord.total)} ج.م</strong></div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px">تاريخ الطلب: <span class="num">${ord.created_at}</span></div>
        </div>
      `;
    });
  }

  window.FOX_STORE = {
    openProduct,
    quickAdd,
    toggleWish,
    closeDrawers,
    closeModals,
    chgQty(idx, delta) {
      if (!state.cart[idx]) return;
      state.cart[idx].qty += delta;
      if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
      saveLocal(); renderCart();
    },
    removeCart(idx) { state.cart.splice(idx, 1); saveLocal(); renderCart(); },
    setGov(name, fee) {
      state.gov = { name, fee };
      $('deliverGovLabel').textContent = `${name} ▾`;
      const sel = $('coGov');
      if (sel) sel.value = `${name}|${fee}`;
      closeModals();
      renderCart();
      toast(`📍 تم ضبط التوصيل إلى: ${name}`);
    },
    selectCategory(cat) {
      state.filters.cat = cat;
      document.querySelectorAll('#deptNav .dept-link').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
      const rad = document.querySelector(`input[name="fCat"][value="${cat === 'flash' ? 'all' : cat}"]`);
      if (rad) rad.checked = true;
      renderGrid();
      $('catalogSection').scrollIntoView({ behavior: 'smooth' });
    },
    resetFilters() {
      state.filters = { cat: 'all', price: 'all', minRate: 0, flashOnly: false, q: '', sort: 'featured' };
      $('searchInput').value = '';
      $('fFlashOnly').checked = false;
      $('sortSelect').value = 'featured';
      document.querySelector('input[name="fCat"][value="all"]').checked = true;
      document.querySelector('input[name="fPrice"][value="all"]').checked = true;
      document.querySelector('input[name="fRate"][value="0"]').checked = true;
      document.querySelectorAll('#deptNav .dept-link').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
      renderGrid();
    },
    copyCoupon(code) {
      navigator.clipboard?.writeText(code).catch(() => {});
      $('couponInput').value = code;
      toast(`📋 تم نسخ كود الخصم ${code}`);
    }
  };

  async function init() {
    bindEvents();
    startCarousel();
    startFlashTimer();
    updateBadges();
    // Instant first paint (<50ms) like Amazon/Noon, then seamlessly hydrate from Firebase Cloud
    state.products = API.SEED_PRODUCTS;
    state.coupons = [
      { code: 'FOX15', type: 'percent', value: 15, active: 1, label: 'خصم 15% على كل المنتجات' },
      { code: 'FOX100', type: 'fixed', value: 100, active: 1, label: 'خصم 100 ج.م فوري' },
    ];
    renderFlashDeals();
    renderGrid();
    renderCart();
    try {
      const [prods, coups] = await Promise.all([API.getProducts(false), API.getCoupons()]);
      if (prods && prods.length) {
        state.products = prods;
        renderFlashDeals();
        renderGrid();
      }
      if (coups && coups.length) state.coupons = coups;
    } catch {}
  }

  init();
})();
