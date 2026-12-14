import React, { useState } from 'react';
import { NANO_BANANA_ASSETS } from '../game/assets';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_LEVELS,
  getCampaignAct,
  getCampaignLevel,
} from '../game/campaign';
import { LockIcon, StarIcon } from './HudIcons';

interface CampaignModalProps {
  open: boolean;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  initialTab?: 'levels' | 'story';
  onLaunchLevel: (levelNumber: number) => void;
  onClose: () => void;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  open,
  highestUnlockedLevel,
  levelStars,
  initialTab = 'levels',
  onLaunchLevel,
  onClose,
}) => {
  const [tab, setTab] = useState<'levels' | 'story'>(initialTab);
  const defaultAct = getCampaignLevel(highestUnlockedLevel).actNumber;
  const [selectedAct, setSelectedAct] = useState<number>(defaultAct);
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(highestUnlockedLevel);

  if (!open) return null;

  const actSpec = getCampaignAct(selectedAct);
  const actLevels = CAMPAIGN_LEVELS.filter((l) => l.actNumber === selectedAct);
  const selectedLevel = getCampaignLevel(selectedLevelNum);
  const isLocked = selectedLevel.levelNumber > highestUnlockedLevel;
  const totalStars = Object.values(levelStars).reduce((acc, s) => acc + s, 0);

  return (
    <div
      className="fixed inset-0 z-40 glass-backdrop flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Campaign Mission Map and Story Chronicle"
    >
      <div className="w-full max-w-4xl glass-modal rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Top Banner Header */}
        <div className="relative h-24 sm:h-28 w-full shrink-0 overflow-hidden bg-[#091229]">
          <img
            src={NANO_BANANA_ASSETS.spaceNebulaSkybox}
            alt="Orbital campaign star chart backdrop"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071126] via-[#071126]/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-5 sm:px-6 pb-3 flex items-end justify-between gap-4">
            <div>
              <div className="font-mono-hud text-[10px] sm:text-xs uppercase tracking-widest text-[#7dd3fc]">
                EARTH DEFENSE CAMPAIGN · 2150 CHRONICLE
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff]">
                30-LEVEL STORY CAMPAIGN
              </h2>
            </div>
            <div className="text-right font-mono-hud">
              <div className="text-[10px] uppercase text-[#8ab4de]">PROGRESS</div>
              <div className="text-sm sm:text-base font-bold text-[#fcd34d]">
                LVL {highestUnlockedLevel}/30 · ★ {totalStars}/90
              </div>
            </div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 sm:px-6 pt-3 flex items-center justify-between gap-3 border-b border-sky-300/15 pb-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('levels')}
              className={`rounded-lg cursor-pointer px-4 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
                tab === 'levels'
                  ? 'bg-[#38bdf8] text-[#040915]'
                  : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              MISSION SELECT (30 LEVELS)
            </button>
            <button
              type="button"
              onClick={() => setTab('story')}
              className={`rounded-lg cursor-pointer px-4 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
                tab === 'story'
                  ? 'bg-[#c084fc] text-[#040915]'
                  : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              STORY ARCHIVE (6 ACTS)
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-card rounded-lg cursor-pointer font-mono-hud text-xs text-[#b4d2f0] hover:text-[#eef7ff] hover:bg-white/10 px-3 py-1.5 transition-colors"
          >
            CLOSE [ESC]
          </button>
        </div>

        {/* Main Scroll Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {tab === 'levels' ? (
            <div className="flex flex-col gap-4">
              {/* 6-Act Selector Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                {CAMPAIGN_ACTS.map((act) => {
                  const actUnlocked = highestUnlockedLevel >= act.levelStart;
                  const active = selectedAct === act.actNumber;
                  return (
                    <button
                      key={act.actNumber}
                      type="button"
                      onClick={() => {
                        setSelectedAct(act.actNumber);
                        const firstInAct = act.levelStart;
                        setSelectedLevelNum(
                          highestUnlockedLevel >= act.levelStart &&
                            highestUnlockedLevel <= act.levelEnd
                            ? highestUnlockedLevel
                            : firstInAct,
                        );
                      }}
                      className={`glass-card rounded-xl cursor-pointer p-2 text-left transition-colors ${
                        active
                          ? 'bg-[#10305a]/70 border-[#38bdf8]/75 text-[#eef7ff]'
                          : actUnlocked
                            ? 'text-[#b4d2f0] hover:bg-white/10'
                            : 'opacity-55 text-[#7593b8]'
                      }`}
                    >
                      <div
                        className="text-[9px] font-mono-hud uppercase tracking-wider"
                        style={{ color: act.accentHex }}
                      >
                        ACT {act.actNumber} · L{act.levelStart}–{act.levelEnd}
                      </div>
                      <div className="text-[11px] font-display font-bold truncate mt-0.5">
                        {act.title.replace(/^ACT [IVX]+ · /, '')}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Act Context Bar */}
              <div className="glass-card rounded-xl p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-hud uppercase tracking-widest">
                  <span style={{ color: actSpec.accentHex }}>
                    {actSpec.title} — {actSpec.sectorName}
                  </span>
                  <span className="text-[#8ab4de]">{actSpec.yearStamp}</span>
                </div>
                <p className="text-xs text-[#bdd8f5] mt-1 leading-relaxed">{actSpec.summary}</p>
              </div>

              {/* 5 Levels in Selected Act + Mission Briefing Split */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 flex flex-col gap-2">
                  {actLevels.map((lvl) => {
                    const locked = lvl.levelNumber > highestUnlockedLevel;
                    const stars = levelStars[lvl.levelNumber] ?? 0;
                    const selected = selectedLevelNum === lvl.levelNumber;

                    return (
                      <button
                        key={lvl.levelNumber}
                        type="button"
                        onClick={() => setSelectedLevelNum(lvl.levelNumber)}
                        className={`glass-card rounded-xl cursor-pointer p-3 text-left transition-colors flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-[#10305a]/70 border-[#38bdf8]/75'
                            : locked
                              ? 'opacity-65'
                              : 'hover:bg-white/10'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-mono-hud text-[10px]">
                            <span className="text-[#7dd3fc] font-bold">LVL {lvl.levelNumber}</span>
                            <span className="text-[#84a6cc]">{lvl.sectorCode}</span>
                            {lvl.hasActBoss && (
                              <span className="text-[#ffb366] font-bold">ACT BOSS</span>
                            )}
                          </div>
                          <div className="font-display text-sm font-bold text-[#eef7ff] truncate mt-0.5">
                            {lvl.title}
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-0.5">
                          {locked ? (
                            <LockIcon />
                          ) : (
                            [1, 2, 3].map((idx) => <StarIcon key={idx} filled={idx <= stars} />)
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Level Story Briefing & Deploy Card */}
                <div className="md:col-span-7 glass-card rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono-hud text-[10px] uppercase tracking-widest">
                      <span className="text-[#7dd3fc]">
                        LEVEL {selectedLevel.levelNumber} // {selectedLevel.sectorCode}
                      </span>
                      <span className="text-[#ffb366]">{selectedLevel.aiFocusTag}</span>
                    </div>

                    <h3 className="font-display text-xl font-extrabold text-[#eef7ff] mt-1">
                      {selectedLevel.title}
                    </h3>

                    <p className="mt-2.5 text-xs sm:text-sm text-[#cde2f7] leading-relaxed">
                      {selectedLevel.storyBriefing}
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-center font-mono-hud">
                      <div className="glass-card rounded-lg p-2">
                        <div className="text-[9px] text-[#8ab4de]">WAVES</div>
                        <div className="text-sm font-bold text-[#eef7ff]">
                          {selectedLevel.waveCount}
                        </div>
                      </div>
                      <div className="glass-card rounded-lg p-2">
                        <div className="text-[9px] text-[#8ab4de]">CLEAR BONUS</div>
                        <div className="text-sm font-bold text-[#ffd09e]">
                          +{selectedLevel.clearCreditBonus} CR
                        </div>
                      </div>
                      <div className="glass-card rounded-lg p-2">
                        <div className="text-[9px] text-[#8ab4de]">PILOT XP</div>
                        <div className="text-sm font-bold text-[#d8b4fe]">
                          +{selectedLevel.clearXpReward} XP
                        </div>
                      </div>
                    </div>

                    {selectedLevel.hasActBoss && (
                      <div className="mt-3 rounded-lg bg-[#2a0f1f]/65 border border-[#ff5a1f]/50 px-3 py-2 text-xs font-mono-hud text-[#ffc2ad]">
                        BOSS TARGET:{' '}
                        <span className="font-bold text-[#ff9f66]">{selectedLevel.bossName}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onLaunchLevel(selectedLevel.levelNumber)}
                    className={`rounded-xl w-full font-display font-extrabold text-sm tracking-wider py-3.5 transition-all ${
                      isLocked
                        ? 'bg-white/5 text-[#6884a6] cursor-not-allowed'
                        : 'cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915]'
                    }`}
                  >
                    {isLocked
                      ? `LOCKED — CLEAR LEVEL ${selectedLevel.levelNumber - 1} FIRST`
                      : `DEPLOY LEVEL ${selectedLevel.levelNumber}: ${selectedLevel.title.toUpperCase()}`}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {CAMPAIGN_ACTS.map((act) => {
                const actUnlocked = highestUnlockedLevel >= act.levelStart;
                const actMissions = CAMPAIGN_LEVELS.filter((l) => l.actNumber === act.actNumber);

                return (
                  <div key={act.actNumber} className="glass-card rounded-xl p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-300/15">
                      <div>
                        <div
                          className="font-mono-hud text-[10px] uppercase tracking-widest"
                          style={{ color: act.accentHex }}
                        >
                          {act.yearStamp} · {act.sectorName}
                        </div>
                        <h3 className="font-display text-lg font-extrabold text-[#eef7ff] mt-0.5">
                          {act.title}
                        </h3>
                      </div>
                      <span className="font-mono-hud text-[10px] text-[#8ab4de]">
                        {actUnlocked
                          ? `LEVELS ${act.levelStart}–${act.levelEnd} UNLOCKED`
                          : `UNLOCKS AT LEVEL ${act.levelStart}`}
                      </span>
                    </div>

                    <p className="mt-3 text-xs sm:text-sm text-[#d2e7fa] leading-relaxed">
                      {act.chroniclePrologue}
                    </p>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {actMissions.map((m) => {
                        const cleared = (levelStars[m.levelNumber] ?? 0) > 0;
                        const unlocked = m.levelNumber <= highestUnlockedLevel;
                        return (
                          <div
                            key={m.levelNumber}
                            className={`glass-card rounded-lg p-2.5 text-xs ${
                              cleared ? 'border-[#38bdf8]/40' : unlocked ? '' : 'opacity-55'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono-hud text-[10px]">
                              <span className="text-[#7dd3fc] font-bold">
                                LVL {m.levelNumber} · {m.title}
                              </span>
                              <span className={cleared ? 'text-[#6ee7b7]' : 'text-[#84a6cc]'}>
                                {cleared ? 'LOG COMPLETE' : unlocked ? 'ACTIVE' : 'CLASSIFIED'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#b4d2f0] mt-1 leading-snug">
                              {cleared
                                ? m.storyDebriefing
                                : unlocked
                                  ? m.storyBriefing
                                  : 'Complete earlier campaign sectors to decrypt this mission dispatch.'}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
