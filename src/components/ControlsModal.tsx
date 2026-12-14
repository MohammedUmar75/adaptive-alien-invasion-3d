import React, { useEffect, useState } from 'react';
import { formatKeyCodeLabel } from '../game/rules';
import type { ControlAction, KeyBindings } from '../game/types';

interface ControlsModalProps {
  open: boolean;
  keyBindings: KeyBindings;
  onUpdateKeyBinding: (action: ControlAction, code: string) => void;
  onResetKeyBindings: () => void;
  onClose: () => void;
}

const REBINDABLE_CONTROLS: Array<{
  action: ControlAction;
  label: string;
  detail: string;
}> = [
  {
    action: 'moveLeft',
    label: 'Strafe Left',
    detail: 'Bank starfighter toward port lane',
  },
  {
    action: 'moveRight',
    label: 'Strafe Right',
    detail: 'Bank starfighter toward starboard lane',
  },
  {
    action: 'fire',
    label: 'Fire Weapons / Laser Beam',
    detail: 'Hold for railgun bolts & continuous laser',
  },
  {
    action: 'missileLock',
    label: 'Lock & Launch Missiles',
    detail: 'Tap to launch homing missile · Hold to acquire single-target lock',
  },
  {
    action: 'overdrive',
    label: 'Overdrive Singularity',
    detail: 'Supercharged piercing salvos at 100%',
  },
  {
    action: 'cockpit',
    label: 'Toggle 3D Cockpit View',
    detail: 'Switch between Chase Cam & 3D Cockpit',
  },
  {
    action: 'wingmanOrder',
    label: 'Wingman Formation',
    detail: 'Cycle AI wingmen: Escort · Intercept · Defense',
  },
  {
    action: 'pause',
    label: 'Pause / Resume',
    detail: 'Pause sortie and open mission menu',
  },
  {
    action: 'mute',
    label: 'Mute / Unmute Audio',
    detail: 'Toggle adaptive synth soundtrack & weapon SFX',
  },
];

const AUXILIARY_CONTROLS: Array<{ keys: string; label: string; detail: string }> = [
  {
    keys: '← / →',
    label: 'Alternate Strafe',
    detail: 'Always available when arrow keys are unbound elsewhere',
  },
  {
    keys: '↑',
    label: 'Alternate Fire',
    detail: 'Secondary keyboard fire trigger for one-hand arrow play',
  },
  {
    keys: 'MOUSE DRAG',
    label: 'Pointer Steer & Fire',
    detail: 'Hold left click and glide horizontally on canvas',
  },
  {
    keys: 'R',
    label: 'Instant Restart',
    detail: 'Immediately redeploy the active campaign level',
  },
  {
    keys: 'ESC',
    label: 'Pause / Close Panel',
    detail: 'Close active overlay or pause mid-sortie',
  },
  {
    keys: 'TOUCH PAD',
    label: 'Mobile Thrusters & Fire',
    detail: 'On-screen ◀ ▶ bank buttons and FIRE trigger on touch screens',
  },
];

const IGNORED_MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'CapsLock',
  'Tab',
]);

