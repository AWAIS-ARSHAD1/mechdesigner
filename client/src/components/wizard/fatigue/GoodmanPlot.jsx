import { useState } from 'react';
import { InlineMath } from 'react-katex';

export default function GoodmanPlot({ Sut, Sy, Se, unitLabel }) {
  const [sigmaMaxStr, setSigmaMaxStr] = useState('');
  const [sigmaMinStr, setSigmaMinStr] = useState('');

  const sigmaMax = parseFloat(sigmaMaxStr);
  const sigmaMin = parseFloat(sigmaMinStr);

  let sigmaA = null;
  let sigmaM = null;
  let n = null;
  let ny = null;

  if (!isNaN(sigmaMax) && !isNaN(sigmaMin)) {
    sigmaA = Math.abs(sigmaMax - sigmaMin) / 2;
    sigmaM = (sigmaMax + sigmaMin) / 2;
    
    // Modified Goodman: 1/n = sigmaA/Se + sigmaM/Sut
    // Note: if sigmaM <= 0, typically Goodman defaults to 1/n = sigmaA/Se or Gerber etc, but we'll stick to basic Goodman formula for positive mean stress
    if (sigmaM > 0) {
      n = 1 / (sigmaA / Se + sigmaM / Sut);
    } else {
      n = Se / sigmaA; // for pure reversing or compressive mean, failure is usually bounded by yield or pure fatigue
    }
    
    if (Sy) {
      // Langer first-cycle yield: sigmaA + |sigmaM| = Sy / ny
      ny = Sy / (sigmaA + Math.abs(sigmaM));
    }
  }

  // SVG Drawing Math
  // We want to draw the first quadrant basically, maybe a bit of the second if sigmaM is negative.
  // Let's set up a viewBox
  const padding = 40;
  const w = 400;
  const h = 300;
  
  // Coordinate mapping
  // Max X is Sut + some margin
  const maxX = Sut * 1.1;
  const minX = -Sut * 0.2; // show a bit of negative
  const maxY = Math.max(Se * 1.2, sigmaA ? sigmaA * 1.2 : 0);
  const minY = -maxY * 0.1;

  const mapX = (val) => padding + ((val - minX) / (maxX - minX)) * (w - 2 * padding);
  const mapY = (val) => h - padding - ((val - minY) / (maxY - minY)) * (h - 2 * padding);

  const xAxisY = mapY(0);
  const yAxisX = mapX(0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl space-y-4">
            <h3 className="text-lg font-semibold text-white">Fluctuating Stresses</h3>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Maximum Stress (σ_max)</label>
              <div className="relative">
                <input
                  type="number"
                  value={sigmaMaxStr}
                  onChange={e => setSigmaMaxStr(e.target.value)}
                  className="glass-input w-full"
                  placeholder={`e.g. 150`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">{unitLabel}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Minimum Stress (σ_min)</label>
              <div className="relative">
                <input
                  type="number"
                  value={sigmaMinStr}
                  onChange={e => setSigmaMinStr(e.target.value)}
                  className="glass-input w-full"
                  placeholder={`e.g. -50`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">{unitLabel}</span>
              </div>
            </div>
            
            {sigmaA !== null && (
              <div className="pt-4 border-t border-slate-700/50 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-slate-400">Alternating (σ_a)</div>
                  <div className="text-lg font-mono text-emerald-400">{sigmaA.toFixed(1)} {unitLabel}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-400">Mean (σ_m)</div>
                  <div className="text-lg font-mono text-blue-400">{sigmaM.toFixed(1)} {unitLabel}</div>
                </div>
              </div>
            )}
          </div>

          {n !== null && (
            <div className={`p-5 rounded-xl border ${n >= 1 ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
              <div className="flex justify-between items-center mb-2">
                <div className="text-sm font-medium text-slate-300">Modified Goodman FoS (n)</div>
                <div className={`text-2xl font-bold font-mono ${n >= 1 ? 'text-green-400' : 'text-red-400'}`}>
                  {n === Infinity ? '∞' : n.toFixed(2)}
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Formula: <InlineMath math="1/n = \frac{\sigma_a}{S_e} + \frac{\sigma_m}{S_{ut}}" />
              </p>
              {ny !== null && (
                <div className="mt-4 pt-4 border-t border-white/5">
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-slate-400">Langer Yield FoS (n_y)</div>
                    <div className="text-lg font-mono text-slate-300">{ny === Infinity ? '∞' : ny.toFixed(2)}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl flex flex-col items-center">
          <h3 className="text-lg font-semibold text-white mb-4 w-full text-left">Goodman Diagram</h3>
          <div className="relative w-full max-w-sm aspect-video sm:aspect-square">
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full text-slate-300 overflow-visible">
              {/* Axes */}
              <line x1={mapX(minX)} y1={xAxisY} x2={mapX(maxX)} y2={xAxisY} stroke="currentColor" strokeWidth="1.5" />
              <line x1={yAxisX} y1={mapY(minY)} x2={yAxisX} y2={mapY(maxY)} stroke="currentColor" strokeWidth="1.5" />
              
              {/* Axis Labels */}
              <text x={mapX(maxX) - 10} y={xAxisY - 10} fill="currentColor" fontSize="12" textAnchor="end">σm (mean stress)</text>
              <text x={yAxisX + 10} y={mapY(maxY) + 10} fill="currentColor" fontSize="12" textAnchor="start">σa (alternating stress)</text>
              
              {/* Goodman Line */}
              <line x1={mapX(0)} y1={mapY(Se)} x2={mapX(Sut)} y2={mapY(0)} stroke="#ef4444" strokeWidth="2" strokeDasharray="5,5" />
              
              {/* Yield Line (Langer) */}
              {Sy && (
                <line x1={mapX(0)} y1={mapY(Sy)} x2={mapX(Sy)} y2={mapY(0)} stroke="#f59e0b" strokeWidth="1" strokeDasharray="2,2" />
              )}
              
              {/* Intercepts */}
              {/* Se */}
              <circle cx={mapX(0)} cy={mapY(Se)} r="4" fill="#ef4444" />
              <text x={mapX(0) - 10} y={mapY(Se) + 4} fill="#ef4444" fontSize="12" textAnchor="end">Se</text>
              
              {/* Sut */}
              <circle cx={mapX(Sut)} cy={mapY(0)} r="4" fill="#ef4444" />
              <text x={mapX(Sut)} y={mapY(0) + 16} fill="#ef4444" fontSize="12" textAnchor="middle">Sut</text>
              
              {/* Operating Point */}
              {sigmaA !== null && (
                <g>
                  {/* Load Line */}
                  <line x1={yAxisX} y1={xAxisY} x2={mapX(sigmaM)} y2={mapY(sigmaA)} stroke="#3b82f6" strokeWidth="1.5" opacity="0.5" />
                  {/* Point */}
                  <circle cx={mapX(sigmaM)} cy={mapY(sigmaA)} r="5" fill="#3b82f6" />
                  <text x={mapX(sigmaM) + 8} y={mapY(sigmaA) - 8} fill="#3b82f6" fontSize="12" fontWeight="bold">Load</text>
                </g>
              )}
            </svg>
          </div>
          <div className="mt-4 flex gap-4 text-xs">
            <div className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-red-500 inline-block border-t border-dashed"></span> Goodman Line</div>
            {Sy && <div className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-amber-500 inline-block border-t border-dashed"></span> Langer Yield</div>}
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span> Operating Point</div>
          </div>
        </div>
      </div>
    </div>
  );
}
