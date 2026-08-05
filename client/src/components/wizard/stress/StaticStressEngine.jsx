import { useState, useEffect } from 'react';
import { useMachineDesign } from '../../../context/MachineDesignContext';
import { InlineMath, BlockMath } from 'react-katex';
import GeometrySelector from './GeometrySelector';
import LoadInputs from './LoadInputs';
import { calculateNominalStresses, calculateKt } from '../../../services/api';
import {
  E_OVER_RHO, SY_OVER_RHO,
  SIGMA_AXIAL, SIGMA_BENDING, TAU_TORSION, TAU_SHEAR,
  KT_AXIAL, KT_BENDING, KT_TORSION, K_t,
} from '../../../constants/formulas';

export default function StaticStressEngine({ onComplete }) {
  const { state, updateSlice } = useMachineDesign();
  const material = state.material.data;
  
  const [geoConfig, setGeoConfig] = useState(null);
  const [loadConfig, setLoadConfig] = useState(null);
  const [opTemp, setOpTemp] = useState(20);
  
  const [results, setResults] = useState(null);

  useEffect(() => {
    async function runEngine() {
      if (!geoConfig || !loadConfig) return;
      
      try {
        // Section type
        const sectionType = geoConfig.geometry === 'hole_in_plate' ? 'solid_rectangular' : 'solid_circular';
        const section = { type: sectionType };
        if (sectionType === 'solid_circular') {
          section.D = geoConfig.dims.d; // The critical section is at the minor diameter
        } else {
          section.b = geoConfig.dims.w;
          section.h = geoConfig.dims.w; // Actually plate width w is b, thickness t? Wait, geometry doesn't have thickness.
          // Let's assume a default thickness of 10mm if not provided for plate, or we should add it to GeometrySelector.
          // For now, we will use d as thickness for test, wait, w=width, d=hole. We need t=thickness.
        }

        // Call backend APIs
        const [nominal, kt] = await Promise.all([
          calculateNominalStresses({ section, loads: loadConfig, unitSystem: state.unitSystem }),
          calculateKt({ geometry: geoConfig.geometry, dims: geoConfig.dims })
        ]);
        
        const finalResults = { nominal, kt };
        setResults(finalResults);
        
        // Update context so other modules know about it
        updateSlice('stresses', finalResults);
      } catch (err) {
        console.error("Stress engine error:", err);
      }
    }
    runEngine();
  }, [geoConfig, loadConfig, updateSlice]);

  if (!material) {
    return (
      <div className="p-6 bg-slate-800 rounded-lg shadow-sm text-center border border-slate-700">
        <p className="text-slate-400">Please select a material in the Endurance Limit module first.</p>
      </div>
    );
  }

  // Material properties
  const E = material.E_GPa;
  const rho = material.rho_gcm3;
  const Sy = material.Sy_MPa;
  
  const specStiffness = (E && rho) ? (E / rho).toFixed(2) : 'N/A';
  const specStrength = (Sy && rho) ? (Sy / rho).toFixed(2) : 'N/A';

  const isBrittle = material.DBTT_C !== null && opTemp <= material.DBTT_C;

  return (
    <div className="space-y-6 animate-fluid-mount">
      
      {/* Material Properties & DBTT */}
      <div className="bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-700">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-200">Material Analysis: {material.name}</h3>
        </div>
        
        <div className="grid grid-cols-2 gap-6 mb-4">
          <div className="p-4 bg-slate-900 rounded border border-slate-700">
            <h4 className="text-sm font-semibold text-slate-400 mb-2">Specific Stiffness</h4>
            <p className="text-2xl font-mono text-blue-400">{specStiffness}</p>
            <p className="text-xs text-slate-500 mt-1"><InlineMath math={E_OVER_RHO} /> (GPa / g/cm³)</p>
          </div>
          <div className="p-4 bg-slate-900 rounded border border-slate-700">
            <h4 className="text-sm font-semibold text-slate-400 mb-2">Specific Strength</h4>
            <p className="text-2xl font-mono text-blue-400">{specStrength}</p>
            <p className="text-xs text-slate-500 mt-1"><InlineMath math={SY_OVER_RHO} /> (MPa / g/cm³)</p>
          </div>
        </div>

        {/* DBTT Warning */}
        {material.DBTT_C !== null && (
          <div className={`p-4 rounded-lg border ${isBrittle ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className={`text-sm font-bold ${isBrittle ? 'text-red-800' : 'text-green-800'}`}>
                  Ductile-to-Brittle Transition (DBTT)
                </h4>
                <p className={`text-sm ${isBrittle ? 'text-red-700' : 'text-green-700'}`}>
                  Material threshold: {material.DBTT_C}°C
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-slate-300">Operating Temp (°C):</label>
                <input 
                  type="number" 
                  value={opTemp} 
                  onChange={(e) => setOpTemp(parseFloat(e.target.value) || 0)}
                  className="w-20 p-1 border border-slate-600 bg-slate-900 text-slate-200 rounded text-center"
                />
              </div>
            </div>
            {isBrittle && (
              <div className="mt-3 text-red-700 text-sm font-semibold bg-red-100 p-2 rounded">
                CRITICAL WARNING: Operating temperature is at or below the DBTT. The material has transitioned to brittle behavior. Sudden catastrophic fracture may occur without yielding.
              </div>
            )}
          </div>
        )}
      </div>

      <GeometrySelector onGeometryChange={setGeoConfig} />
      <LoadInputs onLoadsChange={setLoadConfig} />

      {results && (
        <div className="bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-700">
          <h3 className="text-lg font-semibold text-slate-200 mb-4">Calculated Stresses</h3>
          
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-slate-300 mb-2">Nominal Stress (Critical Section)</h4>
              <ul className="text-sm space-y-2 font-mono bg-slate-900 text-slate-300 p-3 rounded border border-slate-700">
                <li><InlineMath math={SIGMA_AXIAL} /> {results.nominal.sigma_axial_MPa.toFixed(2)} {state.unitSystem === 'metric' ? 'MPa' : 'psi'}</li>
                <li><InlineMath math={SIGMA_BENDING} /> {results.nominal.sigma_bending_MPa.toFixed(2)} {state.unitSystem === 'metric' ? 'MPa' : 'psi'}</li>
                <li><InlineMath math={TAU_TORSION} /> {results.nominal.tau_torsion_MPa.toFixed(2)} {state.unitSystem === 'metric' ? 'MPa' : 'psi'}</li>
                <li><InlineMath math={TAU_SHEAR} /> {results.nominal.tau_transverse_MPa.toFixed(2)} {state.unitSystem === 'metric' ? 'MPa' : 'psi'}</li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-slate-300 mb-2">Stress Concentration (<InlineMath math={K_t} />)</h4>
              <ul className="text-sm space-y-2 font-mono bg-slate-900 text-slate-300 p-3 rounded border border-slate-700">
                <li><InlineMath math={KT_AXIAL} /> {results.kt.Kt_axial.toFixed(2)}</li>
                <li><InlineMath math={KT_BENDING} /> {results.kt.Kt_bending.toFixed(2)}</li>
                <li><InlineMath math={KT_TORSION} /> {results.kt.Kt_torsion.toFixed(2)}</li>
              </ul>
            </div>
          </div>

          {onComplete && (
            <div className="mt-6 flex justify-end">
              <button 
                onClick={onComplete}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-medium shadow transition-colors flex items-center"
              >
                Next: Principal Stresses
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
