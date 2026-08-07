import { useState, useEffect } from 'react';
import { Search, ChevronRight, Layers, AlertTriangle } from 'lucide-react';
import { fetchCategories, fetchMaterialsByCategory, searchMaterials } from '../../../services/api';
import { useMachineDesign } from '../../../context/MachineDesignContext';
import AshbyPlot from './AshbyPlot';
import CTEMismatch from './CTEMismatch';

const NON_FERROUS_IDS = ['aluminum', 'titanium', 'copper'];

export default function MaterialSelectStep({ wizardData, updateData, goNext }) {
  const { unitSystem } = useMachineDesign();
  const unit = unitSystem === 'metric' ? 'MPa' : 'kpsi';
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const [customSut, setCustomSut] = useState('');
  const [customSy, setCustomSy] = useState('');
  const [customName, setCustomName] = useState('Custom Material');

  useEffect(() => {
    fetchCategories().then(setCategories).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedCategory && selectedCategory !== 'custom') {
      setLoading(true);
      fetchMaterialsByCategory(selectedCategory)
        .then(setMaterials)
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      setMaterials([]);
    }
  }, [selectedCategory]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const results = await searchMaterials(searchQuery);
      setSearchResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = () => {
    const sut = Number(customSut);
    const sy = customSy ? Number(customSy) : null;
    
    let Sut_MPa, Sut_kpsi, Sy_MPa, Sy_kpsi;
    
    if (unit === 'MPa') {
      Sut_MPa = sut;
      Sut_kpsi = sut * 0.145038;
      Sy_MPa = sy;
      Sy_kpsi = sy ? sy * 0.145038 : null;
    } else {
      Sut_kpsi = sut;
      Sut_MPa = sut * 6.89476;
      Sy_kpsi = sy;
      Sy_MPa = sy ? sy * 6.89476 : null;
    }
    
    const mat = {
      id: 'custom-' + Date.now(),
      name: customName || 'Custom Material',
      category: 'custom',
      condition: 'User Defined',
      Sut_MPa: Math.round(Sut_MPa),
      Sut_kpsi: Math.round(Sut_kpsi),
      Sy_MPa: Sy_MPa ? Math.round(Sy_MPa) : null,
      Sy_kpsi: Sy_kpsi ? Math.round(Sy_kpsi) : null,
      notes: 'Custom material values provided by user.'
    };
    
    selectMaterial(mat);
  };

  const selectMaterial = (mat) => {
    updateData('material', mat);
    goNext();
  };

  const displayMaterials = searchResults || materials;
  const isNonFerrous = selectedCategory && NON_FERROUS_IDS.includes(selectedCategory);
  
  const allCategories = [...categories, { id: 'custom', label: 'Other / Custom Material', count: '-' }];

  return (
    <div className="step-card space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Select Your Material</h2>
        <p className="text-sm text-slate-400">
          Choose a material category and then pick a specific alloy, or search by name.
        </p>
      </div>



      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search materials (e.g., 4140, aluminum, titanium)..."
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setSearchResults(null); }}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            className="glass-input w-full pl-10"
          />
        </div>
        <button onClick={handleSearch} className="glass-button px-4 text-sm font-medium text-slate-300">
          Search
        </button>
      </div>

      {/* Category pills */}
      {!searchResults && (
        <div className="flex flex-wrap gap-2">
          {allCategories.map(cat => (
            <button
              key={cat.id}
              onClick={() => { setSelectedCategory(cat.id); setSearchResults(null); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                selectedCategory === cat.id
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  : 'glass-button text-slate-300'
              }`}
            >
              <Layers size={14} />
              {cat.label}
              <span className="text-xs text-slate-500">({cat.count})</span>
            </button>
          ))}
        </div>
      )}

      {/* Non-ferrous warning */}
      {isNonFerrous && !searchResults && (
        <div className="warning-banner">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-300 mb-1">Non-Ferrous Alloy — No True Endurance Limit</p>
            <p>
              Unlike steels, {selectedCategory} alloys do not exhibit a true infinite-life endurance limit.
              The S-N curve never becomes fully horizontal. Values shown represent <strong>fatigue strength
              at a stated finite cycle count</strong> (typically 5×10⁸ cycles), not a true Se′.
              These values come from the material database, not the 0.5×Sut steel approximation.
            </p>
          </div>
        </div>
      )}

      {/* Custom Material Form */}
      {selectedCategory === 'custom' && !searchResults && (
        <div className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl space-y-4 animate-fluid-mount">
          <div>
            <h3 className="text-lg font-semibold text-white">Custom Material Properties</h3>
            <p className="text-sm text-slate-400">Enter your experimental or provided material strengths.</p>
          </div>
          
          <div className="space-y-4 mt-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Material Name (Optional)</label>
              <input type="text" value={customName} onChange={e => setCustomName(e.target.value)} className="glass-input w-full" placeholder="e.g. Unknown Steel Alloy" />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Ultimate Tensile Strength, Sut ({unit}) <span className="text-red-400">*</span></label>
                <input type="number" value={customSut} onChange={e => setCustomSut(e.target.value)} className="glass-input w-full" placeholder="Required" />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Yield Strength, Sy ({unit})</label>
                <input type="number" value={customSy} onChange={e => setCustomSy(e.target.value)} className="glass-input w-full" placeholder="Optional" />
              </div>
            </div>

            <button 
              onClick={handleCustomSubmit}
              disabled={!customSut || isNaN(customSut) || Number(customSut) <= 0}
              className="glass-button w-full mt-4 py-3 bg-blue-500/20 text-blue-300 border border-blue-500/30 hover:bg-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium"
            >
              Use Custom Material
            </button>
          </div>
        </div>
      )}

      {/* Material list */}
      {loading && (
        <div className="text-center py-8 text-slate-400">
          <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          Loading materials...
        </div>
      )}

      {!loading && displayMaterials.length > 0 && (
        <div className="grid gap-2 max-h-[400px] overflow-y-auto pr-1">
          {displayMaterials.map(mat => {
            const isSelected = wizardData.material?.id === mat.id;
            const matIsNonFerrous = NON_FERROUS_IDS.includes(mat.category);

            return (
              <button
                key={mat.id}
                onClick={() => selectMaterial(mat)}
                className={`flex items-center justify-between p-4 rounded-xl text-left transition-all group ${
                  isSelected
                    ? 'bg-blue-500/15 border border-blue-500/30'
                    : 'glass-button'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white text-sm">
                    {mat.name}
                    <span className="ml-2 text-xs text-slate-400 font-normal">{mat.condition}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                    <span>
                      Sut = {unit === 'MPa' ? `${mat.Sut_MPa} MPa` : `${mat.Sut_kpsi} kpsi`}
                    </span>
                    {mat.Sy_MPa != null && (
                      <span>
                        Sy = {unit === 'MPa' ? `${mat.Sy_MPa} MPa` : `${mat.Sy_kpsi} kpsi`}
                      </span>
                    )}
                    {matIsNonFerrous && mat.fatigueStrength_MPa && (
                      <span className="text-amber-400/80">
                        Fatigue: {unit === 'MPa'
                          ? `${mat.fatigueStrength_MPa} MPa`
                          : `${mat.fatigueStrength_kpsi} kpsi`
                        } @ {mat.fatigueCycles}
                      </span>
                    )}
                    {mat.hardness_HB && <span>HB = {mat.hardness_HB}</span>}
                  </div>
                  {mat.notes && (
                    <div className="text-xs text-slate-500 mt-0.5">{mat.notes}</div>
                  )}
                </div>
                <ChevronRight
                  size={18}
                  className="text-slate-600 group-hover:text-blue-400 transition-colors flex-shrink-0 ml-3"
                />
              </button>
            );
          })}
        </div>
      )}

      {!loading && searchResults && searchResults.length === 0 && (
        <div className="text-center py-8 text-slate-400 text-sm">
          No materials found matching "{searchQuery}"
        </div>
      )}

      {/* New Features */}
      {wizardData.material && (
        <div className="pt-4 border-t border-slate-700/50 mt-4 space-y-4">
          <AshbyPlot selectedMaterial={wizardData.material} materials={materials} />
          <CTEMismatch selectedMaterial={wizardData.material} />
        </div>
      )}
    </div>
  );
}
