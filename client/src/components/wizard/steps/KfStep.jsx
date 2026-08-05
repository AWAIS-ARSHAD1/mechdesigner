import { useState } from 'react';
import { Info, AlertTriangle } from 'lucide-react';
import { InlineMath } from 'react-katex';
import { k_f, K_f } from '../../../constants/formulas';

export default function KfStep({ wizardData, updateData }) {
  const [kf, setKf] = useState(wizardData.kf?.kf ?? 1.0);
  const [note, setNote] = useState(wizardData.kf?.note || '');
  const [confirmed, setConfirmed] = useState(wizardData.kf != null);

  const handleConfirm = () => {
    const value = parseFloat(kf);
    if (isNaN(value) || value <= 0 || value > 1) return;
    updateData('kf', { kf: value, note });
    setConfirmed(true);
  };

  return (
    <div className="step-card space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">
          <InlineMath math={k_f} /> — Miscellaneous-Effects Factor
        </h2>
        <p className="text-sm text-slate-400">
          This factor accounts for any additional effects that reduce endurance limit
          but aren't covered by the other Marin factors.
        </p>
      </div>

      {/* Info */}
      <div className="info-panel">
        <div className="flex items-start gap-2">
          <Info size={16} className="flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p>
              <InlineMath math={k_f} /> covers effects like:
              corrosion, electrolytic plating, metal spraying, cyclic frequency, and fretting corrosion.
            </p>
            <p className="mt-2 text-sky-200">
              It is a catch-all factor that must be evaluated based on the specific
              application and environment. Default is <InlineMath math={k_f} /> = 1.0 (no
              miscellaneous effects).
            </p>
          </div>
        </div>
      </div>

      {/* Important note about Kf vs stress concentration */}
      <div className="warning-banner">
        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
        <div>
          <p className="font-semibold text-amber-300 mb-1">
            This is NOT the fatigue stress-concentration factor
          </p>
          <p className="text-amber-300">
            The notch-sensitivity / stress-concentration factor (<InlineMath math={K_f} /> from
            geometric features like holes or fillets) is <strong>not</strong> included here;
            it is typically applied to the nominal stress, not the endurance limit.
          </p>
        </div>
      </div>

      {/* Input */}
      <div>
        <p className="text-sm font-medium text-slate-300 mb-2">
          Miscellaneous-effects factor (0 &lt; kf ≤ 1):
        </p>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min="0.01"
            max="1"
            step="0.01"
            value={kf}
            onChange={e => { setKf(e.target.value); setConfirmed(false); }}
            className="glass-input w-32 font-mono"
          />
          <span className="text-xs text-slate-400">Default: 1.0 (no reduction)</span>
        </div>

        <div className="mt-3">
          <label className="text-xs text-slate-400 mb-1 block">
            Note (optional — why you chose a value other than 1.0):
          </label>
          <input
            type="text"
            value={note}
            onChange={e => { setNote(e.target.value); setConfirmed(false); }}
            placeholder="e.g., Corrosive environment, kf = 0.7 per instructor guidance"
            className="glass-input w-full text-sm"
          />
        </div>
      </div>

      {/* Confirm */}
      {!confirmed && (
        <button
          onClick={handleConfirm}
          className="primary-gradient px-6 py-2.5 rounded-xl text-sm font-medium"
        >
          Confirm kf = {kf}
        </button>
      )}

      {confirmed && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 border border-blue-500/20 animate-fade-in">
          <div className="flex items-baseline gap-3">
            <span className="factor-badge">
              <InlineMath math={k_f} /> = {wizardData.kf?.kf}
            </span>
          </div>
          {note && <p className="text-xs text-slate-400 mt-2">Note: {note}</p>}
          <p className="text-sm text-slate-300 mt-2">
            {parseFloat(kf) === 1.0
              ? 'No miscellaneous effects applied — using default value.'
              : `Custom value applied: kf = ${kf}`}
          </p>
        </div>
      )}
    </div>
  );
}
