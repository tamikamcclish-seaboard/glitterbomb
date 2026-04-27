const express = require('express');
const router = express.Router();
const { loadJSON } = require('../services/eligibility');

// GET /api/farms — list all farms
router.get('/', (req, res) => {
  const farms = loadJSON('farms.json');
  res.json(farms);
});

// GET /api/farms/:id — get a single farm
router.get('/:id', (req, res) => {
  const farms = loadJSON('farms.json');
  const farm = farms.find(f => f.id === req.params.id);
  if (!farm) return res.status(404).json({ error: 'Farm not found' });
  res.json(farm);
});

module.exports = router;
