/**
 * test_context.mjs — Global State Reducer (Pure Logic for Testing)
 * ════════════════════════════════════════════════════════════════
 */

// ─── Slice shape ─────────────────────────────────────────────────
// Each slice: { data: <result object | null>, stale: boolean, recalcNote: string|null }
export const makeSlice = (data = null, stale = false, recalcNote = null) => ({ data, stale, recalcNote });

export const INITIAL_STATE = {
  material:  makeSlice(),
  baseSe:    makeSlice(),
  ka:        makeSlice(),
  kb:        makeSlice(),
  kc:        makeSlice(),
  kd:        makeSlice(),
  ke:        makeSlice(),
  kf:        makeSlice(),
  results:   makeSlice(),
  // Extra non-slice state tracked in context
  Sut_hot_ratio: null,
};

// ─── Dependency graph ────────────────────────────────────────────
// All factor slices feed into results
const RESULTS_DEPENDENTS_OF = ['material', 'baseSe', 'ka', 'kb', 'kc', 'kd', 'ke', 'kf'];

// ─── Reducer ─────────────────────────────────────────────────────
export function reducer(state, action) {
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

      // Flag results as stale if it had data
      if (state.results.data != null) {
        newState.results = makeSlice(state.results.data, true, null);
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
