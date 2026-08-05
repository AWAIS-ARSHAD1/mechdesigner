/**
 * stress.js — Static Stress Engine
 * ══════════════════════════════════════════════════════════
 * Calculates nominal stresses and theoretical stress
 * concentration factors (Kt) based on geometric features.
 */

// ─── Nominal Stress Calculations ──────────────────────────

/**
 * Calculates nominal stress for a given cross section.
 * @param {Object} section - { type: 'solid_circular'|'solid_rectangular', D, b, h }
 * @param {Object} loads - { axial_N, bending_Nm, torsion_Nm, shear_N }
 * @param {string} unitSystem - 'metric' or 'imperial'
 * @returns {Object} Stresses in MPa { sigma_x, tau_xy }
 */
export function calculateNominalStresses(section, loads, unitSystem = 'metric') {
  let A = 0, I = 0, c = 0, J = 0;
  
  if (section.type === 'solid_circular') {
    const r = section.D / 2;
    A = Math.PI * r * r;
    I = (Math.PI * Math.pow(r, 4)) / 4;
    c = r;
    J = (Math.PI * Math.pow(r, 4)) / 2;
  } else if (section.type === 'solid_rectangular') {
    A = section.b * section.h;
    I = (section.b * Math.pow(section.h, 3)) / 12;
    c = section.h / 2;
  }

  let sigma_axial_MPa = 0;
  if (loads.axial_N && A > 0) {
    sigma_axial_MPa = loads.axial_N / A;
  }

  let sigma_bending_MPa = 0;
  if (loads.bending_Nm && I > 0) {
    const moment = unitSystem === 'metric' ? loads.bending_Nm * 1000 : loads.bending_Nm;
    sigma_bending_MPa = (moment * c) / I;
  }

  let tau_torsion_MPa = 0;
  if (loads.torsion_Nm && section.type === 'solid_circular' && J > 0) {
    const torque = unitSystem === 'metric' ? loads.torsion_Nm * 1000 : loads.torsion_Nm;
    tau_torsion_MPa = (torque * c) / J;
  } else if (loads.torsion_Nm && section.type === 'solid_rectangular') {
    // simplified assumption for narrow rectangles
    const torque = unitSystem === 'metric' ? loads.torsion_Nm * 1000 : loads.torsion_Nm;
    tau_torsion_MPa = torque / (0.208 * section.b * Math.pow(section.h, 2)); 
  }

  let tau_transverse_MPa = 0;
  if (loads.shear_N && A > 0) {
    if (section.type === 'solid_circular') {
      tau_transverse_MPa = (4 * loads.shear_N) / (3 * A);
    } else if (section.type === 'solid_rectangular') {
      tau_transverse_MPa = (3 * loads.shear_N) / (2 * A);
    }
  }

  return {
    sigma_axial_MPa,
    sigma_bending_MPa,
    tau_torsion_MPa,
    tau_transverse_MPa,
  };
}

// ─── Geometric Stress Concentration (Kt) ──────────────────

/**
 * Calculates theoretical stress concentration factors (Kt)
 * @param {string} geometry - 'shouldered_shaft', 'grooved_shaft', 'hole_in_plate'
 * @param {Object} dims - { D, d, r } for shafts; { w, d } for plate with hole
 * @returns {Object} { Kt_axial, Kt_bending, Kt_torsion }
 */
export function calculateKt(geometry, dims) {
  let Kt_axial = 1.0;
  let Kt_bending = 1.0;
  let Kt_torsion = 1.0;

  if (geometry === 'shouldered_shaft') {
    const { D, d, r } = dims;
    const ratio = D / d;
    const rd = r / d;
    
    // Bending
    let A_bend = 0.946 - 0.057 * ratio + 0.134 * Math.pow(ratio, 2);
    let b_bend = -0.314 - 0.046 * ratio + 0.032 * Math.pow(ratio, 2);
    Kt_bending = A_bend * Math.pow(rd, b_bend);

    // Axial
    let A_axial = 1.01 + 0.15 * ratio - 0.08 * Math.pow(ratio, 2);
    let b_axial = -0.19 - 0.06 * ratio + 0.02 * Math.pow(ratio, 2);
    Kt_axial = A_axial * Math.pow(rd, b_axial);

    // Torsion
    let A_tor = 0.88 + 0.03 * ratio + 0.04 * Math.pow(ratio, 2);
    let b_tor = -0.22 - 0.05 * ratio + 0.02 * Math.pow(ratio, 2);
    Kt_torsion = A_tor * Math.pow(rd, b_tor);

  } else if (geometry === 'grooved_shaft') {
    const { D, d, r } = dims; 
    const ratio = D / d;
    const rd = r / d;

    // Bending
    let A_bend = 0.932 - 0.015 * ratio + 0.106 * Math.pow(ratio, 2);
    let b_bend = -0.322 - 0.026 * ratio + 0.018 * Math.pow(ratio, 2);
    Kt_bending = A_bend * Math.pow(rd, b_bend);

    // Axial
    let A_axial = 1.04 + 0.08 * ratio - 0.03 * Math.pow(ratio, 2);
    let b_axial = -0.24 - 0.05 * ratio + 0.01 * Math.pow(ratio, 2);
    Kt_axial = A_axial * Math.pow(rd, b_axial);

    // Torsion
    let A_tor = 0.89 + 0.02 * ratio + 0.03 * Math.pow(ratio, 2);
    let b_tor = -0.23 - 0.03 * ratio + 0.01 * Math.pow(ratio, 2);
    Kt_torsion = A_tor * Math.pow(rd, b_tor);

  } else if (geometry === 'hole_in_plate') {
    const { w, d } = dims; 
    const dw = d / w;
    
    // Axial (Tension)
    Kt_axial = 3.0 - 3.13 * dw + 3.66 * Math.pow(dw, 2) - 1.53 * Math.pow(dw, 3);
    
    // Bending (In-plane)
    Kt_bending = 2.0 - 0.5 * dw + 0.25 * Math.pow(dw, 2);
    
    Kt_torsion = 1.0;
  }

  return {
    Kt_axial: Math.max(1.0, Kt_axial),
    Kt_bending: Math.max(1.0, Kt_bending),
    Kt_torsion: Math.max(1.0, Kt_torsion),
  };
}
