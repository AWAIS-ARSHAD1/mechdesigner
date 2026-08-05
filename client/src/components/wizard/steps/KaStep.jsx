import { useState } from 'react';
import { Info } from 'lucide-react';
import { BlockMath, InlineMath } from 'react-katex';
import { calculateKa } from '../../../services/api';
import { k_a, KA_FORMULA, kaResultFormula } from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

const FINISHES = [
  { id: 'ground',    label: 'Ground',               desc: 'Smooth finish, typically Ra ≤ 0.4 μm. Highest fatigue resistance.' },
  { id: 'machined',  label: 'Machined / Cold-Drawn', desc: 'Standard machining or cold-drawing. Most common shop finish.' },
  { id: 'hotRolled', label: 'Hot-Rolled',            desc: 'Mill scale surface from hot rolling. Rougher, with oxide layer.' },
  { id: 'asForged',  label: 'As-Forged',             desc: 'Roughest surface from forging. Significant surface irregularities.' },
];

export default function KaStep({ wizardData, updateData, goNext }) {
  const { unitSystem } = useMachineDesign();
  const [selected, setSelected] = useState(wizardData.ka?.surfaceFinish || null);
  const [result, setResult] = useState(wizardData.ka);
  const [loading, setLoading] = useState(false);
  const material = wizardData.material;
  const isMetric = unitSystem === 'metric';
  const Sut = isMetric ? material.Sut_MPa : material.Sut_kpsi;

  const handleSelect = async (finishId) => {
    setSelected(finishId);
    setLoading(true);
    try {
      const data = await calculateKa({
        surfaceFinish: finishId,
        Sut: Sut,
        unitSystem: unitSystem
      });
      const fullData = { ...data, surfaceFinish: finishId };
      setResult(fullData);
      updateData('ka', fullData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="step-card space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">
          <InlineMath math={k_a} /> — Surface Condition Factor
        </h2>
        <p className="text-sm text-slate-400">
          Surface finish directly affects fatigue life. Rougher surfaces create stress concentrations
          that act as crack initiation sites.
        </p>
      </div>

      {/* Info panel */}
      <div className="info-panel">
        <div className="flex items-start gap-2">
          <Info size={16} className="flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p>
              The surface factor <InlineMath math={k_a} /> accounts for the difference between the
              test specimen's polished surface and the actual part's surface condition. It is calculated using:
            </p>
            <div className="p-3 rounded-lg bg-white/5 border border-white/5">
              <BlockMath math={KA_FORMULA} />
            </div>
            <p className="text-xs text-sky-300/70">
              where <InlineMath math={String.raw`a`} /> and <InlineMath math={String.raw`b`} /> are empirical constants
              from Shigley's Table 6-2, dependent on the surface finish.
            </p>
          </div>
        </div>
      </div>

      {/* Surface finish selection */}
      <div>
        <p className="text-sm font-medium text-slate-300 mb-3">
          What surface finish does the part have?
        </p>
        <div className="grid gap-2">
          {FINISHES.map(finish => (
            <button
              key={finish.id}
              onClick={() => handleSelect(finish.id)}
              className={`flex flex-col p-4 rounded-xl text-left transition-all ${
                selected === finish.id
                  ? 'bg-blue-500/15 border border-blue-500/30'
                  : 'glass-button'
              }`}
            >
              <span className="font-semibold text-white text-sm">{finish.label}</span>
              <span className="text-xs text-slate-400 mt-0.5">{finish.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Result */}
      {loading && (
        <div className="text-center py-4">
          <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      )}

      {result && !loading && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3 mb-2">
            <span className="factor-badge">
              <InlineMath math={k_a} /> = {result.ka}
            </span>
          </div>
          <div className="text-sm text-slate-300 font-mono mt-2">
            <BlockMath math={kaResultFormula(result.a, Sut, result.b, result.ka)} />
          </div>
          <p className="text-xs text-slate-400 mt-1">{result.surfaceLabel}</p>
        </div>
      )}
    </div>
  );
}
