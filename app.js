/* ============================================================================
   LocalKart — Interactive UI Controller & Application Engine
   VTU 1BCP308 | Team 25 | Belagavi Local Business & Stock Analytics Portal
   ============================================================================ */

(function () {
  const Store = window.LocalKartStore;
  const I18N = window.LOCALKART_I18N;
  const CATEGORIES = window.LOCALKART_CATEGORIES;
  const AREAS = window.LOCALKART_AREAS;

  let state = Store.loadState();

  // Always open on the unique Login page first; user continues into the portal after login
  if (state.session) {
    state.session.currentBizId = null;
  }

  const ui = {
    view: 'login',
    dashTab: 'stock',
    custTab: 'buy',
    custQuery: '',
    custVendor: 'all',
    custStockOnly: false,
    cart: [],
    exploreQuery: '',
    exploreCategory: 'all',
    exploreArea: 'all',
    exploreSort: 'views',
    stockQuery: '',
    stockStatus: 'all',
    stockSort: 'stock-asc',
    logActionFilter: 'ALL',
    authMode: 'login',
    showPassword: false,
    testResults: null
  };

  /* -------------------- Helpers -------------------- */

  function lang() {
    return state.session && state.session.lang === 'kn' ? 'kn' : 'en';
  }

  function t(key, vars) {
    const dict = I18N[lang()] || I18N.en;
    let str = dict[key] !== undefined ? dict[key] : I18N.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return str;
  }

  function dict() {
    return I18N[lang()] || I18N.en;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function displayBizName(b) {
    if (!b) return '';
    return lang() === 'kn' && b.nameKn ? b.nameKn : b.name;
  }

  function displayProdName(p) {
    if (!p) return '';
    return lang() === 'kn' && p.nameKn ? p.nameKn : p.name;
  }

  function categoryLabel(catId) {
    const found = CATEGORIES.find((c) => c.id === catId);
    return found ? `${found.emoji} ${t(found.labelKey)}` : catId;
  }

  function statusBadgeHtml(status) {
    if (status === 'out') {
      return `<span class="badge badge-danger">● ${esc(t('statusOutStock'))}</span>`;
    }
    if (status === 'low') {
      return `<span class="badge badge-warning">● ${esc(t('statusLowStock'))}</span>`;
    }
    return `<span class="badge badge-success">● ${esc(t('statusInStock'))}</span>`;
  }

  function actionBadgeHtml(action) {
    const map = {
      RESTOCK: 'badge-success',
      NEW: 'badge-primary',
      SALE: 'badge-accent',
      ADJUST: 'badge-info',
      EDIT: 'badge-neutral',
      DELETE: 'badge-danger'
    };
    return `<span class="badge ${map[action] || 'badge-neutral'}">${esc(action)}</span>`;
  }

  function formatINR(num) {
    const n = Number(num) || 0;
    return '₹' + n.toLocaleString('en-IN');
  }

  function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(lang() === 'kn' ? 'kn-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function currentBusiness() {
    if (!state.session || !state.session.currentBizId) return null;
    return state.businesses.find((b) => b.id === state.session.currentBizId) || null;
  }

  function toast(message, type = 'success') {
    const root = document.getElementById('toastRoot');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'danger' ? '⚠️' : type === 'warning' ? '🔔' : '✅';
    el.innerHTML = `<span>${icon}</span><span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function persist() {
    const res = Store.saveState(state);
    if (!res.ok) {
      toast('Storage limit reached: ' + res.error, 'danger');
    }
  }

  /* -------------------- Modal System -------------------- */

  function openModal({ title, bodyHtml, footerHtml = '', size = '' }) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-backdrop" id="modalBackdrop">
        <div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modalTitleText">
          <div class="modal-header">
            <h2 class="modal-title" id="modalTitleText">${esc(title)}</h2>
            <button type="button" class="modal-close" id="modalCloseBtn" aria-label="${esc(t('close'))}">×</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
        </div>
      </div>
    `;
    const close = () => closeModal();
    document.getElementById('modalCloseBtn').addEventListener('click', close);
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') close();
    });
  }

  function closeModal() {
    document.getElementById('modalRoot').innerHTML = '';
  }

  /* -------------------- Header & Chrome Sync -------------------- */

  function syncChrome() {
    document.documentElement.lang = lang();
    document.body.classList.toggle('large-text', Boolean(state.session.largeText));

    document.getElementById('brandSubText').textContent = t('brandSub');
    document.getElementById('courseMetaText').textContent = t('courseMeta');
    document.getElementById('offlineBadgeText').textContent = t('offlineReady');
    document.getElementById('footerLeft').textContent = t('footerLeft');
    document.getElementById('footerRight').textContent = t('footerRight');

    const online = navigator.onLine !== false;
    const dot = document.getElementById('networkDot');
    dot.classList.toggle('offline', !online);
    document.getElementById('networkStatusText').textContent = online ? t('onlineStatus') : t('offlineStatus');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === lang());
    });

    const a11yBtn = document.getElementById('largeTextBtn');
    a11yBtn.textContent = t('largeText');
    a11yBtn.classList.toggle('active', Boolean(state.session.largeText));
    a11yBtn.setAttribute('aria-pressed', state.session.largeText ? 'true' : 'false');

    const biz = currentBusiness();
    const authLabel = document.getElementById('headerAuthLabel');
    authLabel.textContent = biz ? displayBizName(biz).slice(0, 18) : t('signIn');

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === ui.view);
    });

    document.body.classList.toggle('is-login-view', ui.view === 'login');

    ['login', 'customer', 'explore', 'dashboard', 'insights'].forEach((v) => {
      const sec = document.getElementById(`view-${v}`);
      if (sec) sec.classList.toggle('hidden', ui.view !== v);
    });
  }

  function renderActiveView() {
    syncChrome();
    if (ui.view === 'login') renderLogin();
    else if (ui.view === 'customer') renderCustomer();
    else if (ui.view === 'explore') renderExplore();
    else if (ui.view === 'dashboard') renderDashboard();
    else if (ui.view === 'insights') renderInsights();
  }

  function switchView(viewName) {
    ui.view = viewName;
    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ============================================================================
     VIEW 0: UNIQUE FIRST-SCREEN LOGIN STAGE WITH FLOATING ICONS
     ============================================================================ */

  function loginIntoBusiness(biz, targetTab = 'stock') {
    if (!biz) return;
    state.session.currentBizId = biz.id;
    ui.dashTab = targetTab;
    ui.view = 'dashboard';
    persist();
    toast(t('welcomeToast', { name: displayBizName(biz) }), 'success');
    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderLogin() {
    const container = document.getElementById('view-login');
    const g = Store.computeGlobalStats(state);
    const isLogin = ui.authMode === 'login';
    const online = navigator.onLine !== false;

    const bgIcons = [
      { cls: 'f-1', emoji: '☕', label: 'Tea' },
      { cls: 'f-2', emoji: '📦', label: 'Stock' },
      { cls: 'f-3', emoji: '🥟', label: 'Snacks' },
      { cls: 'f-4', emoji: '🛒', label: 'Kirana' },
      { cls: 'f-5', emoji: '📊', label: 'Analytics' },
      { cls: 'f-6', emoji: '🧁', label: 'Bakery' },
      { cls: 'f-7', emoji: '🔧', label: 'Repairs' },
      { cls: 'f-8', emoji: '🌾', label: 'Grains' },
      { cls: 'f-9', emoji: '🧵', label: 'Handloom' },
      { cls: 'f-10', emoji: '💡', label: 'LED' }
    ];

    const orbitItems = [
      { cls: 'o-1', emoji: '☕', label: 'Tea', bizId: 'biz-tea-garden', tab: 'stock' },
      { cls: 'o-2', emoji: '🧁', label: 'Bakery', bizId: 'biz-sriram-drinks', tab: 'stock' },
      { cls: 'o-3', emoji: '🛒', label: 'Kirana', bizId: 'biz-mahalaxmi-kirana', tab: 'stock' },
      { cls: 'o-4', emoji: '📊', label: 'Analytics', bizId: 'biz-tea-garden', tab: 'analytics' },
      { cls: 'o-5', emoji: '🧵', label: 'Textiles', bizId: 'biz-kudachi-textiles', tab: 'stock' },
      { cls: 'o-6', emoji: '🔧', label: 'Repairs', bizId: 'biz-kaveri-elec', tab: 'stock' }
    ];

    container.innerHTML = `
      <!-- Floating Background Icons Layer -->
      <div class="floating-bg-field" aria-hidden="true">
        ${bgIcons
          .map(
            (ic) => `
          <div class="bg-float-icon ${ic.cls}">
            <span class="bf-emoji">${ic.emoji}</span>
            <span class="bf-text">${esc(ic.label)}</span>
          </div>
        `
          )
          .join('')}
      </div>

      <!-- Minimal Top Bar -->
      <div class="login-topbar">
        <div class="brand" style="cursor:default;">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 9.5L4.5 4h15L21 9.5" />
              <path d="M3 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 3-1" />
              <path d="M5 12.5V20h14v-7.5" />
              <path d="M9.5 20v-5h5v5" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-name">LocalKart</span>
            <span class="brand-sub">${esc(t('brandSub'))}</span>
          </div>
        </div>

        <div class="login-topbar-right">
          <div class="login-offline-pill">
            <span class="status-dot ${online ? '' : 'offline'}" aria-hidden="true"></span>
            <span>${esc(online ? t('offlineReady') : t('offlineStatus'))}</span>
          </div>
          <div class="lang-toggle" role="group" aria-label="Language switch">
            <button type="button" class="lang-btn ${lang() === 'en' ? 'active' : ''}" data-login-lang="en">EN</button>
            <button type="button" class="lang-btn ${lang() === 'kn' ? 'active' : ''}" data-login-lang="kn">ಕನ್ನಡ</button>
          </div>
          <button type="button" class="a11y-btn ${state.session.largeText ? 'active' : ''}" id="loginLargeTextBtn" aria-pressed="${state.session.largeText ? 'true' : 'false'}">${esc(t('largeText'))}</button>
        </div>
      </div>

      <!-- Main Split Entry Card -->
      <div class="login-center-wrap">
        <div class="login-shell">
          <!-- Left Emerald Showcase with Interactive Floating Icon Orbit -->
          <div class="login-showcase">
            <div>
              <span class="login-showcase-eyebrow">📍 Belagavi • VTU 1BCP308 • Team 25</span>
              <h1 class="login-showcase-title">${esc(t('loginWelcomeTitle'))}</h1>
              <p class="login-showcase-sub">${esc(t('loginWelcomeSub'))}</p>
            </div>

            <div>
              <div class="orbit-stage">
                <div class="orbit-ring r-inner" aria-hidden="true"></div>
                <div class="orbit-ring r-outer" aria-hidden="true"></div>

                <div class="orbit-core" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 9.5L4.5 4h15L21 9.5" />
                    <path d="M3 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 3-1" />
                    <path d="M5 12.5V20h14v-7.5" />
                    <path d="M9.5 20v-5h5v5" />
                  </svg>
                  <span>LocalKart</span>
                </div>

                ${orbitItems
                  .map(
                    (item) => `
                  <button type="button" class="floating-orbit-icon ${item.cls}" data-orbit-biz="${esc(item.bizId)}" data-orbit-tab="${esc(item.tab)}" title="Quick open ${esc(item.label)}">
                    <span class="oi-emoji">${item.emoji}</span>
                    <span class="oi-label">${esc(item.label)}</span>
                  </button>
                `
                  )
                  .join('')}
              </div>

              <div class="orbit-caption">✨ ${esc(t('orbitCaption'))}</div>

              <div class="showcase-metrics">
                <div class="showcase-metric">
                  <strong>${g.totalShops}</strong>
                  <span>${esc(t('statShops'))}</span>
                </div>
                <div class="showcase-metric">
                  <strong>${g.totalProducts}</strong>
                  <span>${esc(t('statProducts'))}</span>
                </div>
                <div class="showcase-metric">
                  <strong>${g.totalUnits.toLocaleString('en-IN')}</strong>
                  <span>${esc(t('statUnits'))}</span>
                </div>
              </div>

              <div class="showcase-links">
                <button type="button" class="btn btn-hero-light" id="loginBrowseBtn">
                  🛒 ${esc(t('enterCustomerDash'))}
                </button>
                <button type="button" class="btn btn-hero-ghost" id="loginInsightsBtn">
                  📈 ${esc(t('viewSurveyLink'))}
                </button>
              </div>
            </div>
          </div>

          <!-- Right Elevated Auth Form Panel -->
          <div class="login-form-panel">
            <div class="login-form-header">
              <h2>${esc(t('authTitle'))}</h2>
              <p>${esc(t('authSub'))}</p>
            </div>

            <div class="auth-tabs" style="margin:14px 0 16px;">
              <button type="button" class="auth-tab ${isLogin ? 'active' : ''}" id="stageTabLogin">${esc(t('tabLogin'))}</button>
              <button type="button" class="auth-tab ${!isLogin ? 'active' : ''}" id="stageTabRegister">${esc(t('tabRegister'))}</button>
            </div>

            <div id="stageAuthError"></div>

            ${
              isLogin
                ? `
              <form id="stageLoginForm" novalidate>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" for="stageLoginId">${esc(t('fieldLoginId'))} <span class="req">*</span></label>
                  <div class="input-icon-wrap">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <input class="input" id="stageLoginId" placeholder="teagarden or 9845112233" value="teagarden" autocomplete="username" />
                  </div>
                </div>

                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" for="stageLoginPass">${esc(t('fieldPassword'))} <span class="req">*</span></label>
                  <div class="input-icon-wrap">
                    <svg class="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    <input type="${ui.showPassword ? 'text' : 'password'}" class="input has-toggle" id="stageLoginPass" placeholder="••••" value="1234" autocomplete="current-password" />
                    <button type="button" class="pass-toggle-btn" id="togglePassBtn">${esc(ui.showPassword ? t('hidePass') : t('showPass'))}</button>
                  </div>
                  <span class="form-hint">Demo password for all Belagavi shops: <code class="mono">1234</code></span>
                </div>

                <button type="submit" class="btn btn-primary" style="width:100%;">
                  ${esc(t('loginBtn'))} →
                </button>
              </form>
            `
                : `
              <form id="stageRegisterForm" novalidate>
                <div class="form-grid" style="gap:10px;">
                  <div class="form-group full">
                    <label class="form-label" for="sRegShopName">${esc(t('fieldShopName'))} <span class="req">*</span></label>
                    <input class="input" id="sRegShopName" placeholder="e.g. Ganesh Dairy & Sweets" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sRegOwner">${esc(t('fieldOwnerName'))} <span class="req">*</span></label>
                    <input class="input" id="sRegOwner" placeholder="Your full name" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sRegCategory">${esc(t('fieldCategory'))}</label>
                    <select class="select" id="sRegCategory">
                      ${CATEGORIES.map((c) => `<option value="${c.id}">${c.emoji} ${esc(t(c.labelKey))}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sRegArea">${esc(t('fieldArea'))}</label>
                    <select class="select" id="sRegArea">
                      ${AREAS.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sRegPhone">${esc(t('fieldPhone'))} <span class="req">*</span></label>
                    <input class="input" id="sRegPhone" placeholder="10-digit mobile" />
                  </div>
                  <div class="form-group full">
                    <label class="form-label" for="sRegPass">${esc(t('fieldPassword'))} <span class="req">*</span></label>
                    <input type="password" class="input" id="sRegPass" placeholder="Minimum 4 characters" />
                  </div>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;margin-top:14px;">
                  ${esc(t('registerBtn'))} →
                </button>
              </form>
            `
            }

            <div class="demo-accounts" style="margin-top:18px;padding-top:14px;">
              <div style="font-size:0.78rem;font-weight:700;color:var(--ink-secondary);">${esc(t('orQuickDemo'))}</div>
              <div class="demo-chip-strip">
                ${state.businesses
                  .slice(0, 3)
                  .map((b) => {
                    const sum = Store.computeInventorySummary(b);
                    return `
                    <button type="button" class="login-demo-btn" data-stage-demo="${esc(b.id)}">
                      <span class="login-demo-icon">${esc(b.emoji || '🏪')}</span>
                      <div class="login-demo-text">
                        <strong>${esc(displayBizName(b))}</strong>
                        <span>${esc(b.area)} • ${sum.totalSkus} SKUs • ${sum.alertCount > 0 ? sum.alertCount + ' alert(s)' : 'All stocked'}</span>
                      </div>
                      <span class="login-demo-arrow">→</span>
                    </button>
                  `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-login-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.session.lang = btn.dataset.loginLang;
        persist();
        renderActiveView();
      });
    });

    document.getElementById('loginLargeTextBtn').addEventListener('click', () => {
      state.session.largeText = !state.session.largeText;
      persist();
      renderActiveView();
    });

    document.getElementById('loginBrowseBtn').addEventListener('click', () => switchView('customer'));
    document.getElementById('loginInsightsBtn').addEventListener('click', () => switchView('insights'));

    document.getElementById('stageTabLogin').addEventListener('click', () => {
      ui.authMode = 'login';
      renderLogin();
    });
    document.getElementById('stageTabRegister').addEventListener('click', () => {
      ui.authMode = 'register';
      renderLogin();
    });

    container.querySelectorAll('[data-orbit-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.businesses.find((x) => x.id === btn.dataset.orbitBiz) || state.businesses[0];
        loginIntoBusiness(b, btn.dataset.orbitTab || 'stock');
      });
    });

    container.querySelectorAll('[data-stage-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.businesses.find((x) => x.id === btn.dataset.stageDemo);
        loginIntoBusiness(b, 'stock');
      });
    });

    const togglePassBtn = document.getElementById('togglePassBtn');
    if (togglePassBtn) {
      togglePassBtn.addEventListener('click', () => {
        ui.showPassword = !ui.showPassword;
        const inp = document.getElementById('stageLoginPass');
        if (inp) inp.type = ui.showPassword ? 'text' : 'password';
        togglePassBtn.textContent = ui.showPassword ? t('hidePass') : t('showPass');
      });
    }

    const sLoginForm = document.getElementById('stageLoginForm');
    if (sLoginForm) {
      sLoginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('stageLoginId').value.trim().toLowerCase();
        const pass = document.getElementById('stageLoginPass').value;
        const found = state.businesses.find(
          (b) => (b.username.toLowerCase() === id || b.phone === id) && b.password === pass
        );
        if (!found) {
          document.getElementById('stageAuthError').innerHTML = `<div class="form-alert">⚠️ ${esc(t('invalidLogin'))}</div>`;
          return;
        }
        loginIntoBusiness(found, 'stock');
      });
    }

    const sRegForm = document.getElementById('stageRegisterForm');
    if (sRegForm) {
      sRegForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const shopName = document.getElementById('sRegShopName').value.trim();
        const owner = document.getElementById('sRegOwner').value.trim();
        const category = document.getElementById('sRegCategory').value;
        const area = document.getElementById('sRegArea').value;
        const phone = document.getElementById('sRegPhone').value.replace(/\D/g, '');
        const pass = document.getElementById('sRegPass').value;

        const errs = [];
        if (!shopName) errs.push(t('fieldShopName') + ': ' + t('errRequired'));
        if (!owner) errs.push(t('fieldOwnerName') + ': ' + t('errRequired'));
        if (phone.length < 10) errs.push(t('errInvalidPhone'));
        if (pass.length < 4) errs.push(t('errPasswordLen'));
        if (errs.length) {
          document.getElementById('stageAuthError').innerHTML = `<div class="form-alert">⚠️ ${esc(errs[0])}</div>`;
          return;
        }

        const catObj = CATEGORIES.find((c) => c.id === category);
        const newBiz = {
          id: 'biz-' + Date.now(),
          username: shopName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'shop' + Date.now(),
          phone,
          password: pass,
          name: shopName,
          nameKn: shopName,
          ownerName: owner,
          category,
          area,
          address: `${area}, Belagavi, Karnataka`,
          timings: '8:00 AM – 9:00 PM',
          description: `Local ${catObj ? t(catObj.labelKey) : category} business serving ${area}, Belagavi.`,
          emoji: catObj ? catObj.emoji : '🏪',
          views: 1,
          inquiries: 0,
          weeklyViews: [0, 0, 0, 0, 0, 0, 1],
          products: []
        };
        state.businesses.push(newBiz);
        loginIntoBusiness(newBiz, 'stock');
      });
    }
  }

  /* ============================================================================
     VIEW 0.5: CONNECTED CUSTOMER DASHBOARD (Buy Items + Bill Receipts)
     ============================================================================ */

  function getCartTotalInfo() {
    let totalQty = 0;
    let totalAmount = 0;
    for (const item of ui.cart) {
      totalQty += Number(item.qty) || 0;
      totalAmount += (Number(item.price) || 0) * (Number(item.qty) || 0);
    }
    return { totalQty, totalAmount };
  }

  function addItemToCart(bizId, productId, qtyToAdd = 1) {
    const biz = state.businesses.find((b) => b.id === bizId);
    if (!biz) return false;
    const prod = (biz.products || []).find((p) => p.id === productId);
    if (!prod) return false;
    const available = Number(prod.stock) || 0;
    if (available <= 0) {
      toast(t('outOfStockNote'), 'warning');
      return false;
    }

    const existing = ui.cart.find((c) => c.bizId === bizId && c.productId === productId);
    if (existing) {
      const next = existing.qty + qtyToAdd;
      if (next > available) {
        toast(`Only ${available} left in stock for ${displayProdName(prod)}.`, 'warning');
        return false;
      }
      existing.qty = next;
    } else {
      ui.cart.push({
        bizId: biz.id,
        bizName: biz.name,
        bizNameKn: biz.nameKn || '',
        productId: prod.id,
        sku: prod.sku,
        name: prod.name,
        nameKn: prod.nameKn || '',
        emoji: prod.emoji || '📦',
        unit: prod.unit || 'pcs',
        price: Number(prod.price) || 0,
        qty: Math.min(qtyToAdd, available)
      });
    }
    toast(`Added ${displayProdName(prod)} to bill`, 'success');
    renderCustomer();
    return true;
  }

  function executeCheckout(cartOverride) {
    const items = cartOverride || ui.cart;
    const customerName = (state.session.customerName || '').trim() || 'Belagavi Customer';
    const customerPhone = (state.session.customerPhone || '').trim();
    const res = Store.purchaseItems(state, {
      customerName,
      customerPhone,
      cartItems: items,
      note: 'Purchased via Customer Dashboard'
    });
    if (!res.ok) {
      toast(res.error, 'danger');
      return;
    }
    if (!cartOverride) ui.cart = [];
    persist();
    toast(`Purchase complete! ${res.orders.length} bill receipt(s) generated & vendor stock updated.`, 'success');
    renderCustomer();
    // Show the generated receipt (if multiple vendors, show latest with selector note)
    openBillReceiptModal(res.orders[0], true, res.orders);
  }

  function openBillReceiptModal(order, allowVendorJump = true, allOrders = null) {
    if (!order) return;
    const extraBills =
      Array.isArray(allOrders) && allOrders.length > 1
        ? `<div style="margin-bottom:12px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span style="font-size:0.78rem;font-weight:700;color:var(--ink-muted);">Generated Bills:</span>
            ${allOrders
              .map(
                (o) => `<button type="button" class="btn btn-xs ${o.id === order.id ? 'btn-primary' : 'btn-outline'}" data-switch-receipt="${esc(o.id)}">${esc(o.billNo)} (${esc(o.bizName)})</button>`
              )
              .join('')}
          </div>`
        : '';

    const shopName = lang() === 'kn' && order.bizNameKn ? order.bizNameKn : order.bizName;
    const bodyHtml = `
      ${extraBills}
      <div class="receipt-paper" id="printableReceiptBox">
        <div class="receipt-header">
          <div class="receipt-brand">LOCALKART BILL RECEIPT</div>
          <div style="font-weight:800;font-size:1.02rem;margin-top:3px;">${esc(shopName)}</div>
          <div style="font-size:0.78rem;color:var(--ink-muted);">${esc(order.bizAddress || order.bizArea + ', Belagavi')}</div>
          ${order.bizPhone ? `<div style="font-size:0.76rem;color:var(--ink-muted);">Ph: ${esc(order.bizPhone)}</div>` : ''}
        </div>

        <div class="receipt-meta">
          <div><strong>${esc(t('billNoLabel'))}:</strong> <span class="mono">${esc(order.billNo)}</span></div>
          <div><strong>${esc(t('billDateLabel'))}:</strong> ${esc(formatTime(order.timestamp))}</div>
          <div><strong>${esc(t('billCustomerLabel'))}:</strong> ${esc(order.customerName)}</div>
          <div><strong>${esc(t('phoneLabel'))}:</strong> ${esc(order.customerPhone || '—')}</div>
          <div style="grid-column:1 / -1;"><strong>${esc(t('billPaymentLabel'))}:</strong> ${esc(order.paymentMode || 'Pay at Shop / Cash')}</div>
        </div>

        <table class="receipt-table">
          <thead>
            <tr>
              <th>Item</th>
              <th class="num">Qty</th>
              <th class="num">Rate</th>
              <th class="num">Amt</th>
            </tr>
          </thead>
          <tbody>
            ${(order.items || [])
              .map(
                (it) => `
              <tr>
                <td>
                  <div style="font-weight:700;">${esc(lang() === 'kn' && it.nameKn ? it.nameKn : it.name)}</div>
                  <div class="prod-sku">${esc(it.sku)}</div>
                </td>
                <td class="num">${it.qty}</td>
                <td class="num">${formatINR(it.price)}</td>
                <td class="num" style="font-weight:700;">${formatINR(it.lineTotal)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--ink-muted);margin-bottom:4px;">
          <span>Total Items: ${order.totalQty}</span>
          <span>Status: ${esc(order.status || 'COMPLETED')}</span>
        </div>
        <div class="receipt-grand">
          <span>${esc(t('billGrandTotal'))}</span>
          <span>${formatINR(order.subtotal)}</span>
        </div>

        <div class="receipt-sync-note">
          ✅ ${esc(t('billStockUpdated'))}
        </div>
        <div style="text-align:center;font-size:0.72rem;color:var(--ink-muted);margin-top:10px;">
          Thank you for supporting local Belagavi businesses! • VTU 1BCP308 LocalKart
        </div>
      </div>
    `;

    openModal({
      title: `${t('billReceiptTitle')} — ${order.billNo}`,
      bodyHtml,
      footerHtml: `
        <button type="button" class="btn btn-outline btn-sm" id="printReceiptBtn">🖨 ${esc(t('printBillBtn'))}</button>
        ${
          allowVendorJump
            ? `<button type="button" class="btn btn-primary btn-sm" id="jumpVendorStockBtn">${esc(t('checkVendorStockBtn'))}</button>`
            : `<button type="button" class="btn btn-primary btn-sm" id="closeReceiptBtn">${esc(t('close'))}</button>`
        }
      `
    });

    document.getElementById('printReceiptBtn').addEventListener('click', () => {
      document.body.classList.add('printing-receipt');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-receipt'), 500);
    });

    const jumpBtn = document.getElementById('jumpVendorStockBtn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        const biz = state.businesses.find((b) => b.id === order.bizId);
        closeModal();
        if (biz) loginIntoBusiness(biz, 'stock');
      });
    }

    const closeBtn = document.getElementById('closeReceiptBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    document.querySelectorAll('[data-switch-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = allOrders.find((x) => x.id === btn.dataset.switchReceipt);
        if (target) openBillReceiptModal(target, allowVendorJump, allOrders);
      });
    });
  }

  function renderCustomer() {
    const container = document.getElementById('view-customer');
    const cartInfo = getCartTotalInfo();
    const totalReceipts = (state.orders || []).length;
    const q = ui.custQuery.trim().toLowerCase();

    const filteredVendors = state.businesses
      .filter((b) => ui.custVendor === 'all' || b.id === ui.custVendor)
      .map((b) => {
        const prods = (b.products || []).filter((p) => {
          if (ui.custStockOnly && (Number(p.stock) || 0) <= 0) return false;
          if (!q) return true;
          return (
            (b.name || '').toLowerCase().includes(q) ||
            (b.nameKn || '').toLowerCase().includes(q) ||
            (b.area || '').toLowerCase().includes(q) ||
            (p.name || '').toLowerCase().includes(q) ||
            (p.nameKn || '').toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q)
          );
        });
        return { biz: b, prods };
      })
      .filter((g) => g.prods.length > 0);

    container.innerHTML = `
      <div class="customer-hero">
        <div>
          <span class="hero-eyebrow" style="margin-bottom:8px;">🔗 Live Connected to Vendor Stock</span>
          <h1>${esc(t('custTitle'))}</h1>
          <p>${esc(t('custSub'))}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.3);padding:7px 12px;font-size:0.82rem;">
            🛒 ${cartInfo.totalQty} in Bill • ${formatINR(cartInfo.totalAmount)}
          </span>
        </div>
      </div>

      <div class="dash-tabs" role="tablist">
        <button type="button" class="dash-tab ${ui.custTab === 'buy' ? 'active' : ''}" data-ctab="buy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>
          ${esc(t('custTabBuy'))}
        </button>
        <button type="button" class="dash-tab ${ui.custTab === 'receipts' ? 'active' : ''}" data-ctab="receipts">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/></svg>
          ${esc(t('custTabReceipts'))}
          <span class="badge badge-primary" style="font-size:0.7rem;padding:1px 7px;">${totalReceipts}</span>
        </button>
      </div>

      ${
        ui.custTab === 'receipts'
          ? renderCustomerReceiptsHtml()
          : `
        <div class="cust-id-strip">
          <div class="form-group">
            <label class="form-label" for="custNameInput">${esc(t('custNameLabel'))}</label>
            <input class="input" id="custNameInput" value="${esc(state.session.customerName || 'Belagavi Customer')}" placeholder="Enter your name" />
          </div>
          <div class="form-group">
            <label class="form-label" for="custPhoneInput">${esc(t('custPhoneLabel'))}</label>
            <input class="input" id="custPhoneInput" value="${esc(state.session.customerPhone || '')}" placeholder="10-digit phone (optional)" />
          </div>
          <div style="font-size:0.78rem;color:var(--ink-muted);padding-bottom:10px;">
            💡 Stock decreases live on Vendor tab
          </div>
        </div>

        <div class="filter-bar">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" class="input" id="custSearchInput" value="${esc(ui.custQuery)}" placeholder="${esc(t('custSearchPlaceholder'))}" />
          </div>
          <select class="select filter-select" id="custVendorSelect">
            <option value="all">${esc(t('custAllVendors'))}</option>
            ${state.businesses.map((b) => `<option value="${esc(b.id)}" ${ui.custVendor === b.id ? 'selected' : ''}>${esc(b.emoji || '🏪')} ${esc(displayBizName(b))}</option>`).join('')}
          </select>
          <select class="select filter-select" id="custStockFilter">
            <option value="all" ${!ui.custStockOnly ? 'selected' : ''}>${esc(t('custAllStock'))}</option>
            <option value="in" ${ui.custStockOnly ? 'selected' : ''}>${esc(t('custAvailableOnly'))}</option>
          </select>
        </div>

        <div class="cust-layout">
          <div>
            ${
              filteredVendors.length === 0
                ? `<div class="empty-state">
                    <div class="empty-state-icon">🛍️</div>
                    <h3>No matching items found</h3>
                    <p style="margin:6px 0 12px;">Try clearing your search or vendor filter.</p>
                    <button type="button" class="btn btn-outline btn-sm" id="custClearFiltersBtn">${esc(t('clearFilters'))}</button>
                  </div>`
                : filteredVendors
                    .map(({ biz, prods }) => {
                      const sum = Store.computeInventorySummary(biz);
                      return `
                        <section class="vendor-group-card">
                          <div class="vendor-group-head">
                            <div class="vendor-group-title-wrap">
                              <div class="biz-avatar" style="width:46px;height:46px;font-size:1.45rem;">${esc(biz.emoji || '🏪')}</div>
                              <div>
                                <h2 style="font-size:1.08rem;font-weight:800;">${esc(displayBizName(biz))}</h2>
                                <div class="biz-locality">📍 ${esc(biz.area)}, Belagavi • 📞 ${esc(biz.phone)}</div>
                              </div>
                            </div>
                            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                              <span class="badge badge-neutral">${esc(categoryLabel(biz.category))}</span>
                              <span class="badge badge-success">${sum.inCount} ${esc(t('statusInStock'))}</span>
                              ${sum.outCount > 0 ? `<span class="badge badge-danger">${sum.outCount} ${esc(t('statusOutStock'))}</span>` : ''}
                            </div>
                          </div>

                          <div class="vendor-group-items">
                            ${prods
                              .map((p) => {
                                const st = Store.getStockStatus(p);
                                const isOut = st === 'out';
                                const inCart = ui.cart.find((c) => c.bizId === biz.id && c.productId === p.id);
                                return `
                                  <div class="cust-item-card ${isOut ? 'is-out' : ''}">
                                    <div class="cust-item-head">
                                      <div style="display:flex;gap:8px;align-items:center;min-width:0;">
                                        <span style="font-size:1.45rem;line-height:1;">${esc(p.emoji || '📦')}</span>
                                        <div style="min-width:0;">
                                          <div style="font-weight:700;font-size:0.9rem;line-height:1.25;">${esc(displayProdName(p))}</div>
                                          <div class="prod-sku">${esc(p.sku)} • ${esc(p.unit || 'pcs')}</div>
                                        </div>
                                      </div>
                                      ${statusBadgeHtml(st)}
                                    </div>
                                    <div class="cust-item-price-row">
                                      <span class="cust-item-price">${formatINR(p.price)}</span>
                                      <span class="cust-stock-pill">${p.stock} left</span>
                                    </div>
                                    ${inCart ? `<div style="font-size:0.74rem;font-weight:700;color:var(--primary);">✓ ${inCart.qty} in your bill</div>` : ''}
                                    <div class="cust-item-actions">
                                      ${
                                        isOut
                                          ? `<button type="button" class="btn btn-outline btn-xs" disabled style="opacity:0.6;cursor:not-allowed;">${esc(t('statusOutStock'))}</button>`
                                          : `
                                            <button type="button" class="btn btn-outline btn-xs" data-add-cart="${esc(biz.id)}::${esc(p.id)}">+ ${esc(t('addToCart'))}</button>
                                            <button type="button" class="btn btn-primary btn-xs" data-buy-now="${esc(biz.id)}::${esc(p.id)}">${esc(t('buyNow'))}</button>
                                          `
                                      }
                                    </div>
                                  </div>
                                `;
                              })
                              .join('')}
                          </div>
                        </section>
                      `;
                    })
                    .join('')
            }
          </div>

          <aside class="cart-panel" aria-label="Purchase Bill Cart">
            <div class="cart-head">
              <div>
                <h2 style="font-size:1.02rem;font-weight:800;">🧾 ${esc(t('cartTitle'))}</h2>
                <span style="font-size:0.76rem;color:var(--ink-muted);">${cartInfo.totalQty} item(s)</span>
              </div>
              ${ui.cart.length > 0 ? `<button type="button" class="btn btn-ghost btn-xs" id="clearCartBtn">${esc(t('clearCart'))}</button>` : ''}
            </div>

            ${
              ui.cart.length === 0
                ? `<div style="text-align:center;padding:24px 8px;color:var(--ink-muted);font-size:0.86rem;">
                    <div style="font-size:2rem;margin-bottom:6px;">🛒</div>
                    ${esc(t('cartEmpty'))}
                  </div>`
                : `
                  <div class="cart-items">
                    ${ui.cart
                      .map((c, idx) => {
                        const liveBiz = state.businesses.find((b) => b.id === c.bizId);
                        const liveProd = liveBiz ? (liveBiz.products || []).find((p) => p.id === c.productId) : null;
                        const maxStock = liveProd ? Number(liveProd.stock) || 0 : c.qty;
                        return `
                          <div class="cart-row">
                            <div class="cart-row-top">
                              <div style="min-width:0;">
                                <div style="font-weight:700;font-size:0.86rem;">${esc(c.emoji)} ${esc(lang() === 'kn' && c.nameKn ? c.nameKn : c.name)}</div>
                                <div style="font-size:0.72rem;color:var(--ink-muted);">${esc(lang() === 'kn' && c.bizNameKn ? c.bizNameKn : c.bizName)} • Max: ${maxStock}</div>
                              </div>
                              <button type="button" class="btn btn-ghost btn-xs" data-cart-del="${idx}" aria-label="Remove">×</button>
                            </div>
                            <div class="cart-row-bottom">
                              <div class="stock-stepper">
                                <button type="button" class="step-btn minus" style="width:28px;height:28px;" data-cart-step="-1" data-cart-idx="${idx}">−</button>
                                <span class="step-val" style="min-width:32px;font-size:0.86rem;">${c.qty}</span>
                                <button type="button" class="step-btn" style="width:28px;height:28px;" data-cart-step="1" data-cart-idx="${idx}">+</button>
                              </div>
                              <strong style="font-size:0.9rem;">${formatINR(c.price * c.qty)}</strong>
                            </div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>

                  <div class="cart-totals">
                    <div style="display:flex;justify-content:space-between;color:var(--ink-secondary);">
                      <span>Total Qty</span>
                      <span>${cartInfo.totalQty}</span>
                    </div>
                    <div class="cart-total-grand">
                      <span>${esc(t('billGrandTotal'))}</span>
                      <span>${formatINR(cartInfo.totalAmount)}</span>
                    </div>
                  </div>

                  <button type="button" class="btn btn-primary" id="checkoutBtn" style="width:100%;">
                    🧾 ${esc(t('checkoutBtn'))}
                  </button>
                  <div style="font-size:0.74rem;color:var(--ink-muted);text-align:center;margin-top:8px;">
                    Pay at shop / cash • No payment gateway
                  </div>
                `
            }
          </aside>
        </div>
      `
      }
    `;

    container.querySelectorAll('[data-ctab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.custTab = btn.dataset.ctab;
        renderCustomer();
      });
    });

    if (ui.custTab === 'receipts') {
      container.querySelectorAll('[data-open-receipt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ord = (state.orders || []).find((o) => o.id === btn.dataset.openReceipt);
          if (ord) openBillReceiptModal(ord, true);
        });
      });
      return;
    }

    const nameInp = document.getElementById('custNameInput');
    nameInp.addEventListener('input', (e) => {
      state.session.customerName = e.target.value;
      persist();
    });

    const phoneInp = document.getElementById('custPhoneInput');
    phoneInp.addEventListener('input', (e) => {
      state.session.customerPhone = e.target.value;
      persist();
    });

    const searchInp = document.getElementById('custSearchInput');
    searchInp.addEventListener('input', (e) => {
      ui.custQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderCustomer();
      const ref = document.getElementById('custSearchInput');
      if (ref) {
        ref.focus();
        try { ref.setSelectionRange(pos, pos); } catch (_) {}
      }
    });

    document.getElementById('custVendorSelect').addEventListener('change', (e) => {
      ui.custVendor = e.target.value;
      renderCustomer();
    });

    document.getElementById('custStockFilter').addEventListener('change', (e) => {
      ui.custStockOnly = e.target.value === 'in';
      renderCustomer();
    });

    const clrFilters = document.getElementById('custClearFiltersBtn');
    if (clrFilters) {
      clrFilters.addEventListener('click', () => {
        ui.custQuery = '';
        ui.custVendor = 'all';
        ui.custStockOnly = false;
        renderCustomer();
      });
    }

    container.querySelectorAll('[data-add-cart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [bizId, productId] = btn.dataset.addCart.split('::');
        addItemToCart(bizId, productId, 1);
      });
    });

    container.querySelectorAll('[data-buy-now]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [bizId, productId] = btn.dataset.buyNow.split('::');
        const biz = state.businesses.find((b) => b.id === bizId);
        const prod = biz ? (biz.products || []).find((p) => p.id === productId) : null;
        if (!biz || !prod) return;
        executeCheckout([
          {
            bizId: biz.id,
            productId: prod.id,
            name: prod.name,
            qty: 1
          }
        ]);
      });
    });

    container.querySelectorAll('[data-cart-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cartIdx);
        const delta = Number(btn.dataset.cartStep);
        const item = ui.cart[idx];
        if (!item) return;
        const biz = state.businesses.find((b) => b.id === item.bizId);
        const prod = biz ? (biz.products || []).find((p) => p.id === item.productId) : null;
        const max = prod ? Number(prod.stock) || 0 : 0;
        const next = item.qty + delta;
        if (next <= 0) {
          ui.cart.splice(idx, 1);
        } else if (next > max) {
          toast(`Only ${max} left in stock.`, 'warning');
          return;
        } else {
          item.qty = next;
        }
        renderCustomer();
      });
    });

    container.querySelectorAll('[data-cart-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.cart.splice(Number(btn.dataset.cartDel), 1);
        renderCustomer();
      });
    });

    const clearCartBtn = document.getElementById('clearCartBtn');
    if (clearCartBtn) {
      clearCartBtn.addEventListener('click', () => {
        ui.cart = [];
        renderCustomer();
      });
    }

    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => executeCheckout());
    }
  }

  function renderCustomerReceiptsHtml() {
    const orders = state.orders || [];
    if (orders.length === 0) {
      return `<div class="empty-state">
        <div class="empty-state-icon">🧾</div>
        <h3>${esc(t('noReceiptsTitle'))}</h3>
        <p style="margin-top:6px;">${esc(t('noReceiptsSub'))}</p>
      </div>`;
    }
    return `
      <div class="receipt-grid">
        ${orders
          .map(
            (o) => `
          <div class="card" style="display:flex;flex-direction:column;gap:8px;padding:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="badge badge-primary mono">${esc(o.billNo)}</span>
              <span style="font-size:0.74rem;color:var(--ink-muted);">${esc(formatTime(o.timestamp))}</span>
            </div>
            <div style="font-weight:800;font-size:1rem;">${esc(lang() === 'kn' && o.bizNameKn ? o.bizNameKn : o.bizName)}</div>
            <div style="font-size:0.82rem;color:var(--ink-secondary);">
              Customer: <strong>${esc(o.customerName)}</strong><br />
              ${esc((o.items || []).map((i) => `${i.name} × ${i.qty}`).join(', '))}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px dashed var(--border);margin-top:auto;">
              <strong style="font-size:1.08rem;color:var(--primary);">${formatINR(o.subtotal)}</strong>
              <button type="button" class="btn btn-outline btn-xs" data-open-receipt="${esc(o.id)}">🧾 ${esc(t('viewBillBtn'))}</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  /* ============================================================================
     VIEW 1: EXPLORE LOCAL BUSINESSES (Customer Discovery Portal)
     ============================================================================ */

  function renderExplore() {
    const container = document.getElementById('view-explore');
    const g = Store.computeGlobalStats(state);

    const q = ui.exploreQuery.trim().toLowerCase();
    let list = state.businesses.filter((b) => {
      if (ui.exploreCategory !== 'all' && b.category !== ui.exploreCategory) return false;
      if (ui.exploreArea !== 'all' && b.area !== ui.exploreArea) return false;
      if (!q) return true;
      const inBiz =
        (b.name || '').toLowerCase().includes(q) ||
        (b.nameKn || '').toLowerCase().includes(q) ||
        (b.area || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q);
      const inProd = (b.products || []).some(
        (p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.nameKn || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
      );
      return inBiz || inProd;
    });

    if (ui.exploreSort === 'views') list.sort((a, b) => (b.views || 0) - (a.views || 0));
    else if (ui.exploreSort === 'name') list.sort((a, b) => displayBizName(a).localeCompare(displayBizName(b)));
    else if (ui.exploreSort === 'stock') {
      list.sort(
        (a, b) =>
          Store.computeInventorySummary(b).totalUnits - Store.computeInventorySummary(a).totalUnits
      );
    }

    container.innerHTML = `
      <div class="hero-card">
        <div>
          <span class="hero-eyebrow">📍 ${esc(t('heroEyebrow'))}</span>
          <h1 class="hero-title">${esc(t('heroTitle'))}</h1>
          <p class="hero-desc">${esc(t('heroDesc'))}</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-hero-light" id="heroOwnerBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
              ${esc(t('heroCtaOwner'))}
            </button>
            <button type="button" class="btn btn-hero-ghost" id="heroInsightsBtn">
              ${esc(t('heroCtaInsights'))}
            </button>
          </div>
        </div>
        <div class="hero-stats-grid">
          <div class="hero-stat-box">
            <div class="hero-stat-value">${g.totalShops}</div>
            <div class="hero-stat-label">${esc(t('statShops'))}</div>
          </div>
          <div class="hero-stat-box">
            <div class="hero-stat-value">${g.totalProducts}</div>
            <div class="hero-stat-label">${esc(t('statProducts'))}</div>
          </div>
          <div class="hero-stat-box">
            <div class="hero-stat-value">${g.totalUnits.toLocaleString('en-IN')}</div>
            <div class="hero-stat-label">${esc(t('statUnits'))}</div>
          </div>
          <div class="hero-stat-box">
            <div class="hero-stat-value">${g.totalViews.toLocaleString('en-IN')}</div>
            <div class="hero-stat-label">${esc(t('statViews'))}</div>
          </div>
        </div>
      </div>

      <div class="filter-bar">
        <div class="search-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" class="input" id="exploreSearchInput" value="${esc(ui.exploreQuery)}" placeholder="${esc(t('searchPlaceholder'))}" />
        </div>
        <select class="select filter-select" id="exploreAreaSelect" aria-label="${esc(t('allAreas'))}">
          <option value="all">${esc(t('allAreas'))}</option>
          ${AREAS.map((a) => `<option value="${esc(a)}" ${ui.exploreArea === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
        </select>
        <select class="select filter-select" id="exploreSortSelect" aria-label="Sort businesses">
          <option value="views" ${ui.exploreSort === 'views' ? 'selected' : ''}>${esc(t('sortFeatured'))}</option>
          <option value="name" ${ui.exploreSort === 'name' ? 'selected' : ''}>${esc(t('sortName'))}</option>
          <option value="stock" ${ui.exploreSort === 'stock' ? 'selected' : ''}>${esc(t('sortStock'))}</option>
        </select>
      </div>

      <div class="chip-row" role="group" aria-label="Category filter">
        <button type="button" class="chip ${ui.exploreCategory === 'all' ? 'active' : ''}" data-cat="all">${esc(t('allCategories'))}</button>
        ${CATEGORIES.map(
          (c) => `<button type="button" class="chip ${ui.exploreCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${c.emoji} ${esc(t(c.labelKey))}</button>`
        ).join('')}
      </div>

      ${
        list.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon">🏪</div>
              <h3>${esc(t('noShopsTitle'))}</h3>
              <p style="margin:6px 0 14px;">${esc(t('noShopsSub'))}</p>
              <button type="button" class="btn btn-outline btn-sm" id="clearExploreFiltersBtn">${esc(t('clearFilters'))}</button>
            </div>`
          : `<div class="business-grid">
              ${list.map((b) => renderBusinessCard(b)).join('')}
            </div>`
      }
    `;

    document.getElementById('heroOwnerBtn').addEventListener('click', () => switchView('dashboard'));
    document.getElementById('heroInsightsBtn').addEventListener('click', () => switchView('insights'));

    const searchInput = document.getElementById('exploreSearchInput');
    searchInput.addEventListener('input', (e) => {
      ui.exploreQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderExplore();
      const refreshed = document.getElementById('exploreSearchInput');
      if (refreshed) {
        refreshed.focus();
        try { refreshed.setSelectionRange(pos, pos); } catch (_) {}
      }
    });

    document.getElementById('exploreAreaSelect').addEventListener('change', (e) => {
      ui.exploreArea = e.target.value;
      renderExplore();
    });

    document.getElementById('exploreSortSelect').addEventListener('change', (e) => {
      ui.exploreSort = e.target.value;
      renderExplore();
    });

    container.querySelectorAll('.chip[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.exploreCategory = btn.dataset.cat;
        renderExplore();
      });
    });

    const clearBtn = document.getElementById('clearExploreFiltersBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        ui.exploreQuery = '';
        ui.exploreCategory = 'all';
        ui.exploreArea = 'all';
        renderExplore();
      });
    }

    container.querySelectorAll('[data-open-shop]').forEach((btn) => {
      btn.addEventListener('click', () => openShopDetailModal(btn.dataset.openShop));
    });

    container.querySelectorAll('[data-inquire-shop]').forEach((btn) => {
      btn.addEventListener('click', () => recordShopInquiry(btn.dataset.inquireShop));
    });
  }

  function renderBusinessCard(b) {
    const sum = Store.computeInventorySummary(b);
    return `
      <article class="biz-card">
        <div class="biz-card-banner">
          <div class="biz-avatar" aria-hidden="true">${esc(b.emoji || '🏪')}</div>
          <div class="biz-meta">
            <h2 class="biz-name">${esc(displayBizName(b))}</h2>
            <div class="biz-locality">📍 ${esc(b.area)}, Belagavi</div>
          </div>
          <span class="badge badge-neutral">${esc(categoryLabel(b.category))}</span>
        </div>
        <div class="biz-body">
          <p class="biz-desc">${esc(b.description)}</p>
          <div class="biz-stock-preview">
            <span class="badge badge-success">✓ ${sum.inCount} ${esc(t('statusInStock'))}</span>
            ${sum.lowCount > 0 ? `<span class="badge badge-warning">! ${sum.lowCount} ${esc(t('statusLowStock'))}</span>` : ''}
            ${sum.outCount > 0 ? `<span class="badge badge-danger">× ${sum.outCount} ${esc(t('statusOutStock'))}</span>` : ''}
          </div>
          <div class="biz-metrics">
            <span>📦 ${sum.totalSkus} ${esc(t('itemsListed'))}</span>
            <span>👁 ${b.views || 0} ${esc(t('viewsLabel'))}</span>
            <span>💬 ${b.inquiries || 0} ${esc(t('inquiriesLabel'))}</span>
          </div>
        </div>
        <div class="biz-footer">
          <button type="button" class="btn btn-primary btn-sm" data-open-shop="${esc(b.id)}">${esc(t('viewShop'))}</button>
          <button type="button" class="btn btn-outline btn-sm" data-inquire-shop="${esc(b.id)}">${esc(t('inquireBtn'))}</button>
        </div>
      </article>
    `;
  }

  function recordShopInquiry(bizId, productName) {
    const biz = state.businesses.find((b) => b.id === bizId);
    if (!biz) return;
    biz.inquiries = (Number(biz.inquiries) || 0) + 1;
    Store.logActivity(state, {
      bizId: biz.id,
      type: 'INQUIRY',
      message: productName
        ? `Customer inquired about "${productName}" stock & price`
        : `Customer sent a general contact inquiry to ${biz.name}`
    });
    persist();
    toast(t('inquirySent'), 'success');
    if (ui.view === 'explore') renderExplore();
  }

  function openShopDetailModal(bizId) {
    const biz = state.businesses.find((b) => b.id === bizId);
    if (!biz) return;

    // Record real view analytics
    biz.views = (Number(biz.views) || 0) + 1;
    if (Array.isArray(biz.weeklyViews) && biz.weeklyViews.length === 7) {
      biz.weeklyViews[6] = (Number(biz.weeklyViews[6]) || 0) + 1;
    }
    Store.logActivity(state, {
      bizId: biz.id,
      type: 'VIEW',
      message: `Customer opened ${biz.name} profile & live stock listing`
    });
    persist();

    const products = biz.products || [];
    const bodyHtml = `
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px;">
        <div class="biz-avatar" style="width:58px;height:58px;font-size:1.9rem;">${esc(biz.emoji || '🏪')}</div>
        <div style="flex:1;min-width:200px;">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-primary">${esc(categoryLabel(biz.category))}</span>
            <span class="badge badge-neutral">📍 ${esc(biz.area)}, Belagavi</span>
          </div>
          <p style="font-size:0.9rem;color:var(--ink-secondary);margin-top:6px;">${esc(biz.description)}</p>
        </div>
      </div>

      <div class="card" style="padding:14px;background:var(--bg);margin-bottom:16px;">
        <div class="grid-2" style="gap:10px;font-size:0.86rem;">
          <div><strong>${esc(t('ownerLabel'))}:</strong> ${esc(biz.ownerName)}</div>
          <div><strong>${esc(t('timingsLabel'))}:</strong> ${esc(biz.timings)}</div>
          <div><strong>${esc(t('phoneLabel'))}:</strong> <a href="tel:${esc(biz.phone)}">${esc(biz.phone)}</a></div>
          <div><strong>${esc(t('addressLabel'))}:</strong> ${esc(biz.address)}</div>
        </div>
      </div>

      <h3 style="font-size:1rem;font-weight:800;margin-bottom:4px;">${esc(t('availableProducts'))} (${products.length})</h3>
      <div class="detail-product-list">
        ${products
          .map((p) => {
            const st = Store.getStockStatus(p);
            return `
              <div class="detail-prod-card">
                <div class="detail-prod-top">
                  <div style="display:flex;gap:8px;align-items:center;">
                    <span style="font-size:1.4rem;">${esc(p.emoji || '📦')}</span>
                    <div>
                      <div style="font-weight:700;font-size:0.9rem;line-height:1.2;">${esc(displayProdName(p))}</div>
                      <div class="prod-sku">${esc(p.sku)}</div>
                    </div>
                  </div>
                  ${statusBadgeHtml(st)}
                </div>
                <p style="font-size:0.8rem;color:var(--ink-muted);">${esc(p.description || '')}</p>
                <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;">
                  <div>
                    <span class="detail-prod-price">${formatINR(p.price)}</span>
                    <span style="font-size:0.74rem;color:var(--ink-muted);"> / ${esc(p.unit || 'pcs')}</span>
                  </div>
                  <span style="font-size:0.78rem;font-weight:700;color:var(--ink-secondary);">${p.stock} left</span>
                </div>
                ${st === 'out' ? `<div style="font-size:0.75rem;color:var(--danger);font-weight:600;">${esc(t('outOfStockNote'))}</div>` : ''}
                <button type="button" class="btn btn-outline btn-xs" data-ask-prod="${esc(p.id)}">${esc(t('askStock'))}</button>
              </div>
            `;
          })
          .join('')}
      </div>
      <p style="margin-top:14px;font-size:0.78rem;color:var(--ink-muted);padding:10px 12px;border-radius:8px;background:var(--bg-subtle);">
        ℹ️ ${esc(t('noPaymentNotice'))}
      </p>
    `;

    openModal({
      title: displayBizName(biz),
      bodyHtml,
      size: 'modal-lg',
      footerHtml: `
        <a class="btn btn-outline btn-sm" href="tel:${esc(biz.phone)}">📞 ${esc(t('callShop'))}</a>
        <button type="button" class="btn btn-primary btn-sm" id="modalInquireBtn">💬 ${esc(t('whatsappShop'))}</button>
      `
    });

    document.getElementById('modalInquireBtn').addEventListener('click', () => {
      recordShopInquiry(biz.id);
    });

    document.querySelectorAll('[data-ask-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = biz.products.find((x) => x.id === btn.dataset.askProd);
        if (!prod) return;
        prod.clicks = (Number(prod.clicks) || 0) + 1;
        prod.views = (Number(prod.views) || 0) + 1;
        recordShopInquiry(biz.id, prod.name);
        btn.textContent = '✓ ' + (lang() === 'kn' ? 'ಕಳುಹಿಸಲಾಗಿದೆ' : 'Inquiry Logged');
        btn.disabled = true;
      });
    });

    if (ui.view === 'explore') renderExplore();
  }

  /* ============================================================================
     VIEW 2: OWNER DASHBOARD (Auth + Stock Management + Analytics + Logs + Profile)
     ============================================================================ */

  function renderDashboard() {
    const container = document.getElementById('view-dashboard');
    const biz = currentBusiness();
    if (!biz) {
      renderAuthGate(container);
      return;
    }

    const sum = Store.computeInventorySummary(biz);
    const salesSum = Store.computeSalesSummary(state, biz.id);

    container.innerHTML = `
      <div class="dash-header">
        <div class="dash-title-group">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px;">
            <span style="font-size:1.7rem;">${esc(biz.emoji || '🏪')}</span>
            <h1>${esc(displayBizName(biz))}</h1>
            <span class="badge badge-primary">${esc(categoryLabel(biz.category))}</span>
          </div>
          <p>${esc(t('dashSub'))} — 📍 ${esc(biz.area)}, Belagavi</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="vendorToCustomerBtn">🛒 ${esc(t('navCustomer'))}</button>
          <button type="button" class="btn btn-outline btn-sm" id="switchShopBtn">${esc(t('switchShop'))}</button>
          <button type="button" class="btn btn-danger btn-sm" id="logoutBtn">${esc(t('logout'))}</button>
        </div>
      </div>

      <div class="dash-tabs" role="tablist">
        <button type="button" class="dash-tab ${ui.dashTab === 'stock' ? 'active' : ''}" data-dtab="stock">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
          ${esc(t('tabStock'))}
          ${sum.alertCount > 0 ? `<span class="tab-count">${sum.alertCount}</span>` : ''}
        </button>

        <button type="button" class="dash-tab ${ui.dashTab === 'orders' ? 'active' : ''}" data-dtab="orders">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>
          ${esc(t('tabOrders'))}
          <span class="badge badge-primary" style="font-size:0.7rem;padding:1px 7px;">${salesSum.totalOrders}</span>
        </button>

        <button type="button" class="dash-tab ${ui.dashTab === 'analytics' ? 'active' : ''}" data-dtab="analytics">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M12 16V8"/><path d="M17 16v-6"/></svg>
          ${esc(t('tabAnalytics'))}
        </button>

        <button type="button" class="dash-tab ${ui.dashTab === 'logs' ? 'active' : ''}" data-dtab="logs">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/></svg>
          ${esc(t('tabLogs'))}
        </button>

        <button type="button" class="dash-tab ${ui.dashTab === 'profile' ? 'active' : ''}" data-dtab="profile">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9.5L4.5 4h15L21 9.5"/><path d="M5 12.5V20h14v-7.5"/></svg>
          ${esc(t('tabProfile'))}
        </button>
      </div>

      <div id="dashTabContent"></div>
    `;

    document.getElementById('vendorToCustomerBtn').addEventListener('click', () => {
      ui.custVendor = biz.id;
      ui.custTab = 'buy';
      switchView('customer');
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
      state.session.currentBizId = null;
      ui.view = 'login';
      persist();
      toast(t('logoutToast'), 'success');
      renderActiveView();
    });

    document.getElementById('switchShopBtn').addEventListener('click', openSwitchShopModal);

    container.querySelectorAll('.dash-tab[data-dtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.dashTab = btn.dataset.dtab;
        renderDashboard();
      });
    });

    const content = document.getElementById('dashTabContent');
    if (ui.dashTab === 'stock') renderStockTab(content, biz, sum);
    else if (ui.dashTab === 'orders') renderOrdersTab(content, biz, salesSum);
    else if (ui.dashTab === 'analytics') renderAnalyticsTab(content, biz, sum);
    else if (ui.dashTab === 'logs') renderLogsTab(content, biz);
    else if (ui.dashTab === 'profile') renderProfileTab(content, biz);
  }

  function renderOrdersTab(el, biz, salesSum) {
    const maxQty = Math.max(1, ...salesSum.topSoldItems.map((i) => i.qty));
    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiOrders'))}</span><div class="kpi-icon">🧾</div></div>
          <div class="kpi-value">${salesSum.totalOrders}</div>
          <div class="kpi-sub">Connected to Customer Dashboard</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiUnitsSold'))}</span><div class="kpi-icon accent">📦</div></div>
          <div class="kpi-value">${salesSum.totalUnitsSold}</div>
          <div class="kpi-sub">Auto-deducted from Stock tab</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiRevenue'))}</span><div class="kpi-icon">₹</div></div>
          <div class="kpi-value">${formatINR(salesSum.totalRevenue)}</div>
          <div class="kpi-sub">Total billed value</div>
        </div>
      </div>

      <div class="grid-2" style="grid-template-columns:1.45fr 1fr;align-items:start;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(t('vendorSalesTitle'))}</h2>
              <p class="card-subtitle">${esc(t('vendorSalesSub'))}</p>
            </div>
            <button type="button" class="btn btn-outline btn-xs" id="ordersToBuyBtn">🛒 Test Buy</button>
          </div>
          ${
            salesSum.orders.length === 0
              ? `<div class="empty-state"><div class="empty-state-icon">🧾</div><p>${esc(t('noOrdersYet'))}</p></div>`
              : `<div class="table-wrap">
                  <table class="data-table" style="min-width:560px;">
                    <thead>
                      <tr>
                        <th>${esc(t('colBillNo'))}</th>
                        <th>${esc(t('colCustomer'))}</th>
                        <th>${esc(t('colItemsSold'))}</th>
                        <th>${esc(t('colTotal'))}</th>
                        <th>${esc(t('colTime'))}</th>
                        <th>${esc(t('colActions'))}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${salesSum.orders
                        .map(
                          (o) => `
                        <tr>
                          <td class="mono" style="font-weight:700;">${esc(o.billNo)}</td>
                          <td>${esc(o.customerName)}</td>
                          <td style="font-size:0.82rem;color:var(--ink-secondary);">${esc((o.items || []).map((i) => `${i.name} × ${i.qty}`).join(', '))}</td>
                          <td style="font-weight:800;color:var(--primary);">${formatINR(o.subtotal)}</td>
                          <td style="font-size:0.78rem;color:var(--ink-muted);white-space:nowrap;">${esc(formatTime(o.timestamp))}</td>
                          <td><button type="button" class="btn btn-outline btn-xs" data-vendor-bill="${esc(o.id)}">${esc(t('viewBillBtn'))}</button></td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${esc(t('topSoldTitle'))}</h2>
          </div>
          <div class="h-bar-list">
            ${
              salesSum.topSoldItems.length === 0
                ? `<p style="font-size:0.86rem;color:var(--ink-muted);">Sales rankings update automatically after the first customer purchase.</p>`
                : salesSum.topSoldItems
                    .map(
                      (it) => `
                  <div class="h-bar-item">
                    <div class="h-bar-meta">
                      <strong>${esc(it.name)}</strong>
                      <span>${it.qty} sold • ${formatINR(it.revenue)}</span>
                    </div>
                    <div class="h-bar-track"><div class="h-bar-fill accent" style="width:${Math.max(8, Math.round((it.qty / maxQty) * 100))}%;"></div></div>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;

    document.getElementById('ordersToBuyBtn').addEventListener('click', () => {
      ui.custVendor = biz.id;
      ui.custTab = 'buy';
      switchView('customer');
    });

    el.querySelectorAll('[data-vendor-bill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ord = salesSum.orders.find((o) => o.id === btn.dataset.vendorBill);
        if (ord) openBillReceiptModal(ord, false);
      });
    });
  }

  function renderAuthGate(container) {
    const isLogin = ui.authMode === 'login';
    container.innerHTML = `
      <div class="auth-gate">
        <div style="text-align:center;">
          <div style="font-size:2.2rem;margin-bottom:6px;">🏪</div>
          <h1 style="font-size:1.4rem;font-weight:800;">${esc(t('authTitle'))}</h1>
          <p style="font-size:0.88rem;color:var(--ink-muted);margin-top:4px;">${esc(t('authSub'))}</p>
        </div>

        <div class="auth-tabs">
          <button type="button" class="auth-tab ${isLogin ? 'active' : ''}" id="authTabLogin">${esc(t('tabLogin'))}</button>
          <button type="button" class="auth-tab ${!isLogin ? 'active' : ''}" id="authTabRegister">${esc(t('tabRegister'))}</button>
        </div>

        <div id="authErrorBox"></div>

        ${
          isLogin
            ? `
          <form id="loginForm" novalidate>
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label" for="loginId">${esc(t('fieldLoginId'))} <span class="req">*</span></label>
              <input class="input" id="loginId" placeholder="teagarden or 9845112233" value="teagarden" />
            </div>
            <div class="form-group" style="margin-bottom:16px;">
              <label class="form-label" for="loginPass">${esc(t('fieldPassword'))} <span class="req">*</span></label>
              <input type="password" class="input" id="loginPass" placeholder="••••" value="1234" />
              <span class="form-hint">Demo password for all Belagavi shops: <code class="mono">1234</code></span>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;">${esc(t('loginBtn'))}</button>
          </form>
        `
            : `
          <form id="registerForm" novalidate>
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="regShopName">${esc(t('fieldShopName'))} <span class="req">*</span></label>
                <input class="input" id="regShopName" placeholder="e.g. Ganesh Dairy & Sweets" />
              </div>
              <div class="form-group">
                <label class="form-label" for="regOwner">${esc(t('fieldOwnerName'))} <span class="req">*</span></label>
                <input class="input" id="regOwner" placeholder="Your full name" />
              </div>
              <div class="form-group">
                <label class="form-label" for="regCategory">${esc(t('fieldCategory'))}</label>
                <select class="select" id="regCategory">
                  ${CATEGORIES.map((c) => `<option value="${c.id}">${c.emoji} ${esc(t(c.labelKey))}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="regArea">${esc(t('fieldArea'))}</label>
                <select class="select" id="regArea">
                  ${AREAS.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="regPhone">${esc(t('fieldPhone'))} <span class="req">*</span></label>
                <input class="input" id="regPhone" placeholder="10-digit mobile number" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="regPass">${esc(t('fieldPassword'))} <span class="req">*</span></label>
                <input type="password" class="input" id="regPass" placeholder="Minimum 4 characters" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;margin-top:16px;">${esc(t('registerBtn'))}</button>
          </form>
        `
        }

        <div class="demo-accounts">
          <div style="font-size:0.8rem;font-weight:700;color:var(--ink-secondary);">${esc(t('demoTitle'))}</div>
          <div class="demo-account-grid">
            ${state.businesses
              .map(
                (b) => `
              <button type="button" class="demo-acct-btn" data-demo-login="${esc(b.id)}">
                <span class="demo-acct-emoji">${esc(b.emoji || '🏪')}</span>
                <div class="demo-acct-info">
                  <div class="demo-acct-name">${esc(displayBizName(b))}</div>
                  <div class="demo-acct-role">${esc(b.area)} • ${(b.products || []).length} SKUs</div>
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('authTabLogin').addEventListener('click', () => {
      ui.authMode = 'login';
      renderDashboard();
    });
    document.getElementById('authTabRegister').addEventListener('click', () => {
      ui.authMode = 'register';
      renderDashboard();
    });

    container.querySelectorAll('[data-demo-login]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.businesses.find((x) => x.id === btn.dataset.demoLogin);
        if (!b) return;
        state.session.currentBizId = b.id;
        ui.dashTab = 'stock';
        persist();
        toast(t('welcomeToast', { name: displayBizName(b) }), 'success');
        renderActiveView();
      });
    });

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('loginId').value.trim().toLowerCase();
        const pass = document.getElementById('loginPass').value;
        const found = state.businesses.find(
          (b) => (b.username.toLowerCase() === id || b.phone === id) && b.password === pass
        );
        if (!found) {
          document.getElementById('authErrorBox').innerHTML = `<div class="form-alert">⚠️ ${esc(t('invalidLogin'))}</div>`;
          return;
        }
        state.session.currentBizId = found.id;
        ui.dashTab = 'stock';
        persist();
        toast(t('welcomeToast', { name: displayBizName(found) }), 'success');
        renderActiveView();
      });
    }

    const regForm = document.getElementById('registerForm');
    if (regForm) {
      regForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const shopName = document.getElementById('regShopName').value.trim();
        const owner = document.getElementById('regOwner').value.trim();
        const category = document.getElementById('regCategory').value;
        const area = document.getElementById('regArea').value;
        const phone = document.getElementById('regPhone').value.replace(/\D/g, '');
        const pass = document.getElementById('regPass').value;

        const errs = [];
        if (!shopName) errs.push(t('fieldShopName') + ': ' + t('errRequired'));
        if (!owner) errs.push(t('fieldOwnerName') + ': ' + t('errRequired'));
        if (phone.length < 10) errs.push(t('errInvalidPhone'));
        if (pass.length < 4) errs.push(t('errPasswordLen'));
        if (errs.length) {
          document.getElementById('authErrorBox').innerHTML = `<div class="form-alert">⚠️ ${esc(errs[0])}</div>`;
          return;
        }

        const catObj = CATEGORIES.find((c) => c.id === category);
        const newBiz = {
          id: 'biz-' + Date.now(),
          username: shopName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'shop' + Date.now(),
          phone,
          password: pass,
          name: shopName,
          nameKn: shopName,
          ownerName: owner,
          category,
          area,
          address: `${area}, Belagavi, Karnataka`,
          timings: '8:00 AM – 9:00 PM',
          description: `Local ${catObj ? t(catObj.labelKey) : category} business serving ${area}, Belagavi.`,
          emoji: catObj ? catObj.emoji : '🏪',
          views: 1,
          inquiries: 0,
          weeklyViews: [0, 0, 0, 0, 0, 0, 1],
          products: []
        };
        state.businesses.push(newBiz);
        state.session.currentBizId = newBiz.id;
        ui.dashTab = 'stock';
        persist();
        toast(t('welcomeToast', { name: newBiz.name }), 'success');
        renderActiveView();
      });
    }
  }

  function openSwitchShopModal() {
    const cur = state.session.currentBizId;
    openModal({
      title: t('switchShop'),
      bodyHtml: `
        <div class="demo-account-grid" style="grid-template-columns:1fr;">
          ${state.businesses
            .map((b) => {
              const sum = Store.computeInventorySummary(b);
              return `
                <button type="button" class="demo-acct-btn" data-switch-biz="${esc(b.id)}" style="${b.id === cur ? 'border-color:var(--primary);background:var(--primary-soft);' : ''}">
                  <span class="demo-acct-emoji">${esc(b.emoji || '🏪')}</span>
                  <div class="demo-acct-info" style="flex:1;">
                    <div class="demo-acct-name">${esc(displayBizName(b))} ${b.id === cur ? '✓' : ''}</div>
                    <div class="demo-acct-role">${esc(b.area)} • ${sum.totalSkus} SKUs • ${sum.alertCount} alert(s)</div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      `
    });
    document.querySelectorAll('[data-switch-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.session.currentBizId = btn.dataset.switchBiz;
        persist();
        closeModal();
        renderActiveView();
      });
    });
  }

  /* -------------------- Dashboard Tab 1: Stock Management (MAIN FOCUS) -------------------- */

  function renderStockTab(el, biz, sum) {
    const q = ui.stockQuery.trim().toLowerCase();
    let products = [...(biz.products || [])].filter((p) => {
      const st = Store.getStockStatus(p);
      if (ui.stockStatus !== 'all' && st !== ui.stockStatus) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.nameKn || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });

    if (ui.stockSort === 'stock-asc') products.sort((a, b) => (a.stock || 0) - (b.stock || 0));
    else if (ui.stockSort === 'stock-desc') products.sort((a, b) => (b.stock || 0) - (a.stock || 0));
    else if (ui.stockSort === 'value-desc') {
      products.sort((a, b) => (b.stock * b.price) - (a.stock * a.price));
    } else if (ui.stockSort === 'name') {
      products.sort((a, b) => displayProdName(a).localeCompare(displayProdName(b)));
    }

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">${esc(t('kpiSkus'))}</span>
            <div class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg></div>
          </div>
          <div class="kpi-value">${sum.totalSkus}</div>
          <div class="kpi-sub">${sum.inCount} ${esc(t('statusInStock'))}</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">${esc(t('kpiUnits'))}</span>
            <div class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg></div>
          </div>
          <div class="kpi-value">${sum.totalUnits.toLocaleString('en-IN')}</div>
          <div class="kpi-sub">${esc(t('offlineReady'))}</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">${esc(t('kpiValue'))}</span>
            <div class="kpi-icon accent"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/></svg></div>
          </div>
          <div class="kpi-value">${formatINR(sum.totalValue)}</div>
          <div class="kpi-sub">Current stock × unit price</div>
        </div>

        <div class="kpi-card ${sum.lowCount > 0 ? 'alert-card' : ''}">
          <div class="kpi-top">
            <span class="kpi-label">${esc(t('kpiLow'))}</span>
            <div class="kpi-icon warn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg></div>
          </div>
          <div class="kpi-value" style="color:${sum.lowCount > 0 ? 'var(--warning)' : 'var(--ink)'};">${sum.lowCount}</div>
          <div class="kpi-sub">≤ reorder alert threshold</div>
        </div>

        <div class="kpi-card ${sum.outCount > 0 ? 'danger-card' : ''}">
          <div class="kpi-top">
            <span class="kpi-label">${esc(t('kpiOut'))}</span>
            <div class="kpi-icon danger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg></div>
          </div>
          <div class="kpi-value" style="color:${sum.outCount > 0 ? 'var(--danger)' : 'var(--ink)'};">${sum.outCount}</div>
          <div class="kpi-sub">Requires urgent restock</div>
        </div>
      </div>

      ${
        sum.alertCount > 0
          ? `<div class="alert-banner">
              <div class="alert-banner-text">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                <span>${esc(t('stockAlertTitle', { low: sum.lowCount, out: sum.outCount }))}</span>
              </div>
              <button type="button" class="btn btn-accent btn-sm" id="bulkRestockBtn">⚡ ${esc(t('bulkRestockBtn'))}</button>
            </div>`
          : ''
      }

      <div class="card" style="padding:18px;">
        <div class="filter-bar" style="margin-bottom:14px;">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" class="input" id="stockSearchInput" value="${esc(ui.stockQuery)}" placeholder="${esc(t('searchStockPlaceholder'))}" />
          </div>
          <select class="select filter-select" id="stockStatusSelect">
            <option value="all" ${ui.stockStatus === 'all' ? 'selected' : ''}>${esc(t('filterStockAll'))}</option>
            <option value="in" ${ui.stockStatus === 'in' ? 'selected' : ''}>${esc(t('statusInStock'))}</option>
            <option value="low" ${ui.stockStatus === 'low' ? 'selected' : ''}>${esc(t('statusLowStock'))}</option>
            <option value="out" ${ui.stockStatus === 'out' ? 'selected' : ''}>${esc(t('statusOutStock'))}</option>
          </select>
          <select class="select filter-select" id="stockSortSelect">
            <option value="stock-asc" ${ui.stockSort === 'stock-asc' ? 'selected' : ''}>${esc(t('sortStockLow'))}</option>
            <option value="stock-desc" ${ui.stockSort === 'stock-desc' ? 'selected' : ''}>${esc(t('sortStockHigh'))}</option>
            <option value="value-desc" ${ui.stockSort === 'value-desc' ? 'selected' : ''}>${esc(t('sortValueHigh'))}</option>
            <option value="name" ${ui.stockSort === 'name' ? 'selected' : ''}>${esc(t('sortName'))}</option>
          </select>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <span style="font-size:0.84rem;color:var(--ink-muted);font-weight:600;">
            Showing <strong>${products.length}</strong> of <strong>${(biz.products || []).length}</strong> items • Every +/− change is logged digitally
          </span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="exportStockCsvBtn">⬇ ${esc(t('exportCsvBtn'))}</button>
            <button type="button" class="btn btn-primary btn-sm" id="addProductBtn">${esc(t('addItemBtn'))}</button>
          </div>
        </div>

        ${
          products.length === 0
            ? `<div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <h3>No products match this view</h3>
                <p style="margin:6px 0 14px;">Add your first item with opening stock and a low-stock alert threshold.</p>
                <button type="button" class="btn btn-primary btn-sm" id="emptyAddProdBtn">${esc(t('addItemBtn'))}</button>
              </div>`
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>${esc(t('colProduct'))}</th>
                      <th>${esc(t('colCategory'))}</th>
                      <th>${esc(t('colPrice'))}</th>
                      <th>${esc(t('colStock'))}</th>
                      <th>${esc(t('colHealth'))}</th>
                      <th>${esc(t('colValue'))}</th>
                      <th>${esc(t('colStatus'))}</th>
                      <th>${esc(t('colActions'))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${products
                      .map((p) => {
                        const st = Store.getStockStatus(p);
                        const rowCls = st === 'out' ? 'row-out' : st === 'low' ? 'row-low' : '';
                        const target = Math.max(1, (Number(p.reorderLevel) || 10) * 3);
                        const pct = Math.min(100, Math.round(((Number(p.stock) || 0) / target) * 100));
                        const value = (Number(p.stock) || 0) * (Number(p.price) || 0);
                        return `
                          <tr class="${rowCls}">
                            <td>
                              <div class="prod-cell">
                                <div class="prod-emoji">${esc(p.emoji || '📦')}</div>
                                <div>
                                  <div class="prod-name">${esc(displayProdName(p))}</div>
                                  <div class="prod-sku">${esc(p.sku)} • ${esc(p.unit || 'pcs')}</div>
                                </div>
                              </div>
                            </td>
                            <td><span class="badge badge-neutral">${esc(p.category || 'General')}</span></td>
                            <td style="font-weight:700;">${formatINR(p.price)}</td>
                            <td>
                              <div class="stock-stepper" aria-label="Quick adjust stock for ${esc(p.name)}">
                                <button type="button" class="step-btn minus" data-step="-1" data-pid="${esc(p.id)}" title="Sell / Deduct 1">−</button>
                                <span class="step-val">${p.stock}</span>
                                <button type="button" class="step-btn" data-step="1" data-pid="${esc(p.id)}" title="Add / Restock 1">+</button>
                              </div>
                            </td>
                            <td>
                              <div class="stock-bar-wrap">
                                <div style="font-size:0.72rem;color:var(--ink-muted);">${esc(t('reorderAt'))}: ${p.reorderLevel}</div>
                                <div class="stock-bar-track">
                                  <div class="stock-bar-fill ${st === 'out' ? 'out' : st === 'low' ? 'low' : ''}" style="width:${st === 'out' ? 0 : Math.max(8, pct)}%;"></div>
                                </div>
                              </div>
                            </td>
                            <td style="font-weight:700;">${formatINR(value)}</td>
                            <td>${statusBadgeHtml(st)}</td>
                            <td>
                              <div class="row-actions">
                                <button type="button" class="btn btn-primary btn-xs" data-restock="${esc(p.id)}">${esc(t('restock'))}</button>
                                <button type="button" class="btn btn-outline btn-xs" data-edit="${esc(p.id)}">${esc(t('edit'))}</button>
                                <button type="button" class="btn btn-danger btn-xs" data-delete="${esc(p.id)}" aria-label="${esc(t('delete'))}">🗑</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;

    const sInput = document.getElementById('stockSearchInput');
    sInput.addEventListener('input', (e) => {
      ui.stockQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderDashboard();
      const ref = document.getElementById('stockSearchInput');
      if (ref) {
        ref.focus();
        try { ref.setSelectionRange(pos, pos); } catch (_) {}
      }
    });

    document.getElementById('stockStatusSelect').addEventListener('change', (e) => {
      ui.stockStatus = e.target.value;
      renderDashboard();
    });

    document.getElementById('stockSortSelect').addEventListener('change', (e) => {
      ui.stockSort = e.target.value;
      renderDashboard();
    });

    document.getElementById('addProductBtn').addEventListener('click', () => openProductModal(biz, null));
    const emptyAdd = document.getElementById('emptyAddProdBtn');
    if (emptyAdd) emptyAdd.addEventListener('click', () => openProductModal(biz, null));

    document.getElementById('exportStockCsvBtn').addEventListener('click', () => {
      Store.exportStockCsv(biz);
      toast('Stock CSV exported!', 'success');
    });

    const bulkBtn = document.getElementById('bulkRestockBtn');
    if (bulkBtn) {
      bulkBtn.addEventListener('click', () => openBulkRestockModal(biz));
    }

    el.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.step);
        const prod = biz.products.find((x) => x.id === btn.dataset.pid);
        if (!prod) return;
        const before = Number(prod.stock) || 0;
        const after = before + delta;
        if (after < 0) {
          toast(t('errNotEnoughStock', { qty: before }), 'warning');
          return;
        }
        prod.stock = after;
        Store.logStockMovement(state, {
          bizId: biz.id,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          action: delta > 0 ? 'RESTOCK' : 'SALE',
          before,
          after,
          note: delta > 0 ? 'Quick +1 stock adjustment' : 'Quick −1 counter sale'
        });
        persist();
        toast(`${delta > 0 ? t('quickAdded') : t('quickSold')} ${displayProdName(prod)} (${after})`, 'success');
        renderDashboard();
      });
    });

    el.querySelectorAll('[data-restock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = biz.products.find((x) => x.id === btn.dataset.restock);
        if (prod) openRestockModal(biz, prod);
      });
    });

    el.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = biz.products.find((x) => x.id === btn.dataset.edit);
        if (prod) openProductModal(biz, prod);
      });
    });

    el.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = biz.products.find((x) => x.id === btn.dataset.delete);
        if (!prod) return;
        openModal({
          title: t('delete') + ' — ' + displayProdName(prod),
          bodyHtml: `<p style="font-size:0.95rem;">Remove <strong>${esc(displayProdName(prod))}</strong> (<code class="mono">${esc(prod.sku)}</code>) from your inventory? This deletion will be recorded in the digital stock log.</p>`,
          footerHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="delCancelBtn">${esc(t('cancel'))}</button>
            <button type="button" class="btn btn-danger btn-sm" id="delConfirmBtn">${esc(t('delete'))}</button>
          `
        });
        document.getElementById('delCancelBtn').addEventListener('click', closeModal);
        document.getElementById('delConfirmBtn').addEventListener('click', () => {
          Store.logStockMovement(state, {
            bizId: biz.id,
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            action: 'DELETE',
            before: prod.stock,
            after: 0,
            note: 'Product removed from catalog'
          });
          biz.products = biz.products.filter((x) => x.id !== prod.id);
          persist();
          closeModal();
          toast(`${prod.name} deleted & logged.`, 'warning');
          renderDashboard();
        });
      });
    });
  }

  function openProductModal(biz, existing) {
    const isEdit = Boolean(existing);
    const p = existing || {
      sku: `${(biz.username || 'LK').slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
      name: '',
      nameKn: '',
      category: 'General',
      unit: 'pcs',
      price: '',
      stock: 10,
      reorderLevel: 5,
      emoji: '📦',
      description: ''
    };

    const bodyHtml = `
      <div id="prodFormAlert"></div>
      <form id="prodForm" novalidate>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="pfSku">${esc(t('fieldSku'))} <span class="req">*</span></label>
            <input class="input mono" id="pfSku" value="${esc(p.sku)}" />
            <span class="form-error" id="err-sku"></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="pfEmoji">${esc(t('fieldEmoji'))}</label>
            <input class="input" id="pfEmoji" value="${esc(p.emoji || '📦')}" maxlength="4" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pfName">${esc(t('fieldNameEn'))} <span class="req">*</span></label>
            <input class="input" id="pfName" value="${esc(p.name)}" placeholder="e.g. Filter Coffee Pack" />
            <span class="form-error" id="err-name"></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="pfNameKn">${esc(t('fieldNameKn'))}</label>
            <input class="input" id="pfNameKn" value="${esc(p.nameKn || '')}" placeholder="ಉದಾ: ಫಿಲ್ಟರ್ ಕಾಫಿ" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pfCategory">${esc(t('fieldCategory'))}</label>
            <input class="input" id="pfCategory" value="${esc(p.category || 'General')}" placeholder="Snacks, Beverages, Grains..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="pfUnit">${esc(t('fieldUnit'))}</label>
            <input class="input" id="pfUnit" value="${esc(p.unit || 'pcs')}" placeholder="pcs, kg, bottle, pack" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pfPrice">${esc(t('fieldPrice'))} <span class="req">*</span></label>
            <input type="number" step="0.01" min="0" class="input" id="pfPrice" value="${esc(p.price)}" />
            <span class="form-error" id="err-price"></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="pfStock">${esc(t('fieldStock'))} <span class="req">*</span></label>
            <input type="number" step="1" min="0" class="input" id="pfStock" value="${esc(p.stock)}" />
            <span class="form-error" id="err-stock"></span>
          </div>
          <div class="form-group">
            <label class="form-label" for="pfReorder">${esc(t('fieldReorder'))} <span class="req">*</span></label>
            <input type="number" step="1" min="0" class="input" id="pfReorder" value="${esc(p.reorderLevel)}" />
            <span class="form-error" id="err-reorderLevel"></span>
          </div>
          <div class="form-group full">
            <label class="form-label" for="pfDesc">${esc(t('fieldDesc'))}</label>
            <textarea class="textarea" id="pfDesc" placeholder="Short description for customers...">${esc(p.description || '')}</textarea>
          </div>
        </div>
      </form>
    `;

    openModal({
      title: isEdit ? t('modalEditProduct') : t('modalAddProduct'),
      bodyHtml,
      footerHtml: `
        <button type="button" class="btn btn-outline btn-sm" id="pfCancel">${esc(t('cancel'))}</button>
        <button type="button" class="btn btn-primary btn-sm" id="pfSave">${esc(t('save'))}</button>
      `
    });

    document.getElementById('pfCancel').addEventListener('click', closeModal);
    document.getElementById('pfSave').addEventListener('click', () => {
      const payload = {
        sku: document.getElementById('pfSku').value.trim(),
        emoji: document.getElementById('pfEmoji').value.trim() || '📦',
        name: document.getElementById('pfName').value.trim(),
        nameKn: document.getElementById('pfNameKn').value.trim(),
        category: document.getElementById('pfCategory').value.trim() || 'General',
        unit: document.getElementById('pfUnit').value.trim() || 'pcs',
        price: document.getElementById('pfPrice').value,
        stock: document.getElementById('pfStock').value,
        reorderLevel: document.getElementById('pfReorder').value,
        description: document.getElementById('pfDesc').value.trim()
      };

      const errors = Store.validateProductInput(payload, dict());
      ['sku', 'name', 'price', 'stock', 'reorderLevel'].forEach((k) => {
        const errEl = document.getElementById(`err-${k}`);
        if (errEl) errEl.textContent = errors[k] || '';
      });
      if (Object.keys(errors).length > 0) {
        document.getElementById('prodFormAlert').innerHTML = `<div class="form-alert">⚠️ ${esc(t('errValidationBanner'))}</div>`;
        return;
      }

      if (isEdit) {
        const before = Number(existing.stock) || 0;
        const after = Number(payload.stock);
        Object.assign(existing, {
          ...payload,
          price: Number(payload.price),
          stock: after,
          reorderLevel: Number(payload.reorderLevel)
        });
        Store.logStockMovement(state, {
          bizId: biz.id,
          productId: existing.id,
          productName: existing.name,
          sku: existing.sku,
          action: before !== after ? 'ADJUST' : 'EDIT',
          before,
          after,
          note: before !== after ? 'Stock edited from product form' : 'Product details updated'
        });
        toast(`${existing.name} updated & logged.`, 'success');
      } else {
        const newProd = {
          id: 'p-' + Date.now(),
          ...payload,
          price: Number(payload.price),
          stock: Number(payload.stock),
          reorderLevel: Number(payload.reorderLevel),
          views: 0,
          clicks: 0
        };
        biz.products.push(newProd);
        Store.logStockMovement(state, {
          bizId: biz.id,
          productId: newProd.id,
          productName: newProd.name,
          sku: newProd.sku,
          action: 'NEW',
          before: 0,
          after: newProd.stock,
          note: 'Initial opening stock added'
        });
        toast(`${newProd.name} added to stock!`, 'success');
      }

      persist();
      closeModal();
      renderDashboard();
    });
  }

  function openRestockModal(biz, prod) {
    const bodyHtml = `
      <div id="rsAlert"></div>
      <div style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:10px;background:var(--bg);border:1px solid var(--border);margin-bottom:16px;">
        <span style="font-size:1.6rem;">${esc(prod.emoji || '📦')}</span>
        <div>
          <div style="font-weight:800;">${esc(displayProdName(prod))}</div>
          <div class="prod-sku">${esc(prod.sku)} • Current Stock: <strong>${prod.stock} ${esc(prod.unit || 'pcs')}</strong> • Alert Level: ${prod.reorderLevel}</div>
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group full">
          <label class="form-label" for="rsType">${esc(t('restockType'))}</label>
          <select class="select" id="rsType">
            <option value="RESTOCK">＋ ${esc(t('moveRestock'))}</option>
            <option value="SALE">− ${esc(t('moveSale'))}</option>
            <option value="ADJUST">＝ ${esc(t('moveAdjust'))}</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label" for="rsQty">${esc(t('fieldQtyChange'))} <span class="req">*</span></label>
          <input type="number" step="1" min="0" class="input" id="rsQty" value="${Math.max(5, prod.reorderLevel * 2 - prod.stock)}" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="rsNote">${esc(t('fieldNote'))}</label>
          <input class="input" id="rsNote" placeholder="e.g. Morning supplier delivery / Bill #104" />
        </div>
      </div>
    `;

    openModal({
      title: t('modalRestock'),
      bodyHtml,
      footerHtml: `
        <button type="button" class="btn btn-outline btn-sm" id="rsCancel">${esc(t('cancel'))}</button>
        <button type="button" class="btn btn-primary btn-sm" id="rsConfirm">${esc(t('confirm'))}</button>
      `
    });

    document.getElementById('rsCancel').addEventListener('click', closeModal);
    document.getElementById('rsConfirm').addEventListener('click', () => {
      const action = document.getElementById('rsType').value;
      const qtyRaw = document.getElementById('rsQty').value;
      const qty = Number(qtyRaw);
      const note = document.getElementById('rsNote').value.trim();
      const before = Number(prod.stock) || 0;

      if (qtyRaw === '' || Number.isNaN(qty) || !Number.isInteger(qty) || qty < 0) {
        document.getElementById('rsAlert').innerHTML = `<div class="form-alert">⚠️ ${esc(t('errNonNegQty'))}</div>`;
        return;
      }
      if ((action === 'RESTOCK' || action === 'SALE') && qty < 1) {
        document.getElementById('rsAlert').innerHTML = `<div class="form-alert">⚠️ ${esc(t('errMinQty'))}</div>`;
        return;
      }

      let after = before;
      if (action === 'RESTOCK') after = before + qty;
      else if (action === 'SALE') {
        if (qty > before) {
          document.getElementById('rsAlert').innerHTML = `<div class="form-alert">⚠️ ${esc(t('errNotEnoughStock', { qty: before }))}</div>`;
          return;
        }
        after = before - qty;
      } else {
        after = qty;
      }

      prod.stock = after;
      Store.logStockMovement(state, {
        bizId: biz.id,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        action,
        before,
        after,
        note: note || (action === 'RESTOCK' ? 'Stock replenished' : action === 'SALE' ? 'Counter sale recorded' : 'Physical count audit')
      });
      persist();
      closeModal();
      toast(`${displayProdName(prod)}: ${before} → ${after}`, 'success');
      renderDashboard();
    });
  }

  function openBulkRestockModal(biz) {
    const alerted = (biz.products || []).filter((p) => Store.getStockStatus(p) !== 'in');
    if (alerted.length === 0) return;

    const rows = alerted
      .map((p) => {
        const target = Math.max(p.reorderLevel * 2, p.reorderLevel + 10);
        const addQty = Math.max(1, target - p.stock);
        return `
          <div class="log-item" style="align-items:center;">
            <div class="log-item-main">
              <strong>${esc(p.emoji || '📦')} ${esc(displayProdName(p))}</strong>
              <span class="prod-sku">${esc(p.sku)} • Now: ${p.stock} → New: ${p.stock + addQty}</span>
            </div>
            <span class="badge badge-success">+${addQty} ${esc(p.unit || 'pcs')}</span>
          </div>
        `;
      })
      .join('');

    openModal({
      title: t('bulkRestockBtn'),
      bodyHtml: `<p style="font-size:0.88rem;color:var(--ink-secondary);margin-bottom:12px;">Auto-replenish all low and out-of-stock items to 2× their alert threshold. Every update will be recorded in the digital log.</p><div class="log-list">${rows}</div>`,
      footerHtml: `
        <button type="button" class="btn btn-outline btn-sm" id="brCancel">${esc(t('cancel'))}</button>
        <button type="button" class="btn btn-accent btn-sm" id="brConfirm">⚡ ${esc(t('confirm'))}</button>
      `
    });
    document.getElementById('brCancel').addEventListener('click', closeModal);
    document.getElementById('brConfirm').addEventListener('click', () => {
      alerted.forEach((p) => {
        const before = Number(p.stock) || 0;
        const target = Math.max(p.reorderLevel * 2, p.reorderLevel + 10);
        const after = Math.max(before + 1, target);
        p.stock = after;
        Store.logStockMovement(state, {
          bizId: biz.id,
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          action: 'RESTOCK',
          before,
          after,
          note: 'Bulk replenishment for low/out-of-stock alert'
        });
      });
      persist();
      closeModal();
      toast(`Restocked ${alerted.length} item(s) & logged digitally!`, 'success');
      renderDashboard();
    });
  }

  /* -------------------- Dashboard Tab 2: Market Analytics -------------------- */

  function renderAnalyticsTab(el, biz, sum) {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weekly = Array.isArray(biz.weeklyViews) && biz.weeklyViews.length === 7 ? biz.weeklyViews : [5, 8, 12, 9, 14, 16, sum.views];
    const maxW = Math.max(1, ...weekly);

    const topProducts = [...(biz.products || [])]
      .sort((a, b) => (b.views || 0) + (b.clicks || 0) * 2 - ((a.views || 0) + (a.clicks || 0) * 2))
      .slice(0, 5);
    const maxProdScore = Math.max(1, ...topProducts.map((p) => (p.views || 0) + (p.clicks || 0) * 2));

    const catValueMap = {};
    (biz.products || []).forEach((p) => {
      const cat = p.category || 'General';
      catValueMap[cat] = (catValueMap[cat] || 0) + (Number(p.price) || 0) * (Number(p.stock) || 0);
    });
    const catEntries = Object.entries(catValueMap).sort((a, b) => b[1] - a[1]);
    const maxCatVal = Math.max(1, ...catEntries.map((x) => x[1]));

    const activities = state.activityLog.filter((a) => a.bizId === biz.id).slice(0, 6);

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiViews'))}</span><div class="kpi-icon">👁</div></div>
          <div class="kpi-value">${sum.views.toLocaleString('en-IN')}</div>
          <div class="kpi-sub">Total shop profile visits</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiClicks'))}</span><div class="kpi-icon accent">🖱</div></div>
          <div class="kpi-value">${sum.totalProductClicks.toLocaleString('en-IN')}</div>
          <div class="kpi-sub">${sum.totalProductViews} product views</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiInquiries'))}</span><div class="kpi-icon">💬</div></div>
          <div class="kpi-value">${sum.inquiries.toLocaleString('en-IN')}</div>
          <div class="kpi-sub">Direct customer contacts</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${esc(t('kpiEngagement'))}</span><div class="kpi-icon">📈</div></div>
          <div class="kpi-value">${sum.engagementRate}%</div>
          <div class="kpi-sub">(Clicks + inquiries) / views</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(t('analyticsWeekly'))}</h2>
              <p class="card-subtitle">Live customer traffic recorded inside LocalKart</p>
            </div>
            <span class="badge badge-primary">Total: ${weekly.reduce((a, b) => a + b, 0)}</span>
          </div>
          <div class="chart-box">
            <div class="bar-chart">
              ${weekly
                .map((v, i) => {
                  const hPct = Math.round((v / maxW) * 100);
                  return `
                    <div class="bar-col">
                      <span class="bar-val">${v}</span>
                      <div class="bar-rect ${i === 6 ? 'secondary' : ''}" style="height:${Math.max(4, hPct)}%;"></div>
                      <span class="bar-label">${days[i]}</span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(t('analyticsTopProducts'))}</h2>
              <p class="card-subtitle">Customer interest weighted by views &amp; stock inquiries</p>
            </div>
          </div>
          <div class="h-bar-list">
            ${
              topProducts.length === 0
                ? `<p style="color:var(--ink-muted);font-size:0.88rem;">Add products to see engagement rankings.</p>`
                : topProducts
                    .map((p) => {
                      const score = (p.views || 0) + (p.clicks || 0) * 2;
                      const pct = Math.round((score / maxProdScore) * 100);
                      return `
                        <div class="h-bar-item">
                          <div class="h-bar-meta">
                            <strong>${esc(p.emoji || '📦')} ${esc(displayProdName(p))}</strong>
                            <span style="color:var(--ink-muted);">${p.views || 0} views • ${p.clicks || 0} asks</span>
                          </div>
                          <div class="h-bar-track"><div class="h-bar-fill" style="width:${Math.max(6, pct)}%;"></div></div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(t('analyticsCatStock'))}</h2>
              <p class="card-subtitle">Where your inventory capital is concentrated</p>
            </div>
            <span class="badge badge-accent">${formatINR(sum.totalValue)}</span>
          </div>
          <div class="h-bar-list">
            ${
              catEntries.length === 0
                ? `<p style="color:var(--ink-muted);font-size:0.88rem;">No stock value recorded yet.</p>`
                : catEntries
                    .map(([cat, val]) => {
                      const pct = Math.round((val / maxCatVal) * 100);
                      return `
                        <div class="h-bar-item">
                          <div class="h-bar-meta">
                            <strong>${esc(cat)}</strong>
                            <span><strong>${formatINR(val)}</strong></span>
                          </div>
                          <div class="h-bar-track"><div class="h-bar-fill accent" style="width:${Math.max(5, pct)}%;"></div></div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(t('analyticsRecent'))}</h2>
              <p class="card-subtitle">Latest views &amp; inquiries from Explore Shops</p>
            </div>
          </div>
          <div class="log-list">
            ${
              activities.length === 0
                ? `<p style="color:var(--ink-muted);font-size:0.88rem;">No customer activity yet. Visit Explore Shops to generate live analytics!</p>`
                : activities
                    .map(
                      (a) => `
                  <div class="log-item">
                    <div class="log-item-main">
                      <div><span class="badge ${a.type === 'INQUIRY' ? 'badge-accent' : 'badge-info'}">${esc(a.type)}</span></div>
                      <span style="margin-top:3px;">${esc(a.message)}</span>
                    </div>
                    <span class="log-item-time">${esc(formatTime(a.timestamp))}</span>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  /* -------------------- Dashboard Tab 3: Digital Stock Logs -------------------- */

  function renderLogsTab(el, biz) {
    const allLogs = state.stockLogs.filter((l) => l.bizId === biz.id);
    const logs = ui.logActionFilter === 'ALL' ? allLogs : allLogs.filter((l) => l.action === ui.logActionFilter);

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(t('logsTitle'))}</h2>
            <p class="card-subtitle">${esc(t('logsSub'))}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select class="select filter-select" id="logFilterSelect" style="min-width:140px;">
              <option value="ALL" ${ui.logActionFilter === 'ALL' ? 'selected' : ''}>${esc(t('filterAllActions'))}</option>
              <option value="RESTOCK" ${ui.logActionFilter === 'RESTOCK' ? 'selected' : ''}>RESTOCK</option>
              <option value="SALE" ${ui.logActionFilter === 'SALE' ? 'selected' : ''}>SALE</option>
              <option value="ADJUST" ${ui.logActionFilter === 'ADJUST' ? 'selected' : ''}>ADJUST</option>
              <option value="NEW" ${ui.logActionFilter === 'NEW' ? 'selected' : ''}>NEW</option>
              <option value="EDIT" ${ui.logActionFilter === 'EDIT' ? 'selected' : ''}>EDIT</option>
              <option value="DELETE" ${ui.logActionFilter === 'DELETE' ? 'selected' : ''}>DELETE</option>
            </select>
            <button type="button" class="btn btn-outline btn-sm" id="exportLogsCsvBtn">⬇ ${esc(t('exportLogsCsv'))}</button>
          </div>
        </div>

        ${
          logs.length === 0
            ? `<div class="empty-state"><div class="empty-state-icon">📋</div><p>${esc(t('noLogs'))}</p></div>`
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>${esc(t('colTime'))}</th>
                      <th>${esc(t('colProduct'))}</th>
                      <th>${esc(t('colAction'))}</th>
                      <th>${esc(t('colChange'))}</th>
                      <th>${esc(t('colBeforeAfter'))}</th>
                      <th>${esc(t('colNote'))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${logs
                      .map(
                        (l) => `
                      <tr>
                        <td style="white-space:nowrap;color:var(--ink-muted);font-size:0.82rem;">${esc(formatTime(l.timestamp))}</td>
                        <td>
                          <div style="font-weight:700;">${esc(l.productName)}</div>
                          <div class="prod-sku">${esc(l.sku)}</div>
                        </td>
                        <td>${actionBadgeHtml(l.action)}</td>
                        <td style="font-weight:800;color:${l.delta > 0 ? 'var(--success)' : l.delta < 0 ? 'var(--danger)' : 'var(--ink-muted)'};">
                          ${l.delta > 0 ? '+' + l.delta : l.delta}
                        </td>
                        <td class="mono" style="font-size:0.84rem;">${l.before} → <strong>${l.after}</strong></td>
                        <td style="color:var(--ink-secondary);">${esc(l.note || '—')}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;

    document.getElementById('logFilterSelect').addEventListener('change', (e) => {
      ui.logActionFilter = e.target.value;
      renderDashboard();
    });
    document.getElementById('exportLogsCsvBtn').addEventListener('click', () => {
      Store.exportLogsCsv(biz, logs);
      toast('Stock logs CSV exported!', 'success');
    });
  }

  /* -------------------- Dashboard Tab 4: Business Profile -------------------- */

  function renderProfileTab(el, biz) {
    el.innerHTML = `
      <div class="card" style="max-width:780px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(t('profileTitle'))}</h2>
            <p class="card-subtitle">${esc(t('profileSub'))}</p>
          </div>
          <span class="badge badge-neutral mono">ID: ${esc(biz.id)}</span>
        </div>

        <div id="profAlert"></div>
        <form id="profileForm" novalidate>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="bpName">${esc(t('fieldShopName'))} <span class="req">*</span></label>
              <input class="input" id="bpName" value="${esc(biz.name)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpNameKn">${esc(t('fieldShopNameKn'))}</label>
              <input class="input" id="bpNameKn" value="${esc(biz.nameKn || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpOwner">${esc(t('fieldOwnerName'))} <span class="req">*</span></label>
              <input class="input" id="bpOwner" value="${esc(biz.ownerName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpCategory">${esc(t('fieldCategory'))}</label>
              <select class="select" id="bpCategory">
                ${CATEGORIES.map((c) => `<option value="${c.id}" ${biz.category === c.id ? 'selected' : ''}>${c.emoji} ${esc(t(c.labelKey))}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="bpArea">${esc(t('fieldArea'))}</label>
              <select class="select" id="bpArea">
                ${AREAS.map((a) => `<option value="${esc(a)}" ${biz.area === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="bpPhone">${esc(t('fieldPhone'))} <span class="req">*</span></label>
              <input class="input" id="bpPhone" value="${esc(biz.phone)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpTimings">${esc(t('fieldTimings'))}</label>
              <input class="input" id="bpTimings" value="${esc(biz.timings)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpEmoji">${esc(t('fieldEmoji'))}</label>
              <input class="input" id="bpEmoji" value="${esc(biz.emoji || '🏪')}" maxlength="4" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="bpAddress">${esc(t('fieldAddress'))} <span class="req">*</span></label>
              <input class="input" id="bpAddress" value="${esc(biz.address)}" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="bpDesc">${esc(t('fieldDesc'))}</label>
              <textarea class="textarea" id="bpDesc">${esc(biz.description || '')}</textarea>
            </div>
          </div>
          <div style="margin-top:18px;display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">${esc(t('saveProfile'))}</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const updated = {
        name: document.getElementById('bpName').value.trim(),
        nameKn: document.getElementById('bpNameKn').value.trim(),
        ownerName: document.getElementById('bpOwner').value.trim(),
        category: document.getElementById('bpCategory').value,
        area: document.getElementById('bpArea').value,
        phone: document.getElementById('bpPhone').value.trim(),
        timings: document.getElementById('bpTimings').value.trim(),
        emoji: document.getElementById('bpEmoji').value.trim() || '🏪',
        address: document.getElementById('bpAddress').value.trim(),
        description: document.getElementById('bpDesc').value.trim()
      };
      const errors = Store.validateProfileInput(updated, dict());
      if (Object.keys(errors).length > 0) {
        const msg = Object.values(errors)[0];
        document.getElementById('profAlert').innerHTML = `<div class="form-alert">⚠️ ${esc(msg)}</div>`;
        return;
      }
      Object.assign(biz, updated);
      persist();
      toast(t('profileSaved'), 'success');
      renderActiveView();
    });
  }

  /* ============================================================================
     VIEW 3: STAKEHOLDER INSIGHTS, TECH STACK & LIVE TEST RUNNER
     ============================================================================ */

  function runValidationTests() {
    const now = new Date().toLocaleTimeString();

    // TC-01: UI Initialization
    const tc01Pass =
      Boolean(I18N.en && I18N.kn) &&
      typeof I18N.kn.tabStock === 'string' &&
      I18N.kn.tabStock.length > 0 &&
      document.querySelectorAll('.nav-btn').length === 3;

    // TC-02: Input Validation (Empty / Invalid submission blocked)
    const badRes = Store.validateProductInput({ name: '', sku: '', price: -5, stock: -1, reorderLevel: '' }, I18N.en);
    const tc02Pass = Boolean(badRes.name && badRes.sku && badRes.price && badRes.stock && badRes.reorderLevel);

    // TC-03: Core Logic Check (Stock summary math without crashing)
    const sampleBiz = {
      views: 100,
      inquiries: 20,
      products: [
        { price: 50, stock: 10, reorderLevel: 5, views: 20, clicks: 10 },
        { price: 20, stock: 0, reorderLevel: 5, views: 10, clicks: 5 }
      ]
    };
    const math = Store.computeInventorySummary(sampleBiz);
    const tc03Pass =
      math.totalSkus === 2 &&
      math.totalUnits === 10 &&
      math.totalValue === 500 &&
      math.outCount === 1 &&
      math.inCount === 1 &&
      math.engagementRate === 35;

    // TC-04: Local Storage Read/Write Integrity
    let tc04Pass = false;
    try {
      const k = 'localkart_tc04_probe';
      const payload = JSON.stringify({ test: 'ok', ts: Date.now() });
      localStorage.setItem(k, payload);
      const readBack = JSON.parse(localStorage.getItem(k));
      localStorage.removeItem(k);
      tc04Pass = readBack && readBack.test === 'ok';
    } catch (_) {
      tc04Pass = false;
    }

    return [
      {
        id: 'TC-01',
        feature: 'UI Initialization',
        scenario: 'Launch bilingual portal & check Kannada layout labels',
        expected: 'App renders nav & local Kannada labels cleanly',
        pass: tc01Pass,
        time: now
      },
      {
        id: 'TC-02',
        feature: 'Input Validation',
        scenario: 'Submit empty name, SKU, negative price & stock',
        expected: 'Blocks submission & flags all 5 field warnings',
        pass: tc02Pass,
        time: now
      },
      {
        id: 'TC-03',
        feature: 'Core Logic Check',
        scenario: 'Compute stock value, alerts & engagement rate math',
        expected: 'Value=₹500, Out=1, Engagement=35% without error',
        pass: tc03Pass,
        time: now
      },
      {
        id: 'TC-04',
        feature: 'Local Storage',
        scenario: 'Write, read, parse & clean test record in browser',
        expected: 'JSON record persists cleanly to local storage layer',
        pass: tc04Pass,
        time: now
      }
    ];
  }

  function renderInsights() {
    const container = document.getElementById('view-insights');
    const storageInfo = Store.getStorageInfo();
    const g = Store.computeGlobalStats(state);
    if (!ui.testResults) ui.testResults = runValidationTests();

    container.innerHTML = `
      <div style="margin-bottom:22px;">
        <span class="badge badge-primary" style="margin-bottom:8px;">VTU 1BCP308 • Community / Societal Project</span>
        <h1 style="font-size:1.65rem;font-weight:800;letter-spacing:-0.02em;">${esc(t('insightsTitle'))}</h1>
        <p style="font-size:0.94rem;color:var(--ink-secondary);max-width:780px;margin-top:4px;">${esc(t('insightsSub'))}</p>
      </div>

      <!-- Chapter 3: Field Survey Insights -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">📋 ${esc(t('surveySectionTitle'))}</h2>
            <p class="card-subtitle">${esc(t('visitMeta'))}</p>
          </div>
          <span class="badge badge-accent">Table 3.1 • Real Field Data</span>
        </div>

        <div class="grid-3" style="margin-bottom:18px;">
          <div class="survey-card">
            <div class="survey-pct accent">80%</div>
            <div class="survey-bar-track"><div class="survey-bar-fill accent" style="width:80%;"></div></div>
            <h3 style="font-size:0.96rem;font-weight:800;">Manual / Paper Stock Errors</h3>
            <p style="font-size:0.84rem;color:var(--ink-secondary);">
              <strong>Implemented Solution:</strong> Automated input validation on all forms, quick +/− stock steppers, low-stock threshold alerts, and timestamped digital stock logs.
            </p>
          </div>

          <div class="survey-card">
            <div class="survey-pct">70%</div>
            <div class="survey-bar-track"><div class="survey-bar-fill" style="width:70%;"></div></div>
            <h3 style="font-size:0.96rem;font-weight:800;">Preferred Kannada Language</h3>
            <p style="font-size:0.84rem;color:var(--ink-secondary);">
              <strong>Implemented Solution:</strong> Full live <strong>EN | ಕನ್ನಡ</strong> toggle in header, bilingual product/shop names, and <strong>A+</strong> large-font accessible tap buttons (44px+).
            </p>
          </div>

          <div class="survey-card">
            <div class="survey-pct">100%</div>
            <div class="survey-bar-track"><div class="survey-bar-fill" style="width:100%;"></div></div>
            <h3 style="font-size:0.96rem;font-weight:800;">Basic Phone &amp; Internet Limits</h3>
            <p style="font-size:0.84rem;color:var(--ink-secondary);">
              <strong>Implemented Solution:</strong> Lightweight zero-framework web app with offline-first <code>localStorage</code> persistence, Service Worker cache, and instant CSV export.
            </p>
          </div>
        </div>

        <div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:16px;">
          <h3 style="font-size:0.92rem;font-weight:800;margin-bottom:8px;">Annexure A — Structured Interview Questions Asked to Local Vendors</h3>
          <ol style="margin:0;padding-left:20px;font-size:0.86rem;color:var(--ink-secondary);display:grid;gap:5px;">
            <li>How do you currently promote your business and attract new customers?</li>
            <li>What difficulties do you face while reaching new customers?</li>
            <li>Do you use social media platforms for business promotion?</li>
            <li>Would you like to display your business details and products on a common online platform?</li>
            <li>Would basic customer engagement information be useful to your business?</li>
          </ol>
        </div>
      </div>

      <!-- Chapter 4: Stack Management & 3-Layer Architecture -->
      <div class="grid-2" style="margin-bottom:20px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🏗️ ${esc(t('archSectionTitle'))}</h2>
              <p class="card-subtitle">Clean separation of concerns with low-cost, zero-bloat web tech</p>
            </div>
            <span class="badge badge-primary">3-Layer Stack</span>
          </div>

          <div class="arch-stack">
            <div class="arch-layer">
              <div class="arch-layer-head">
                <span class="arch-layer-title">1. User Interface (Presentation) Layer</span>
                <span class="badge badge-primary">HTML5 + CSS3</span>
              </div>
              <p style="font-size:0.83rem;color:var(--ink-secondary);">Responsive Explore Portal, Owner Stock Dashboard, Bilingual EN/ಕನ್ನಡ Toggle, A+ Large Text Mode, Accessible Forms.</p>
              <div class="arch-pills">
                <span class="badge badge-neutral mono">index.html</span>
                <span class="badge badge-neutral mono">styles.css</span>
                <span class="badge badge-neutral mono">i18n.js</span>
                <span class="badge badge-neutral mono">manifest.json</span>
              </div>
            </div>

            <div class="arch-connector">↕</div>

            <div class="arch-layer logic">
              <div class="arch-layer-head">
                <span class="arch-layer-title">2. Application Logic Layer</span>
                <span class="badge badge-accent">Vanilla JS (ES6+)</span>
              </div>
              <p style="font-size:0.83rem;color:var(--ink-secondary);">Auth &amp; Session, Stock Calculation &amp; Alert Engine, Automated Input Validation, Analytics Aggregation, Search &amp; CSV Export.</p>
              <div class="arch-pills">
                <span class="badge badge-neutral mono">app.js</span>
                <span class="badge badge-neutral mono">store.js</span>
                <span class="badge badge-neutral mono">sw.js</span>
              </div>
            </div>

            <div class="arch-connector">↕</div>

            <div class="arch-layer data">
              <div class="arch-layer-head">
                <span class="arch-layer-title">3. Data Storage Layer (Offline-First)</span>
                <span class="badge badge-info">localStorage / JSON</span>
              </div>
              <p style="font-size:0.83rem;color:var(--ink-secondary);">Stores Users/Businesses, Product &amp; Stock Tables, Timestamped Stock Logs, and Customer Activity. Ready to migrate to <strong>MySQL + REST API</strong> for multi-device scaling.</p>
              <div class="arch-pills">
                <span class="badge badge-neutral mono">data.js</span>
                <span class="badge badge-neutral mono">localkart_v1_state</span>
                <span class="badge badge-info">Future: MySQL</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 ${esc(t('storageTitle'))}</h2>
              <p class="card-subtitle">Live snapshot of your browser's local database layer</p>
            </div>
            <span class="badge badge-success">● Active</span>
          </div>

          <div class="kpi-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:14px;">
            <div class="kpi-card" style="padding:12px 14px;">
              <span class="kpi-label">Storage Key</span>
              <span class="mono" style="font-size:0.85rem;font-weight:700;word-break:break-all;">${esc(storageInfo.key)}</span>
            </div>
            <div class="kpi-card" style="padding:12px 14px;">
              <span class="kpi-label">Footprint</span>
              <span style="font-size:1.25rem;font-weight:800;color:var(--primary);">${storageInfo.kb} KB</span>
            </div>
            <div class="kpi-card" style="padding:12px 14px;">
              <span class="kpi-label">Businesses / SKUs</span>
              <span style="font-size:1.15rem;font-weight:800;">${g.totalShops} / ${g.totalProducts}</span>
            </div>
            <div class="kpi-card" style="padding:12px 14px;">
              <span class="kpi-label">Stock / Activity Logs</span>
              <span style="font-size:1.15rem;font-weight:800;">${state.stockLogs.length} / ${state.activityLog.length}</span>
            </div>
          </div>

          <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px;font-size:0.83rem;color:var(--ink-secondary);margin-bottom:16px;">
            <strong>Why this stack works for Belagavi shops:</strong>
            <ul style="margin:6px 0 0;padding-left:18px;display:grid;gap:3px;">
              <li>Zero server hosting cost (fits academic &amp; small-business budget).</li>
              <li>Instant sub-second loading even on basic smartphones &amp; slow 3G.</li>
              <li>Works directly by opening <code>index.html</code> offline — no build step required.</li>
              <li>Clean JSON export allows seamless backup or migration to MySQL later.</li>
            </ul>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;">
            <button type="button" class="btn btn-outline btn-sm" id="exportJsonBtn">⬇ ${esc(t('exportBackupBtn'))}</button>
            <button type="button" class="btn btn-danger btn-sm" id="resetDemoBtn">↺ ${esc(t('resetDemoBtn'))}</button>
          </div>
        </div>
      </div>

      <!-- Chapter 6: Live Test Cases Matrix -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">✅ ${esc(t('testsSectionTitle'))}</h2>
            <p class="card-subtitle">Automated self-checks verifying live app initialization, validation, stock math, and persistence</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="runTestsBtn">▶ ${esc(t('runAllTests'))}</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Test ID</th>
                <th>Feature</th>
                <th>Input Scenario Tested</th>
                <th>Expected Behavior</th>
                <th>Verified At</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              ${ui.testResults
                .map(
                  (tc) => `
                <tr>
                  <td class="mono" style="font-weight:700;">${esc(tc.id)}</td>
                  <td style="font-weight:700;">${esc(tc.feature)}</td>
                  <td>${esc(tc.scenario)}</td>
                  <td>${esc(tc.expected)}</td>
                  <td class="mono" style="font-size:0.78rem;color:var(--ink-muted);">${esc(tc.time)}</td>
                  <td><span class="badge ${tc.pass ? 'badge-success' : 'badge-danger'}">${tc.pass ? 'PASS' : 'FAIL'}</span></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Comparison & Team Info -->
      <div class="grid-2" style="margin-bottom:20px;">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">⚖️ ${esc(t('comparisonTitle'))}</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table" style="min-width:460px;">
              <thead>
                <tr>
                  <th>Existing System</th>
                  <th>Limitation</th>
                  <th>LocalKart Advantage</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="font-weight:700;">Google Business Profile</td>
                  <td>Basic discovery info only</td>
                  <td>Product catalog + live stock status</td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Justdial</td>
                  <td>Competition &amp; ad cost limits</td>
                  <td>Simple, zero-cost local shop portal</td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Social Media</td>
                  <td>Details scattered across posts</td>
                  <td>Structured profiles, stock &amp; logs</td>
                </tr>
                <tr>
                  <td style="font-weight:700;">Paper Banners / Registers</td>
                  <td>80% error rate, unmeasurable</td>
                  <td>Digital logs + engagement analytics</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🎯 ${esc(t('boundariesTitle'))}</h2>
          </div>
          <div class="grid-2" style="gap:14px;">
            <div>
              <h3 style="font-size:0.86rem;font-weight:800;color:var(--success);margin-bottom:6px;">✓ What LocalKart Includes</h3>
              <ul style="margin:0;padding-left:18px;font-size:0.84rem;color:var(--ink-secondary);display:grid;gap:4px;">
                <li>Owner registration, login &amp; logout</li>
                <li>Business profile creation &amp; edits</li>
                <li>Product, service &amp; stock management</li>
                <li>Low-stock alerts &amp; digital movement logs</li>
                <li>Local shop discovery &amp; search</li>
                <li>Kannada / English toggle &amp; A+ mode</li>
                <li>Views &amp; engagement analytics</li>
              </ul>
            </div>
            <div>
              <h3 style="font-size:0.86rem;font-weight:800;color:var(--danger);margin-bottom:6px;">× Out of Scope (Not Included)</h3>
              <ul style="margin:0;padding-left:18px;font-size:0.84rem;color:var(--ink-secondary);display:grid;gap:4px;">
                <li>Commercial payment gateway</li>
                <li>Large-scale delivery / logistics</li>
                <li>Complex AI market predictions</li>
                <li>Guaranteed sales or growth</li>
                <li>Full accounting &amp; tax filing</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Team 25 Card -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">👥 ${esc(t('teamSectionTitle'))}</h2>
            <p class="card-subtitle">Department of Computer Science &amp; Engineering • Anuvartik Mirji Bharatesh Institute of Technology (AMBIT), Belagavi • Guide: <strong>Mr. Rahul Kulkarni</strong></p>
          </div>
          <span class="badge badge-primary">Academic Year 2026–2027</span>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:520px;">
            <thead>
              <tr>
                <th>Team Member</th>
                <th>USN</th>
                <th>Div</th>
                <th>Assigned Core Modules / Tasks</th>
                <th>Contribution</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="font-weight:700;">Shashank B</td>
                <td class="mono">2HB25CS100</td>
                <td>B</td>
                <td>Research, stakeholder interaction &amp; documentation</td>
                <td><span class="badge badge-neutral">33.33%</span></td>
              </tr>
              <tr>
                <td style="font-weight:700;">Kartik P</td>
                <td class="mono">2HB25CS033</td>
                <td>A</td>
                <td>User interface design &amp; frontend development</td>
                <td><span class="badge badge-neutral">33.33%</span></td>
              </tr>
              <tr>
                <td style="font-weight:700;">Abhilash K</td>
                <td class="mono">2HB25CS002</td>
                <td>A</td>
                <td>Requirements, application logic, data management &amp; testing</td>
                <td><span class="badge badge-neutral">33.34%</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('runTestsBtn').addEventListener('click', () => {
      ui.testResults = runValidationTests();
      const allPass = ui.testResults.every((x) => x.pass);
      toast(allPass ? 'All 4 test cases (TC-01 to TC-04) PASSED!' : 'Some test cases failed.', allPass ? 'success' : 'danger');
      renderInsights();
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      Store.exportBackupJson(state);
      toast('JSON backup exported!', 'success');
    });

    document.getElementById('resetDemoBtn').addEventListener('click', () => {
      openModal({
        title: t('resetDemoBtn'),
        bodyHtml: '<p>Restore all 5 Belagavi sample businesses, products, stock quantities, and logs back to the original demo dataset? Any local changes will be replaced.</p>',
        footerHtml: `
          <button type="button" class="btn btn-outline btn-sm" id="rstCancel">${esc(t('cancel'))}</button>
          <button type="button" class="btn btn-danger btn-sm" id="rstConfirm">${esc(t('confirm'))}</button>
        `
      });
      document.getElementById('rstCancel').addEventListener('click', closeModal);
      document.getElementById('rstConfirm').addEventListener('click', () => {
        state = Store.resetToDemo();
        ui.testResults = runValidationTests();
        closeModal();
        toast('Demo data restored cleanly!', 'success');
        renderActiveView();
      });
    });
  }

  /* -------------------- Bootstrap -------------------- */

  function bindGlobalEvents() {
    document.getElementById('brandHomeBtn').addEventListener('click', () => switchView('explore'));

    document.querySelectorAll('.nav-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.session.lang = btn.dataset.lang;
        persist();
        renderActiveView();
      });
    });

    document.getElementById('largeTextBtn').addEventListener('click', () => {
      state.session.largeText = !state.session.largeText;
      persist();
      syncChrome();
    });

    document.getElementById('headerAuthBtn').addEventListener('click', () => {
      switchView(currentBusiness() ? 'dashboard' : 'login');
    });

    window.addEventListener('online', syncChrome);
    window.addEventListener('offline', syncChrome);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // Register offline-first Service Worker when served over HTTP/HTTPS
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
  }

  bindGlobalEvents();
  renderActiveView();
})();
