/**
 * calculate.js — REST Endpoints for Deterministic Calculations
 * ═════════════════════════════════════════════════════════════
 * These endpoints call engine/ functions only — zero Gemini involvement.
 */

import {
  calculateBaseSe,
  calculateKa,
  calculateEquivalentDiameter,
  calculateKb,
  calculateKc,
  calculateKd,
  calculateKe,
  calculateSe,
} from '../engine/endurance.js';

import {
  calculateNominalStresses,
  calculateKt,
} from '../engine/stress.js';

import {
  calculatePrincipalStresses,
  calculateStaticFailure,
} from '../engine/failure.js';

import {
  getAllMaterials,
  getMaterialsByCategory,
  getMaterialById,
  searchMaterials,
  getCategories,
} from '../engine/materials.js';

export default function setupCalculateRoutes(router) {

  // ─── Material Database Endpoints ─────────────────────────────

  router.get('/materials', (req, res) => {
    if (req.query.search) {
      return res.json(searchMaterials(req.query.search));
    }
    res.json(getAllMaterials());
  });

  router.get('/materials/categories', (req, res) => {
    res.json(getCategories());
  });

  router.get('/materials/category/:category', (req, res) => {
    const results = getMaterialsByCategory(req.params.category);
    if (results.length === 0) {
      return res.status(404).json({ error: `No materials found for category: ${req.params.category}` });
    }
    res.json(results);
  });

  router.get('/materials/:id', (req, res) => {
    const material = getMaterialById(req.params.id);
    if (!material) {
      return res.status(404).json({ error: `Material not found: ${req.params.id}` });
    }
    res.json(material);
  });

  // ─── Calculation Endpoints ───────────────────────────────────

  router.post('/calculate/base-endurance', (req, res) => {
    try {
      const { Sut_MPa, category, fatigueStrength_MPa, fatigueCycles } = req.body;
      if (!Sut_MPa || !category) {
        return res.status(400).json({ error: 'Sut_MPa and category are required' });
      }
      const result = calculateBaseSe({ Sut_MPa, category, fatigueStrength_MPa, fatigueCycles });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/ka', (req, res) => {
    try {
      const { surfaceFinish, Sut, unitSystem } = req.body;
      if (!surfaceFinish || !Sut) {
        return res.status(400).json({ error: 'surfaceFinish and Sut are required' });
      }
      const result = calculateKa(surfaceFinish, Sut, unitSystem);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/equivalent-diameter', (req, res) => {
    try {
      const { sectionType, D, h, b } = req.body;
      if (!sectionType) {
        return res.status(400).json({ error: 'sectionType is required' });
      }
      const dims = { D, h, b };
      const result = calculateEquivalentDiameter(sectionType, dims);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/kb', (req, res) => {
    try {
      const { de_mm, loadType, unit } = req.body;
      if (de_mm == null || !loadType) {
        return res.status(400).json({ error: 'de_mm and loadType are required' });
      }
      const result = calculateKb(de_mm, loadType, unit);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/kc', (req, res) => {
    try {
      const { loadType } = req.body;
      if (!loadType) {
        return res.status(400).json({ error: 'loadType is required' });
      }
      const result = calculateKc(loadType);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/kd', (req, res) => {
    try {
      const { temperature_C, temperature_F, category, Sut_hot_ratio } = req.body;
      if (temperature_C == null && temperature_F == null) {
        return res.status(400).json({ error: 'temperature_C or temperature_F is required' });
      }
      const result = calculateKd({ temperature_C, temperature_F, category, Sut_hot_ratio });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/ke', (req, res) => {
    try {
      const { reliability } = req.body;
      if (reliability == null) {
        return res.status(400).json({ error: 'reliability is required' });
      }
      const result = calculateKe(reliability);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/full-endurance', (req, res) => {
    try {
      const { Se_prime_MPa, ka, kb, kc, kd, ke, kf } = req.body;
      if (Se_prime_MPa == null || ka == null || kb == null || kc == null || kd == null || ke == null || kf == null) {
        return res.status(400).json({ error: 'All parameters are required: Se_prime_MPa, ka, kb, kc, kd, ke, kf' });
      }
      const result = calculateSe({ Se_prime_MPa, ka, kb, kc, kd, ke, kf });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/stress/nominal', (req, res) => {
    try {
      const { section, loads, unitSystem } = req.body;
      if (!section || !loads) {
        return res.status(400).json({ error: 'section and loads are required' });
      }
      const result = calculateNominalStresses(section, loads, unitSystem);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/stress/kt', (req, res) => {
    try {
      const { geometry, dims } = req.body;
      if (!geometry || !dims) {
        return res.status(400).json({ error: 'geometry and dims are required' });
      }
      const result = calculateKt(geometry, dims);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate/failure/static', (req, res) => {
    try {
      const { stresses, material } = req.body;
      if (!stresses || !material) {
        return res.status(400).json({ error: 'stresses and material are required' });
      }
      const principal = calculatePrincipalStresses(stresses);
      const failure = calculateStaticFailure(principal, material);
      res.json({ principal, failure });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
}
