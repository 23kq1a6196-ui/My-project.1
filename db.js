/**
 * Module 1: Offline Local Database & Auto-Categorization Engine
 * Persists inventory, cart, verified orders, and redeemed QR IDs locally.
 */
window.T2M_DB = (function () {
  'use strict';

  const STORAGE_KEY = 'talk_to_market_offline_v1';

  const DEFAULT_INVENTORY = [
    { id: 'P101', barcode: '8901001', name: 'Basmati Rice (1 kg)', category: 'Grains & Pulses', price: 115, stock: 24 },
    { id: 'P102', barcode: '8901002', name: 'Toor Dal (1 kg)', category: 'Grains & Pulses', price: 155, stock: 18 },
    { id: 'P103', barcode: '8901003', name: 'Whole Wheat Atta (5 kg)', category: 'Grains & Pulses', price: 245, stock: 12 },
    { id: 'P104', barcode: '8901004', name: 'Fresh Toned Milk (500 ml)', category: 'Dairy & Eggs', price: 30, stock: 30 },
    { id: 'P105', barcode: '8901005', name: 'Farm Fresh Eggs (6 pcs)', category: 'Dairy & Eggs', price: 48, stock: 14 },
    { id: 'P106', barcode: '8901006', name: 'Curd Pouch (400 g)', category: 'Dairy & Eggs', price: 36, stock: 15 },
    { id: 'P107', barcode: '8901007', name: 'Sunflower Oil (1 L)', category: 'Oil & Spices', price: 142, stock: 16 },
    { id: 'P108', barcode: '8901008', name: 'Turmeric Powder (200 g)', category: 'Oil & Spices', price: 58, stock: 20 },
    { id: 'P109', barcode: '8901009', name: 'Maggi Masala Noodles', category: 'Snacks & Beverages', price: 14, stock: 40 },
    { id: 'P110', barcode: '8901010', name: 'Assam Tea Pack (250 g)', category: 'Snacks & Beverages', price: 110, stock: 10 },
    { id: 'P111', barcode: '8901011', name: 'Fresh Tomatoes (1 kg)', category: 'Produce & Fresh', price: 40, stock: 12 },
    { id: 'P112', barcode: '8901012', name: 'Red Onions (1 kg)', category: 'Produce & Fresh', price: 38, stock: 4 },
    { id: 'P113', barcode: '8901013', name: 'Dishwash Liquid (500 ml)', category: 'Household', price: 98, stock: 9 },
    { id: 'P114', barcode: '8901014', name: 'White Sugar (1 kg)', category: 'Grains & Pulses', price: 46, stock: 22 }
  ];

  const CATEGORY_RULES = [
    { cat: 'Grains & Pulses', words: ['rice', 'dal', 'atta', 'wheat', 'flour', 'sugar', 'poha', 'rava', 'oats', 'chana', 'besan'] },
    { cat: 'Dairy & Eggs', words: ['milk', 'curd', 'paneer', 'butter', 'ghee', 'cheese', 'egg', 'eggs', 'yogurt'] },
    { cat: 'Oil & Spices', words: ['oil', 'turmeric', 'chilli', 'masala', 'salt', 'jeera', 'spice', 'mustard', 'pepper', 'honey'] },
    { cat: 'Snacks & Beverages', words: ['maggi', 'noodle', 'biscuit', 'tea', 'coffee', 'juice', 'chips', 'cola', 'snack', 'chocolate'] },
    { cat: 'Produce & Fresh', words: ['tomato', 'onion', 'potato', 'apple', 'banana', 'spinach', 'coriander', 'carrot', 'veg', 'fruit'] },
    { cat: 'Household', words: ['soap', 'detergent', 'dishwash', 'shampoo', 'paste', 'brush', 'cleaner', 'tissue'] }
  ];

  function autoCategorize(name) {
    const lower = (name || '').toLowerCase();
    for (const rule of CATEGORY_RULES) {
      if (rule.words.some((w) => lower.includes(w))) return rule.cat;
    }
    return 'Grains & Pulses';
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.inventory) && parsed.inventory.length) {
          return {
            inventory: parsed.inventory,
            cart: parsed.cart || {},
            orders: parsed.orders || [],
            redeemedIds: parsed.redeemedIds || [],
            lastQrPayload: parsed.lastQrPayload || ''
          };
        }
      }
    } catch (e) {
      // Fallback to default seed data
    }
    return {
      inventory: JSON.parse(JSON.stringify(DEFAULT_INVENTORY)),
      cart: { P101: 1, P104: 2 },
      orders: [],
      redeemedIds: [],
      lastQrPayload: ''
    };
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        inventory: data.inventory,
        cart: data.cart,
        orders: data.orders,
        redeemedIds: data.redeemedIds,
        lastQrPayload: data.lastQrPayload
      }));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  return { autoCategorize, load, save, clear };
})();
