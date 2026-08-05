import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Zap,
  TrendingUp,
  Settings,
  Wrench,
  CircleDot,
  Cog,
  Link2,
  Target,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import UnitToggle from './wizard/UnitToggle';

const AnimatedTargetIcon = ({ size = 24, className = '', isActive = false }) => {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      {/* Base Target Icon */}
      <motion.svg 
        xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" 
        className={`absolute inset-0 ${isActive ? 'text-blue-400' : ''}`}
        initial={false}
        animate={isActive ? { opacity: [0.5, 1], scale: [0.9, 1] } : { opacity: 1, scale: 1 }}
        transition={{ duration: 2, ease: "easeOut" }}
      >
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </motion.svg>
      {/* Animated Snappy Ripples (One-shot) */}
      {isActive && (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="absolute inset-0 z-10 pointer-events-none">
          {[0, 1].map((i) => (
            <motion.circle key={i} cx="12" cy="12" r="2"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 5, opacity: 0 }}
              transition={{ duration: 2, delay: i * 0.5, ease: "easeOut" }}
              style={{ transformOrigin: 'center' }}
            />
          ))}
          <motion.circle cx="12" cy="12" r="2" fill="#60a5fa"
            animate={{ scale: [1, 2.5, 1] }}
            transition={{ duration: 2, ease: "easeOut" }}
            style={{ transformOrigin: 'center' }}
          />
        </svg>
      )}
    </div>
  );
};