export const ControlsModal: React.FC<ControlsModalProps> = ({
  open,
  keyBindings,
  onUpdateKeyBinding,
  onResetKeyBindings,
  onClose,
}) => {
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(null);

  useEffect(() => {
    if (!open) {
      setListeningAction(null);
      return;
    }
    if (!listeningAction) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }

      if (!e.code || IGNORED_MODIFIER_CODES.has(e.code)) {
        return;
      }

      onUpdateKeyBinding(listeningAction, e.code);
      setListeningAction(null);
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [open, listeningAction, onUpdateKeyBinding]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Flight Controls Panel"
      data-testid="controls-modal"
      data-rebinding={listeningAction ? 'true' : undefined}
    >
      <div className="w-full max-w-3xl glass-modal rounded-2xl p-4 sm:p-6 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-sky-300/15 shrink-0">
          <div>
            <div className="font-mono-hud text-[11px] uppercase tracking-widest text-[#7dd3fc]">
              FLIGHT DECK AVIONICS · COMPLETE INPUT SUITE
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff] mt-0.5">
              CONTROLS PANEL
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="controls-reset-btn"
              onClick={() => {
                setListeningAction(null);
                onResetKeyBindings();
              }}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 border-sky-300/30 px-3.5 py-2 font-mono-hud text-xs font-semibold text-[#b4d2f0] transition-colors whitespace-nowrap"
            >
              Reset Defaults
            </button>
            <button
              type="button"
              data-testid="controls-close-btn"
              onClick={() => {
                setListeningAction(null);
                onClose();
              }}
              className="rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-xs tracking-wider px-4 py-2 transition-all whitespace-nowrap"
            >
              DONE
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="mt-4 overflow-y-auto flex-1 pr-0.5 space-y-5">
          {/* 1. Custom Rebindable Keyboard Flight Controls */}
          <section aria-label="Custom keyboard bindings">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h3 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-[#eef7ff]">
                Custom Flight Key Bindings
              </h3>
              <span className="font-mono-hud text-[11px] text-[#8cb2d9]">
                {listeningAction
                  ? 'Press any key to assign (Esc cancels)'
                  : 'Click any control row to customize its key'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {REBINDABLE_CONTROLS.map(({ action, label, detail }, idx) => {
                const isListening = listeningAction === action;
                const isLastOdd =
                  idx === REBINDABLE_CONTROLS.length - 1 && REBINDABLE_CONTROLS.length % 2 === 1;
                return (
                  <button
                    key={action}
                    type="button"
                    data-testid={`rebind-${action}`}
                    onClick={() => setListeningAction(isListening ? null : action)}
                    className={`glass-card rounded-xl cursor-pointer px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-all ${
                      isLastOdd ? 'sm:col-span-2' : ''
                    } ${
                      isListening
                        ? 'border-[#ff8a2b]/90 bg-[#2e1608]/80 shadow-[0_0_18px_rgba(255,138,43,0.3)]'
                        : 'hover:bg-white/10 hover:border-sky-300/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold text-[#eef7ff] truncate">
                        {label}
                      </div>
                      <div className="font-mono-hud text-[10px] text-[#95b9de] truncate mt-0.5">
                        {detail}
                      </div>
                    </div>
                    <kbd
                      className={`rounded-lg px-2.5 py-1 font-mono-hud text-xs font-bold tracking-wide shrink-0 ${
                        isListening
                          ? 'bg-[#ff8a2b] text-[#040915] animate-pulse'
                          : 'bg-slate-900/85 border border-sky-300/35 text-[#7dd3fc]'
                      }`}
                    >
                      {isListening ? 'PRESS KEY' : formatKeyCodeLabel(keyBindings[action])}
                    </kbd>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Auxiliary, Mouse & Touch Controls */}
          <section aria-label="Pointer, touch, and auxiliary controls">
            <h3 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-[#eef7ff] mb-2.5">
              Mouse, Touch &amp; Auxiliary Controls
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AUXILIARY_CONTROLS.map((item) => (
                <div
                  key={item.label}
                  className="glass-card rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-display text-xs font-bold text-[#e2f1ff] truncate">
                      {item.label}
                    </div>
                    <div className="font-mono-hud text-[10px] text-[#8cb2d9] mt-0.5 leading-snug">
                      {item.detail}
                    </div>
                  </div>
                  <kbd className="rounded-lg px-2 py-1 bg-slate-900/75 border border-sky-300/25 font-mono-hud text-[10px] font-bold text-[#cde6ff] whitespace-nowrap shrink-0">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Tactical Avionics Reference */}
          <section aria-label="Combat systems overview">
            <h3 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-[#eef7ff] mb-2.5">
              Combat Systems &amp; Proximity Warnings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono-hud text-[10px]">
              <div className="glass-card rounded-xl p-3">
                <div className="text-[#ff6b85] font-bold uppercase tracking-wider">
                  Homing Seeker Missiles
                </div>
                <p className="text-[#9bc0e6] mt-1 leading-relaxed">
                  Auto-locks forward enemies &amp; meteors. Tap {formatKeyCodeLabel(keyBindings.missileLock)} to fire a curving salvo, or hold to sweep multi-locks with AoE blast splash.
                </p>
              </div>
              <div className="glass-card rounded-xl p-3">
                <div className="text-[#34d399] font-bold uppercase tracking-wider">
                  AI Wingmen Squadron
                </div>
                <p className="text-[#9bc0e6] mt-1 leading-relaxed">
                  VIPER-2 &amp; SPECTRE-3 flank you in every wave with predictive fire &amp; evasion. Press {formatKeyCodeLabel(keyBindings.wingmanOrder)} to cycle Escort, Intercept, or Defense.
                </p>
              </div>
              <div className="glass-card rounded-xl p-3">
                <div className="text-[#38bdf8] font-bold uppercase tracking-wider">
                  3D Holographic Cockpit Radar
                </div>
                <p className="text-[#9bc0e6] mt-1 leading-relaxed">
                  Press {formatKeyCodeLabel(keyBindings.cockpit)} to engage first-person G-force MFDs &amp; the 3D mini-radar tracking live enemy and asteroid trajectories.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
