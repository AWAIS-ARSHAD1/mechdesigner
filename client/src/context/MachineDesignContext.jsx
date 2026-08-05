/**
 * MachineDesignContext.jsx — Global State with Dependency-Aware Stale Flags
 * ═════════════════════════════════════════════════════════════════════════
 *
 * Manages the endurance-limit wizard's cascading calculation state.
 *
 * Dependency graph (only true mathematical dependencies):
 *   material → [baseSe, ka, kd, results]
 *   baseSe   → [results]
 *   ka       → [results]
 *   kd       → [results]
 *   kb       → [results]
 *   kc       → [results]
 *   ke       → [results]
 *   kf       → [results]
 *
 * When material changes:
 *   - baseSe, ka, kd are AUTO-RECALCULATED (the user's original inputs
 *     haven't changed, only the material-derived Sut feeding those formulas).
 *     Each gets a `recalcNote` showing "old → new".
 *   - results is flagged STALE (manual review required).
 *   - kb, kc, ke, kf are NOT touched (mathematically independent of material).
 *   - Sut_hot_ratio is CLEARED to prevent stale non-ferrous ratios from
 *     silently repopulating on a category switch.
 *
 * When any other factor changes:
 *   - results is flagged STALE.
 */

import { createContext, useContext, useReducer, useCallback } from 'react';

// ─── Slice shape ─────────────────────────────────────────────────
// Each slice: { data: <result object | null>, stale: boolean, recalcNote: string|null }
const makeSlice = (data = null, stale = false, recalcNote = null) => ({ data, stale, recalcNote });

const INITIAL_STATE = {
  material:  makeSlice(),
  baseSe:    makeSlice(),
  ka:        makeSlice(),
  kb:        makeSlice(),
  kc:        makeSlice(),
  kd:        makeSlice(),
  ke:        makeSlice(),
  kf:        makeSlice(),
  results:   makeSlice(),
  stresses:  makeSlice(),
  principalStress: makeSlice(),
  // Extra non-slice state tracked in context
  Sut_hot_ratio: null,
  unitSystem: 'metric', // 'metric' or 'imperial'
};

// ─── Dependency graph ────────────────────────────────────────────
// All factor slices feed into results
const RESULTS_DEPENDENTS_OF = ['material', 'baseSe', 'ka', 'kb', 'kc', 'kd', 'ke', 'kf'];

