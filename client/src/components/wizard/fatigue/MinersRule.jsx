import { useState } from 'react';
import { Plus, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';
import { InlineMath } from 'react-katex';

export default function MinersRule({ a, b, Sut, unitLabel }) {
  const [blocks, setBlocks] = useState([{ id: Date.now(), sigmaStr: '', nStr: '' }]);

  const updateBlock = (id, field, value) => {
    setBlocks(blocks.map(b => b.id === id ? { ...b, [field]: value } : b));
  };

  const addBlock = () => {
    setBlocks([...blocks, { id: Date.now(), sigmaStr: '', nStr: '' }]);
  };

  const removeBlock = (id) => {
    setBlocks(blocks.filter(b => b.id !== id));
  };

  // Calculate damage
  let totalDamage = 0;
  let hasInvalid = false;
  
  const evaluatedBlocks = blocks.map(block => {
    const sigma = parseFloat(block.sigmaStr);
    const n = parseFloat(block.nStr);
    
    if (isNaN(sigma) || isNaN(n) || sigma <= 0 || n <= 0) {
      hasInvalid = true;
      return { ...block, N: null, D: null };
    }
    
    // Basquin: N = (sigma / a) ^ (1/b)
    // Alternatively: sigma = a * N^b -> N = (sigma/a)^(1/b)
    // Wait, if sigma >= Sut, it fails in 1 cycle.
    let N = 0;
    if (sigma >= Sut) {
      N = 1;
    } else {
      N = Math.pow(sigma / a, 1 / b);
    }
    
    const D = n / N;
    totalDamage += D;
    
    return { ...block, sigma, n, N, D };
  });

  const isComplete = !hasInvalid && blocks.length > 0;
  const isFailed = isComplete && totalDamage >= 1;

  return (
    <div className="space-y-6">
      <div className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Cumulative Fatigue Damage</h3>
          <p className="text-sm text-slate-400">
            Define blocks of completely reversed stress levels and their cycle counts.
          </p>
        </div>

        <div className="space-y-3">
          {evaluatedBlocks.map((block, i) => (
            <div key={block.id} className="flex gap-4 items-start">
              <div className="w-12 text-center text-slate-500 font-medium pt-2 text-sm">
                #{i + 1}
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-xs text-slate-400">Reversed Stress ({unitLabel})</label>
                <input
                  type="number"
                  value={block.sigmaStr}
                  onChange={e => updateBlock(block.id, 'sigmaStr', e.target.value)}
                  className="glass-input w-full"
                  placeholder="σ_rev"
                />
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-xs text-slate-400">Applied Cycles (n)</label>
                <input
                  type="number"
                  value={block.nStr}
                  onChange={e => updateBlock(block.id, 'nStr', e.target.value)}
                  className="glass-input w-full"
                  placeholder="n"
                />
              </div>
              
              <div className="w-32 space-y-1 text-right">
                <label className="text-xs text-slate-400">Life (N)</label>
                <div className="pt-2 font-mono text-sm text-slate-300">
                  {block.N ? block.N.toExponential(2) : '—'}
                </div>
              </div>
              
              <div className="pt-6">
                <button
                  onClick={() => removeBlock(block.id)}
                  disabled={blocks.length === 1}
                  className="p-2 text-slate-500 hover:text-red-400 disabled:opacity-30 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={addBlock}
          className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors py-2"
        >
          <Plus size={16} /> Add Load Block
        </button>
      </div>

      {isComplete && (
        <div className={`p-6 rounded-xl border ${isFailed ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}>
          <div className="flex items-start gap-4">
            {isFailed ? (
              <AlertTriangle size={28} className="text-red-400 flex-shrink-0" />
            ) : (
              <CheckCircle size={28} className="text-green-400 flex-shrink-0" />
            )}
            
            <div className="flex-1">
              <div className="flex justify-between items-end mb-2">
                <div className="font-semibold text-slate-200 text-lg">
                  Total Damage Fraction (D)
                </div>
                <div className={`text-3xl font-bold font-mono ${isFailed ? 'text-red-400' : 'text-green-400'}`}>
                  {totalDamage.toFixed(4)}
                </div>
              </div>
              
              <div className="w-full bg-slate-900 rounded-full h-3 mb-4 overflow-hidden">
                <div 
                  className={`h-full ${isFailed ? 'bg-red-500' : 'bg-green-500'}`}
                  style={{ width: `${Math.min(totalDamage * 100, 100)}%` }}
                />
              </div>

              <p className="text-sm text-slate-400">
                Miner's Rule states that failure occurs when <InlineMath math="\sum \frac{n_i}{N_i} \ge 1.0" />.
                {isFailed 
                  ? " The accumulated fatigue damage has exceeded the material's finite life."
                  : " The material is expected to survive this loading sequence."
                }
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
