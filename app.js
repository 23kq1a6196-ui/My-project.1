/**
 * Module 4: Main Application Controller
 * Coordinates Customer Shop, Barcode Scanner, Shopkeeper Verification, and Inventory views.
 */
(function () {
  'use strict';

  const DB = window.T2M_DB;
  const VOICE = window.T2M_VOICE;
  const QR = window.T2M_QR;

  let state = {
    inventory: [],
    cart: {},
    orders: [],
    redeemedIds: [],
    lastQrPayload: '',
    selectedCategory: 'All',
    airplaneMode: false,
    pendingVerification: null
  };

  let cameraStream = null;

  // Register Service Worker for true offline PWA support when served via Live Server / HTTP
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  function showToast(msg) {
    const wrap = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 250);
    }, 2800);
  }

  function updateCartQty(prodId, delta) {
    const prod = state.inventory.find((p) => p.id === prodId);
    if (!prod) return;
    const next = (state.cart[prodId] || 0) + delta;
    if (next <= 0) {
      delete state.cart[prodId];
    } else if (next > prod.stock) {
      showToast(`Only ${prod.stock} in stock for ${prod.name}`);
      state.cart[prodId] = prod.stock;
    } else {
      state.cart[prodId] = next;
    }
    DB.save(state);
    renderAll();
  }

  function executeVoiceCommand(rawText) {
    const commands = VOICE.parseCommand(rawText);
    if (!commands.length) {
      showToast('Could not detect an item name. Try "Add 2 Rice".');
      return;
    }

    let count = 0;
    commands.forEach(({ action, qty, itemQuery }) => {
      let prod = state.inventory.find((p) => p.name.toLowerCase().includes(itemQuery.toLowerCase()));
      if (!prod) {
        const words = itemQuery.toLowerCase().split(' ').filter((w) => w.length > 2);
        prod = state.inventory.find((p) => words.some((w) => p.name.toLowerCase().includes(w)));
      }

      if (action === 'remove') {
        if (prod && state.cart[prod.id]) {
          updateCartQty(prod.id, -qty);
          count++;
        }
      } else if (prod) {
        updateCartQty(prod.id, qty);
        count++;
      } else {
        const cat = DB.autoCategorize(itemQuery);
        const titleName = itemQuery.replace(/\b\w/g, (ch) => ch.toUpperCase());
        const newId = 'P' + (101 + state.inventory.length);
        state.inventory.unshift({
          id: newId,
          barcode: '8901' + String(100 + state.inventory.length),
          name: titleName,
          category: cat,
          price: 75,
          stock: 15
        });
        state.cart[newId] = qty;
        showToast(`Auto-categorized "${titleName}" under ${cat}`);
        count++;
      }
    });

    if (count > 0) {
      DB.save(state);
      renderAll();
      document.getElementById('voiceCommandInput').value = '';
      showToast(`Processed ${count} voice item${count > 1 ? 's' : ''}`);
    }
  }

  function renderOfflineStatus() {
    const pill = document.getElementById('offlinePill');
    const text = document.getElementById('offlineText');
    const btn = document.getElementById('toggleAirplaneBtn');
    const isOffline = state.airplaneMode || !navigator.onLine;
    if (isOffline) {
      pill.classList.add('airplane');
      text.textContent = 'Offline Mode • Zero Network Used';
      btn.textContent = state.airplaneMode ? 'Exit Simulated Offline' : 'Offline Active';
    } else {
      pill.classList.remove('airplane');
      text.textContent = '100% Local DB Active';
      btn.textContent = 'Simulate Offline Mode';
    }
  }

  function renderCategoryFilters() {
    const cats = ['All', ...Array.from(new Set(state.inventory.map((p) => p.category)))];
    const wrap = document.getElementById('categoryFilters');
    wrap.innerHTML = '';
    cats.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.selectedCategory === cat ? ' active' : '');
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        state.selectedCategory = cat;
        renderCategoryFilters();
        renderProducts();
      });
      wrap.appendChild(btn);
    });
  }

  function renderProducts() {
    const q = (document.getElementById('catalogSearch').value || '').trim().toLowerCase();
    const grid = document.getElementById('productGrid');
    const list = state.inventory.filter((p) => {
      const matchCat = state.selectedCategory === 'All' || p.category === state.selectedCategory;
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.barcode.includes(q) || p.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No matching products found in offline catalog.</div>';
      return;
    }

    grid.innerHTML = '';
    list.forEach((p) => {
      const qty = state.cart[p.id] || 0;
      const card = document.createElement('div');
      card.className = 'product-card';

      const top = document.createElement('div');
      top.innerHTML = `<span class="cat-tag">${p.category}</span><div class="prod-name" style="margin-top:6px;">${p.name}</div><div class="prod-meta"><span>#${p.barcode}</span><span>Stock: ${p.stock}</span></div>`;

      const foot = document.createElement('div');
      foot.className = 'prod-foot';
      const price = document.createElement('span');
      price.className = 'prod-price';
      price.textContent = `₹${p.price}`;

      if (p.stock <= 0) {
        const out = document.createElement('span');
        out.className = 'stock-pill stock-out';
        out.textContent = 'Out of Stock';
        foot.append(price, out);
      } else if (qty === 0) {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn-sm btn-primary';
        addBtn.textContent = '+ Add';
        addBtn.addEventListener('click', () => updateCartQty(p.id, 1));
        foot.append(price, addBtn);
      } else {
        const ctrl = document.createElement('div');
        ctrl.className = 'qty-control';
        const minus = document.createElement('button');
        minus.type = 'button';
        minus.className = 'qty-btn';
        minus.textContent = '−';
        minus.addEventListener('click', () => updateCartQty(p.id, -1));
        const val = document.createElement('span');
        val.className = 'qty-val';
        val.textContent = String(qty);
        const plus = document.createElement('button');
        plus.type = 'button';
        plus.className = 'qty-btn';
        plus.textContent = '+';
        plus.addEventListener('click', () => updateCartQty(p.id, 1));
        ctrl.append(minus, val, plus);
        foot.append(price, ctrl);
      }

      card.append(top, foot);
      grid.appendChild(card);
    });
  }

  function renderCart() {
    const listEl = document.getElementById('cartList');
    const entries = Object.entries(state.cart)
      .map(([id, qty]) => ({ prod: state.inventory.find((p) => p.id === id), qty }))
      .filter((e) => e.prod && e.qty > 0);

    let totalUnits = 0;
    let subtotal = 0;
    entries.forEach((e) => {
      totalUnits += e.qty;
      subtotal += e.prod.price * e.qty;
    });

    document.getElementById('navCartCount').textContent = String(totalUnits);
    document.getElementById('sumItems').textContent = String(totalUnits);
    document.getElementById('sumSubtotal').textContent = `₹${subtotal}`;
    document.getElementById('sumTotal').textContent = `₹${subtotal}`;

    if (!entries.length) {
      listEl.innerHTML = '<div class="empty-state">Cart is empty. Use voice, barcode, or catalog to add groceries.</div>';
      return;
    }

    listEl.innerHTML = '';
    entries.forEach(({ prod, qty }) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      const info = document.createElement('div');
      info.innerHTML = `<div style="font-weight:600;font-size:0.84rem;">${prod.name}</div><div style="font-size:0.74rem;color:var(--text-muted);">₹${prod.price} × ${qty} = ₹${prod.price * qty}</div>`;

      const ctrl = document.createElement('div');
      ctrl.className = 'qty-control';
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'qty-btn';
      minus.textContent = '−';
      minus.addEventListener('click', () => updateCartQty(prod.id, -1));
      const val = document.createElement('span');
      val.className = 'qty-val';
      val.textContent = String(qty);
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'qty-btn';
      plus.textContent = '+';
      plus.addEventListener('click', () => updateCartQty(prod.id, 1));
      ctrl.append(minus, val, plus);

      row.append(info, ctrl);
      listEl.appendChild(row);
    });
  }

  function renderShopkeeper() {
    const revenue = state.orders.reduce((acc, o) => acc + o.total, 0);
    const units = state.orders.reduce((acc, o) => acc + o.items.reduce((s, it) => s + it.qty, 0), 0);
    const lowStock = state.inventory.filter((p) => p.stock <= 5).length;

    document.getElementById('navOrderCount').textContent = String(state.orders.length);
    document.getElementById('kpiRevenue').textContent = `₹${revenue}`;
    document.getElementById('kpiBills').textContent = String(state.orders.length);
    document.getElementById('kpiUnits').textContent = String(units);
    document.getElementById('kpiLowStock').textContent = String(lowStock);

    const wrap = document.getElementById('ordersLedgerWrap');
    if (!state.orders.length) {
      wrap.innerHTML = '<div class="empty-state">No verified orders yet. Generate a QR in Customer Shop and verify it here.</div>';
      return;
    }

    const tbl = document.createElement('table');
    tbl.innerHTML = '<thead><tr><th>Bill ID</th><th>Time</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>';
    const tbody = document.createElement('tbody');
    state.orders.forEach((o) => {
      const tr = document.createElement('tr');
      const count = o.items.reduce((s, i) => s + i.qty, 0);
      tr.innerHTML = `
        <td style="font-family:monospace;font-weight:700;">${o.id}</td>
        <td>${new Date(o.verifiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
        <td>${count} pcs</td>
        <td style="font-weight:700;">₹${o.total}</td>
        <td><span class="stock-pill stock-ok">Verified</span></td>
      `;
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.innerHTML = '';
    wrap.appendChild(tbl);
  }

  function renderInventoryTable() {
    const q = (document.getElementById('invSearch').value || '').trim().toLowerCase();
    const wrap = document.getElementById('inventoryTableWrap');
    const list = state.inventory.filter((p) =>
      !q || p.name.toLowerCase().includes(q) || p.barcode.includes(q) || p.category.toLowerCase().includes(q)
    );

    if (!list.length) {
      wrap.innerHTML = '<div class="empty-state">No matching inventory records.</div>';
      return;
    }

    const tbl = document.createElement('table');
    tbl.innerHTML = '<thead><tr><th>Barcode</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>';
    const tbody = document.createElement('tbody');

    list.forEach((p) => {
      const tr = document.createElement('tr');
      const stockClass = p.stock === 0 ? 'stock-out' : (p.stock <= 5 ? 'stock-low' : 'stock-ok');
      const stockLabel = p.stock === 0 ? 'Out' : `${p.stock} left`;
      tr.innerHTML = `
        <td style="font-family:monospace;">${p.barcode}</td>
        <td style="font-weight:600;">${p.name}</td>
        <td>${p.category}</td>
        <td style="font-weight:700;">₹${p.price}</td>
        <td><span class="stock-pill ${stockClass}">${stockLabel}</span></td>
        <td></td>
      `;
      const restockBtn = document.createElement('button');
      restockBtn.type = 'button';
      restockBtn.className = 'btn btn-sm';
      restockBtn.textContent = '+5 Stock';
      restockBtn.addEventListener('click', () => {
        p.stock += 5;
        DB.save(state);
        renderAll();
        showToast(`Restocked ${p.name} (+5)`);
      });
      tr.lastElementChild.appendChild(restockBtn);
      tbody.appendChild(tr);
    });

    tbl.appendChild(tbody);
    wrap.innerHTML = '';
    wrap.appendChild(tbl);
  }

  function renderAll() {
    renderOfflineStatus();
    renderCategoryFilters();
    renderProducts();
    renderCart();
    renderShopkeeper();
    renderInventoryTable();
  }

  function generateCheckoutQr() {
    const entries = Object.entries(state.cart)
      .map(([id, qty]) => ({ prod: state.inventory.find((p) => p.id === id), qty }))
      .filter((e) => e.prod && e.qty > 0);

    if (!entries.length) {
      showToast('Add at least one item to generate a checkout QR.');
      return;
    }

    const billId = 'BILL-' + Math.floor(100000 + Math.random() * 900000);
    const ts = Date.now();
    const items = entries.map((e) => ({ id: e.prod.id, name: e.prod.name, qty: e.qty, price: e.prod.price }));
    const total = items.reduce((s, i) => s + i.qty * i.price, 0);
    const sig = QR.computeSignature(billId, ts, items, total);

    const payloadStr = JSON.stringify({ id: billId, ts, total, items, sig });
    state.lastQrPayload = payloadStr;
    DB.save(state);

    document.getElementById('qrOutputBox').classList.remove('hidden');
    QR.drawQrMatrix(document.getElementById('qrCanvas'), payloadStr);
    document.getElementById('qrBillMeta').textContent = `${billId} • ${items.length} line item(s) • ₹${total}`;
    document.getElementById('qrHashBadge').textContent = `SIG: ${sig}`;
    showToast(`Offline QR generated for ${billId}`);
  }

  function verifyQrPayload() {
    const raw = (document.getElementById('verifyPayloadInput').value || '').trim();
    const area = document.getElementById('verifyResultArea');
    if (!raw) {
      showToast('Paste or load a QR payload first.');
      return;
    }

    const res = QR.verifyPayload(raw, state.redeemedIds);
    if (res.status === 'INVALID_JSON') {
      area.innerHTML = '<div class="verify-banner invalid">Invalid QR Format — Could not parse JSON payload.</div>';
      return;
    }
    if (res.status === 'TAMPERED') {
      area.innerHTML = `
        <div class="verify-banner invalid">TAMPERED OR INVALID SIGNATURE — Checkout Rejected!</div>
        <p style="font-size:0.82rem;color:var(--text-muted);">
          Expected offline signature <strong>${res.expectedSig}</strong>, but QR carried <strong>${res.receivedSig}</strong>.
        </p>
      `;
      return;
    }
    if (res.status === 'REPLAY') {
      area.innerHTML = `
        <div class="verify-banner replay">ALREADY REDEEMED — Duplicate QR Replay Blocked!</div>
        <p style="font-size:0.82rem;color:var(--text-muted);">
          Bill <strong>${res.data.id}</strong> was already verified and deducted from inventory.
        </p>
      `;
      return;
    }

    const data = res.data;
    state.pendingVerification = data;
    const rowsHtml = data.items.map((it) => `
      <tr>
        <td>${it.name}</td><td>${it.qty}</td><td>₹${it.price}</td><td style="font-weight:700;">₹${it.qty * it.price}</td>
      </tr>
    `).join('');

    area.innerHTML = `
      <div class="verify-banner valid">VALID OFFLINE SIGNATURE — Ready for Checkout (${data.id})</div>
      <div class="table-wrap" style="margin-bottom:12px;">
        <table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:800;">
        <span>Verified Total</span><span>₹${data.total}</span>
      </div>
      <button id="confirmDeductBtn" class="btn btn-primary btn-block" type="button">Approve Bill &amp; Deduct Local Stock</button>
    `;

    document.getElementById('confirmDeductBtn').addEventListener('click', () => {
      const bill = state.pendingVerification;
      if (!bill) return;
      bill.items.forEach((it) => {
        const invItem = state.inventory.find((p) => p.id === it.id);
        if (invItem) invItem.stock = Math.max(0, invItem.stock - it.qty);
      });
      state.redeemedIds.push(bill.id);
      state.orders.unshift({ ...bill, verifiedAt: Date.now() });
      state.cart = {};
      state.pendingVerification = null;
      DB.save(state);
      renderAll();
      document.getElementById('qrOutputBox').classList.add('hidden');
      area.innerHTML = `<div class="verify-banner valid">Order ${bill.id} Approved &amp; Stock Updated Offline!</div>`;
      showToast(`Verified ${bill.id} — Inventory updated!`);
    });
  }

  function switchTab(tabName) {
    document.querySelectorAll('.nav-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === 'tab-' + tabName));
  }

  function openScannerModal() {
    document.getElementById('scannerModal').classList.add('open');
    const samples = document.getElementById('sampleBarcodes');
    samples.innerHTML = '';
    state.inventory.slice(0, 6).forEach((p) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = `${p.barcode} • ${p.name.split(' (')[0]}`;
      chip.addEventListener('click', () => {
        updateCartQty(p.id, 1);
        closeScannerModal();
        showToast(`Scanned barcode ${p.barcode}: +1 ${p.name}`);
      });
      samples.appendChild(chip);
    });

    const video = document.getElementById('cameraVideo');
    const msg = document.getElementById('cameraFallbackMsg');
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => {
          cameraStream = stream;
          video.srcObject = stream;
          video.style.display = 'block';
          msg.textContent = 'Camera active — tap a sample barcode below to simulate scan.';
        })
        .catch(() => {
          video.style.display = 'none';
          msg.textContent = 'Camera unavailable. Tap any sample barcode below to test offline scanning.';
        });
    }
  }

  function closeScannerModal() {
    document.getElementById('scannerModal').classList.remove('open');
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
  }

  function initEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

    document.getElementById('toggleAirplaneBtn').addEventListener('click', () => {
      state.airplaneMode = !state.airplaneMode;
      renderOfflineStatus();
      showToast(state.airplaneMode ? 'Simulated Offline Mode ON — All features stay active!' : 'Returned to standard local mode.');
    });
    window.addEventListener('online', renderOfflineStatus);
    window.addEventListener('offline', renderOfflineStatus);

    const micBtn = document.getElementById('micBtn');
    const voiceStatus = document.getElementById('voiceStatus');
    micBtn.addEventListener('click', () => {
      VOICE.startListening({
        onStart: () => {
          micBtn.classList.add('listening');
          voiceStatus.textContent = 'Listening... speak e.g. "Add 2 Basmati Rice"';
        },
        onResult: (transcript) => {
          document.getElementById('voiceCommandInput').value = transcript;
          voiceStatus.textContent = `Heard: "${transcript}"`;
          executeVoiceCommand(transcript);
        },
        onUnsupported: () => showToast('Browser Speech API not available — use quick chips or text input.'),
        onError: () => {
          micBtn.classList.remove('listening');
          voiceStatus.textContent = 'Mic unavailable offline — use quick demo chips or text input.';
        },
        onEnd: () => micBtn.classList.remove('listening')
      });
    });

    document.getElementById('runVoiceCmdBtn').addEventListener('click', () => executeVoiceCommand(document.getElementById('voiceCommandInput').value));
    document.getElementById('voiceCommandInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') executeVoiceCommand(e.target.value); });
    document.querySelectorAll('.voice-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('voiceCommandInput').value = btn.dataset.cmd;
        executeVoiceCommand(btn.dataset.cmd);
      });
    });

    document.getElementById('catalogSearch').addEventListener('input', renderProducts);
    document.getElementById('barcodeAddBtn').addEventListener('click', () => {
      const val = (document.getElementById('catalogSearch').value || '').trim();
      const found = state.inventory.find((p) => p.barcode === val);
      if (found) {
        updateCartQty(found.id, 1);
        showToast(`Barcode ${val} matched: +1 ${found.name}`);
        document.getElementById('catalogSearch').value = '';
        renderProducts();
      } else {
        showToast('No exact barcode match. Try 8901001 to 8901014.');
      }
    });

    document.getElementById('openScannerBtn').addEventListener('click', openScannerModal);
    document.getElementById('closeScannerBtn').addEventListener('click', closeScannerModal);
    document.getElementById('scannerModal').addEventListener('click', (e) => { if (e.target.id === 'scannerModal') closeScannerModal(); });

    document.getElementById('clearCartBtn').addEventListener('click', () => {
      state.cart = {};
      document.getElementById('qrOutputBox').classList.add('hidden');
      DB.save(state);
      renderAll();
      showToast('Cart cleared');
    });
    document.getElementById('generateQrBtn').addEventListener('click', generateCheckoutQr);

    document.getElementById('copyQrPayloadBtn').addEventListener('click', () => {
      if (!state.lastQrPayload) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.lastQrPayload).then(() => showToast('QR Payload copied!'));
      }
    });

    document.getElementById('sendToShopkeeperBtn').addEventListener('click', () => {
      document.getElementById('verifyPayloadInput').value = state.lastQrPayload;
      switchTab('verify');
      verifyQrPayload();
    });

    document.getElementById('loadLatestQrBtn').addEventListener('click', () => {
      if (!state.lastQrPayload) {
        showToast('Generate a Checkout QR in Customer Shop first.');
        return;
      }
      document.getElementById('verifyPayloadInput').value = state.lastQrPayload;
      verifyQrPayload();
    });

    document.getElementById('loadTamperedQrBtn').addEventListener('click', () => {
      const base = state.lastQrPayload
        ? JSON.parse(state.lastQrPayload)
        : { id: 'BILL-999111', ts: Date.now(), total: 115, items: [{ id: 'P101', name: 'Basmati Rice (1 kg)', qty: 1, price: 115 }], sig: 'T2M-VALID1234567' };
      base.total = 1;
      document.getElementById('verifyPayloadInput').value = JSON.stringify(base);
      verifyQrPayload();
    });

    document.getElementById('verifyQrBtn').addEventListener('click', verifyQrPayload);

    document.getElementById('newProdName').addEventListener('input', (e) => {
      document.getElementById('newProdCat').value = DB.autoCategorize(e.target.value);
    });

    document.getElementById('addProductForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newProdName').value.trim();
      const category = document.getElementById('newProdCat').value;
      const price = parseInt(document.getElementById('newProdPrice').value, 10);
      const stock = parseInt(document.getElementById('newProdStock').value, 10);
      const barcode = document.getElementById('newProdBarcode').value.trim() || ('8901' + String(100 + state.inventory.length + 1));
      if (!name || isNaN(price) || price <= 0) return;

      state.inventory.unshift({
        id: 'P' + (101 + state.inventory.length + Math.floor(Math.random() * 90)),
        barcode, name, category, price, stock: Math.max(1, stock || 10)
      });
      DB.save(state);
      renderAll();
      e.target.reset();
      showToast(`Added "${name}" to offline inventory`);
    });

    document.getElementById('invSearch').addEventListener('input', renderInventoryTable);

    document.getElementById('exportDbBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ inventory: state.inventory, orders: state.orders, redeemedIds: state.redeemedIds }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'talk-to-market-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported offline database JSON');
    });

    document.getElementById('importDbInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (Array.isArray(parsed.inventory)) {
            state.inventory = parsed.inventory;
            state.orders = parsed.orders || [];
            state.redeemedIds = parsed.redeemedIds || [];
            DB.save(state);
            renderAll();
            showToast('Imported offline backup successfully!');
          } else {
            showToast('Invalid backup JSON file.');
          }
        } catch (err) {
          showToast('Could not read JSON file.');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('resetDbBtn').addEventListener('click', () => {
      DB.clear();
      Object.assign(state, DB.load());
      document.getElementById('qrOutputBox').classList.add('hidden');
      document.getElementById('verifyResultArea').innerHTML = '';
      renderAll();
      showToast('Demo data reset to defaults');
    });
  }

  Object.assign(state, DB.load());
  initEvents();
  renderAll();
})();
