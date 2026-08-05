/**
 * constants.js — Shigley's Mechanical Engineering Design Reference Tables
 * ═══════════════════════════════════════════════════════════════════════
 * Source: Budynas & Nisbett, 11th Edition
 *
 * ★ THIS IS THE SINGLE FILE TO EDIT if your course uses a different
 *   edition with different table values. Every constant, exponent, and
 *   breakpoint is collected here so the rest of the engine never
 *   hard-codes a reference value.
 */

// ─────────────────────────────────────────────────────────────────────
// Table 6-2  Surface Factor  ka = a × Sut^b
// ─────────────────────────────────────────────────────────────────────
// Constants are given for Sut in MPa and in kpsi separately.

export const SURFACE_FACTOR_TABLE = {
  ground: {
    label: 'Ground',
    a_MPa: 1.58,    b_MPa: -0.085,
    a_kpsi: 1.34,   b_kpsi: -0.085,
  },
  machined: {
    label: 'Machined or Cold-Drawn',
    a_MPa: 4.51,    b_MPa: -0.265,
    a_kpsi: 2.70,   b_kpsi: -0.265,
  },
  hotRolled: {
    label: 'Hot-Rolled',
    a_MPa: 57.7,    b_MPa: -0.718,
    a_kpsi: 14.4,   b_kpsi: -0.718,
  },
  asForged: {
    label: 'As-Forged',
    a_MPa: 272,     b_MPa: -0.995,
    a_kpsi: 39.9,   b_kpsi: -0.995,
  },
};

// ─────────────────────────────────────────────────────────────────────
// Eq. 6-19 / 6-20  Size Factor  kb
// ─────────────────────────────────────────────────────────────────────
// d in mm (effective/equivalent diameter).
// For axial loading, kb = 1 regardless of size.

export const SIZE_FACTOR = {
  mm: {
    // Range 1: 2.79 ≤ d ≤ 51 mm
    range1: { dMin: 2.79, dMax: 51, coefficient: 1.24, exponent: -0.107 },
    // Range 2: 51 < d ≤ 254 mm
    range2: { dMin: 51, dMax: 254, coefficient: 1.51, exponent: -0.157 },
    smallDefault: 1.0,
  },
  in: {
    // Range 1: 0.11 ≤ d ≤ 2 in
    range1: { dMin: 0.11, dMax: 2, coefficient: 0.879, exponent: -0.107 },
    // Range 2: 2 < d ≤ 10 in
    range2: { dMin: 2, dMax: 10, coefficient: 0.911, exponent: -0.157 },
    smallDefault: 1.0,
  }
};

// ─────────────────────────────────────────────────────────────────────
// Table 6-3  Equivalent Diameter  de  for non-rotating cross-sections
// ─────────────────────────────────────────────────────────────────────
// Used to convert non-rotating round or rectangular sections into an
// equivalent rotating-round diameter before feeding into the kb formula.

export const EQUIVALENT_DIAMETER = {
  rotatingRound:    { label: 'Rotating Round',     formula: 'de = D' },
  nonRotatingRound: { label: 'Non-Rotating Round',  coeff: 0.370, formula: 'de = 0.370 × D' },
  rectangular:      { label: 'Rectangular (h × b)', coeff: 0.808, formula: 'de = 0.808 × √(h × b)' },
};

// ─────────────────────────────────────────────────────────────────────
// Table 6-4  Load Factor  kc
// ─────────────────────────────────────────────────────────────────────

export const LOAD_FACTOR = {
  bending: { value: 1.0,  label: 'Bending' },
  axial:   { value: 0.85, label: 'Axial' },
  torsion: { value: 0.59, label: 'Torsion' },
};

// ─────────────────────────────────────────────────────────────────────
// Table 6-4 / Eq. 6-27  Temperature Factor  kd
// ─────────────────────────────────────────────────────────────────────
// IMPORTANT: Shigley's polynomial regression is calibrated for
// temperature in FAHRENHEIT, even though we collect input in Celsius.
// The engine must convert T_C → T_F before applying the polynomial.
//
// Polynomial (T in °F):
//   kd = 0.975 + 0.432×10⁻³·T_F − 0.115×10⁻⁵·T_F²
//        + 0.104×10⁻⁸·T_F³ − 0.595×10⁻¹²·T_F⁴
//
// Valid range: roughly 70 °F to 1020 °F  (≈ 20 °C to 550 °C)
// Below 70 °F (room temp): kd = 1.0

export const TEMPERATURE_FACTOR = {
  polynomial: {
    // Coefficients for T in Fahrenheit
    c0:  0.975,
    c1:  0.432e-3,
    c2: -0.115e-5,
    c3:  0.104e-8,
    c4: -0.595e-12,
  },
  roomTemp_C: 20,    // °C — below this, kd = 1
  maxValid_C: 537,   // °C (approx 1000 °F) — upper limit of polynomial validity
};

// ─────────────────────────────────────────────────────────────────────
// Table 6-5  Reliability Factor  ke
// ─────────────────────────────────────────────────────────────────────
// ke = 1 − 0.08 × za  (za = standard normal deviate for the given R)
// Tabulated values from Shigley's:

export const RELIABILITY_FACTOR = {
  50:      { ke: 1.000, za: 0.000 },
  90:      { ke: 0.897, za: 1.288 },
  95:      { ke: 0.868, za: 1.645 },
  99:      { ke: 0.814, za: 2.326 },
  99.9:    { ke: 0.753, za: 3.091 },
  99.99:   { ke: 0.702, za: 3.719 },
  99.999:  { ke: 0.659, za: 4.265 },
  99.9999: { ke: 0.620, za: 4.753 },
};

// ─────────────────────────────────────────────────────────────────────
// Eq. 6-10 / 6-11  Base Endurance Limit  Se'
// ─────────────────────────────────────────────────────────────────────
// For steels:
//   Se' = 0.5 × Sut         when Sut ≤ 1400 MPa (200 kpsi)
//   Se' = 700 MPa (100 kpsi) when Sut > 1400 MPa
//
// For non-ferrous alloys (aluminum, copper, titanium, etc.):
//   No true infinite-life endurance limit exists. Values in the
//   material database represent fatigue strength at a stated cycle
//   count (typically 5×10⁸ cycles), not a true Se'.

export const ENDURANCE_LIMIT = {
  steelThreshold_MPa: 1400,
  steelThreshold_kpsi: 200,
  steelCap_MPa: 700,
  steelCap_kpsi: 100,
  steelFactor: 0.5,
  nonFerrousCycleCount: '5×10⁸',
};

// ─────────────────────────────────────────────────────────────────────
// Material categories classified as ferrous vs. non-ferrous
// ─────────────────────────────────────────────────────────────────────

export const FERROUS_CATEGORIES = ['steel', 'stainlessSteel', 'castIron'];
export const NON_FERROUS_CATEGORIES = ['aluminum', 'titanium', 'copper'];
