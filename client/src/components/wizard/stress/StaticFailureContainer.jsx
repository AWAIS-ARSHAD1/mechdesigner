import { useState } from 'react';
import StaticStressEngine from './StaticStressEngine';
import PrincipalStressAnalysis from './PrincipalStressAnalysis';
import { useMachineDesign } from '../../../context/MachineDesignContext';
import { Layers, Activity } from 'lucide-react';

export default function StaticFailureContainer() {
  const [activeTab, setActiveTab] = useState('nominal');
  const { wizardData } = useMachineDesign();

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center">
            <Activity className="w-6 h-6 mr-3 text-emerald-400" />
            Static Failure Theories
          </h2>
          <p className="text-slate-400 mt-1">
            Determine nominal stresses and evaluate failure theories.
          </p>
        </div>

        <div className="flex space-x-2 border-b border-white/10 pb-2">
          <button
            onClick={() => setActiveTab('nominal')}
            className={`px-4 py-2 rounded-t-lg transition-colors flex items-center font-medium ${
              activeTab === 'nominal'
                ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4 mr-2" />
            1. Nominal Stresses
          </button>
          <button
            onClick={() => setActiveTab('principal')}
            className={`px-4 py-2 rounded-t-lg transition-colors flex items-center font-medium ${
              activeTab === 'principal'
                ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`}
          >
            <Activity className="w-4 h-4 mr-2" />
            2. Principal Stresses & Failure
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'nominal' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <StaticStressEngine onComplete={() => setActiveTab('principal')} />
          </div>
        )}
        {activeTab === 'principal' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <PrincipalStressAnalysis onGoBack={() => setActiveTab('nominal')} />
          </div>
        )}
      </div>
    </div>
  );
}
