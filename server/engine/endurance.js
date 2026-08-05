/**
 * endurance.js — Deterministic Endurance Limit Calculation Engine
 * ═══════════════════════════════════════════════════════════════
 * Every function here is pure math — no Gemini calls, no network calls.
 * All constants are imported from constants.js (Shigley's tables).
 */

import {
  SURFACE_FACTOR_TABLE,
  SIZE_FACTOR,
  EQUIVALENT_DIAMETER,
  LOAD_FACTOR,
  TEMPERATURE_FACTOR,
  RELIABILITY_FACTOR,
  ENDURANCE_LIMIT,
  FERROUS_CATEGORIES,
  NON_FERROUS_CATEGORIES,
} from './constants.js';

// ─────────────────────────────────────────────────────────────────
// Helper: round to N decimal places
// ─────────────────────────────────────────────────────────────────
function round(value, decimals = 4) {
  return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals);
}

// ─────────────────────────────────────────────────────────────────
// Base Endurance Limit  Se'
// ─────────────────────────────────────────────────────────────────

/**
 * Calculate base endurance limit Se'.
 * For steels: Se' = 0.5 × Sut (capped at 700 MPa).
 * For non-ferrous: returns the material's fatigue strength at stated cycle count.
 *
 * @param {object} params
 * @param {number} params.Sut_MPa - Ultimate tensile strength in MPa
 * @param {string} params.category - Material category (e.g., 'steel', 'aluminum')
 * @param {number|null} params.fatigueStrength_MPa - For non-ferrous: fatigue strength in MPa
 * @param {string|null} params.fatigueCycles - For non-ferrous: cycle count string
 * @returns {object} { Se_prime_MPa, Se_prime_kpsi, method, capped, isNonFerrous, explanation }
 */
export function calculateBaseSe({ Sut_MPa, category, fatigueStrength_MPa = null, fatigueCycles = null }) {
  const isNonFerrous = NON_FERROUS_CATEGORIES.includes(category);

  if (isNonFerrous) {
    // Non-ferrous alloys: use the material database's fatigue strength
    const Se_prime_MPa = fatigueStrength_MPa || 0;
    const Se_prime_kpsi = round(Se_prime_MPa / 6.895, 1);
    return {
      Se_prime_MPa: round(Se_prime_MPa, 1),
      Se_prime_kpsi,
      method: 'database_fatigue_strength',
      capped: false,
      isNonFerrous: true,
      fatigueCycles: fatigueCycles || ENDURANCE_LIMIT.nonFerrousCycleCount,
      explanation: `Non-ferrous alloy — using database fatigue strength of ${round(Se_prime_MPa, 1)} MPa at ${fatigueCycles || ENDURANCE_LIMIT.nonFerrousCycleCount} cycles (not a true infinite-life endurance limit).`,
    };
  }

  // Ferrous (steel / cast iron / stainless)
  let Se_prime_MPa;
  let capped = false;

  if (Sut_MPa <= ENDURANCE_LIMIT.steelThreshold_MPa) {
    Se_prime_MPa = ENDURANCE_LIMIT.steelFactor * Sut_MPa;
  } else {
    Se_prime_MPa = ENDURANCE_LIMIT.steelCap_MPa;
    capped = true;
  }

  const Se_prime_kpsi = round(Se_prime_MPa / 6.895, 1);

  let explanation = `Se' = ${ENDURANCE_LIMIT.steelFactor} × ${Sut_MPa} = ${round(Se_prime_MPa, 1)} MPa`;
  if (capped) {
    explanation = `Sut (${Sut_MPa} MPa) exceeds ${ENDURANCE_LIMIT.steelThreshold_MPa} MPa threshold — Se' capped at ${ENDURANCE_LIMIT.steelCap_MPa} MPa`;
  }

  return {
    Se_prime_MPa: round(Se_prime_MPa, 1),
    Se_prime_kpsi,
    method: capped ? 'capped' : 'half_Sut',
    capped,
    isNonFerrous: false,
    fatigueCycles: null,
    explanation,
  };
}

// ─────────────────────────────────────────────────────────────────
// ka — Surface Condition Factor
// ─────────────────────────────────────────────────────────────────

/**
 * @param {string} surfaceFinish - 'ground' | 'machined' | 'hotRolled' | 'asForged'
 * @param {number} Sut
 * @param {string} unitSystem - 'metric' or 'imperial'
 * @returns {object} { ka, a, b, formula, surfaceLabel }
 */
