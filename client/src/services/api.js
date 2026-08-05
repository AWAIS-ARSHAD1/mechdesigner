/**
 * api.js — Client-side API utility
 * ═════════════════════════════════
 * All server communication goes through these functions.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

async function request(endpoint, options = {}) {
  const { method = 'GET', body } = options;
  const config = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) config.body = JSON.stringify(body);

  const res = await fetch(`${API_URL}/api${endpoint}`, config);

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

// ─── Material Database ─────────────────────────────────────────

export const fetchMaterials = () => request('/materials');
export const fetchCategories = () => request('/materials/categories');
export const fetchMaterialsByCategory = (cat) => request(`/materials/category/${cat}`);
export const fetchMaterialById = (id) => request(`/materials/${id}`);
export const searchMaterials = (query) => request(`/materials?search=${encodeURIComponent(query)}`);

// ─── Calculations ──────────────────────────────────────────────

export const calculateBaseEndurance = (body) =>
  request('/calculate/base-endurance', { method: 'POST', body });

export const calculateKa = (body) =>
  request('/calculate/ka', { method: 'POST', body });

export const calculateEquivalentDiameter = (body) =>
  request('/calculate/equivalent-diameter', { method: 'POST', body });

export const calculateKb = (body) =>
  request('/calculate/kb', { method: 'POST', body });

export const calculateKc = (body) =>
  request('/calculate/kc', { method: 'POST', body });

export const calculateKd = (body) =>
  request('/calculate/kd', { method: 'POST', body });

export const calculateKe = (body) =>
  request('/calculate/ke', { method: 'POST', body });

export const calculateFullEndurance = (body) =>
  request('/calculate/full-endurance', { method: 'POST', body });

// ─── Static Stress ──────────────────────────────────────────────

export const calculateNominalStresses = (body) =>
  request('/calculate/stress/nominal', { method: 'POST', body });

export const calculateKt = (body) =>
  request('/calculate/stress/kt', { method: 'POST', body });

export const calculateStaticFailure = (body) =>
  request('/calculate/failure/static', { method: 'POST', body });

// ─── Gemini (NLP only) ────────────────────────────────────────

export const geminiInterpret = (userMessage, stepContext) =>
  request('/gemini/interpret', { method: 'POST', body: { userMessage, stepContext } });

export const geminiExplain = (concept) =>
  request('/gemini/explain', { method: 'POST', body: { concept } });

export const geminiSuggestMaterials = (constraints) =>
  request('/gemini/suggest-materials', { method: 'POST', body: { constraints } });
