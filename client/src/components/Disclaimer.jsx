import { AlertTriangle } from 'lucide-react';

export default function Disclaimer() {
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200/90 text-xs leading-relaxed select-none">
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
      <p>
        <span className="font-semibold text-amber-300">Educational Tool Only</span> — Results are for learning purposes.
        Verify against your course materials or instructor before using in any real design decision.
        This is a machine design learning tool, not a certified engineering design tool.
      </p>
    </div>
  );
}