export function calculateKa(surfaceFinish, Sut, unitSystem = 'metric') {
  const entry = SURFACE_FACTOR_TABLE[surfaceFinish];
  if (!entry) {
    throw new Error(`Unknown surface finish: ${surfaceFinish}. Valid: ${Object.keys(SURFACE_FACTOR_TABLE).join(', ')}`);
  }

  const isMetric = unitSystem === 'metric';
  const a = isMetric ? entry.a_MPa : entry.a_kpsi;
  const b = isMetric ? entry.b_MPa : entry.b_kpsi;
  const ka = round(a * Math.pow(Sut, b), 4);

  return {
    ka: Math.min(ka, 1.0), // ka should not exceed 1.0
    a,
    b,
    formula: `ka = ${a} × ${Sut}^(${b}) = ${ka}`,
    surfaceLabel: entry.label,
    explanation: `Surface condition: ${entry.label}. ka = a × Sut^b = ${a} × ${Sut}^(${b}) = ${round(Math.min(ka, 1.0), 4)}`,
  };
}

// ─────────────────────────────────────────────────────────────────
// Equivalent diameter conversion for non-rotating sections
// ─────────────────────────────────────────────────────────────────

/**
 * Calculate equivalent diameter for the size factor.
 * @param {string} sectionType - 'rotatingRound' | 'nonRotatingRound' | 'rectangular'
 * @param {object} dims - { D } for round sections, { h, b } for rectangular
 * @returns {object} { de, formula, explanation }
 */
export function calculateEquivalentDiameter(sectionType, dims) {
  switch (sectionType) {
    case 'rotatingRound': {
      const de = dims.D;
      return {
        de: round(de, 3),
        formula: `de = D = ${de} mm`,
        explanation: `Rotating round section — effective diameter equals the actual diameter.`,
      };
    }
    case 'nonRotatingRound': {
      const coeff = EQUIVALENT_DIAMETER.nonRotatingRound.coeff;
      const de = coeff * dims.D;
      return {
        de: round(de, 3),
        formula: `de = ${coeff} × ${dims.D} = ${round(de, 3)} mm`,
        explanation: `Non-rotating round section — de = ${coeff} × D to account for the non-uniform stress distribution.`,
      };
    }
    case 'rectangular': {
      const coeff = EQUIVALENT_DIAMETER.rectangular.coeff;
      const de = coeff * Math.sqrt(dims.h * dims.b);
      return {
        de: round(de, 3),
        formula: `de = ${coeff} × √(${dims.h} × ${dims.b}) = ${round(de, 3)} mm`,
        explanation: `Rectangular section (h=${dims.h}mm × b=${dims.b}mm) — de = ${coeff} × √(h×b) for equivalent round conversion.`,
      };
    }
    default:
      throw new Error(`Unknown section type: ${sectionType}. Valid: rotatingRound, nonRotatingRound, rectangular`);
  }
}

// ─────────────────────────────────────────────────────────────────
// kb — Size Factor
// ─────────────────────────────────────────────────────────────────

/**
 * @param {number} de - Equivalent diameter (after section-type conversion)
 * @param {string} loadType - 'bending' | 'torsion' | 'axial'
 * @param {string} unit - 'mm' or 'in' (defaults to 'mm')
 * @returns {object} { kb, formula, range, explanation, error }
 */
