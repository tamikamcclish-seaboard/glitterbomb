const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dataDir = path.join(__dirname, '..', 'data');

function loadJSON(filename) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, filename), 'utf-8'));
}

function saveJSON(filename, data) {
  fs.writeFileSync(path.join(dataDir, filename), JSON.stringify(data, null, 2));
}

/* ───────── Farms ───────── */

router.get('/farms', (req, res) => {
  res.json(loadJSON('farms.json'));
});

router.post('/farms', (req, res) => {
  const farms = loadJSON('farms.json');
  const farm = { id: uuidv4(), ...req.body };
  farms.push(farm);
  saveJSON('farms.json', farms);
  res.status(201).json(farm);
});

router.put('/farms/:id', (req, res) => {
  const farms = loadJSON('farms.json');
  const idx = farms.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Farm not found' });
  farms[idx] = { ...farms[idx], ...req.body, id: req.params.id };
  saveJSON('farms.json', farms);
  res.json(farms[idx]);
});

router.delete('/farms/:id', (req, res) => {
  let farms = loadJSON('farms.json');
  farms = farms.filter(f => f.id !== req.params.id);
  saveJSON('farms.json', farms);
  res.status(204).send();
});

/* ───────── Supplies ───────── */

router.get('/supplies', (req, res) => {
  res.json(loadJSON('supplies.json'));
});

router.post('/supplies', (req, res) => {
  const supplies = loadJSON('supplies.json');
  const supply = { id: uuidv4(), ...req.body };
  supplies.push(supply);
  saveJSON('supplies.json', supplies);
  res.status(201).json(supply);
});

router.put('/supplies/:id', (req, res) => {
  const supplies = loadJSON('supplies.json');
  const idx = supplies.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Supply not found' });
  supplies[idx] = { ...supplies[idx], ...req.body, id: req.params.id };
  saveJSON('supplies.json', supplies);
  res.json(supplies[idx]);
});

router.delete('/supplies/:id', (req, res) => {
  let supplies = loadJSON('supplies.json');
  supplies = supplies.filter(s => s.id !== req.params.id);
  saveJSON('supplies.json', supplies);
  res.status(204).send();
});

/* ───────── Eligibility Rules ───────── */

router.get('/rules', (req, res) => {
  res.json(loadJSON('eligibility-rules.json'));
});

router.post('/rules', (req, res) => {
  const rules = loadJSON('eligibility-rules.json');
  const rule = { id: uuidv4(), ...req.body };
  rules.push(rule);
  saveJSON('eligibility-rules.json', rules);
  res.status(201).json(rule);
});

router.put('/rules/:id', (req, res) => {
  const rules = loadJSON('eligibility-rules.json');
  const idx = rules.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Rule not found' });
  rules[idx] = { ...rules[idx], ...req.body, id: req.params.id };
  saveJSON('eligibility-rules.json', rules);
  res.json(rules[idx]);
});

router.delete('/rules/:id', (req, res) => {
  let rules = loadJSON('eligibility-rules.json');
  rules = rules.filter(r => r.id !== req.params.id);
  saveJSON('eligibility-rules.json', rules);
  res.status(204).send();
});

module.exports = router;
