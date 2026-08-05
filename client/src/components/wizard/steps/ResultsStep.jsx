import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { BlockMath, InlineMath } from 'react-katex';
import { calculateFullEndurance } from '../../../services/api';
import {
  S_e_prime, k_a, k_b, k_c, k_d, k_e, k_f, S_e,
  SE_FULL_FORMULA, seResultFormula,
} from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

export default function ResultsStep({ wizardData, updateData }) {
  const { unitSystem } = useMachineDesign();
  const [result, setResult] = useState(wizardData.results);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (result) return;

    const { baseSe, ka, kb, kc, kd, ke, kf } = wizardData;
    if (!baseSe || !ka || !kb || !kc || !kd || !ke || !kf) return;

    setLoading(true);
    calculateFullEndurance({
      Se_prime_MPa: baseSe.Se_prime_MPa,
      ka: ka.ka,
      kb: kb.kb,
      kc: kc.kc,
      kd: kd.kd,
      ke: ke.ke,
      kf: kf.kf,
    })
      .then(data => {
        setResult(data);
        updateData('results', data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [wizardData]);

  if (loading) {
    return (
      <div className="step-card text-center py-12">
        <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-400">Computing final endurance limit...</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="step-card">
        <p className="text-slate-400">Please complete all previous steps first.</p>
      </div>
    );
  }

  const material = wizardData.material;
  const isNonFerrous = ['aluminum', 'titanium', 'copper'].includes(material?.category);

  return (
    <div className="step-card space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <CheckCircle2 className="w-7 h-7 text-emerald-400 flex-shrink-0 mt-0.5" />
        <div>
          <h2 className="text-xl font-bold text-white mb-1">
            {isNonFerrous ? 'Modified Fatigue Strength' : 'Modified Endurance Limit'} — Se
          </h2>
          <p className="text-sm text-slate-400">
            Material: {material?.name} ({material?.condition})
          </p>
        </div>
      </div>

      {/* Big result */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-blue-500/10 to-violet-500/10 border border-emerald-500/20">
        <div className="text-center">
          <div className="text-sm text-slate-400 mb-2 font-medium">
            {isNonFerrous ? 'Modified Fatigue Strength' : 'Modified Endurance Limit'}
          </div>
          <div className="flex items-baseline justify-center gap-3">
            <span className="text-5xl font-bold text-white font-mono">
              {unitSystem === 'metric' ? result.Se_MPa : result.Se_kpsi}
            </span>
            <span className="text-xl text-slate-300">{unitSystem === 'metric' ? 'MPa' : 'kpsi'}</span>
          </div>
          <div className="text-sm text-slate-400 mt-1">
            ({unitSystem === 'metric' ? result.Se_kpsi + ' kpsi' : result.Se_MPa + ' MPa'})
          </div>
        </div>

        {/* Formula */}
        <div className="mt-5 p-4 rounded-xl bg-black/20 border border-white/5">
          <BlockMath math={SE_FULL_FORMULA} />
          <div className="mt-2">
            <BlockMath math={seResultFormula(
              wizardData.ka.ka, wizardData.kb.kb, wizardData.kc.kc,
              wizardData.kd.kd, wizardData.ke.ke, wizardData.kf.kf,
              unitSystem === 'metric' ? wizardData.baseSe.Se_prime_MPa : wizardData.baseSe.Se_prime_kpsi, 
              unitSystem === 'metric' ? result.Se_MPa : result.Se_kpsi
            )} />
          </div>
        </div>
      </div>

      {/* Breakdown table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left py-2 px-3 text-slate-400 font-medium">Factor</th>
              <th className="text-right py-2 px-3 text-slate-400 font-medium">Value</th>
              <th className="text-left py-2 px-3 text-slate-400 font-medium">Description</th>
            </tr>
          </thead>
          <tbody>
            {/* Se' */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={S_e_prime} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">
                {unitSystem === 'metric' ? wizardData.baseSe.Se_prime_MPa : wizardData.baseSe.Se_prime_kpsi} <span className="text-xs text-slate-400">{unitSystem === 'metric' ? 'MPa' : 'kpsi'}</span>
              </td>
              <td className="py-3 px-3 text-slate-300">
                {isNonFerrous
                  ? `Fatigue strength at ${material?.fatigueCycles || '5×10⁸'} cycles (from database)`
                  : wizardData.baseSe.capped
                    ? `Base endurance limit (capped at ${unitSystem === 'metric' ? '700 MPa' : '100 kpsi'})`
                    : `Base endurance limit (0.5 × ${unitSystem === 'metric' ? material?.Sut_MPa + ' MPa' : material?.Sut_kpsi + ' kpsi'})`
                }
              </td>
            </tr>

            {/* ka */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={k_a} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">{wizardData.ka.ka}</td>
              <td className="py-3 px-3 text-slate-300">
                Surface: {wizardData.ka.surfaceLabel}
              </td>
            </tr>

            {/* kb */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={k_b} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">{wizardData.kb.kb}</td>
              <td className="py-3 px-3 text-slate-300">
                Size: {wizardData.kb.loadType === 'axial' ? 'axial (1.0)' : `de = ${wizardData.kb.de} ${wizardData.kb.unit}`}
              </td>
            </tr>

            {/* kc */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={k_c} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">{wizardData.kc.kc}</td>
              <td className="py-3 px-3 text-slate-300">
                Load: {wizardData.kc.loadType}
              </td>
            </tr>

            {/* kd */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={k_d} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">{wizardData.kd.kd}</td>
              <td className="py-3 px-3 text-slate-300">
                Temperature: {wizardData.kd.temperature_C}°C ({wizardData.kd.temperature_F}°F)
              </td>
            </tr>

            {/* ke */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={k_e} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">{wizardData.ke.ke}</td>
              <td className="py-3 px-3 text-slate-300">
                Reliability: {wizardData.ke.reliability}%
              </td>
            </tr>

            {/* kf */}
            <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
              <td className="py-3 px-3 font-mono text-blue-300">
                <InlineMath math={k_f} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-white">{wizardData.kf.kf}</td>
              <td className="py-3 px-3 text-slate-300">
                Miscellaneous{wizardData.kf.note ? `: ${wizardData.kf.note}` : ' (default)'}
              </td>
            </tr>

            {/* Se — final */}
            <tr className="bg-emerald-500/5">
              <td className="py-3 px-3 font-mono text-emerald-300 font-bold">
                <InlineMath math={S_e} />
              </td>
              <td className="py-3 px-3 text-right font-mono text-emerald-300 font-bold">
                {unitSystem === 'metric' ? result.Se_MPa : result.Se_kpsi} <span className="text-xs font-normal text-slate-400">{unitSystem === 'metric' ? 'MPa' : 'kpsi'}</span>
              </td>
              <td className="py-3 px-3 text-emerald-300 font-medium">
                {isNonFerrous ? 'Modified fatigue strength' : 'Modified endurance limit'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {isNonFerrous && (
        <div className="warning-banner">
          <span className="text-amber-400 flex-shrink-0">⚠</span>
          <p>
            This value represents modified fatigue strength at {material?.fatigueCycles || '5×10⁸'} cycles,
            not a true infinite-life endurance limit. The S-N curve for {material?.category} alloys
            continues to decline — design for a specific cycle count.
          </p>
        </div>
      )}
    </div>
  );
}