export function calculateKb(de, loadType, unit = 'mm') {
  // For axial loading, kb = 1 regardless of size
  if (loadType === 'axial') {
    return {
      kb: 1.0,
      formula: 'kb = 1 (axial loading)',
      range: 'axial',
      explanation: 'For axial loading, size has negligible effect on endurance limit — kb = 1.',
    };
  }

  const sizes = SIZE_FACTOR[unit];
  if (!sizes) {
    throw new Error(`Unknown unit for kb: ${unit}. Valid: mm, in`);
  }

  const r1 = sizes.range1;
  const r2 = sizes.range2;

  if (de <= r1.dMin) {
    return {
      kb: sizes.smallDefault,
      formula: `kb = ${sizes.smallDefault} (d \\leq ${r1.dMin} ${unit})`,
      range: 'small',
      explanation: `Diameter (${de} ${unit}) is at or below test specimen size — kb = ${sizes.smallDefault}.`,
    };
  }

  if (de <= r1.dMax) {
    const kb = round(r1.coefficient * Math.pow(de, r1.exponent), 4);
    return {
      kb,
      formula: `kb = ${r1.coefficient} \\times ${de}^{${r1.exponent}} = ${kb}`,
      range: `${r1.dMin}–${r1.dMax} ${unit}`,
      explanation: `Diameter ${de} ${unit} is in the ${r1.dMin}–${r1.dMax} ${unit} range. kb = ${r1.coefficient} × d^(${r1.exponent}) = ${kb}`,
    };
  }

  if (de <= r2.dMax) {
    const kb = round(r2.coefficient * Math.pow(de, r2.exponent), 4);
    return {
      kb,
      formula: `kb = ${r2.coefficient} \\times ${de}^{${r2.exponent}} = ${kb}`,
      range: `${r1.dMax}–${r2.dMax} ${unit}`,
      explanation: `Diameter ${de} ${unit} is in the ${r1.dMax}–${r2.dMax} ${unit} range. kb = ${r2.coefficient} × d^(${r2.exponent}) = ${kb}`,
    };
  }

  // Large parts boundary condition (No extrapolation)
  return {
    kb: null,
    formula: 'Invalid (Exceeds Shigley boundaries)',
    range: `> ${r2.dMax} ${unit}`,
    explanation: `Error: Diameter ${de} ${unit} exceeds Shigley's tabulated maximum (${r2.dMax} ${unit}). Size extrapolation is unreliable.`,
    error: true
  };
}

// ─────────────────────────────────────────────────────────────────
// kc — Load Factor
// ─────────────────────────────────────────────────────────────────

/**
 * @param {string} loadType - 'bending' | 'axial' | 'torsion'
 * @returns {object} { kc, explanation }
 */
export function calculateKc(loadType) {
  const entry = LOAD_FACTOR[loadType];
  if (!entry) {
    throw new Error(`Unknown load type: ${loadType}. Valid: ${Object.keys(LOAD_FACTOR).join(', ')}`);
  }

  return {
    kc: entry.value,
    explanation: `Load type: ${entry.label}. kc = ${entry.value}`,
  };
}

// ─────────────────────────────────────────────────────────────────
// kd — Temperature Factor
// ─────────────────────────────────────────────────────────────────
// IMPORTANT: Shigley's polynomial coefficients are calibrated for
// temperature in Fahrenheit. We convert T_C → T_F internally.

/**
 * @param {object} params
 * @param {number|null} params.temperature_C - Operating temperature in Celsius
 * @param {number|null} params.temperature_F - Operating temperature in Fahrenheit
 * @param {string|null} params.category - Material category (e.g., 'aluminum', 'steel')
 * @param {number|null} params.Sut_hot_ratio - For non-ferrous: Sut(hot) / Sut(RT) ratio (0–1)
 * @returns {object} { kd, temperature_C, temperature_F, method, explanation, error }
 */
export function calculateKd({ temperature_C, temperature_F, category = null, Sut_hot_ratio = null }) {
  const { polynomial, roomTemp_C, maxValid_C } = TEMPERATURE_FACTOR;
  const isNonFerrous = category && NON_FERROUS_CATEGORIES.includes(category);

  let T_C = temperature_C;
  let T_F = temperature_F;

  if (T_C != null && T_F == null) {
    T_F = T_C * 9 / 5 + 32;
  } else if (T_F != null && T_C == null) {
    T_C = (T_F - 32) * 5 / 9;
  }

  if (T_C <= roomTemp_C) {
    return {
      kd: 1.0,
      temperature_C: round(T_C, 1),
      temperature_F: round(T_F, 1),
      method: 'room_temperature',
      explanation: `Operating temperature (${round(T_C, 1)}°C) is at or below room temperature (${roomTemp_C}°C) — kd = 1.0`,
    };
  }

  // ── Non-ferrous path: Tensile Strength Ratio method ──────────
  if (isNonFerrous) {
    if (Sut_hot_ratio == null) {
      return {
        kd: null,
        temperature_C: round(T_C, 1),
        temperature_F: round(T_F, 1),
        method: 'non_ferrous_ratio_required',
        error: true,
        explanation: `Non-ferrous material (${category}) at elevated temperature requires the tensile strength ratio Sut(hot)/Sut(RT). Shigley's steel polynomial is not valid for non-ferrous alloys.`,
      };
    }

    const clampedRatio = Math.max(0, Math.min(Sut_hot_ratio, 1.0));
    const kd = round(clampedRatio, 4);

    return {
      kd,
      temperature_C: round(T_C, 1),
      temperature_F: round(T_F, 1),
      Sut_hot_ratio: clampedRatio,
      method: 'non_ferrous_ratio',
      explanation: `Non-ferrous (${category}) at ${round(T_C, 1)}°C — kd = Sut(hot)/Sut(RT) = ${kd}. Note: This ratio adjusts finite-life fatigue strength, not a true infinite-life Se.`,
    };
  }

  // ── Ferrous path: Shigley's polynomial ───────────────────────
  if (T_C > maxValid_C) {
    return {
      kd: null,
      temperature_C: round(T_C, 1),
      temperature_F: round(T_F, 1),
      method: 'invalid',
      error: true,
      explanation: `Error: Temperature exceeds $1000^\\circ\\text{F}$ ($537^\\circ\\text{C}$). Creep dominates; endurance limit models are invalid.`,
    };
  }

  const kd = round(
    polynomial.c0 +
    polynomial.c1 * T_F +
    polynomial.c2 * Math.pow(T_F, 2) +
    polynomial.c3 * Math.pow(T_F, 3) +
    polynomial.c4 * Math.pow(T_F, 4),
    4
  );

  return {
    kd: Math.max(kd, 0), // kd should not go negative
    temperature_C: round(T_C, 1),
    temperature_F: round(T_F, 1),
    method: 'polynomial',
    explanation: `T = ${round(T_C, 1)}°C → ${round(T_F, 1)}°F. kd = 0.975 + 0.432×10⁻³(${round(T_F, 1)}) − 0.115×10⁻⁵(${round(T_F, 1)})² + 0.104×10⁻⁸(${round(T_F, 1)})³ − 0.595×10⁻¹²(${round(T_F, 1)})⁴ = ${kd}`,
  };
}

