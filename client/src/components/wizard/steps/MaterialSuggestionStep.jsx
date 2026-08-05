import { useState } from 'react';
import { Sparkles, RefreshCw, ArrowRight } from 'lucide-react';
import { geminiSuggestMaterials } from '../../../services/api';

export default function MaterialSuggestionStep({ wizardData, restartWithMaterial }) {
  const [constraints, setConstraints] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSuggest = async () => {
    if (!constraints.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await geminiSuggestMaterials(constraints);
      setSuggestions(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to get suggestions. Is the Gemini API key configured?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="step-card space-y-5">
      <div className="flex items-start gap-3">
        <Sparkles className="w-6 h-6 text-violet-400 flex-shrink-0 mt-0.5" />
        <div>
          <h2 className="text-xl font-bold text-white mb-1">AI Material Suggestions</h2>
          <p className="text-sm text-slate-400">
            Describe your design constraints in plain language and get 2–3 candidate materials
            from the database. Property values shown are from the database — not AI-generated.
          </p>
        </div>
      </div>

      {/* Constraint input */}
      <div>
        <label className="text-sm font-medium text-slate-300 mb-2 block">
          Describe your design requirements:
        </label>
        <textarea
          value={constraints}
          onChange={e => setConstraints(e.target.value)}
          placeholder="e.g., I need a material for a rotating shaft that operates at moderate temperatures (about 150°C), needs to resist corrosion, weight is a concern, and budget is moderate. The shaft is about 40mm diameter under combined bending and torsion."
          rows={4}
          className="glass-input w-full resize-none"
        />
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleSuggest}
          disabled={loading || !constraints.trim()}
          className="primary-gradient px-6 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles size={16} />
              Get Suggestions
            </>
          )}
        </button>
        {suggestions && (
          <button
            onClick={() => { setSuggestions(null); setConstraints(''); }}
            className="glass-button px-4 py-2.5 text-sm text-slate-300 flex items-center gap-2"
          >
            <RefreshCw size={14} />
            Reset
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Suggestions */}
      {suggestions && suggestions.length > 0 && (
        <div className="space-y-3 animate-fade-in">
          <h3 className="text-sm font-medium text-slate-300">
            Recommended Materials ({suggestions.length}):
          </h3>
          {suggestions.map((mat, i) => (
            <div
              key={mat.id}
              className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/30 transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {i + 1}
                    </span>
                    <h4 className="font-bold text-white">{mat.name}</h4>
                    <span className="text-xs text-slate-400">{mat.condition}</span>
                  </div>

                  {/* Properties — from the database */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 mt-2 mb-3 font-mono">
                    <span>Sut = {mat.Sut_MPa} MPa</span>
                    {mat.Sy_MPa != null && <span>Sy = {mat.Sy_MPa} MPa</span>}
                    {mat.fatigueStrength_MPa && (
                      <span className="text-amber-300/80">
                        Fatigue: {mat.fatigueStrength_MPa} MPa @ {mat.fatigueCycles}
                      </span>
                    )}
                    {mat.hardness_HB && <span>HB = {mat.hardness_HB}</span>}
                    {mat.elongation != null && <span>Elong = {mat.elongation}%</span>}
                  </div>

                  {/* Reasoning — from Gemini */}
                  <div className="text-sm text-slate-300 leading-relaxed bg-violet-500/5 border border-violet-500/10 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-xs text-violet-400 mb-1">
                      <Sparkles size={12} />
                      AI Reasoning
                    </div>
                    {mat.reasoning}
                  </div>
                </div>
              </div>

              {/* Run wizard with this material */}
              <button
                onClick={() => restartWithMaterial(mat)}
                className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg glass-button text-sm text-blue-300 hover:text-blue-200 w-full justify-center"
              >
                Run wizard with this material <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {suggestions && suggestions.length === 0 && (
        <div className="text-center py-6 text-slate-400 text-sm">
          No matching materials found. Try broadening your constraints.
        </div>
      )}
    </div>
  );
}
