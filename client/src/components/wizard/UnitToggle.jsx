import { useMachineDesign } from '../../context/MachineDesignContext';
import { Ruler } from 'lucide-react';

export default function UnitToggle() {
  const { unitSystem, toggleUnitSystem } = useMachineDesign();

  return (
    <div className="flex items-center space-x-2 bg-slate-800 p-1.5 rounded-lg border border-slate-700">
      <Ruler className="w-4 h-4 text-slate-400 ml-1" />
      <div className="flex rounded-md overflow-hidden">
        <button
          onClick={() => unitSystem !== 'metric' && toggleUnitSystem()}
          className={`px-3 py-1 text-xs font-medium transition-colors ${
            unitSystem === 'metric'
              ? 'bg-blue-500 text-white'
              : 'bg-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Metric
        </button>
        <button
          onClick={() => unitSystem !== 'imperial' && toggleUnitSystem()}
          className={`px-3 py-1 text-xs font-medium transition-colors ${
            unitSystem === 'imperial'
              ? 'bg-blue-500 text-white'
              : 'bg-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Imperial
        </button>
      </div>
    </div>
  );
}