// ─────────────────────────────────────────────────────────────────
// ke — Reliability Factor
// ─────────────────────────────────────────────────────────────────

/**
 * @param {number|string} reliability - Reliability percentage (e.g., 90, 99.9)
 * @returns {object} { ke, za, explanation }
 */
export function calculateKe(reliability) {
  const key = String(reliability);
  const entry = RELIABILITY_FACTOR[key];
  if (!entry) {
    const valid = Object.keys(RELIABILITY_FACTOR).join(', ');
    throw new Error(`Reliability ${reliability}% not in table. Valid: ${valid}`);
  }

  return {
    ke: entry.ke,
    za: entry.za,
    explanation: `Reliability: ${reliability}%. za = ${entry.za}, ke = 1 − 0.08 × ${entry.za} = ${entry.ke}`,
  };
}

// ─────────────────────────────────────────────────────────────────
// Full Modified Endurance Limit  Se
// ─────────────────────────────────────────────────────────────────

/**
 * Se = ka × kb × kc × kd × ke × kf × Se'
 *
 * @param {object} params
 * @param {number} params.Se_prime_MPa
 * @param {number} params.ka
 * @param {number} params.kb
 * @param {number} params.kc
 * @param {number} params.kd
 * @param {number} params.ke
 * @param {number} params.kf
 * @returns {object} { Se_MPa, Se_kpsi, breakdown[] }
 */
export function calculateSe({ Se_prime_MPa, ka, kb, kc, kd, ke, kf }) {
  const product = ka * kb * kc * kd * ke * kf;
  const Se_MPa = round(product * Se_prime_MPa, 2);
  const Se_kpsi = round(Se_MPa / 6.895, 1);

  const breakdown = [
    { factor: "Se'", value: Se_prime_MPa, unit: 'MPa', role: 'Base endurance limit' },
    { factor: 'ka',  value: round(ka, 4),  unit: '',    role: 'Surface condition factor' },
    { factor: 'kb',  value: round(kb, 4),  unit: '',    role: 'Size factor' },
    { factor: 'kc',  value: round(kc, 4),  unit: '',    role: 'Load factor' },
    { factor: 'kd',  value: round(kd, 4),  unit: '',    role: 'Temperature factor' },
    { factor: 'ke',  value: round(ke, 4),  unit: '',    role: 'Reliability factor' },
    { factor: 'kf',  value: round(kf, 4),  unit: '',    role: 'Miscellaneous-effects factor' },
  ];

  return {
    Se_MPa,
    Se_kpsi,
    modificationProduct: round(product, 6),
    breakdown,
    formula: `Se = ${round(ka, 4)} × ${round(kb, 4)} × ${round(kc, 4)} × ${round(kd, 4)} × ${round(ke, 4)} × ${round(kf, 4)} × ${Se_prime_MPa} = ${Se_MPa} MPa`,
  };
}
