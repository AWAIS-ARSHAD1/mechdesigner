/**
 * formulas.js — Central KaTeX Formula Registry
 * ═══════════════════════════════════════════════
 * EVERY LaTeX formula string used anywhere in the app lives here.
 *
 * WHY:  JavaScript template literals interpret \r as carriage-return,
 *       \b as backspace, \t as tab, etc.  If you write LaTeX inline in
 *       a JSX file as a regular backtick string, commands like \right,
 *       \begin, \text, \rho will silently break.
 *
 *       String.raw`...` disables ALL escape-sequence processing, so
 *       \right stays as the five characters \ r i g h t — exactly
 *       what KaTeX expects.
 *
 * RULE: Never write a math={`...`} prop inline in JSX.  Import from
 *       this file instead.
 */

// ─── Simple factor names (used across many components) ────────────
export const k_a = String.raw`k_a`;
export const k_b = String.raw`k_b`;
export const k_c = String.raw`k_c`;
export const k_d = String.raw`k_d`;
export const k_e = String.raw`k_e`;
export const k_f = String.raw`k_f`;
export const K_f = String.raw`K_f`;  // fatigue stress-concentration (different from kf)
export const K_t = String.raw`K_t`;
export const S_e_prime = String.raw`S_e'`;
export const S_e = String.raw`S_e`;
export const S_f = String.raw`S_f`;
export const S_ut = String.raw`S_{ut}`;

// ─── BaseEnduranceStep ────────────────────────────────────────────

export const CYCLES_10_0 = String.raw`10^0`;
export const CYCLES_10_3 = String.raw`10^3`;
export const CYCLES_10_6 = String.raw`10^6`;

export const LOW_CYCLE_LABEL = String.raw`10^0`;
export const HIGH_CYCLE_START = String.raw`10^3`;
export const HIGH_CYCLE_END = String.raw`10^6`;

export const Sf_eq = String.raw`S_f`;
export const N_var = String.raw`N`;
export const Sf_aN_b = String.raw`S_f = aN^b`;
export const a_var = String.raw`a`;
export const b_var = String.raw`b`;
export const f_var = String.raw`f`;
export const fSut = String.raw`f S_{ut}`;

export const CYCLE_LIFE_FORMULA = String.raw`N = \left( \frac{\sigma_{rev}}{a} \right)^{1/b}`;

export const SIGMA_REV = String.raw`\sigma_{rev}`;

export const BASQUIN_A = String.raw`a = \frac{(f S_{ut})^2}{S_e}`;
export const BASQUIN_B = String.raw`b = -\frac{1}{3} \log_{10} \left( \frac{f S_{ut}}{S_e} \right)`;

export const F_APPROX = String.raw`f \approx 1.06 - 2.2 \times 10^{-3} S_{ut} + 2.89 \times 10^{-6} S_{ut}^2 \quad \text{(for } 70 \leq S_{ut} \leq 200 \text{ kpsi)}`;

export const SE_PRIME_PIECEWISE = String.raw`S_e' = \begin{cases} 0.5 \times S_{ut} & \text{if } S_{ut} \leq 1400 \text{ MPa} \\ 700 \text{ MPa} & \text{if } S_{ut} > 1400 \text{ MPa} \end{cases}`;

// Note for BaseEnduranceStep — the "a,b" disambiguation callout
export const KA_AB_NOTE = String.raw`k_a`;
export const BASQUIN_AB_INLINE = String.raw`a, b`;

// ─── KaStep ───────────────────────────────────────────────────────

export const KA_FORMULA = String.raw`k_a = a \cdot S_{ut}^{\,b}`;

// Dynamic formula builder for ka result display
export const kaResultFormula = (a, Sut, b, ka) =>
  String.raw`k_a = ${a} \times ${Sut}^{(${b})} = ${ka}`;

// ─── KbStep ───────────────────────────────────────────────────────

export const d_e = String.raw`d_e`;

export const KB_FORMULA_METRIC = String.raw`k_b = \begin{cases} 1.24 \, d_e^{\,-0.107} & 2.79 \leq d_e \leq 51 \text{ mm} \\ 1.51 \, d_e^{\,-0.157} & 51 < d_e \leq 254 \text{ mm} \\ 1 & \text{axial loading} \end{cases}`;

export const KB_FORMULA_IMPERIAL = String.raw`k_b = \begin{cases} 0.879 \, d_e^{\,-0.107} & 0.11 \leq d_e \leq 2 \text{ in} \\ 0.911 \, d_e^{\,-0.157} & 2 < d_e \leq 10 \text{ in} \\ 1 & \text{axial loading} \end{cases}`;

// ─── KcStep ───────────────────────────────────────────────────────

// Dynamic: kc = value
export const kcValue = (val) => String.raw`k_c = ${val}`;

export const KC_DISTORTION_RATIO = String.raw`1/\sqrt{3} \approx 0.577`;

// ─── KdStep ───────────────────────────────────────────────────────

export const T_F = String.raw`T_F`;

export const KD_POLYNOMIAL = String.raw`k_d = 0.975 + 0.432{\times}10^{-3}\,T_F - 0.115{\times}10^{-5}\,T_F^2 + 0.104{\times}10^{-8}\,T_F^3 - 0.595{\times}10^{-12}\,T_F^4`;

export const KD_1000F = String.raw`1000^\circ\text{F}`;
export const KD_537C = String.raw`537^\circ\text{C}`;

export const KD_RATIO_FORMULA = String.raw`k_d = \frac{S_{ut}(\text{hot})}{S_{ut}(\text{room temp})}`;

// ─── KeStep ───────────────────────────────────────────────────────

export const z_a = String.raw`z_a`;
export const KE_FORMULA = String.raw`k_e = 1 - 0.08\,z_a`;

// ─── ResultsStep ──────────────────────────────────────────────────

export const SE_FULL_FORMULA = String.raw`S_e = k_a \times k_b \times k_c \times k_d \times k_e \times k_f \times S_e'`;

// Dynamic: Se = ka × kb × ... × Se' = result MPa
export const seResultFormula = (ka, kb, kc, kd, ke, kf, sePrime, seMPa) =>
  String.raw`S_e = ${ka} \times ${kb} \times ${kc} \times ${kd} \times ${ke} \times ${kf} \times ${sePrime} = ${seMPa} \text{ MPa}`;

// ─── StaticStressEngine ───────────────────────────────────────────

export const E_OVER_RHO = String.raw`E / \rho`;
export const SY_OVER_RHO = String.raw`S_y / \rho`;

export const SIGMA_AXIAL = String.raw`\sigma_{axial} =`;
export const SIGMA_BENDING = String.raw`\sigma_{bending} =`;
export const TAU_TORSION = String.raw`\tau_{torsion} =`;
export const TAU_SHEAR = String.raw`\tau_{shear} =`;

export const KT_AXIAL = String.raw`K_{t, axial} =`;
export const KT_BENDING = String.raw`K_{t, bending} =`;
export const KT_TORSION = String.raw`K_{t, torsion} =`;

// ─── GeometrySelector ─────────────────────────────────────────────

export const D_sym = String.raw`D`;
export const d_sym = String.raw`d`;
export const r_sym = String.raw`r`;
export const w_sym = String.raw`w`;

// ─── LoadInputs ───────────────────────────────────────────────────

export const F_sym = String.raw`F`;
export const M_sym = String.raw`M`;
export const T_sym = String.raw`T`;
export const V_sym = String.raw`V`;
