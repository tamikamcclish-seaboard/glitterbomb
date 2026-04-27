const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

/**
 * Load and parse a JSON data file.
 */
function loadJSON(filename) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, filename), 'utf-8'));
}

/**
 * Evaluate eligibility of a single supply item for a given farm.
 * Returns the supply item augmented with `eligible` (boolean) and `restrictions` (string[]).
 */
function evaluateEligibility(farm, supplyItem, rules) {
  const itemRules = rules.filter(r => r.supplyItemId === supplyItem.id);
  const restrictions = [];

  for (const rule of itemRules) {
    switch (rule.ruleType) {
      case 'farmType':
        if (!rule.allowedValues.includes(farm.farmType)) {
          restrictions.push(rule.explanation);
        }
        break;
      case 'equipment':
        if (rule.requiredValues.some(eq => !farm.equipment.includes(eq))) {
          restrictions.push(rule.explanation);
        }
        break;
      case 'certification':
        if (rule.requiredValues.some(cert => !farm.certifications.includes(cert))) {
          restrictions.push(rule.explanation);
        }
        break;
      default:
        break;
    }
  }

  return {
    ...supplyItem,
    eligible: restrictions.length === 0,
    restrictions
  };
}

/**
 * Get all supply items with eligibility evaluated for a specific farm.
 * Returns null if the farm is not found.
 */
function getSuppliesWithEligibility(farmId) {
  const farms = loadJSON('farms.json');
  const supplies = loadJSON('supplies.json');
  const rules = loadJSON('eligibility-rules.json');

  const farm = farms.find(f => f.id === farmId);
  if (!farm) return null;

  return supplies.map(supply => evaluateEligibility(farm, supply, rules));
}

module.exports = { loadJSON, evaluateEligibility, getSuppliesWithEligibility };
