import { useState, useEffect } from 'react';
import { useMachineDesign } from '../../../context/MachineDesignContext';
import { calculateStaticFailure } from '../../../services/api';
import MohrsCircleSVG from './MohrsCircleSVG';
import { AlertCircle, ArrowLeft } from 'lucide-react';

export default function PrincipalStressAnalysis({ onGoBack }) {
  const { wizardData, unitSystem, updateSlice } = useMachineDesign();
  const [mode, setMode] = useState('B'); // 'A' = Direct, 'B' = Load

  const [directInputs, setDirectInputs] = useState({ sx: 0, sy: 0, txy: 0 });
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const material = wizardData.material;

  useEffect(() => {
    async function runAnalysis() {
      if (!material) return;

      let sx = 0, sy = 0, txy = 0;

      if (mode === 'A') {
        sx = directInputs.sx;
        sy = directInputs.sy;
        txy = directInputs.txy;
      } else if (mode === 'B') {
        if (!wizardData.stresses) {
          setResults(null);
          return;
        }
        const nominal = wizardData.stresses.nominal || {};
        const kt = wizardData.stresses.kt || {};
        sx = ((nominal.sigma_axial_MPa || 0) * (kt.Kt_axial || 1)) + ((nominal.sigma_bending_MPa || 0) * (kt.Kt_bending || 1));
        sy = 0;
        txy = ((nominal.tau_torsion_MPa || 0) * (kt.Kt_torsion || 1)) + (nominal.tau_transverse_MPa || 0);
      }

      const matProps = {
        elongation: material.elongation,
        Sy: unitSystem === 'metric' ? material.Sy_MPa : material.Sy_kpsi,
        Sut: unitSystem === 'metric' ? material.Sut_MPa : material.Sut_kpsi,
        Suc: unitSystem === 'metric' ? material.Suc_MPa : material.Suc_kpsi,
      };

      try {
        const data = await calculateStaticFailure({
          stresses: { sigma_x: sx, sigma_y: sy, tau_xy: txy },
          material: matProps
        });
        
        // Include sx, sy, txy for Mohr's circle rendering
        setResults({ ...data, inputs: { sx, sy, txy } });
        setError(null);
        updateSlice('principalStress', data);
      } catch (err) {
        setError(err.message);
        setResults(null);
      }
    }

    runAnalysis();
  }, [mode, directInputs, wizardData.stresses, material, unitSystem, updateSlice]);

  if (!material) {
    return (
      <div className="p-6 bg-slate-800 rounded-lg shadow-sm text-center border border-slate-700">
        <p className="text-slate-400">Please select a material first.</p>
      </div>
    );
  }

  const unitLabel = unitSystem === 'metric' ? 'MPa' : 'kpsi';

  return (
    <div className="space-y-6 animate-fluid-mount">
      <div className="flex space-x-4">
        <button
          onClick={() => setMode('B')}
          className={`px-4 py-2 rounded font-medium transition-colors ${
            mode === 'B' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          Mode B: Load Input (From Context)
        </button>
        <button
          onClick={() => setMode('A')}
          className={`px-4 py-2 rounded font-medium transition-colors ${
            mode === 'A' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          Mode A: Direct Stress Input
        </button>
      </div>

      {mode === 'B' && !wizardData.stresses && (
        <div className="bg-slate-800 p-8 rounded-lg text-center border border-slate-700">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-200 mb-2">No Load Data Available</h3>
          <p className="text-slate-400 mb-6">
            You must compute the nominal stresses first before analyzing principal stresses in Mode B.
          </p>
          <button 
            onClick={onGoBack}
            className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded font-medium transition-colors inline-flex items-center"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Go to Nominal Stresses
          </button>
        </div>
      )}

      {mode === 'A' && (
        <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">σx ({unitLabel})</label>
            <input 
              type="number" 
              value={directInputs.sx}
              onChange={e => setDirectInputs(d => ({ ...d, sx: parseFloat(e.target.value) || 0 }))}
              className="w-full p-2 bg-slate-900 border border-slate-600 rounded text-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">σy ({unitLabel})</label>
            <input 
              type="number" 
              value={directInputs.sy}
              onChange={e => setDirectInputs(d => ({ ...d, sy: parseFloat(e.target.value) || 0 }))}
              className="w-full p-2 bg-slate-900 border border-slate-600 rounded text-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">τxy ({unitLabel})</label>
            <input 
              type="number" 
              value={directInputs.txy}
              onChange={e => setDirectInputs(d => ({ ...d, txy: parseFloat(e.target.value) || 0 }))}
              className="w-full p-2 bg-slate-900 border border-slate-600 rounded text-slate-200"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-900/50 border border-red-500 rounded text-red-200">
          {error}
        </div>
      )}

      {results && (
        <>
          {results.failure.sucWarning && (
            <div className="p-4 bg-amber-900/40 border border-amber-600 rounded-lg flex items-start text-amber-200 text-sm">
              <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5" />
              <p>
                <strong>Note:</strong> Ultimate Compressive Strength (Suc) was missing for this material and has been approximated as 3 × Sut.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              {/* Principal Stresses */}
              <div className="bg-slate-800 p-6 rounded-lg border border-slate-700">
                <h3 className="text-lg font-bold text-slate-200 mb-4">Principal Stresses</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-900 rounded border border-slate-700">
                    <p className="text-sm text-slate-400">σ1 (Max Principal)</p>
                    <p className="text-xl font-mono text-blue-400">{results.principal.sigma_1.toFixed(2)} {unitLabel}</p>
                  </div>
                  <div className="p-3 bg-slate-900 rounded border border-slate-700">
                    <p className="text-sm text-slate-400">σ2 (Min Principal)</p>
                    <p className="text-xl font-mono text-blue-400">{results.principal.sigma_2.toFixed(2)} {unitLabel}</p>
                  </div>
                  <div className="p-3 bg-slate-900 rounded border border-slate-700 col-span-2">
                    <p className="text-sm text-slate-400">Absolute τ_max</p>
                    <p className="text-xl font-mono text-emerald-400">{results.principal.tau_max.toFixed(2)} {unitLabel}</p>
                    <p className="text-xs text-slate-500 mt-2">
                      Computed across all 3 Mohr's circles (plane stress).
                      {(results.principal.sigma_1 >= 0 && results.principal.sigma_2 >= 0) || (results.principal.sigma_1 <= 0 && results.principal.sigma_2 <= 0) 
                        ? ' Because σ1 and σ2 share the same sign, the absolute max shear exceeds the in-plane shear.' 
                        : ' σ1 and σ2 have opposite signs, so in-plane shear is the absolute max shear.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Failure Theories */}
              <div className="bg-slate-800 p-6 rounded-lg border border-slate-700">
                <h3 className="text-lg font-bold text-slate-200 mb-4">
                  Failure Analysis <span className={`text-sm px-2 py-1 rounded ml-2 ${results.failure.isDuctile ? 'bg-blue-900 text-blue-200' : 'bg-orange-900 text-orange-200'}`}>
                    {results.failure.isDuctile ? 'Ductile Mode (ε ≥ 5%)' : 'Brittle Mode (ε < 5%)'}
                  </span>
                </h3>
                
                {results.failure.isDuctile ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-900 rounded border border-slate-700 flex justify-between items-center">
                      <div>
                        <p className="font-medium text-slate-200">Von Mises (Distortion Energy)</p>
                        <p className="text-sm text-slate-400">σ' = {results.failure.theories.vonMises.equivalentStress.toFixed(2)} {unitLabel}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-slate-400">Factor of Safety (n)</p>
                        <p className={`text-2xl font-bold font-mono ${results.failure.theories.vonMises.n >= 1 || results.failure.theories.vonMises.n === null ? 'text-green-400' : 'text-red-400'}`}>
                          {results.failure.theories.vonMises.n === null ? '∞' : results.failure.theories.vonMises.n.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <div className="p-4 bg-slate-900 rounded border border-slate-700 flex justify-between items-center">
                      <div>
                        <p className="font-medium text-slate-200">Max Shear Stress (MSS)</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-slate-400">Factor of Safety (n)</p>
                        <p className={`text-2xl font-bold font-mono ${results.failure.theories.mss.n >= 1 || results.failure.theories.mss.n === null ? 'text-green-400' : 'text-red-400'}`}>
                          {results.failure.theories.mss.n === null ? '∞' : results.failure.theories.mss.n.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-900 rounded border border-slate-700 flex justify-between items-center">
                      <div>
                        <p className="font-medium text-slate-200">Coulomb-Mohr (Exact)</p>
                        <p className="text-sm text-slate-400">Sut = {unitSystem === 'metric' ? material.Sut_MPa : material.Sut_kpsi} {unitLabel}</p>
                        <p className="text-sm text-slate-400">Suc = {results.failure.theories.coulombMohr.usedSuc} {unitLabel}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-slate-400">Factor of Safety (n)</p>
                        <p className={`text-2xl font-bold font-mono ${results.failure.theories.coulombMohr.n >= 1 || results.failure.theories.coulombMohr.n === null ? 'text-green-400' : 'text-red-400'}`}>
                          {results.failure.theories.coulombMohr.n === null ? '∞' : results.failure.theories.coulombMohr.n.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Mohr's Circle */}
            <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 flex flex-col">
              <h3 className="text-lg font-bold text-slate-200 mb-4">Mohr's Circle</h3>
              <div className="flex-1 bg-slate-900 rounded border border-slate-700 p-4 flex items-center justify-center overflow-hidden">
                <MohrsCircleSVG principal={results.principal} inputs={results.inputs} unitLabel={unitLabel} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
