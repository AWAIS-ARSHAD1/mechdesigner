import { useState } from 'react';
import { Info, ShieldCheck } from 'lucide-react';
import { InlineMath } from 'react-katex';
import { calculateKe } from '../../../services/api';
import { k_e, S_e_prime, z_a, KE_FORMULA } from '../../../constants/formulas';

const RELIABILITY_OPTIONS = [
  { value: 50,      label: '50%',       desc: 'Mean value — 1 in 2 parts may fail before reaching Se.' },
  { value: 90,      label: '90%',       desc: 'Common for general machinery and non-critical applications.' },
  { value: 95,      label: '95%',       desc: 'Moderate reliability — a good default for coursework.' },
  { value: 99,      label: '99%',       desc: 'High reliability — critical industrial equipment.' },
  { value: 99.9,    label: '99.9%',     desc: 'Very high — aerospace and safety-critical components.' },
  { value: 99.99,   label: '99.99%',    desc: 'Extreme — nuclear, life-support systems.' },
  { value: 99.999,  label: '99.999%',   desc: 'Ultra-high — specialized applications.' },
  { value: 99.9999, label: '99.9999%',  desc: 'Near-absolute — theoretical limit.' },
];

export default function KeStep({ wizardData, updateData }) {
  const [selected, setSelected] = useState(wizardData.ke?.reliability ?? null);
  const [result, setResult] = useState(wizardData.ke);
  const [loading, setLoading] = useState(false);

  const handleSelect = async (reliability) => {
    setSelected(reliability);
    setLoading(true);
    try {
      const data = await calculateKe({ reliability });
      const fullData = { ...data, reliability };
      setResult(fullData);
      updateData('ke', fullData);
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
          <InlineMath math={k_e} /> — Reliability Factor
        </h2>
        <p className="text-sm text-slate-400">
          Published Se′ data represents the mean (50% failure rate). If you need
          higher confidence that the part will survive, ke reduces Se accordingly.
        </p>
      </div>

      {/* Info */}
      <div className="info-panel">
        <div className="flex items-start gap-2">
          <Info size={16} className="flex-shrink-0 mt-0.5" />
          <p>
            The standard endurance limit <InlineMath math={S_e_prime} /> represents a 50% reliability
            (meaning half the specimens would survive). To design for higher reliability, we apply <InlineMath math={k_e} />:
          </p>
          <div className="p-3 rounded-lg bg-white/5 border border-white/5 inline-block">
            <InlineMath math={KE_FORMULA} />, where <InlineMath math={z_a} /> is
            the normal distribution standard normal deviate for the desired reliability.
          </div>
        </div>
      </div>

      {/* Reliability options */}
      <div>
        <p className="text-sm font-medium text-slate-300 mb-3">
          What design reliability do you require?
        </p>
        <div className="grid gap-2">
          {RELIABILITY_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => handleSelect(opt.value)}
              className={`flex items-center justify-between p-3 rounded-xl text-left transition-all ${
                selected === opt.value
                  ? 'bg-blue-500/15 border border-blue-500/30'
                  : 'glass-button'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck size={16} className={selected === opt.value ? 'text-blue-400' : 'text-slate-500'} />
                <div>
                  <span className="font-semibold text-white text-sm">{opt.label}</span>
                  <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Result */}
      {result && !loading && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3 mb-2">
            <span className="factor-badge">
              <InlineMath math={k_e} /> = {result.ke}
            </span>
            <span className="text-xs text-slate-400">
              za = {result.za}
            </span>
          </div>
          <p className="text-sm text-slate-300 mt-2">{result.explanation}</p>
        </div>
      )}
    </div>
  );
}