// ─── Reducer ─────────────────────────────────────────────────────
function reducer(state, action) {
  switch (action.type) {
    case 'UPDATE_SLICE': {
      const { sliceId, data, recalcNote } = action.payload;
      const newState = {
        ...state,
        [sliceId]: makeSlice(data, false, recalcNote || null),
      };

      // If any factor or baseSe changes, mark results as stale
      if (RESULTS_DEPENDENTS_OF.includes(sliceId) && state.results.data != null) {
        newState.results = makeSlice(state.results.data, true, null);
      }
      
      // If stresses or material changes, mark principalStress as stale
      if ((sliceId === 'stresses' || sliceId === 'material') && state.principalStress.data != null) {
        newState.principalStress = makeSlice(state.principalStress.data, true, null);
      }

      return newState;
    }

    case 'UPDATE_MATERIAL': {
      // Material changed — special handling
      const { material, autoRecalcResults } = action.payload;

      const newState = {
        ...state,
        material: makeSlice(material, false, null),
        // Always clear Sut_hot_ratio on any material change
        Sut_hot_ratio: null,
      };

      // Auto-recalc results: baseSe, ka, kd get new data + recalcNote
      if (autoRecalcResults) {
        for (const [sliceId, result] of Object.entries(autoRecalcResults)) {
          if (result && state[sliceId]?.data) {
            const oldValue = sliceId === 'baseSe'
              ? state[sliceId].data.Se_prime_MPa
              : state[sliceId].data[sliceId === 'ka' ? 'ka' : 'kd'];
            const newValue = sliceId === 'baseSe'
              ? result.Se_prime_MPa
              : result[sliceId === 'ka' ? 'ka' : 'kd'];

            const note = oldValue !== newValue
              ? `Recalculated after material change: ${oldValue} → ${newValue}`
              : null;
            newState[sliceId] = makeSlice(result, false, note);
          } else if (result) {
            // Had no previous data, just set the new result
            newState[sliceId] = makeSlice(result, false, null);
          }
        }
      }

      // Flag results, stresses, and principalStress as stale if they had data
      if (state.results.data != null) {
        newState.results = makeSlice(state.results.data, true, null);
      }
      if (state.stresses && state.stresses.data != null) {
        newState.stresses = makeSlice(state.stresses.data, true, null);
      }
      if (state.principalStress && state.principalStress.data != null) {
        newState.principalStress = makeSlice(state.principalStress.data, true, null);
      }

      return newState;
    }

    case 'CONFIRM_SLICE': {
      const { sliceId } = action.payload;
      return {
        ...state,
        [sliceId]: makeSlice(state[sliceId].data, false, null),
      };
    }

    case 'SET_SUT_HOT_RATIO': {
      return {
        ...state,
        Sut_hot_ratio: action.payload,
      };
    }

    case 'TOGGLE_UNIT_SYSTEM': {
      return {
        ...state,
        unitSystem: state.unitSystem === 'metric' ? 'imperial' : 'metric',
      };
    }

    case 'RESET_ALL':
      return { ...INITIAL_STATE };

    case 'RESTART_WITH_MATERIAL': {
      return {
        ...INITIAL_STATE,
        material: makeSlice(action.payload, false, null),
      };
    }

    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────
const MachineDesignContext = createContext(null);

export function MachineDesignProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  const updateSlice = useCallback((sliceId, data) => {
    dispatch({ type: 'UPDATE_SLICE', payload: { sliceId, data } });
  }, []);

  const updateMaterial = useCallback((material, autoRecalcResults = null) => {
    dispatch({ type: 'UPDATE_MATERIAL', payload: { material, autoRecalcResults } });
  }, []);

  const confirmSlice = useCallback((sliceId) => {
    dispatch({ type: 'CONFIRM_SLICE', payload: { sliceId } });
  }, []);

  const setSutHotRatio = useCallback((ratio) => {
    dispatch({ type: 'SET_SUT_HOT_RATIO', payload: ratio });
  }, []);

  const toggleUnitSystem = useCallback(() => {
    dispatch({ type: 'TOGGLE_UNIT_SYSTEM' });
  }, []);

  const resetAll = useCallback(() => {
    dispatch({ type: 'RESET_ALL' });
  }, []);

  const restartWithMaterial = useCallback((material) => {
    dispatch({ type: 'RESTART_WITH_MATERIAL', payload: material });
  }, []);

  // Build the legacy wizardData shape for backward compat with step components
  const wizardData = {
    material:  state.material.data,
    baseSe:    state.baseSe.data,
    ka:        state.ka.data,
    kb:        state.kb.data,
    kc:        state.kc.data,
    kd:        state.kd.data,
    ke:        state.ke.data,
    kf:        state.kf.data,
    results:   state.results.data,
    stresses:  state.stresses.data,
    principalStress: state.principalStress.data,
  };

  const value = {
    state,
    wizardData,
    updateSlice,
    updateMaterial,
    confirmSlice,
    setSutHotRatio,
    resetAll,
    restartWithMaterial,
    // Convenience getters
    isSliceStale: (sliceId) => state[sliceId]?.stale ?? false,
    getRecalcNote: (sliceId) => state[sliceId]?.recalcNote ?? null,
    Sut_hot_ratio: state.Sut_hot_ratio,
    unitSystem: state.unitSystem,
    toggleUnitSystem,
  };

  return (
    <MachineDesignContext.Provider value={value}>
      {children}
    </MachineDesignContext.Provider>
  );
}

export function useMachineDesign() {
  const ctx = useContext(MachineDesignContext);
  if (!ctx) {
    throw new Error('useMachineDesign must be used within a MachineDesignProvider');
  }
  return ctx;
}

export default MachineDesignContext;
