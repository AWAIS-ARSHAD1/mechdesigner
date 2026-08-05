import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  Circle,
  CircleDot,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useMachineDesign } from '../../context/MachineDesignContext';
import { calculateBaseEndurance, calculateKa, calculateKd } from '../../services/api';
import Disclaimer from '../Disclaimer';
import MaterialSelectStep from './steps/MaterialSelectStep';
import BaseEnduranceStep from './steps/BaseEnduranceStep';
import KaStep from './steps/KaStep';
import KbStep from './steps/KbStep';
import KcStep from './steps/KcStep';
import KdStep from './steps/KdStep';
import KeStep from './steps/KeStep';
import KfStep from './steps/KfStep';
import ResultsStep from './steps/ResultsStep';
import MaterialSuggestionStep from './steps/MaterialSuggestionStep';

// ─── Phase-grouped step definitions ──────────────────────────────
const PHASES = [
  {
    id: 'material-env',
    label: 'Phase 1: Material & Environment',
    steps: [
      { id: 'material', label: 'Material',     shortLabel: 'Material' },
      { id: 'baseSe',   label: "Base Se'",      shortLabel: "Se'" },
    ],
  },
  {
    id: 'modifiers',
    label: 'Phase 2: Modification Factors',
    steps: [
      { id: 'ka', label: 'ka — Surface',      shortLabel: 'ka' },
      { id: 'kb', label: 'kb — Size',          shortLabel: 'kb' },
      { id: 'kc', label: 'kc — Load',          shortLabel: 'kc' },
      { id: 'kd', label: 'kd — Temp',          shortLabel: 'kd' },
      { id: 'ke', label: 'ke — Reliability',   shortLabel: 'ke' },
      { id: 'kf', label: 'kf — Misc',          shortLabel: 'kf' },
    ],
  },
  {
    id: 'results',
    label: 'Phase 3: Results & Analysis',
    steps: [
      { id: 'results',    label: 'Results',     shortLabel: 'Se' },
      { id: 'suggestion', label: 'Suggestions', shortLabel: 'AI' },
    ],
  },
];

// Flatten phases into ordered step list for navigation
const STEPS = PHASES.flatMap(p => p.steps);

