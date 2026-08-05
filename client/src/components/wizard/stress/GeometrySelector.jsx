import { useState, useEffect } from 'react';
import 'katex/dist/katex.min.css';
import { InlineMath } from 'react-katex';
import { K_t, D_sym, d_sym, r_sym, w_sym } from '../../../constants/formulas';
import { useMachineDesign } from '../../../context/MachineDesignContext';

export default function GeometrySelector({ onGeometryChange }) {
  const { unitSystem } = useMachineDesign();
  const unitLabel = unitSystem === 'metric' ? 'mm' : 'in';

  const [geometry, setGeometry] = useState('shouldered_shaft');
  const [dims, setDims] = useState({ D: 20, d: 10, r: 2 });
  const [plateDims, setPlateDims] = useState({ w: 50, d: 10 });

  useEffect(() => {
    // Initial emit
    onGeometryChange({ geometry, dims });
  }, []);

  const handleGeoChange = (e) => {
    const newGeo = e.target.value;
    setGeometry(newGeo);
    if (newGeo === 'hole_in_plate') {
      onGeometryChange({ geometry: newGeo, dims: plateDims });
    } else {
      onGeometryChange({ geometry: newGeo, dims });
    }
  };

  const handleDimChange = (field, value) => {
    const val = parseFloat(value) || 0;
    if (geometry === 'hole_in_plate') {
      const newDims = { ...plateDims, [field]: val };
      setPlateDims(newDims);
      onGeometryChange({ geometry, dims: newDims });
    } else {
      const newDims = { ...dims, [field]: val };
      setDims(newDims);
      onGeometryChange({ geometry, dims: newDims });
    }
  };

  return (
    <div className="bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-700">
      <h3 className="text-lg font-semibold text-slate-200 mb-4">Geometry & Stress Concentration (<InlineMath math={K_t} />)</h3>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-slate-300 mb-1">Feature Type</label>
        <select 
          value={geometry} 
          onChange={handleGeoChange}
          className="w-full rounded-md border-slate-600 bg-slate-900 text-slate-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border"
        >
          <option value="shouldered_shaft">Shouldered Shaft (Fillet)</option>
          <option value="grooved_shaft">Grooved Shaft</option>
          <option value="hole_in_plate">Transverse Hole in Plate</option>
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {geometry !== 'hole_in_plate' ? (
          <>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Major Dia. <InlineMath math={D_sym} /> ({unitLabel})</label>
              <input type="number" value={dims.D} onChange={e => handleDimChange('D', e.target.value)} className="w-full p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Minor Dia. <InlineMath math={d_sym} /> ({unitLabel})</label>
              <input type="number" value={dims.d} onChange={e => handleDimChange('d', e.target.value)} className="w-full p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Radius <InlineMath math={r_sym} /> ({unitLabel})</label>
              <input type="number" value={dims.r} onChange={e => handleDimChange('r', e.target.value)} className="w-full p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Plate Width <InlineMath math={w_sym} /> ({unitLabel})</label>
              <input type="number" value={plateDims.w} onChange={e => handleDimChange('w', e.target.value)} className="w-full p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Hole Dia. <InlineMath math={d_sym} /> ({unitLabel})</label>
              <input type="number" value={plateDims.d} onChange={e => handleDimChange('d', e.target.value)} className="w-full p-2 border border-slate-600 bg-slate-900 text-slate-200 rounded" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
