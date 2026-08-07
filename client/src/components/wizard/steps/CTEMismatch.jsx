import { useState, useEffect } from 'react';
import { AlertTriangle, TrendingDown } from 'lucide-react';
import { useMachineDesign } from '../../../context/MachineDesignContext';
import { fetchCategories, fetchMaterialsByCategory } from '../../../services/api';

export default function CTEMismatch({ selectedMaterial }) {
  const { unitSystem } = useMachineDesign();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [materials, setMaterials] = useState([]);
  const [adjacentMat, setAdjacentMat] = useState(null);
  const [deltaT, setDeltaT] = useState('');
  
  useEffect(() => {
    fetchCategories().then(setCategories).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedCategory && selectedCategory !== 'custom') {
      fetchMaterialsByCategory(selectedCategory)
        .then(setMaterials)
        .catch(console.error);
    } else {
      setMaterials([]);
    }
  }, [selectedCategory]);

  if (!selectedMaterial || selectedMaterial.category === 'custom') return null;
  if (!selectedMaterial.CTE_10_6) return null;

  const handleMatChange = (e) => {
    const matId = e.target.value;
    const mat = materials.find(m => m.id === matId);
    setAdjacentMat(mat || null);
  };

  const dt = parseFloat(deltaT);
  let mismatchStrain = null;
  if (adjacentMat && adjacentMat.CTE_10_6 && !isNaN(dt)) {
    // α is given in 10^-6 / °C. So α1 - α2 * 10^-6 * ΔT
    const alpha1 = selectedMaterial.CTE_10_6 * 1e-6;
    const alpha2 = adjacentMat.CTE_10_6 * 1e-6;
    
    // Standardize delta T to Celsius
    const deltaT_C = unitSystem === 'metric' ? dt : dt * (5/9);
    
    mismatchStrain = Math.abs(alpha1 - alpha2) * deltaT_C;
  }

  const isHighMismatch = mismatchStrain !== null && mismatchStrain > 0.001;

  return (
    <div className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl space-y-4 animate-fluid-mount mt-4">
      <div>
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <TrendingDown size={18} className="text-blue-400" /> 
          CTE Mismatch Check
        </h3>
        <p className="text-sm text-slate-400">Evaluate thermal strain when mated with another material.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-slate-300 mb-1">Mating Material Category</label>
          <select 
            value={selectedCategory} 
            onChange={e => { setSelectedCategory(e.target.value); setAdjacentMat(null); }}
            className="glass-input w-full bg-slate-900"
          >
            <option value="">-- Select Category --</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </div>
        
        {materials.length > 0 && (
          <div>
            <label className="block text-sm text-slate-300 mb-1">Mating Alloy</label>
            <select 
              value={adjacentMat?.id || ''} 
              onChange={handleMatChange}
              className="glass-input w-full bg-slate-900"
            >
              <option value="">-- Select Alloy --</option>
              {materials.map(mat => (
                <option key={mat.id} value={mat.id}>{mat.name}</option>
              ))}
            </select>
          </div>
        )}
        
        {adjacentMat && (
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-300 mb-1">
              Temperature Change (ΔT in {unitSystem === 'metric' ? '°C' : '°F'})
            </label>
            <input 
              type="number" 
              value={deltaT} 
              onChange={e => setDeltaT(e.target.value)}
              className="glass-input w-full md:w-1/2"
              placeholder="e.g. 100"
            />
          </div>
        )}
      </div>

      {mismatchStrain !== null && (
        <div className={`p-4 rounded-xl border mt-4 ${isHighMismatch ? 'bg-red-500/10 border-red-500/30' : 'bg-blue-500/10 border-blue-500/20'}`}>
          <div className="flex items-start gap-3">
            {isHighMismatch && <AlertTriangle size={20} className="text-red-400 mt-0.5 flex-shrink-0" />}
            <div>
              <div className="font-semibold text-slate-200">
                Δε = {(mismatchStrain * 1e6).toFixed(0)} µε <span className="text-sm font-normal text-slate-400">(microstrain)</span>
              </div>
              <p className="text-sm mt-1 text-slate-400">
                α₁ ({selectedMaterial.name}) = {selectedMaterial.CTE_10_6} µ/°C<br/>
                α₂ ({adjacentMat.name}) = {adjacentMat.CTE_10_6} µ/°C
              </p>
              {isHighMismatch && (
                <p className="text-sm text-red-300 font-medium mt-2">
                  Warning: Mismatch strain exceeds 1000 µε. This may induce significant thermal stresses and risks of warping or fatigue.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
