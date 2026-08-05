import { useState } from 'react';
import { Info } from 'lucide-react';
import { InlineMath } from 'react-katex';
import { calculateKc } from '../../../services/api';
import { k_c, kcValue, KC_DISTORTION_RATIO } from '../../../constants/formulas';

const LOAD_TYPES = [
  { id: 'bending', label: 'Bending', kc: '1.0',  desc: 'The reference loading — endurance limit tests are conducted under reversed bending.' },
  { id: 'axial',   label: 'Axial',   kc: '0.85', desc: 'Uniform stress distribution (no stress gradient), slightly more severe than bending.' },
  { id: 'torsion', label: 'Torsion', kc: '0.59', desc: 'Shear-dominated loading — converts the bending-based endurance limit to a shear basis.' },
];

export default function KcStep({ wizardData, updateData }) {
  const [selected, setSelected] = useState(wizardData.kc?.loadType || null);
  const [result, setResult] = useState(wizardData.kc);
  const [loading, setLoading] = useState(false);

  const handleSelect = async (loadType) => {
    setSelected(loadType);
    setLoading(true);
    try {
      const data = await calculateKc({ loadType });
      const fullData = { ...data, loadType };
      setResult(fullData);
      updateData('kc', fullData);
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
          <InlineMath math={k_c} /> — Load Factor
        </h2>
        <p className="text-sm text-slate-400">
          The standard endurance limit test uses rotating bending. If the actual loading
          is different, a correction factor is applied.
        </p>
      </div>

      {/* Info */}
      <div className="info-panel">
        <div className="flex items-start gap-2">
          <Info size={16} className="flex-shrink-0 mt-0.5" />
          <p>
            Since Se′ is measured under reversed bending, other load types need a correction:
            axial loading uses <InlineMath math={kcValue('0.85')} /> and torsion uses{' '}
            <InlineMath math={kcValue('0.59')} /> (from the distortion-energy theory
            ratio <InlineMath math={KC_DISTORTION_RATIO} />, rounded to 0.59).
          </p>
        </div>
      </div>

      {/* Load type selection */}
      <div>
        <p className="text-sm font-medium text-slate-300 mb-3">
          What is the primary loading on this part?
        </p>
        <div className="grid gap-2">
          {LOAD_TYPES.map(lt => (
            <button
              key={lt.id}
              onClick={() => handleSelect(lt.id)}
              className={`flex items-center justify-between p-4 rounded-xl text-left transition-all ${
                selected === lt.id
                  ? 'bg-blue-500/15 border border-blue-500/30'
                  : 'glass-button'
              }`}
            >
              <div>
                <span className="font-semibold text-white text-sm">{lt.label}</span>
                <p className="text-xs text-slate-400 mt-0.5">{lt.desc}</p>
              </div>
              <span className="font-mono text-blue-300 text-sm ml-4 flex-shrink-0">
                <InlineMath math={kcValue(lt.kc)} />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Result */}
      {result && !loading && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3">
            <span className="factor-badge">
              <InlineMath math={k_c} /> = {result.kc}
            </span>
          </div>
          <p className="text-sm text-slate-300 mt-2">{result.explanation}</p>
        </div>
      )}
    </div>
  );
}
