import { useState } from 'react';
import { Info, Thermometer, AlertTriangle } from 'lucide-react';
import { BlockMath, InlineMath } from 'react-katex';
import { calculateKd } from '../../../services/api';
import {
  k_d, T_F, S_e, S_ut,
  KD_POLYNOMIAL, KD_1000F, KD_537C, KD_RATIO_FORMULA,
} from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

const NON_FERROUS = ['aluminum', 'titanium', 'copper'];

export default function KdStep({ wizardData, updateData }) {
  const { unitSystem } = useMachineDesign();
  const unit = unitSystem === 'metric' ? 'C' : 'F';
  const material = wizardData.material;
  const isNonFerrous = material && NON_FERROUS.includes(material.category);

  const [temp, setTemp] = useState(wizardData.kd?.temperature_C ?? wizardData.kd?.temperature_F ?? 20);
  const [ratio, setRatio] = useState(wizardData.kd?.Sut_hot_ratio ?? '');
  const [result, setResult] = useState(wizardData.kd);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Determine if we're above room temperature
  const tempNum = parseFloat(temp) || 0;
  const isElevated = unit === 'C' ? tempNum > 20 : tempNum > 68;

  // Non-ferrous at elevated temp → need ratio input
  const needsRatio = isNonFerrous && isElevated;

  const handleCalculate = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = unit === 'C'
        ? { temperature_C: parseFloat(temp) }
        : { temperature_F: parseFloat(temp) };

      // Always pass category so backend knows the material type
      payload.category = material?.category || null;

      // Pass ratio for non-ferrous at elevated temp
      if (needsRatio && ratio !== '') {
        payload.Sut_hot_ratio = parseFloat(ratio);
      }

      const data = await calculateKd(payload);
      setResult(data);
      if (!data.error) {
        updateData('kd', data);
      } else {
        updateData('kd', null);
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Can the user calculate?
  const canCalculate = temp !== '' && (!needsRatio || (ratio !== '' && parseFloat(ratio) > 0));

  return (
    <div className="step-card space-y-5">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">
            <InlineMath math={k_d} /> — Temperature Factor
          </h2>
          <p className="text-sm text-slate-400">
            Elevated temperatures reduce both tensile strength and endurance limit.
            The temperature factor corrects Se for non-ambient operating conditions.
          </p>
        </div>
      </div>

      {/* Info — Ferrous: show polynomial */}
      {!needsRatio && (
        <div className="info-panel">
          <div className="flex items-start gap-2">
            <Info size={16} className="flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>
                At or below room temperature (~20°C / 70°F), <InlineMath math={k_d} /> = 1.
                For elevated temperatures, the fatigue strength typically decreases.
                The formula based on Fahrenheit temperature (<InlineMath math={T_F} />) is:
              </p>
              <div className="p-3 rounded-lg bg-white/5 border border-white/5 overflow-x-auto text-sm">
                <BlockMath math={KD_POLYNOMIAL} />
              </div>
              <p className="text-xs text-amber-300/80">
                ⚠ Valid up to <InlineMath math={KD_1000F} /> (<InlineMath math={KD_537C} />). Beyond this point, creep dominates and endurance limit equations are invalid.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Info — Non-ferrous at elevated temp: show ratio method */}
      {needsRatio && (
        <div className="info-panel">
          <div className="flex items-start gap-2">
            <Info size={16} className="flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>
                For non-ferrous materials ({material.category}), Shigley's steel polynomial is
                <strong> not valid</strong>. Instead, we use the <strong>Tensile Strength Ratio</strong> method:
              </p>
              <div className="p-3 rounded-lg bg-white/5 border border-white/5 overflow-x-auto text-sm">
                <BlockMath math={KD_RATIO_FORMULA} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Temperature input */}
      <div>
        <p className="text-sm font-medium text-slate-300 mb-2">
          Operating temperature (°{unit}):
        </p>
        <div className="flex items-center gap-3">
          <div className="relative max-w-xs">
            <Thermometer size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="number"
              min="-40"
              max="2000"
              step="5"
              value={temp}
              onChange={e => { setTemp(e.target.value); setResult(null); setError(null); }}
              className="glass-input w-full pl-10"
              placeholder={unit === 'C' ? '20' : '70'}
            />
          </div>
          <span className="text-sm text-slate-500">
            = {unit === 'C' ? `${((parseFloat(temp) || 0) * 9 / 5 + 32).toFixed(1)}°F` : `${(((parseFloat(temp) || 0) - 32) * 5 / 9).toFixed(1)}°C`}
          </span>
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap gap-2 mt-3">
          {(unit === 'C' ? [20, 100, 200, 300, 400, 500] : [70, 200, 400, 600, 800, 900]).map(t => (
            <button
              key={t}
              onClick={() => { setTemp(t); setResult(null); setError(null); }}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                parseInt(temp) === t
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  : 'glass-button text-slate-400'
              }`}
            >
              {t}°{unit}
            </button>
          ))}
        </div>

        {/* DBTT Warning */}
        {material && material.DBTT_C !== null && (
          <div className="mt-4">
            {(() => {
              const currentTempC = unit === 'C' ? tempNum : (tempNum - 32) * 5 / 9;
              if (currentTempC < material.DBTT_C) {
                return (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                    <div className="flex items-start gap-3">
                      <AlertTriangle size={20} className="text-red-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-semibold text-red-300">Ductile-to-Brittle Transition Warning</div>
                        <p className="text-sm mt-1 text-slate-300">
                          The operating temperature ({currentTempC.toFixed(1)}°C) is below the material's DBTT ({material.DBTT_C}°C). 
                          This material may exhibit brittle fracture characteristics and low impact toughness at this temperature.
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        )}
      </div>

      {/* Non-ferrous ratio input — only when non-ferrous + elevated temp */}
      {needsRatio && (
        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium text-slate-300 mb-2">
              Approximate temperature-adjusted ratio (<InlineMath math={S_ut} /> at temp / <InlineMath math={S_ut} /> at room temp):
            </p>
            <input
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={ratio}
              onChange={e => { setRatio(e.target.value); setResult(null); setError(null); }}
              placeholder="e.g., 0.85"
              className="glass-input w-48 font-mono"
            />
          </div>

          {/* Safety warning */}
          <div className="warning-banner">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
            <div>
              <p className="font-semibold text-amber-300 mb-1">Engineering Fallback Method</p>
              <p>
                <strong>Note:</strong> Actual S-N fatigue data at operating temperature (e.g., from MIL-HDBK-5)
                is the preferred standard. This UTS ratio is an engineering fallback.
                This ratio adjusts the finite-life fatigue strength, not a true infinite-life <InlineMath math={S_e} />.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Calculate */}
      {(!result || error || result.error) && (
        <button
          onClick={handleCalculate}
          disabled={loading || !canCalculate}
          className="primary-gradient px-6 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50"
        >
          {loading ? 'Calculating...' : 'Calculate kd'}
        </button>
      )}

      {/* Result Error */}
      {(error || (result && result.error)) && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 animate-fade-in text-sm">
          {error || result.explanation}
        </div>
      )}

      {/* Result Success */}
      {result && !result.error && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3 mb-2">
            <span className="factor-badge">
              <InlineMath math={k_d} /> = {result.kd}
            </span>
            <span className="text-xs text-slate-400">
              {result.temperature_C}°C → {result.temperature_F}°F
            </span>
            {result.method === 'non_ferrous_ratio' && (
              <span className="text-xs text-amber-300/80 bg-amber-500/10 px-2 py-0.5 rounded">
                UTS ratio method
              </span>
            )}
          </div>
          <p className="text-sm text-slate-300 mt-2">{result.explanation}</p>
        </div>
      )}
    </div>
  );
}
