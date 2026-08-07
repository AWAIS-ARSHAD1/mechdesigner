import { useState } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { useMachineDesign } from '../../../context/MachineDesignContext';
import GoodmanPlot from './GoodmanPlot';
import MinersRule from './MinersRule';

export default function FatigueFailureContainer() {
  const { results, material, unitSystem } = useMachineDesign();
  const [activeTab, setActiveTab] = useState('goodman');
  const unitLabel = unitSystem === 'metric' ? 'MPa' : 'kpsi';

  // We need valid material and endurance limit results
  if (!material || !results || results.error || !results.Se) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <ShieldAlert className="w-16 h-16 text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold text-slate-400 mb-2">Prerequisites Missing</h2>
        <p className="text-slate-500 max-w-md">
          To perform Fatigue Failure Analysis, you must first complete the 
          <strong> Material & Endurance Limit</strong> wizard to compute Se.
        </p>
      </div>
    );
  }

  // Determine Sut and Sy
  const Sut = unitSystem === 'metric' ? material.Sut_MPa : material.Sut_kpsi;
  const Sy = unitSystem === 'metric' ? material.Sy_MPa : material.Sy_kpsi;
  const Se = results.Se;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-12">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Fatigue Failure Criteria</h1>
        <p className="text-slate-400">
          Analyze infinite and finite life using Modified Goodman and Miner's Rule.
        </p>
      </div>

      <div className="flex bg-slate-800/50 p-1 rounded-xl">
        <button
          onClick={() => setActiveTab('goodman')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'goodman'
              ? 'bg-blue-500/20 text-blue-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
          }`}
        >
          Modified Goodman
        </button>
        <button
          onClick={() => setActiveTab('miners')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'miners'
              ? 'bg-blue-500/20 text-blue-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
          }`}
        >
          Miner's Rule
        </button>
      </div>

      {activeTab === 'goodman' && (
        <GoodmanPlot Sut={Sut} Sy={Sy} Se={Se} unitLabel={unitLabel} />
      )}
      
      {activeTab === 'miners' && (
        <MinersRule a={results.a} b={results.b} Sut={Sut} unitLabel={unitLabel} />
      )}
    </div>
  );
}
