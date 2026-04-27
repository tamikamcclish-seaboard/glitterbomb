const express = require('express');
const router = express.Router();
const { getSuppliesWithEligibility } = require('../services/eligibility');

// GET /api/supplies?farmId=xxx — supplies with eligibility for a farm
router.get('/', (req, res) => {
  const { farmId } = req.query;
  if (!farmId) {
    return res.status(400).json({ error: 'farmId query parameter is required' });
  }

  const supplies = getSuppliesWithEligibility(farmId);
  if (!supplies) {
    return res.status(404).json({ error: 'Farm not found' });
  }

  res.json(supplies);
});

module.exports = router;