export default function WizardContainer() {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const {
    state,
    wizardData,
    updateSlice,
    updateMaterial,
    confirmSlice,
    resetAll,
    restartWithMaterial: ctxRestartWithMaterial,
    isSliceStale,
    getRecalcNote,
  } = useMachineDesign();

  // ─── Bridge: updateData for step components ──────────────────
  // Step components call updateData(stepId, data) — we route
  // material updates through the special path with auto-recalc.
  const updateData = useCallback(async (stepId, data) => {
    if (stepId === 'material') {
      // Auto-recalculate baseSe, ka, kd with the new material's Sut
      const autoRecalcResults = {};

      // Only auto-recalc if the user had already completed these steps
      try {
        // baseSe: always recalculate — it depends only on material
        const baseSeResult = await calculateBaseEndurance({
          Sut_MPa: data.Sut_MPa,
          category: data.category,
          fatigueStrength_MPa: data.fatigueStrength_MPa || null,
          fatigueCycles: data.fatigueCycles || null,
        });
        autoRecalcResults.baseSe = baseSeResult;

        // ka: recalculate if user had previously selected a surface finish
        if (state.ka.data?.surfaceFinish) {
          const kaResult = await calculateKa({
            surfaceFinish: state.ka.data.surfaceFinish,
            Sut_MPa: data.Sut_MPa,
          });
          autoRecalcResults.ka = { ...kaResult, surfaceFinish: state.ka.data.surfaceFinish };
        }

        // kd: recalculate if user had previously set a temperature
        if (state.kd.data?.temperature_C != null) {
          const kdResult = await calculateKd({
            temperature_C: state.kd.data.temperature_C,
            category: data.category,
            // Sut_hot_ratio is cleared on material change — so for non-ferrous
            // at elevated temp, this will return the "ratio required" error,
            // which is correct: the user needs to re-enter it.
          });
          if (!kdResult.error) {
            autoRecalcResults.kd = kdResult;
          }
          // If it errors (non-ferrous needing ratio), leave kd as-is;
          // the user will see the ratio input when they visit KdStep.
        }
      } catch (err) {
        console.error('Auto-recalc error:', err);
      }

      updateMaterial(data, autoRecalcResults);
    } else {
      updateSlice(stepId, data);
    }
  }, [state.ka.data, state.kd.data, updateMaterial, updateSlice]);

  // ─── Navigation ──────────────────────────────────────────────
  const goNext = useCallback(() => {
    setDirection(1);
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
  }, []);

  const goBack = useCallback(() => {
    setDirection(-1);
    setCurrentStep(prev => Math.max(prev - 1, 0));
  }, []);

  const goToStep = useCallback((index) => {
    setDirection(index > currentStep ? 1 : -1);
    setCurrentStep(index);
  }, [currentStep]);

  const handleReset = useCallback(() => {
    resetAll();
    setCurrentStep(0);
    setDirection(-1);
  }, [resetAll]);

  const handleRestartWithMaterial = useCallback((material) => {
    ctxRestartWithMaterial(material);
    setCurrentStep(1); // skip to baseSe
    setDirection(1);
  }, [ctxRestartWithMaterial]);

  // ─── Step completion check ───────────────────────────────────
  const stepCompleted = (index) => {
    const stepId = STEPS[index].id;
    if (stepId === 'suggestion') return false;
    if (stepId === 'results') return wizardData.results != null;
    return wizardData[stepId] != null;
  };

  // ─── Step rendering ──────────────────────────────────────────
  const renderStep = () => {
    const step = STEPS[currentStep];
    const commonProps = { wizardData, updateData, goNext, goBack };

    switch (step.id) {
      case 'material':
        return <MaterialSelectStep {...commonProps} />;
      case 'baseSe':
        return <BaseEnduranceStep {...commonProps} />;
      case 'ka':
        return <KaStep {...commonProps} />;
      case 'kb':
        return <KbStep {...commonProps} />;
      case 'kc':
        return <KcStep {...commonProps} />;
      case 'kd':
        return <KdStep {...commonProps} />;
      case 'ke':
        return <KeStep {...commonProps} />;
      case 'kf':
        return <KfStep {...commonProps} />;
      case 'results':
        return <ResultsStep {...commonProps} />;
      case 'suggestion':
        return <MaterialSuggestionStep {...commonProps} restartWithMaterial={handleRestartWithMaterial} />;
      default:
        return null;
    }
  };

  // ─── Current step metadata ───────────────────────────────────
  const currentStepId = STEPS[currentStep].id;
  const currentStale = isSliceStale(currentStepId);
  const currentRecalcNote = getRecalcNote(currentStepId);

  return (
    <div className="flex flex-col gap-5 w-full animate-fluid-mount">
      <Disclaimer />

      {/* Progress bar — grouped by phase */}
      <div className="flex flex-col gap-1.5 px-1 overflow-x-auto pb-1">
        {PHASES.map((phase, phaseIdx) => {
          // Find global index offset for this phase
          const phaseStartIdx = PHASES.slice(0, phaseIdx).reduce((sum, p) => sum + p.steps.length, 0);

          return (
            <div key={phase.id}>
              {/* Phase label */}
              <div className="flex items-center gap-2 mb-1 mt-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium whitespace-nowrap">
                  {phase.label}
                </span>
                <div className="flex-1 border-t border-white/5" />
              </div>

              {/* Steps in this phase */}
              <div className="flex items-center gap-1">
                {phase.steps.map((step, stepIdx) => {
                  const globalIdx = phaseStartIdx + stepIdx;
                  const completed = stepCompleted(globalIdx);
                  const isCurrent = globalIdx === currentStep;
                  const isClickable = globalIdx === 0 || stepCompleted(globalIdx - 1) || globalIdx <= currentStep;
                  const stale = isSliceStale(step.id);

                  return (
                    <button
                      key={step.id}
                      onClick={() => isClickable && goToStep(globalIdx)}
                      disabled={!isClickable}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200
                        ${isCurrent
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : stale && completed
                            ? 'text-amber-400 hover:bg-amber-500/10 cursor-pointer'
                            : completed
                              ? 'text-emerald-400 hover:bg-white/5 cursor-pointer'
                              : isClickable
                                ? 'text-slate-400 hover:bg-white/5 cursor-pointer'
                                : 'text-slate-600 cursor-not-allowed'
                        }`}
                    >
                      {stale && completed ? (
                        <AlertTriangle size={14} className="text-amber-400" />
                      ) : completed ? (
                        <CheckCircle2 size={14} className="text-emerald-400" />
                      ) : isCurrent ? (
                        <CircleDot size={14} className="text-blue-400" />
                      ) : (
                        <Circle size={14} />
                      )}
                      <span className="hidden sm:inline">{step.shortLabel}</span>
                    </button>
                  );
                })}

                {/* Reset button — only on the last phase row */}
                {phaseIdx === PHASES.length - 1 && (
                  <div className="ml-auto flex-shrink-0">
                    <button
                      onClick={handleReset}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all"
                      title="Start over"
                    >
                      <RotateCcw size={14} />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Stale review banner — only for results step */}
      {currentStale && currentStepId === 'results' && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm animate-fade-in">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
          <div className="flex-1">
            <p className="font-semibold text-amber-300 mb-0.5">Upstream parameters have changed</p>
            <p>Please review and re-confirm these calculations.</p>
          </div>
          <button
            onClick={() => confirmSlice('results')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-medium hover:bg-amber-500/30 transition-colors flex-shrink-0"
          >
            <RefreshCw size={12} />
            Re-confirm
          </button>
        </div>
      )}

      {/* Auto-recalc note — for baseSe, ka, kd */}
      {currentRecalcNote && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-300 text-xs animate-fade-in">
          <RefreshCw size={12} className="flex-shrink-0" />
          {currentRecalcNote}
        </div>
      )}

      {/* Step content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={STEPS[currentStep].id}
          initial={{ opacity: 0, x: direction * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -40 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {/* Navigation buttons */}
      <div className="flex justify-between items-center pt-2">
        <button
          onClick={goBack}
          disabled={currentStep === 0}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
            ${currentStep === 0
              ? 'text-slate-600 cursor-not-allowed'
              : 'text-slate-300 glass-button hover:text-white'
            }`}
        >
          <ChevronLeft size={16} /> Back
        </button>

        {currentStep < STEPS.length - 1 && (
          <button
            onClick={goNext}
            disabled={!stepCompleted(currentStep)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all
              ${stepCompleted(currentStep)
                ? 'primary-gradient'
                : 'text-slate-500 bg-slate-800/50 border border-white/5 cursor-not-allowed'
              }`}
          >
            Continue <ChevronRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
