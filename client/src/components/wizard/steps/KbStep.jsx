import { useState, useEffect } from 'react';
import { Info } from 'lucide-react';
import { BlockMath, InlineMath } from 'react-katex';
import { calculateEquivalentDiameter, calculateKb } from '../../../services/api';
import { k_b, d_e, KB_FORMULA_METRIC, KB_FORMULA_IMPERIAL } from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

const SECTION_TYPES = [
  { id: 'rotatingRound',    label: 'Rotating Round',     formula: 'de = D', desc: 'Standard rotating shaft — most common case.' },
  { id: 'nonRotatingRound', label: 'Non-Rotating Round',  formula: 'de = 0.370 × D', desc: 'Stationary round section under bending (non-uniform stress gradient).' },
  { id: 'rectangular',      label: 'Rectangular (h × b)', formula: 'de = 0.808 × √(h·b)', desc: 'Rectangular cross-section under bending.' },
];

export default function KbStep({ wizardData, updateData, goNext }) {
  const { unitSystem } = useMachineDesign();
  const unit = unitSystem === 'metric' ? 'mm' : 'in';
  const [sectionType, setSectionType] = useState(wizardData.kb?.sectionType || 'rotatingRound');
  const [D, setD] = useState(wizardData.kb?.D || '');
  const [h, setH] = useState(wizardData.kb?.h || '');
  const [b, setB] = useState(wizardData.kb?.b || '');
  const [loadType, setLoadType] = useState(wizardData.kb?.loadType || 'bending');
  const [equivResult, setEquivResult] = useState(null);
  const [result, setResult] = useState(wizardData.kb);
  const [loading, setLoading] = useState(false);

  const handleCalculate = async () => {
    setLoading(true);
    try {
      // Step 1: calculate equivalent diameter
      let de;
      if (loadType === 'axial') {
        // kb = 1 for axial, but still track dimensions
        de = parseFloat(D) || 0;
      } else {
        const eqBody = { sectionType };
        if (sectionType === 'rectangular') {
          eqBody.h = parseFloat(h);
          eqBody.b = parseFloat(b);
        } else {
          eqBody.D = parseFloat(D);
        }
        const eqData = await calculateEquivalentDiameter(eqBody);
        setEquivResult(eqData);
        de = eqData.de;
      }

      // Step 2: calculate kb
      const kbData = await calculateKb({ de_mm: de, loadType, unit });
      const fullData = {
        ...kbData,
        sectionType,
        loadType,
        unit,
        D: parseFloat(D) || null,
        h: parseFloat(h) || null,
        b: parseFloat(b) || null,
        de,
      };
      setResult(fullData);
      updateData('kb', fullData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const canCalculate =
    loadType === 'axial' ||
    (sectionType === 'rectangular' ? (h && b) : D);

  return (
    <div className="step-card space-y-5">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">
            <InlineMath math={k_b} /> — Size Factor
          </h2>
          <p className="text-sm text-slate-400">
            Larger parts have a higher probability of containing a critical flaw in the
            highly stressed region, reducing fatigue strength.
          </p>
        </div>
      </div>

      {/* Info panel */}
      <div className="info-panel">
        <div className="flex items-start gap-2">
          <Info size={16} className="flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p>
              The size factor <InlineMath math={k_b} /> corrects for the difference between
              the standard test specimen (≈ 7.6 mm or 0.3 in dia.) and the actual part size:
            </p>
            <div className="p-3 rounded-lg bg-white/5 border border-white/5 overflow-x-auto text-sm">
              <BlockMath math={unit === 'mm' ? KB_FORMULA_METRIC : KB_FORMULA_IMPERIAL} />
            </div>
            <p className="text-xs text-sky-300/70">
              For non-round or non-rotating sections, an equivalent diameter <InlineMath math={d_e} /> is
              computed first to account for the different stress gradient.
            </p>
          </div>
        </div>
      </div>

      {/* Loading type */}
      <div>
        <p className="text-sm font-medium text-slate-300 mb-2">Loading type for this factor:</p>
        <div className="flex gap-2">
          {['bending', 'torsion', 'axial'].map(lt => (
            <button
              key={lt}
              onClick={() => { setLoadType(lt); setResult(null); setEquivResult(null); }}
              className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${
                loadType === lt
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  : 'glass-button text-slate-300'
              }`}
            >
              {lt}
            </button>
          ))}
        </div>
        {loadType === 'axial' && (
          <p className="text-xs text-emerald-400 mt-2">
            For axial loading, <InlineMath math={k_b} /> = 1 regardless of size.
          </p>
        )}
      </div>

      {/* Section type & dimensions (only for bending/torsion) */}
      {loadType !== 'axial' && (
        <>
          <div>
            <p className="text-sm font-medium text-slate-300 mb-2">Cross-section type:</p>
            <div className="grid gap-2">
              {SECTION_TYPES.map(st => (
                <button
                  key={st.id}
                  onClick={() => { setSectionType(st.id); setResult(null); setEquivResult(null); }}
                  className={`flex flex-col p-3 rounded-xl text-left transition-all ${
                    sectionType === st.id
                      ? 'bg-blue-500/15 border border-blue-500/30'
                      : 'glass-button'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-sm">{st.label}</span>
                    <span className="text-xs font-mono text-blue-300/70">{st.formula}</span>
                  </div>
                  <span className="text-xs text-slate-400 mt-0.5">{st.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-300 mb-2">
              {sectionType === 'rectangular' ? `Section dimensions (${unit}):` : `Diameter (${unit}):`}
            </p>
            {sectionType === 'rectangular' ? (
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs text-slate-400 mb-1 block">Height h</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={h}
                    onChange={e => { setH(e.target.value); setResult(null); }}
                    placeholder={`h (${unit})`}
                    className="glass-input w-full"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-slate-400 mb-1 block">Width b</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={b}
                    onChange={e => { setB(e.target.value); setResult(null); }}
                    placeholder={`b (${unit})`}
                    className="glass-input w-full"
                  />
                </div>
              </div>
            ) : (
              <input
                type="number"
                min="0"
                step="0.1"
                value={D}
                onChange={e => { setD(e.target.value); setResult(null); }}
                placeholder={`D (${unit})`}
                className="glass-input w-full max-w-xs"
              />
            )}
          </div>
        </>
      )}

      {/* Calculate button */}
      {(loadType === 'axial' || canCalculate) && !result && (
        <button
          onClick={handleCalculate}
          disabled={loading}
          className="primary-gradient px-6 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50"
        >
          {loading ? 'Calculating...' : 'Calculate kb'}
        </button>
      )}

      {/* Equivalent diameter result */}
      {equivResult && loadType !== 'axial' && (
        <div className="p-3 rounded-xl bg-white/5 border border-white/5 text-sm animate-fade-in">
          <span className="text-slate-400">Equivalent diameter: </span>
          <span className="font-mono text-white">{equivResult.formula}</span>
        </div>
      )}

      {/* Final result */}
      {result && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3 mb-2">
            <span className="factor-badge">
              <InlineMath math={k_b} /> = {result.kb}
            </span>
            {result.range && (
              <span className="text-xs text-slate-400">Range: {result.range}</span>
            )}
          </div>
          <p className="text-sm text-slate-300 mt-2">{result.explanation}</p>
        </div>
      )}
    </div>
  );
}
