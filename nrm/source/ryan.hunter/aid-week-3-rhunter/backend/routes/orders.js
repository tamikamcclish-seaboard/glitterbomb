const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getSuppliesWithEligibility } = require('../services/eligibility');

const ordersFile = path.join(__dirname, '..', 'data', 'orders.json');

function loadOrders() {
  return JSON.parse(fs.readFileSync(ordersFile, 'utf-8'));
}

function saveOrders(orders) {
  fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
}

// GET /api/orders?farmId=xxx — list orders (optionally filtered by farm)
router.get('/', (req, res) => {
  const { farmId } = req.query;
  const orders = loadOrders();
  if (farmId) {
    return res.json(orders.filter(o => o.farmId === farmId));
  }
  res.json(orders);
});

// POST /api/orders — submit a new order (validates eligibility)
router.post('/', (req, res) => {
  const { farmId, items } = req.body;

  if (!farmId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'farmId and a non-empty items array are required' });
  }

  // Evaluate eligibility for every supply in the catalog
  const suppliesWithEligibility = getSuppliesWithEligibility(farmId);
  if (!suppliesWithEligibility) {
    return res.status(404).json({ error: 'Farm not found' });
  }

  const violations = [];
  const validatedItems = [];

  for (const item of items) {
    const supply = suppliesWithEligibility.find(s => s.id === item.supplyItemId);

    if (!supply) {
      violations.push({ supplyItemId: item.supplyItemId, reasons: ['Supply item not found'] });
      continue;
    }

    if (!supply.eligible) {
      violations.push({
        supplyItemId: item.supplyItemId,
        name: supply.name,
        reasons: supply.restrictions
      });
      continue;
    }

    validatedItems.push({
      supplyItemId: item.supplyItemId,
      name: supply.name,
      quantity: item.quantity,
      unit: supply.unit,
      pricePerUnit: supply.pricePerUnit,
      lineTotal: item.quantity * supply.pricePerUnit
    });
  }

  // Reject the entire order if any item is restricted
  if (violations.length > 0) {
    return res.status(400).json({
      error: 'Order contains restricted items that cannot be ordered by this farm',
      violations
    });
  }

  const order = {
    id: uuidv4(),
    farmId,
    items: validatedItems,
    total: validatedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    status: 'submitted',
    createdAt: new Date().toISOString()
  };

  const orders = loadOrders();
  orders.push(order);
  saveOrders(orders);

  res.status(201).json(order);
});

module.exports = router;
