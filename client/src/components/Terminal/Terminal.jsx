import React from 'react';
import { X, Trash2, ShieldAlert, Cpu, Clock } from 'lucide-react';
import { useStore } from '../../store';

export default function Terminal({ isOpen, onClose }) {
  const { 
    output, 
    isRunning, 
    executionTime, 
    memoryUsage, 
    clearTerminal 
  } = useStore();

  if (!isOpen) return null;

  return (
    <div className="absolute bottom-0 left-0 right-0 h-64 bg-earthy-linen dark:bg-earthy-dark border-t border-earthy-sand dark:border-earthy-sand/15 flex flex-col z-30 shadow-2xl transition-all duration-300">
      
      {/* Terminal Header */}
      <div className="flex h-10 w-full items-center justify-between bg-earthy-sand/35 dark:bg-earthy-shadow border-b border-earthy-sand dark:border-earthy-sand/15 px-4">
        
        {/* Left indicators */}
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-earthy-bark/60 dark:text-earthy-ivory/50">
            Console Output
          </span>

          {/* Execution Metric Badges */}
          {!isRunning && (executionTime !== null || memoryUsage !== null) && (
            <div className="flex items-center gap-2">
              {executionTime !== null && (
                <div className="inline-flex items-center gap-1 rounded bg-earthy-sand/50 dark:bg-earthy-shadow/80 px-2 py-0.5 text-[10px] font-bold text-earthy-bark/70 dark:text-earthy-ivory/70">
                  <Clock className="h-3 w-3" />
                  {executionTime} ms
                </div>
              )}
              {memoryUsage !== null && (
                <div className="inline-flex items-center gap-1 rounded bg-earthy-sand/50 dark:bg-earthy-shadow/80 px-2 py-0.5 text-[10px] font-bold text-earthy-bark/70 dark:text-earthy-ivory/70">
                  <Cpu className="h-3 w-3" />
                  {(memoryUsage / 1024).toFixed(2)} MB
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right operations */}
        <div className="flex items-center gap-2">
          {/* Clear logs */}
          <button
            onClick={clearTerminal}
            title="Clear Console"
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-earthy-sand/50 dark:hover:bg-earthy-shadow text-earthy-bark/40 hover:text-earthy-bark dark:text-earthy-ivory/40 dark:hover:text-earthy-ivory transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {/* Close Panel */}
          <button
            onClick={onClose}
            title="Close Panel"
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-earthy-sand/50 dark:hover:bg-earthy-shadow text-earthy-bark/40 hover:text-earthy-bark dark:text-earthy-ivory/40 dark:hover:text-earthy-ivory transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

      </div>

      {/* Terminal Logs View */}
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs text-left space-y-1.5 selection:bg-earthy-moss/20">
        
        {isRunning && (
          <div className="flex items-center gap-2 text-earthy-clay dark:text-earthy-sage py-1 font-semibold">
            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-earthy-clay dark:border-earthy-sage border-t-transparent" />
            <span>Compiling and running scripts on server...</span>
          </div>
        )}

        {output.map((line, idx) => {
          let lineClass = 'text-earthy-bark dark:text-earthy-ivory';
          if (line.type === 'stderr') {
            lineClass = 'text-red-650 dark:text-red-400 font-semibold';
          } else if (line.type === 'system') {
            lineClass = 'text-earthy-clay dark:text-earthy-sage font-semibold';
          }
          
          return (
            <div key={idx} className={`whitespace-pre-wrap ${lineClass}`}>
              {line.text}
            </div>
          );
        })}

        {!isRunning && output.length === 0 && (
          <div className="flex h-full items-center justify-center text-earthy-bark/40 dark:text-earthy-ivory/40 font-semibold italic">
            Console is empty. Click "Run" to test code execution.
          </div>
        )}
      </div>

    </div>
  );
}