const AnimatedShieldIcon = ({ size = 24, className = '', isActive = false }) => {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      {/* Base Shield Icon */}
      <motion.svg 
        xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" 
        className={`absolute inset-0 ${isActive ? 'text-blue-400' : ''}`}
        initial={false}
        animate={isActive ? { opacity: [0.3, 1], scale: [0.95, 1] } : { opacity: 1, scale: 1 }}
        transition={{ duration: 2, ease: "easeOut" }}
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
      </motion.svg>
      {/* Holographic Border Sweep (One-shot) */}
      {isActive && (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="absolute inset-0 z-10 drop-shadow-[0_0_8px_rgba(96,165,250,1)] pointer-events-none">
          <motion.path 
            d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" 
            initial={{ pathLength: 0.3, pathOffset: 0, opacity: 1 }}
            animate={{ pathOffset: 1, opacity: 0 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />
          <motion.path 
            d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" 
            initial={{ pathLength: 0.3, pathOffset: 0.5, opacity: 1 }}
            animate={{ pathOffset: 1.5, opacity: 0 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />
        </svg>
      )}
    </div>
  );
};

const modules = [
  {
    id: 'endurance',
    label: 'Material & Endurance Limit',
    icon: Target,
    customIcon: AnimatedTargetIcon,
    active: true,
    description: 'Fatigue endurance limit wizard',
  },
  {
    id: 'static-failure',
    label: 'Static Failure Theories',
    icon: Shield,
    customIcon: AnimatedShieldIcon,
    active: true,
    description: 'Static Stresses & Kt',
  },
  {
    id: 'fatigue-criteria',
    label: 'Fatigue Failure Criteria',
    icon: TrendingUp,
    active: false,
    description: 'Goodman, Gerber, Soderberg, ASME-elliptic',
  },
  {
    id: 'shaft-design',
    label: 'Shaft Design',
    icon: Settings,
    active: false,
    description: 'Combined bending/torsion, deflection, critical speed',
  },
  {
    id: 'fastener-design',
    label: 'Fastener Design',
    icon: Link2,
    active: false,
    description: 'Bolted joints, preload, fatigue of bolts',
  },
  {
    id: 'spring-design',
    label: 'Spring Design',
    icon: Zap,
    active: false,
    description: 'Compression, extension, torsion springs',
  },
  {
    id: 'welded-joints',
    label: 'Welded Joints',
    icon: Wrench,
    active: false,
    description: 'Welded and riveted joint design',
  },
  {
    id: 'bearing-selection',
    label: 'Bearing Selection',
    icon: CircleDot,
    active: false,
    description: 'Rolling-contact bearing selection',
  },
  {
    id: 'gear-design',
    label: 'Gear Design',
    icon: Cog,
    active: false,
    description: 'Spur, helical, bevel — AGMA stress equations',
  },
];

export default function Sidebar({ activeModule, onModuleChange }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div
      className={`glass-panel rounded-none border-x-0 border-b-0 border-t border-white/10 transition-all duration-300 flex z-50 bg-[#0f172a]
        fixed bottom-0 left-0 w-full flex-row justify-around items-center pt-2 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]
        md:relative md:bottom-auto md:left-auto md:h-full md:flex-col md:justify-start md:border-t-0 md:border-r md:pt-0 md:px-0 md:pb-0 md:overflow-y-auto
        ${isCollapsed ? 'md:w-20' : 'md:w-72'}`}
    >
      {/* Header — Desktop only */}
      <div className="hidden md:flex p-4 items-center justify-between border-b border-white/10 w-full flex-shrink-0">
        {!isCollapsed && (
          <div className="flex items-center gap-2.5 font-bold text-xl">
            <span className="inline-block animate-spin-slow">⚙️</span>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-violet-400">
              MechDesigner
            </span>
          </div>
        )}
        {isCollapsed && (
          <span className="text-xl mx-auto inline-block animate-spin-slow">⚙️</span>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-slate-400 hover:text-white transition-colors p-1"
        >
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 w-full flex flex-row justify-around md:flex-col md:gap-1 md:px-3 md:py-4 overflow-x-auto md:overflow-x-visible">
        {modules.map((mod) => {
          const Icon = mod.icon;
          const isActive = activeModule === mod.id;
          const isDisabled = !mod.active;

          return (
            <button
              key={mod.id}
              onClick={() => {
                if (mod.active) onModuleChange(mod.id);
              }}
              disabled={isDisabled}
              className={`flex flex-col md:flex-row items-center md:gap-3 p-2 md:p-3 rounded-xl transition-all duration-300 relative min-w-[44px] min-h-[44px] justify-center group
                ${isCollapsed ? 'md:justify-center' : 'md:justify-start'}
                ${isActive
                  ? 'text-white md:bg-blue-500/10'
                  : isDisabled
                    ? 'text-slate-500 cursor-not-allowed opacity-50'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
            >
              {/* Active indicator */}
              {isActive && (
                <>
                  <motion.div
                    layoutId="sidebar-active"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="hidden md:block absolute left-0 top-1/4 bottom-1/4 w-1 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.8)]"
                  />
                  <div className="md:hidden absolute inset-0 bg-blue-500/10 rounded-xl" />
                </>
              )}

              <span className="flex-shrink-0 flex items-center justify-center w-5 h-5 mb-1 md:mb-0 z-10">
                {mod.customIcon ? (
                  <mod.customIcon size={20} className={isActive ? 'text-blue-400' : ''} isActive={isActive} />
                ) : (
                  <Icon size={20} className={isActive ? 'text-blue-400' : ''} />
                )}
              </span>

              {!isCollapsed && (
                <div className="hidden md:flex md:flex-col md:min-w-0 z-10">
                  <span className="font-medium text-sm whitespace-nowrap flex items-center gap-2">
                    {mod.label}
                    {isDisabled && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-700/60 text-slate-400 font-normal">
                        Soon
                      </span>
                    )}
                  </span>
                </div>
              )}

              {/* Mobile label */}
              <span className="md:hidden text-[10px] whitespace-nowrap z-10 landscape:[@media(max-height:500px)]:hidden">
                {mod.active ? mod.label.split(' ')[0] : '—'}
              </span>

              {/* Tooltip for collapsed state */}
              {isCollapsed && (
                <div className="hidden md:group-hover:block absolute left-full ml-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-white/10 text-sm text-white whitespace-nowrap z-50 shadow-xl">
                  {mod.label}
                  {isDisabled && <span className="text-slate-400 ml-1">(Coming Soon)</span>}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer — Desktop only */}
      <div className="hidden md:block p-4 border-t border-white/10 w-full flex-shrink-0">
        {!isCollapsed ? (
          <div className="space-y-4">
            <UnitToggle />
            <div className="bg-black/20 rounded-xl p-3 border border-white/5">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Reference</div>
              <div className="text-xs text-slate-300">
                Shigley's MED, 11th Ed.
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-lg flex flex-col gap-4 items-center">
            <UnitToggle />
            <span title="Shigley's">📘</span>
          </div>
        )}
      </div>
    </div>
  );
}
