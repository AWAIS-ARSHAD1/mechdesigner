import { useMachineDesign } from '../../../context/MachineDesignContext';

export default function AshbyPlot({ selectedMaterial, materials }) {
  const { unitSystem } = useMachineDesign();
  
  if (!selectedMaterial || selectedMaterial.category === 'custom') return null;
  
  if (!selectedMaterial.E_GPa || !selectedMaterial.rho_gcm3) {
    return (
      <div className="p-4 mt-4 bg-slate-800/50 border border-slate-700/50 rounded-xl">
        <p className="text-sm text-slate-400 text-center italic">
          Ashby comparison unavailable — this material's modulus/density data isn't in the database yet.
        </p>
      </div>
    );
  }

  // Compute specific stiffness (E / rho) and specific strength (Sy / rho or Sut / rho)
  const calcProps = (mat) => {
    if (!mat.E_GPa || !mat.rho_gcm3) return null;
    const specStiffness = mat.E_GPa / mat.rho_gcm3;
    // Prefer Sy, fallback to Sut if brittle
    const strength = mat.Sy_MPa || mat.Sut_MPa;
    const specStrength = strength / mat.rho_gcm3;
    return { ...mat, specStiffness, specStrength };
  };

  const current = calcProps(selectedMaterial);
  if (!current) return null;

  // Find a few comparison materials from the same category
  const comparisonPool = materials
    .filter(m => m.id !== selectedMaterial.id)
    .map(calcProps)
    .filter(Boolean);

  // Take top 3 for comparison to keep it clean
  const comparisons = comparisonPool.slice(0, 3);
  const allPlotted = [current, ...comparisons];
  
  const maxStiffness = Math.max(...allPlotted.map(m => m.specStiffness));
  const maxStrength = Math.max(...allPlotted.map(m => m.specStrength));

  return (
    <div className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl space-y-4 animate-fluid-mount mt-4">
      <div>
        <h3 className="text-lg font-semibold text-white">Ashby Specific Properties</h3>
        <p className="text-sm text-slate-400">Comparing specific stiffness (E/ρ) and specific strength (S/ρ) within {selectedMaterial.category}.</p>
      </div>
      
      <div className="space-y-6 mt-4">
        {/* Specific Stiffness */}
        <div>
          <div className="text-sm font-medium text-slate-300 mb-2">Specific Stiffness (GPa / g/cm³)</div>
          <div className="space-y-3">
            {allPlotted.map(mat => {
              const pct = (mat.specStiffness / maxStiffness) * 100;
              const isSelected = mat.id === selectedMaterial.id;
              return (
                <div key={mat.id + '-stiff'} className="relative">
                  <div className="flex justify-between text-xs mb-1">
                    <span className={isSelected ? 'text-blue-300 font-bold' : 'text-slate-400'}>{mat.name}</span>
                    <span className="text-slate-300 font-mono">{mat.specStiffness.toFixed(1)}</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-slate-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Specific Strength */}
        <div>
          <div className="text-sm font-medium text-slate-300 mb-2">Specific Strength (MPa / g/cm³)</div>
          <div className="space-y-3">
            {allPlotted.map(mat => {
              const pct = (mat.specStrength / maxStrength) * 100;
              const isSelected = mat.id === selectedMaterial.id;
              return (
                <div key={mat.id + '-str'} className="relative">
                  <div className="flex justify-between text-xs mb-1">
                    <span className={isSelected ? 'text-emerald-300 font-bold' : 'text-slate-400'}>{mat.name}</span>
                    <span className="text-slate-300 font-mono">{mat.specStrength.toFixed(1)}</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${isSelected ? 'bg-emerald-500' : 'bg-slate-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
