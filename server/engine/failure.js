/**
 * failure.js — Static Failure Theories Engine
 * ════════════════════════════════════════════
 * Calculates principal stresses and factors of safety
 * using deterministic failure theories.
 */

/**
 * Calculate Principal Stresses and Max Shear
 * @param {Object} stresses - { sigma_x, sigma_y, tau_xy }
 * @returns {Object} { C, R, sigma_1, sigma_2, tau_max }
 */
export function calculatePrincipalStresses(stresses) {
  const sx = stresses.sigma_x || 0;
  const sy = stresses.sigma_y || 0;
  const txy = stresses.tau_xy || 0;

  const C = (sx + sy) / 2;
  const R = Math.sqrt(Math.pow((sx - sy) / 2, 2) + Math.pow(txy, 2));

  const sigma_1 = C + R;
  const sigma_2 = C - R;
  const sigma_3 = 0; // Plane stress assumption

  // Absolute maximum shear stress among the three Mohr's circles
  const t1 = Math.abs(sigma_1 - sigma_2) / 2;
  const t2 = Math.abs(sigma_1 - sigma_3) / 2;
  const t3 = Math.abs(sigma_2 - sigma_3) / 2;
  
  const tau_max = Math.max(t1, t2, t3);

  return {
    C,
    R,
    sigma_1,
    sigma_2,
    tau_max
  };
}

/**
 * Determine failure theory and factor of safety based on material properties
 * @param {Object} principal - { sigma_1, sigma_2, tau_max }
 * @param {Object} material - { Sy, Sut, Suc, elongation } (Note: values should be in consistent units, e.g., MPa or psi)
 * @returns {Object} failure analysis results
 */
export function calculateStaticFailure(principal, material) {
  const { sigma_1, sigma_2, tau_max } = principal;
  const { elongation, Sy, Sut } = material;
  
  let Suc = material.Suc;
  let sucWarning = false;

  // Determine Ductile vs Brittle based on elongation
  const isDuctile = elongation >= 5;

  let results = {
    isDuctile,
    theories: {},
    sucWarning
  };

  if (isDuctile) {
    // Ductile Theories (Von Mises and Maximum Shear Stress)
    
    // Von Mises (Distortion Energy)
    const vonMisesStress = Math.sqrt(Math.pow(sigma_1, 2) - sigma_1 * sigma_2 + Math.pow(sigma_2, 2));
    const n_vm = Sy / vonMisesStress;
    
    // Maximum Shear Stress (MSS)
    const n_mss = Sy / (2 * tau_max);
    
    results.theories = {
      vonMises: {
        equivalentStress: vonMisesStress,
        n: n_vm
      },
      mss: {
        n: n_mss
      }
    };
  } else {
    // Brittle Theories (Coulomb-Mohr / Modified Mohr)
    // Handle fallback for Suc
    if (Suc == null || isNaN(Suc) || Suc <= 0) {
      Suc = 3 * Sut;
      sucWarning = true;
      results.sucWarning = true;
    }

    let n_cm = 0;
    
    // Coulomb-Mohr exact piecewise logic
    if (sigma_1 >= 0 && sigma_2 >= 0) {
      // Both tension
      n_cm = Sut / sigma_1;
    } else if (sigma_1 >= 0 && sigma_2 <= 0) {
      // Mixed
      // 1/n = sigma_1/Sut - sigma_2/Suc
      // Note: sigma_2 is negative, so -sigma_2 is positive
      const one_over_n = (sigma_1 / Sut) - (sigma_2 / Suc);
      n_cm = 1 / one_over_n;
    } else if (sigma_1 <= 0 && sigma_2 <= 0) {
      // Both compression
      n_cm = -(Suc / sigma_2);
    }

    results.theories = {
      coulombMohr: {
        n: n_cm,
        usedSuc: Suc,
      }
    };
  }

  return results;
}
