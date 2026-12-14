import React from 'react';
import { NANO_BANANA_ASSETS } from '../game/assets';
import { loadLocalProfile } from '../game/rules';
import type { TelemetrySnapshot } from '../game/types';

interface AiLabModalProps {
  open: boolean;
  telemetry: TelemetrySnapshot | null;
  onResetMemory: () => void;
  onClose: () => void;
}

export const AiLabModal: React.FC<AiLabModalProps> = ({
  open,
  telemetry,
  onResetMemory,
  onClose,
}) => {
  if (!open) return null;

  const profile = loadLocalProfile();
  const hist = profile.telemetryHistory;
  const weights = telemetry?.neuralWeights ?? {
    flankWeight: 0.25,
    predictionWeight: 0.32,
    evasionWeight: 0.28,
    suppressionWeight: 0.22,
  };

  return (
    <div
      className="fixed inset-0 z-40 glass-backdrop flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="ALIEN CORE On-Device AI Neural Lab"
    >
      <div className="w-full max-w-3xl glass-modal rounded-2xl border-[#ff8a2b]/45 max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header with Hunter Intel Banner */}
        <div className="relative h-28 w-full shrink-0 overflow-hidden bg-[#0a142b]">
          <img
            src={NANO_BANANA_ASSETS.alienCoreHunterArt}
            alt="ALIEN CORE Hunter neural interceptor"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071126] via-[#071126]/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-5 sm:px-6 pb-3 flex items-end justify-between gap-4">
            <div>
              <div className="font-mono-hud text-[10px] sm:text-xs uppercase tracking-widest text-[#ffb366]">
                100% ON-DEVICE ADAPTIVE ENGINE · ZERO CLOUD DEPENDENCY
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff]">
                ALIEN CORE NEURAL INTELLIGENCE
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="glass-hud rounded-lg cursor-pointer font-mono-hud text-xs text-[#cde3fa] hover:bg-white/10 px-3 py-1.5 transition-colors"
            >
              CLOSE
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
          {/* Section 1: Learned Local Pilot Profile */}
          <div className="glass-card rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-300/15 font-mono-hud">
              <span className="text-[#7dd3fc] font-bold uppercase tracking-wider">
                LOCAL PILOT MEMORY (STORED ON DEVICE)
              </span>
              <span className="text-[#6ee7b7]">{hist.samplesRecorded} TELEMETRY SAMPLES</span>
            </div>

            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-hud text-center">
              <div className="glass-card rounded-lg p-2.5">
                <div className="text-[9px] text-[#8ab4de]">LIFETIME ACCURACY</div>
                <div className="text-base font-bold text-[#38bdf8]">
                  {Math.round(hist.lifetimeAvgAccuracy * 100)}%
                </div>
              </div>
              <div className="glass-card rounded-lg p-2.5">
                <div className="text-[9px] text-[#8ab4de]">AVG FIRE CADENCE</div>
                <div className="text-base font-bold text-[#eef7ff]">
                  {hist.lifetimeAvgFireRate.toFixed(1)}/s
                </div>
              </div>
              <div className="glass-card rounded-lg p-2.5">
                <div className="text-[9px] text-[#8ab4de]">FAVORED LANE</div>
                <div className="text-base font-bold text-[#d8b4fe] uppercase">
                  {hist.lifetimeFavoredZone}
                </div>
              </div>
              <div className="glass-card rounded-lg p-2.5">
                <div className="text-[9px] text-[#8ab4de]">DRIFT HABIT</div>
                <div className="text-base font-bold text-[#ffb366] uppercase">
                  {hist.lifetimeFavoredDirection}
                </div>
              </div>
            </div>

            {/* 4 Live Neural Weight Meters */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono-hud">
              {[
                { label: 'FLANK INTERCEPTION WEIGHT', value: weights.flankWeight, color: '#ff8a2b' },
                {
                  label: 'KINEMATIC PREDICTION WEIGHT',
                  value: weights.predictionWeight,
                  color: '#38bdf8',
                },
                {
                  label: 'DODGER PHASE-EVASION WEIGHT',
                  value: weights.evasionWeight,
                  color: '#c084fc',
                },
                {
                  label: 'LANE SUPPRESSION WEIGHT',
                  value: weights.suppressionWeight,
                  color: '#fb7185',
                },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[10px] text-[#b4d2f0] mb-1">
                    <span>{m.label}</span>
                    <span className="text-[#eef7ff] font-bold">{Math.round(m.value * 100)}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900/75 overflow-hidden">
                    <div
                      className="h-full transition-[width] duration-300"
                      style={{ width: `${Math.round(m.value * 100)}%`, backgroundColor: m.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Three Intelligent Enemy Classes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="glass-card rounded-xl border-[#ff8a2b]/40 p-3.5">
              <div className="font-mono-hud text-[10px] font-bold text-[#ffb366]">
                CLASS 01 · PREDATOR
              </div>
              <h3 className="font-display text-sm font-extrabold text-[#eef7ff] mt-0.5">
                HUNTER AI
              </h3>
              <p className="text-[#b4d2f0] mt-1.5 leading-relaxed">
                Maintains a 32-sample rolling position buffer with velocity &amp; acceleration
                regression. Physically aims its optic scanner and shifts formation into{' '}
                <span className="text-[#ffb366]">Flank Trap</span>,{' '}
                <span className="text-[#ffb366]">Converge</span>, or{' '}
                <span className="text-[#ffb366]">Pincer Lead</span> ahead of your path.
              </p>
            </div>

            <div className="glass-card rounded-xl border-[#c084fc]/40 p-3.5">
              <div className="font-mono-hud text-[10px] font-bold text-[#d8b4fe]">
                CLASS 02 · EVADER
              </div>
              <h3 className="font-display text-sm font-extrabold text-[#eef7ff] mt-0.5">
                DODGER AI
              </h3>
              <p className="text-[#b4d2f0] mt-1.5 leading-relaxed">
                Scans incoming player plasma trajectories in real time, computing impact windows and
                executing sideways phase-roll dashes. Scales evasion probability up to 94% when you
                spam high fire cadence.
              </p>
            </div>

            <div className="glass-card rounded-xl border-[#38bdf8]/40 p-3.5">
              <div className="font-mono-hud text-[10px] font-bold text-[#7dd3fc]">
                CLASS 03 · TACTICIAN
              </div>
              <h3 className="font-display text-sm font-extrabold text-[#eef7ff] mt-0.5">
                COMMANDER AI
              </h3>
              <p className="text-[#b4d2f0] mt-1.5 leading-relaxed">
                Orchestrates 8 adaptive doctrines including{' '}
                <span className="text-[#7dd3fc]">Predictive Sync</span> and{' '}
                <span className="text-[#7dd3fc]">Pincer Envelopment</span>. Projects a live 3D
                holographic intercept marker on your defense rail showing where ALIEN CORE expects
                you next.
              </p>
            </div>
          </div>

          {/* Section 3: Local Privacy & Memory Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sky-300/15">
            <p className="text-[11px] text-[#8ab4de] max-w-lg">
              All movement analytics, shot timing, and adaptation weights execute locally in your
              browser with zero external requests.
            </p>
            <button
              type="button"
              onClick={onResetMemory}
              className="rounded-lg cursor-pointer bg-rose-500/15 hover:bg-rose-500/25 border border-[#ff5a1f]/50 text-[#ffc2ad] font-mono-hud text-[11px] font-bold px-4 py-2 transition-colors"
            >
              RESET AI TELEMETRY MEMORY
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
