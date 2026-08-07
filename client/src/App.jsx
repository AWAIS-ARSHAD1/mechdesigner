import { useState } from 'react';
import Sidebar from './components/Sidebar';
import WizardContainer from './components/wizard/WizardContainer';
import StaticFailureContainer from './components/wizard/stress/StaticFailureContainer';
import FatigueFailureContainer from './components/wizard/fatigue/FatigueFailureContainer';
import { Construction } from 'lucide-react';

function ComingSoonPlaceholder({ moduleName }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <Construction className="w-16 h-16 text-slate-600 mb-4" />
      <h2 className="text-2xl font-bold text-slate-400 mb-2">{moduleName}</h2>
      <p className="text-slate-500 max-w-md">
        This module is planned for a future phase. The codebase is architected so it can be
        added as a new sidebar module without rearchitecting the existing system.
      </p>
    </div>
  );
}

export default function App() {
  const [activeModule, setActiveModule] = useState('endurance');

  const renderModule = () => {
    switch (activeModule) {
      case 'endurance':
        return <WizardContainer />;
      case 'static-failure':
        return <StaticFailureContainer />;
      case 'fatigue-criteria':
        return <FatigueFailureContainer />;
      case 'shaft-design':
        return <ComingSoonPlaceholder moduleName="Shaft Design" />;
      case 'fastener-design':
        return <ComingSoonPlaceholder moduleName="Fastener Design" />;
      case 'spring-design':
        return <ComingSoonPlaceholder moduleName="Spring Design" />;
      case 'welded-joints':
        return <ComingSoonPlaceholder moduleName="Welded Joint Design" />;
      case 'bearing-selection':
        return <ComingSoonPlaceholder moduleName="Rolling-Contact Bearing Selection" />;
      case 'gear-design':
        return <ComingSoonPlaceholder moduleName="Gear Design" />;
      default:
        return <WizardContainer />;
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-dvh overflow-hidden bg-[#0f172a] text-slate-200">
      <Sidebar activeModule={activeModule} onModuleChange={setActiveModule} />

      <main className="flex-1 relative overflow-y-auto overflow-x-hidden min-w-0 pb-28 md:pb-0">
        <div className="p-6 md:p-8 max-w-4xl mx-auto min-h-full flex flex-col">
          <div className="flex-1" key={activeModule}>
            {renderModule()}
          </div>
          <footer className="w-full text-center py-6 mt-8 text-slate-500 text-sm border-t border-white/10 opacity-70 hover:opacity-100 transition-opacity">
            Created by Awais Arshad — MechDesigner v1.0
          </footer>
        </div>
      </main>
    </div>
  );
}
