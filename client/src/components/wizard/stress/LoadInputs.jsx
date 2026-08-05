import { useState, useEffect } from 'react';
import { InlineMath } from 'react-katex';
import { F_sym, M_sym, T_sym, V_sym } from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

export default function LoadInputs({ onLoadsChange }) {
  const { unitSystem } = useMachineDesign();
  const forceUnit = unitSystem === 'metric' ? 'N' : 'lbf';
  const momentUnit = unitSystem === 'metric' ? 'N·m' : 'lbf·in';

  const [activeLoads, setActiveLoads] = useState({
    axial: false,
    bending: false,
    torsion: false,
    shear: false
  });
  
  const [loadValues, setLoadValues] = useState({
    axial_N: 0,
    bending_Nm: 0,
    torsion_Nm: 0,
    shear_N: 0
  });

  useEffect(() => {
    // Only send the active loads
    const payload = {};
    if (activeLoads.axial) payload.axial_N = loadValues.axial_N;
    if (activeLoads.bending) payload.bending_Nm = loadValues.bending_Nm;
    if (activeLoads.torsion) payload.torsion_Nm = loadValues.torsion_Nm;
    if (activeLoads.shear) payload.shear_N = loadValues.shear_N;
    
    onLoadsChange(payload);
  }, [activeLoads, loadValues]);

  const toggleLoad = (type) => {
    setActiveLoads(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const updateValue = (field, val) => {
    setLoadValues(prev => ({ ...prev, [field]: parseFloat(val) || 0 }));
  };

  return (
    <div className="bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-700 mt-4">
      <h3 className="text-lg font-semibold text-slate-200 mb-4">Applied Loads</h3>
      <p className="text-sm text-slate-400 mb-4">Select all applicable loads for your component.</p>

      <div className="space-y-4">
        {/* AXIAL */}
        <div className="border border-slate-700 bg-slate-800 rounded-lg p-4">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={activeLoads.axial} 
              onChange={() => toggleLoad('axial')}
              className="h-5 w-5 text-blue-600 rounded"
            />
            <span className="font-medium text-slate-200">Axial Load</span>
          </label>
          {activeLoads.axial && (
            <div className="mt-3 pl-8">
              <label className="block text-sm text-slate-400 mb-1">Force <InlineMath math={F_sym} /> ({forceUnit})</label>
              <input type="number" value={loadValues.axial_N} onChange={e => updateValue('axial_N', e.target.value)} className="w-1/2 p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
          )}
        </div>

        {/* BENDING */}
        <div className="border border-slate-700 bg-slate-800 rounded-lg p-4">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={activeLoads.bending} 
              onChange={() => toggleLoad('bending')}
              className="h-5 w-5 text-blue-600 rounded"
            />
            <span className="font-medium text-slate-200">Bending Moment</span>
          </label>
          {activeLoads.bending && (
            <div className="mt-3 pl-8">
              <label className="block text-sm text-slate-400 mb-1">Moment <InlineMath math={M_sym} /> ({momentUnit})</label>
              <input type="number" value={loadValues.bending_Nm} onChange={e => updateValue('bending_Nm', e.target.value)} className="w-1/2 p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
          )}
        </div>

        {/* TORSION */}
        <div className="border border-slate-700 bg-slate-800 rounded-lg p-4">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={activeLoads.torsion} 
              onChange={() => toggleLoad('torsion')}
              className="h-5 w-5 text-blue-600 rounded"
            />
            <span className="font-medium text-slate-200">Torsion</span>
          </label>
          {activeLoads.torsion && (
            <div className="mt-3 pl-8">
              <label className="block text-sm text-slate-400 mb-1">Torque <InlineMath math={T_sym} /> ({momentUnit})</label>
              <input type="number" value={loadValues.torsion_Nm} onChange={e => updateValue('torsion_Nm', e.target.value)} className="w-1/2 p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
          )}
        </div>

        {/* SHEAR */}
        <div className="border border-slate-700 bg-slate-800 rounded-lg p-4">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={activeLoads.shear} 
              onChange={() => toggleLoad('shear')}
              className="h-5 w-5 text-blue-600 rounded"
            />
            <span className="font-medium text-slate-200">Transverse Shear</span>
          </label>
          {activeLoads.shear && (
            <div className="mt-3 pl-8">
              <label className="block text-sm text-slate-400 mb-1">Shear Force <InlineMath math={V_sym} /> ({forceUnit})</label>
              <input type="number" value={loadValues.shear_N} onChange={e => updateValue('shear_N', e.target.value)} className="w-1/2 p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
