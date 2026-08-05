import { useEffect, useState } from 'react';
import { Info, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { BlockMath, InlineMath } from 'react-katex';
import { calculateBaseEndurance } from '../../../services/api';
import {
  CYCLES_10_0, CYCLES_10_3, CYCLES_10_6,
  Sf_eq, N_var, Sf_aN_b, a_var, b_var, f_var, fSut,
  SIGMA_REV, CYCLE_LIFE_FORMULA, BASQUIN_A, BASQUIN_B,
  F_APPROX, SE_PRIME_PIECEWISE, BASQUIN_AB_INLINE,
  k_a, S_e_prime, S_e,
} from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

const NON_FERROUS = ['aluminum', 'titanium', 'copper'];

export default function BaseEnduranceStep({ wizardData, updateData, goNext }) {
  const { unitSystem } = useMachineDesign();
  const [result, setResult] = useState(wizardData.baseSe);
  const [loading, setLoading] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);
  const material = wizardData.material;

  useEffect(() => {
    if (!material) return;
    if (result) return; // already calculated

    setLoading(true);
    calculateBaseEndurance({
      Sut_MPa: material.Sut_MPa,
      category: material.category,
      fatigueStrength_MPa: material.fatigueStrength_MPa || null,
      fatigueCycles: material.fatigueCycles || null,
    })
      .then(data => {
        setResult(data);
        updateData('baseSe', data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [material]);

  if (!material) {
    return (
      <div className="step-card">
        <p className="text-slate-400">Please select a material first.</p>
      </div>
    );
  }

  const isNonFerrous = NON_FERROUS.includes(material.category);

  return (
    <div className="step-card space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Base Endurance Limit — Se′</h2>
        <p className="text-sm text-slate-400">
          Selected: <span className="text-white font-medium">{material.name}</span>{' '}
          ({material.condition}) — Sut = {unitSystem === 'metric' ? `${material.Sut_MPa} MPa` : `${material.Sut_kpsi} kpsi`}
        </p>
      </div>

      {/* Non-ferrous warning */}
      {isNonFerrous && (
        <div className="warning-banner">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-300 mb-1">Non-Ferrous Material</p>
            <p>
              This material does not exhibit a true infinite-life endurance limit. The value shown
              is the <strong>fatigue strength at {material.fatigueCycles || '5×10⁸'} cycles</strong> from
              the material database — not computed via the 0.5×Sut steel approximation.
              The Marin modification factors can still be applied to adjust for real-world conditions.
            </p>
          </div>
        </div>
      )}

      {/* Explanation panel */}
      <div className="info-panel">
        <button
          onClick={() => setShowExplanation(!showExplanation)}
          className="flex items-center gap-2 w-full text-left font-medium text-sky-300 mb-1"
        >
          <Info size={16} />
          What is the S-N Curve and Base Endurance Limit?
          {showExplanation ? <ChevronUp size={16} className="ml-auto" /> : <ChevronDown size={16} className="ml-auto" />}
        </button>
        {showExplanation && (
          <div className="mt-2 space-y-4 text-sky-200/80 text-sm">
            {/* New SVG placeholder */}
            <div className="bg-slate-900/50 rounded-xl p-4 border border-sky-500/20 text-center">
              <svg viewBox="0 0 400 200" className="w-full h-auto max-w-md mx-auto opacity-80" stroke="currentColor" fill="none">
                {/* Axes */}
                <line x1="40" y1="160" x2="380" y2="160" strokeWidth="2" stroke="#64748b" />
                <line x1="40" y1="160" x2="40" y2="20" strokeWidth="2" stroke="#64748b" />
                <text x="210" y="190" fill="#94a3b8" fontSize="12" textAnchor="middle">Number of Cycles, N (log scale)</text>
                <text x="20" y="90" fill="#94a3b8" fontSize="12" textAnchor="middle" transform="rotate(-90, 20, 90)">Fatigue Strength, S (log scale)</text>
                
                {/* Curve */}
                <path d="M 40 40 L 150 70 L 260 120 L 380 120" stroke="#38bdf8" strokeWidth="3" strokeLinejoin="round" />
                
                {/* Points / Labels */}
                <circle cx="150" cy="70" r="4" fill="#38bdf8" />
                <text x="150" y="60" fill="#cbd5e1" fontSize="10" textAnchor="middle">10³</text>
                <circle cx="260" cy="120" r="4" fill="#38bdf8" />
                <text x="260" y="140" fill="#cbd5e1" fontSize="10" textAnchor="middle">10⁶</text>
                
                {/* Regions */}
                <text x="95" y="100" fill="#64748b" fontSize="10" textAnchor="middle">Low Cycle</text>
                <text x="205" y="100" fill="#64748b" fontSize="10" textAnchor="middle">Finite Life</text>
                <text x="320" y="105" fill="#64748b" fontSize="10" textAnchor="middle">Infinite Life</text>
              </svg>
              <div className="text-[10px] text-sky-400/60 mt-2 italic">
                <a 
                  href="https://en.wikipedia.org/wiki/Fatigue_(material)#S-N_curve"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-sky-300 transition-colors underline"
                >
                  Reference: Shigley's Mechanical Engineering Design, 11th Ed. (View real-world S-N curves)
                </a>
              </div>
            </div>

            <ul className="list-disc list-inside space-y-2">
              <li>
                <strong>Low-Cycle Fatigue (<InlineMath math={CYCLES_10_0} /> to <InlineMath math={CYCLES_10_3} /> cycles):</strong> Failure is characterized by macroscopic plastic deformation.
              </li>
              <li>
                <strong>High-Cycle Fatigue (Finite Life, <InlineMath math={CYCLES_10_3} /> to <InlineMath math={CYCLES_10_6} /> cycles):</strong> Material fails after a specific number of cycles. The fatigue strength <InlineMath math={Sf_eq} /> at <InlineMath math={N_var} /> cycles is modeled by the equation <InlineMath math={Sf_aN_b} />.
                <div className="mt-2 text-xs text-amber-300/80 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                  <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5" />
                  Note: The constants <InlineMath math={a_var} /> and <InlineMath math={b_var} /> here are specific to the S-N curve and are <strong>different</strong> from the <InlineMath math={BASQUIN_AB_INLINE} /> values used in the surface condition factor (<InlineMath math={k_a} />).
                </div>
              </li>
              <li>
                <strong>Cycle Life Calculation:</strong> If a completely reversed stress <InlineMath math={SIGMA_REV} /> is known, the expected cycle life <InlineMath math={N_var} /> in the finite region can be approximated using:
                <div className="my-2 p-2 bg-white/5 rounded">
                  <BlockMath math={CYCLE_LIFE_FORMULA} />
                </div>
                <div className="my-3 space-y-2 text-slate-300 bg-black/20 p-3 rounded-lg border border-white/5">
                  <p>
                    For steels, these constants are determined by boundary conditions at <InlineMath math={CYCLES_10_3} /> cycles (<InlineMath math={fSut} />) and <InlineMath math={CYCLES_10_6} /> cycles (<InlineMath math={S_e} />):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-center py-1">
                    <BlockMath math={BASQUIN_A} />
                    <BlockMath math={BASQUIN_B} />
                  </div>
                  <div className="text-xs text-slate-400 mt-2">
                    Where <InlineMath math={f_var} /> is the fatigue strength fraction at <InlineMath math={CYCLES_10_3} /> cycles. For steels, it can be approximated using Shigley's empirical formula:
                    <div className="mt-1.5 text-center text-sky-200/80">
                      <InlineMath math={F_APPROX} />
                    </div>
                  </div>
                </div>
              </li>
              <li>
                <strong>Infinite Life (Endurance Limit, &gt; <InlineMath math={CYCLES_10_6} /> cycles):</strong> For steels, the curve flattens. If operating stresses remain below <InlineMath math={S_e_prime} />, the material has an infinite theoretical life.
              </li>
            </ul>

            <p className="mt-4">
              The <strong>0.5 × Sut approximation</strong> is an empirical estimate: for steels with Sut ≤ 1400 MPa (200 kpsi), the uncorrected endurance limit is approximately half the ultimate tensile strength. For higher-strength steels, Se′ is capped at 700 MPa (100 kpsi).
            </p>

            {!isNonFerrous && (
              <div className="mt-2 p-3 rounded-lg bg-white/5 border border-white/5">
                <BlockMath math={SE_PRIME_PIECEWISE} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Result */}
      {loading && (
        <div className="text-center py-6">
          <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <span className="text-slate-400 text-sm">Calculating...</span>
        </div>
      )}

      {result && (
        <div className="p-5 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3 mb-3">
            <span className="text-sm text-slate-400 font-medium">
              {isNonFerrous ? 'Fatigue Strength:' : "Se′ ="}
            </span>
            <span className="text-3xl font-bold text-white font-mono">
              {unitSystem === 'metric' ? result.Se_prime_MPa : result.Se_prime_kpsi}
            </span>
            <span className="text-lg text-slate-300">{unitSystem === 'metric' ? 'MPa' : 'kpsi'}</span>
          </div>

          <div className="text-sm text-slate-300 leading-relaxed">
            {result.explanation}
          </div>

          {result.capped && (
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 px-3 py-2 rounded-lg">
              <AlertTriangle size={14} />
              High-strength cap applied — Se′ limited to {unitSystem === 'metric' ? '700 MPa' : '100 kpsi'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
