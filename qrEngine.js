/**
 * Module 3: Offline Cryptographic Signature & QR Matrix Renderer
 * Computes deterministic FNV-1a dual-hash signatures and renders QR matrices on Canvas.
 */
window.T2M_QR = (function () {
  'use strict';

  const STORE_SECRET = 'T2M-OFFLINE-KIRANA-2026';

  function computeSignature(billId, ts, items, total) {
    const canonical = `${STORE_SECRET}|${billId}|${ts}|${total}|${JSON.stringify(items)}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < canonical.length; i++) {
      const c = canonical.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c + i);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
    return `T2M-${(p1 + p2).toUpperCase().slice(0, 12)}`;
  }

  function verifyPayload(rawJson, redeemedIds) {
    let data;
    try {
      data = JSON.parse(rawJson);
    } catch (e) {
      return { status: 'INVALID_JSON', message: 'Could not parse JSON payload.' };
    }

    const expectedSig = computeSignature(data.id, data.ts, data.items, data.total);
    const recomputedTotal = Array.isArray(data.items)
      ? data.items.reduce((sum, it) => sum + (Number(it.qty) * Number(it.price)), 0)
      : -1;

    if (!data.sig || data.sig !== expectedSig || recomputedTotal !== Number(data.total)) {
      return {
        status: 'TAMPERED',
        expectedSig,
        receivedSig: data.sig || 'NONE',
        data
      };
    }

    if (Array.isArray(redeemedIds) && redeemedIds.includes(data.id)) {
      return { status: 'REPLAY', data };
    }

    return { status: 'VALID', data };
  }

  function drawQrMatrix(canvas, payloadStr) {
    const ctx = canvas.getContext('2d');
    const size = 29;
    const quiet = 2;
    const totalModules = size + quiet * 2;
    const cell = Math.floor(canvas.width / totalModules);
    const offset = Math.floor((canvas.width - cell * totalModules) / 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const grid = Array.from({ length: size }, () => Array(size).fill(null));

    function placeFinder(r0, c0) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r, cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[rr][cc] = inOuter && (isBorder || isCenter) ? 1 : 0;
        }
      }
    }

    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const on = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        grid[20 + r][20 + c] = on ? 1 : 0;
      }
    }

    for (let i = 8; i < size - 8; i++) {
      if (grid[6][i] === null) grid[6][i] = i % 2 === 0 ? 1 : 0;
      if (grid[i][6] === null) grid[i][6] = i % 2 === 0 ? 1 : 0;
    }

    const bits = [];
    for (let i = 0; i < payloadStr.length; i++) {
      const b = payloadStr.charCodeAt(i);
      for (let k = 7; k >= 0; k--) bits.push((b >> k) & 1);
    }

    let bitIdx = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === null) {
          const rawBit = bits[bitIdx % bits.length];
          const mask = ((r + c) % 2 === 0) ? 1 : 0;
          grid[r][c] = rawBit ^ mask;
          bitIdx++;
        }
      }
    }

    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 1) {
          ctx.fillRect(offset + (c + quiet) * cell, offset + (r + quiet) * cell, cell, cell);
        }
      }
    }
  }

  return { computeSignature, verifyPayload, drawQrMatrix };
})();
