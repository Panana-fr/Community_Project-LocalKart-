/* ============================================================================
   LocalKart — Application Logic & Offline-First Data Storage Layer
   Chapter 4 Architecture: Layer 2 (Logic) + Layer 3 (localStorage Persistence)
   ============================================================================ */

(function () {
  const STORAGE_KEY = 'localkart_v1_state';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = clone(window.LOCALKART_INITIAL_STATE);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.businesses)) {
        throw new Error('Corrupt state structure');
      }
      // Ensure required keys exist
      parsed.stockLogs = Array.isArray(parsed.stockLogs) ? parsed.stockLogs : [];
      parsed.activityLog = Array.isArray(parsed.activityLog) ? parsed.activityLog : [];
      parsed.orders = Array.isArray(parsed.orders) ? parsed.orders : [];
      parsed.session = parsed.session || { currentBizId: null, lang: 'en', largeText: false };
      if (!parsed.session.customerName) parsed.session.customerName = 'Belagavi Customer';
      if (parsed.session.customerPhone === undefined) parsed.session.customerPhone = '';
      return parsed;
    } catch (err) {
      console.warn('LocalKart: resetting invalid localStorage state', err);
      const seed = clone(window.LOCALKART_INITIAL_STATE);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      } catch (_) {}
      return seed;
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    } catch (err) {
      console.error('LocalKart: failed to save state', err);
      return { ok: false, error: err.message };
    }
  }

  function getStockStatus(product) {
    const qty = Number(product.stock) || 0;
    const reorder = Number(product.reorderLevel) || 0;
    if (qty <= 0) return 'out';
    if (qty <= reorder) return 'low';
    return 'in';
  }

  function computeInventorySummary(business) {
    const products = business ? business.products || [] : [];
    let totalSkus = products.length;
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;
    let inCount = 0;
    let totalProductViews = 0;
    let totalProductClicks = 0;

    for (const p of products) {
      const qty = Math.max(0, Number(p.stock) || 0);
      const price = Math.max(0, Number(p.price) || 0);
      totalUnits += qty;
      totalValue += qty * price;
      totalProductViews += Number(p.views) || 0;
      totalProductClicks += Number(p.clicks) || 0;

      const st = getStockStatus(p);
      if (st === 'out') outCount++;
      else if (st === 'low') lowCount++;
      else inCount++;
    }

    const views = business ? Number(business.views) || 0 : 0;
    const inquiries = business ? Number(business.inquiries) || 0 : 0;
    const engagementRate =
      views > 0 ? Math.min(100, Math.round(((inquiries + totalProductClicks) / views) * 100)) : 0;

    return {
      totalSkus,
      totalUnits,
      totalValue,
      lowCount,
      outCount,
      inCount,
      alertCount: lowCount + outCount,
      totalProductViews,
      totalProductClicks,
      views,
      inquiries,
      engagementRate
    };
  }

  function computeGlobalStats(state) {
    let totalShops = state.businesses.length;
    let totalProducts = 0;
    let totalUnits = 0;
    let totalViews = 0;
    let totalInquiries = 0;

    for (const b of state.businesses) {
      totalProducts += (b.products || []).length;
      totalViews += Number(b.views) || 0;
      totalInquiries += Number(b.inquiries) || 0;
      for (const p of b.products || []) {
        totalUnits += Math.max(0, Number(p.stock) || 0);
      }
    }
    return { totalShops, totalProducts, totalUnits, totalViews, totalInquiries };
  }

  function validateProductInput(data, dict) {
    const errors = {};
    if (!data.name || !String(data.name).trim()) {
      errors.name = dict.errRequired;
    }
    if (!data.sku || !String(data.sku).trim()) {
      errors.sku = dict.errRequired;
    }
    const price = Number(data.price);
    if (Number.isNaN(price) || price <= 0) {
      errors.price = dict.errPositivePrice;
    }
    const stock = Number(data.stock);
    if (data.stock === '' || Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      errors.stock = dict.errNonNegQty;
    }
    const reorder = Number(data.reorderLevel);
    if (data.reorderLevel === '' || Number.isNaN(reorder) || reorder < 0 || !Number.isInteger(reorder)) {
      errors.reorderLevel = dict.errNonNegQty;
    }
    return errors;
  }

  function validateProfileInput(data, dict) {
    const errors = {};
    if (!data.name || !String(data.name).trim()) errors.name = dict.errRequired;
    if (!data.ownerName || !String(data.ownerName).trim()) errors.ownerName = dict.errRequired;
    if (!data.address || !String(data.address).trim()) errors.address = dict.errRequired;
    const digits = String(data.phone || '').replace(/\D/g, '');
    if (digits.length < 10) errors.phone = dict.errInvalidPhone;
    return errors;
  }

  function logStockMovement(state, { bizId, productId, productName, sku, action, before, after, note }) {
    const entry = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      bizId,
      productId,
      productName,
      sku,
      action,
      delta: after - before,
      before,
      after,
      note: note || '',
      timestamp: new Date().toISOString()
    };
    state.stockLogs.unshift(entry);
    // Keep log compact for basic smartphone storage
    if (state.stockLogs.length > 250) {
      state.stockLogs = state.stockLogs.slice(0, 250);
    }
    return entry;
  }

  function logActivity(state, { bizId, type, message }) {
    state.activityLog.unshift({
      id: 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      bizId,
      type,
      message,
      timestamp: new Date().toISOString()
    });
    if (state.activityLog.length > 150) {
      state.activityLog = state.activityLog.slice(0, 150);
    }
  }

  function getStorageInfo() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || '';
      const bytes = new Blob([raw]).size;
      return {
        key: STORAGE_KEY,
        bytes,
        kb: (bytes / 1024).toFixed(2),
        supported: true
      };
    } catch (_) {
      return { key: STORAGE_KEY, bytes: 0, kb: '0.00', supported: false };
    }
  }

  function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function exportStockCsv(business) {
    const headers = ['SKU', 'Name (EN)', 'Name (KN)', 'Category', 'Unit', 'Price (INR)', 'Stock Qty', 'Reorder Level', 'Status', 'Stock Value (INR)', 'Views', 'Clicks'];
    const rows = (business.products || []).map((p) => {
      const st = getStockStatus(p);
      const stLabel = st === 'out' ? 'Out of Stock' : st === 'low' ? 'Low Stock' : 'In Stock';
      return [
        p.sku,
        p.name,
        p.nameKn || '',
        p.category || '',
        p.unit || 'pcs',
        p.price,
        p.stock,
        p.reorderLevel,
        stLabel,
        (Number(p.price) || 0) * (Number(p.stock) || 0),
        p.views || 0,
        p.clicks || 0
      ].map(escapeCsvCell).join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const slug = (business.username || 'shop').replace(/[^a-z0-9_-]/gi, '_');
    downloadFile(csv, `localkart-stock-${slug}.csv`, 'text/csv;charset=utf-8;');
  }

  function exportLogsCsv(business, logs) {
    const headers = ['Timestamp', 'SKU', 'Product', 'Action', 'Before', 'Change', 'After', 'Note'];
    const rows = logs.map((l) =>
      [
        l.timestamp,
        l.sku,
        l.productName,
        l.action,
        l.before,
        l.delta > 0 ? `+${l.delta}` : l.delta,
        l.after,
        l.note || ''
      ].map(escapeCsvCell).join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const slug = (business.username || 'shop').replace(/[^a-z0-9_-]/gi, '_');
    downloadFile(csv, `localkart-stock-logs-${slug}.csv`, 'text/csv;charset=utf-8;');
  }

  function nextBillNumber(state) {
    const seq = 1001 + (Array.isArray(state.orders) ? state.orders.length : 0);
    const yr = new Date().getFullYear();
    return `LK-${yr}-${seq}`;
  }

  /**
   * Executes a connected customer purchase:
   * - Validates stock availability before mutating
   * - Atomically decreases vendor product.stock
   * - Records a SALE entry in state.stockLogs
   * - Records a PURCHASE entry in state.activityLog
   * - Updates business views/inquiries & product clicks
   * - Creates a printable Bill Receipt in state.orders
   */
  function purchaseItems(state, { customerName, customerPhone, cartItems, note }) {
    const cleanName = String(customerName || '').trim();
    if (!cleanName) {
      return { ok: false, error: 'Please enter customer name for the bill receipt.' };
    }
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return { ok: false, error: 'Your bill cart is empty.' };
    }

    // Group items by vendor so each vendor receives its own exact bill receipt
    const byBiz = {};
    for (const item of cartItems) {
      const biz = state.businesses.find((b) => b.id === item.bizId);
      if (!biz) return { ok: false, error: 'Selected vendor shop no longer exists.' };
      const prod = (biz.products || []).find((p) => p.id === item.productId);
      if (!prod) return { ok: false, error: `Item "${item.name || item.productId}" is no longer available.` };
      const qty = Math.floor(Number(item.qty) || 0);
      if (qty < 1) return { ok: false, error: `Invalid quantity for "${prod.name}".` };
      if (qty > (Number(prod.stock) || 0)) {
        return {
          ok: false,
          error: `Only ${prod.stock} unit(s) left for "${prod.name}" at ${biz.name}. Please reduce quantity.`
        };
      }
      if (!byBiz[biz.id]) byBiz[biz.id] = { biz, lines: [] };
      byBiz[biz.id].lines.push({ prod, qty });
    }

    state.orders = Array.isArray(state.orders) ? state.orders : [];
    const createdOrders = [];
    const nowIso = new Date().toISOString();

    for (const group of Object.values(byBiz)) {
      const { biz, lines } = group;
      const billNo = nextBillNumber(state);
      const orderItems = [];
      let subtotal = 0;
      let totalQty = 0;

      for (const { prod, qty } of lines) {
        const before = Number(prod.stock) || 0;
        const after = Math.max(0, before - qty);
        prod.stock = after;
        prod.clicks = (Number(prod.clicks) || 0) + qty;
        prod.views = (Number(prod.views) || 0) + 1;

        const price = Number(prod.price) || 0;
        const lineTotal = price * qty;
        subtotal += lineTotal;
        totalQty += qty;

        orderItems.push({
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          nameKn: prod.nameKn || '',
          unit: prod.unit || 'pcs',
          price,
          qty,
          lineTotal
        });

        logStockMovement(state, {
          bizId: biz.id,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          action: 'SALE',
          before,
          after,
          note: `Customer Bill ${billNo} — ${cleanName}${note ? ' (' + note + ')' : ''}`
        });
      }

      biz.inquiries = (Number(biz.inquiries) || 0) + 1;
      biz.views = (Number(biz.views) || 0) + 1;
      if (Array.isArray(biz.weeklyViews) && biz.weeklyViews.length === 7) {
        biz.weeklyViews[6] = (Number(biz.weeklyViews[6]) || 0) + 1;
      }

      const summaryText = orderItems.map((i) => `${i.name} × ${i.qty}`).join(', ');
      logActivity(state, {
        bizId: biz.id,
        type: 'PURCHASE',
        message: `${cleanName} bought ${summaryText} (Bill ${billNo}, ₹${subtotal})`
      });

      const order = {
        id: 'ord-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        billNo,
        bizId: biz.id,
        bizName: biz.name,
        bizNameKn: biz.nameKn || '',
        bizArea: biz.area || '',
        bizPhone: biz.phone || '',
        bizAddress: biz.address || '',
        customerName: cleanName,
        customerPhone: String(customerPhone || '').trim(),
        items: orderItems,
        totalQty,
        subtotal,
        paymentMode: 'Pay at Shop / Cash',
        status: 'COMPLETED',
        timestamp: nowIso
      };

      state.orders.unshift(order);
      createdOrders.push(order);
    }

    if (state.orders.length > 250) {
      state.orders = state.orders.slice(0, 250);
    }

    return { ok: true, orders: createdOrders };
  }

  function computeSalesSummary(state, bizId) {
    const orders = (state.orders || []).filter((o) => !bizId || o.bizId === bizId);
    let totalOrders = orders.length;
    let totalUnitsSold = 0;
    let totalRevenue = 0;
    const itemSoldMap = {};

    for (const o of orders) {
      totalRevenue += Number(o.subtotal) || 0;
      totalUnitsSold += Number(o.totalQty) || 0;
      for (const it of o.items || []) {
        const key = it.productId || it.sku || it.name;
        if (!itemSoldMap[key]) {
          itemSoldMap[key] = { name: it.name, sku: it.sku, qty: 0, revenue: 0 };
        }
        itemSoldMap[key].qty += Number(it.qty) || 0;
        itemSoldMap[key].revenue += Number(it.lineTotal) || 0;
      }
    }

    return {
      orders,
      totalOrders,
      totalUnitsSold,
      totalRevenue,
      topSoldItems: Object.values(itemSoldMap).sort((a, b) => b.qty - a.qty)
    };
  }

  function exportBackupJson(state) {
    const json = JSON.stringify(state, null, 2);
    downloadFile(json, 'localkart-backup.json', 'application/json;charset=utf-8;');
  }

  function resetToDemo() {
    const seed = clone(window.LOCALKART_INITIAL_STATE);
    saveState(seed);
    return seed;
  }

  window.LocalKartStore = {
    STORAGE_KEY,
    loadState,
    saveState,
    getStockStatus,
    computeInventorySummary,
    computeGlobalStats,
    validateProductInput,
    validateProfileInput,
    logStockMovement,
    logActivity,
    purchaseItems,
    computeSalesSummary,
    getStorageInfo,
    exportStockCsv,
    exportLogsCsv,
    exportBackupJson,
    resetToDemo
  };
})();
