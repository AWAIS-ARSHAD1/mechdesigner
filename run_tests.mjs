import { reducer, INITIAL_STATE, makeSlice } from './test_context.mjs';

let state = INITIAL_STATE;
let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log('[PASS] ' + message);
    passCount++;
  } else {
    console.error('[FAIL] ' + message);
    failCount++;
  }
}

console.log('=== Running Phase 1 Verification Checks ===\n');

// --- SETUP ---
// Simulate initial wizard run for a steel material
state = reducer(state, { type: 'UPDATE_MATERIAL', payload: { material: { category: 'steel', Sut_MPa: 1000 } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'baseSe', data: { Se_prime_MPa: 500 } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'ka', data: { ka: 0.8, surfaceFinish: 'machined' } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'kb', data: { kb: 0.9, D: 10 } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'kc', data: { kc: 1.0, loadType: 'bending' } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'kd', data: { kd: 1.0, temperature_C: 20 } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'ke', data: { ke: 0.868 } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'kf', data: { kf: 1.0 } } });
state = reducer(state, { type: 'UPDATE_SLICE', payload: { sliceId: 'results', data: { Se: 312.48 } } });

assert(!state.results.stale, 'Initial results are NOT stale.');

// 1. Dependency graph correctness & 2. Auto-recalculate behavior
// 3. Manual reconfirm on Results only
const newMaterial = { category: 'steel', Sut_MPa: 1200 };
const autoRecalcResults = {
  baseSe: { Se_prime_MPa: 600 },
  ka: { ka: 0.75, surfaceFinish: 'machined' },
  kd: { kd: 1.0, temperature_C: 20 }
};

state = reducer(state, {
  type: 'UPDATE_MATERIAL', 
  payload: { material: newMaterial, autoRecalcResults }
});

assert(state.results.stale, 'Check 1/3: Results slice IS flagged stale after material change.');
assert(!state.baseSe.stale, 'Check 1/3: baseSe is NOT stale (auto-recalculated).');
assert(!state.ka.stale, 'Check 1/3: ka is NOT stale (auto-recalculated).');
assert(!state.kd.stale, 'Check 1/3: kd is NOT stale (auto-recalculated).');
assert(!state.kb.stale, 'Check 1/3: kb is NOT stale (independent).');
assert(!state.kc.stale, 'Check 1/3: kc is NOT stale (independent).');
assert(!state.ke.stale, 'Check 1/3: ke is NOT stale (independent).');
assert(!state.kf.stale, 'Check 1/3: kf is NOT stale (independent).');

assert(
  state.ka.recalcNote === 'Recalculated after material change: 0.8 → 0.75', 
  'Check 2: ka has correct old->new recalc note.'
);

// 4. Non-ferrous ratio cleanup
state = reducer(state, { type: 'UPDATE_MATERIAL', payload: { material: { category: 'aluminum' } } });
state = reducer(state, { type: 'SET_SUT_HOT_RATIO', payload: 0.85 });
assert(state.Sut_hot_ratio === 0.85, 'Check 4 Setup: Sut_hot_ratio set to 0.85 for aluminum.');

// Switch back to steel
state = reducer(state, { type: 'UPDATE_MATERIAL', payload: { material: { category: 'steel' } } });
assert(state.Sut_hot_ratio === null, 'Check 4: Sut_hot_ratio cleared when switching away from aluminum to steel.');

// Switch back to aluminum
state = reducer(state, { type: 'UPDATE_MATERIAL', payload: { material: { category: 'aluminum' } } });
assert(state.Sut_hot_ratio === null, 'Check 4: Sut_hot_ratio remains cleared (does not silently repopulate).');

console.log('\nResults: ' + passCount + ' Passed, ' + failCount + ' Failed.');
if (failCount > 0) process.exit(1);
