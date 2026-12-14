import React, { useMemo, useState } from 'react';
import { NANO_BANANA_ASSETS } from '../game/assets';
import { resolveShipPalette } from '../game/customization';
import { SHIP_CATALOG } from '../game/ships';
import type { ShipCustomization, ShipId, ShipWeaponStyle } from '../game/types';

const WEAPON_LABELS: Record<ShipWeaponStyle, string> = {
  twin: 'TWIN RAIL',
  angled_twin: 'ANGLED LANCE',
  heavy_triple: 'TRIPLE PLASMA',
  quad_rail: 'QUAD X-RAIL',
  plasma_fan: '5-ARC FAN',
  hyper_lance: 'HYPER PIERCE',
};

interface ShipHangarViewProps {
  credits: number;
  selectedShip: ShipId;
  ownedShips: ShipId[];
  shipCustomizations?: Record<ShipId, ShipCustomization>;
  onSelectOrBuyShip: (shipId: ShipId) => void;
  onCustomizeShip?: (shipId: ShipId) => void;
  compact?: boolean;
}

const PAGE_SIZE = 12;

export const ShipHangarView: React.FC<ShipHangarViewProps> = ({
  credits,
  selectedShip,
  ownedShips,
  shipCustomizations = {},
  onSelectOrBuyShip,
  onCustomizeShip,
  compact = false,
}) => {
  const [tierFilter, setTierFilter] = useState<number | 'all' | 'owned' | 'affordable'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SHIP_CATALOG.filter((ship) => {
      if (tierFilter === 'owned' && !ownedShips.includes(ship.id)) return false;
      if (tierFilter === 'affordable' && (ownedShips.includes(ship.id) || ship.cost > credits))
        return false;
      if (typeof tierFilter === 'number' && ship.tier !== tierFilter) return false;
      if (q) {
        const hay = `${ship.name} ${ship.className} tier ${ship.tier} ${ship.index}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tierFilter, search, ownedShips, credits]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-3">
      {/* Search & Quick Filter Row */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search 100 ships (name, class, #)..."
          aria-label="Search 100 spaceships"
          className="flex-1 min-w-[180px] glass-card rounded-lg focus:border-[#38bdf8] outline-none px-3 py-1.5 text-xs font-mono-hud text-[#eef7ff] placeholder:text-[#6f8fb3]"
        />
        <button
          type="button"
          onClick={() => {
            setTierFilter('all');
            setPage(1);
          }}
          className={`rounded-lg cursor-pointer px-2.5 py-1.5 text-[11px] font-mono-hud font-bold transition-colors ${
            tierFilter === 'all'
              ? 'bg-[#38bdf8] text-[#040915]'
              : 'glass-card text-[#b4d2f0] hover:bg-white/10'
          }`}
        >
          ALL (100)
        </button>
        <button
          type="button"
          onClick={() => {
            setTierFilter('owned');
            setPage(1);
          }}
          className={`rounded-lg cursor-pointer px-2.5 py-1.5 text-[11px] font-mono-hud font-bold transition-colors ${
            tierFilter === 'owned'
              ? 'bg-[#34d399] text-[#040915]'
              : 'glass-card text-[#b4d2f0] hover:bg-white/10'
          }`}
        >
          OWNED ({ownedShips.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTierFilter('affordable');
            setPage(1);
          }}
          className={`rounded-lg cursor-pointer px-2.5 py-1.5 text-[11px] font-mono-hud font-bold transition-colors ${
            tierFilter === 'affordable'
              ? 'bg-[#ff8a2b] text-[#040915]'
              : 'glass-card text-[#b4d2f0] hover:bg-white/10'
          }`}
        >
          CAN BUY
        </button>
      </div>

      {/* 10-Tier Selector Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {Array.from({ length: 10 }, (_, idx) => idx + 1).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => {
              setTierFilter(tier);
              setPage(1);
            }}
            className={`shrink-0 rounded-md cursor-pointer px-2.5 py-1 text-[10px] font-mono-hud font-bold transition-colors ${
              tierFilter === tier
                ? 'bg-[#38bdf8] text-[#040915]'
                : 'glass-card text-[#9bc0e6] hover:text-[#eef7ff]'
            }`}
          >
            TIER {tier}
          </button>
        ))}
      </div>

      {/* Ship Cards Grid */}
      {pageItems.length === 0 ? (
        <div className="glass-card rounded-xl p-6 text-center text-xs font-mono-hud text-[#8ab4de]">
          NO STARFIGHTERS MATCH YOUR CURRENT FILTER.
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${
            compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {pageItems.map((ship) => {
            const owned = ownedShips.includes(ship.id);
            const equipped = selectedShip === ship.id;
            const canBuy = !owned && credits >= ship.cost;
            const custom = shipCustomizations[ship.id];
            const resolvedAccent = resolveShipPalette(ship, custom).accentHex;
            const artSrc =
              ship.artStyle === 'dreadnought'
                ? NANO_BANANA_ASSETS.hangarDreadnoughtArt
                : NANO_BANANA_ASSETS.hangarInterceptorArt;

            return (
              <div
                key={ship.id}
                className={`glass-card rounded-xl overflow-hidden flex flex-col justify-between ${
                  equipped ? 'border-[#38bdf8]/75 shadow-[0_0_24px_rgba(56,189,248,0.18)]' : ''
                }`}
              >
                <div>
                  <div className="relative h-24 w-full overflow-hidden bg-[#091229]">
                    <img
                      src={artSrc}
                      alt={`${ship.name} starfighter in orbital hangar`}
                      referrerPolicy="no-referrer"
                      style={{ filter: `hue-rotate(${ship.hueShiftDeg}deg) saturate(1.22)` }}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081328] via-[#081328]/35 to-transparent pointer-events-none" />
                    <div className="absolute top-1.5 left-2 right-2 flex items-center justify-between gap-1.5 font-mono-hud text-[9px] font-bold">
                      <div className="flex items-center gap-1.5">
                        <span className="glass-hud rounded px-1.5 py-0.5 text-[#b4d2f0]">
                          #{String(ship.index).padStart(3, '0')} · T{ship.tier}
                        </span>
                        <span className="glass-hud rounded px-1.5 py-0.5 text-[#7dd3fc]">
                          {WEAPON_LABELS[ship.weaponStyle]}
                        </span>
                      </div>
                      {custom && (
                        <span className="rounded bg-emerald-500/25 border border-[#34d399]/60 px-1.5 py-0.5 text-[#6ee7b7]">
                          CUSTOM
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="px-3 pt-2 pb-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-xs font-extrabold text-[#eef7ff] truncate">
                        {ship.name}
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                        style={{ backgroundColor: resolvedAccent }}
                      />
                    </div>
                    <div className="text-[10px] font-mono-hud uppercase text-[#8ab4de]">
                      {ship.className}
                    </div>
                    <p className="text-[11px] text-[#9bc0e6] mt-1 leading-snug line-clamp-2">
                      {ship.tagline}
                    </p>

                    <div className="mt-2 grid grid-cols-4 gap-1 text-[9px] font-mono-hud">
                      <div className="rounded-md bg-white/[0.04] px-1 py-1 text-center">
                        <div className="text-[#7c9ec2]">HULL</div>
                        <div className="text-[#eef7ff] font-bold">{ship.baseHp}</div>
                      </div>
                      <div className="rounded-md bg-white/[0.04] px-1 py-1 text-center">
                        <div className="text-[#7c9ec2]">SPD</div>
                        <div className="text-[#7dd3fc] font-bold">
                          {Math.round(ship.speedMult * 100)}%
                        </div>
                      </div>
                      <div className="rounded-md bg-white/[0.04] px-1 py-1 text-center">
                        <div className="text-[#7c9ec2]">DMG</div>
                        <div className="text-[#ffb366] font-bold">+{ship.damageBonus}</div>
                      </div>
                      <div className="rounded-md bg-white/[0.04] px-1 py-1 text-center">
                        <div className="text-[#7c9ec2]">SHD</div>
                        <div className="text-[#d8b4fe] font-bold">×{ship.startingShields}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-3 pb-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!owned && !canBuy}
                    onClick={() => onSelectOrBuyShip(ship.id)}
                    className={`rounded-lg flex-1 font-mono-hud text-[11px] font-bold py-1.5 transition-colors ${
                      equipped
                        ? 'bg-[#38bdf8]/15 text-[#7dd3fc] cursor-default border border-[#38bdf8]/50'
                        : owned
                          ? 'cursor-pointer bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#040915]'
                          : canBuy
                            ? 'cursor-pointer bg-[#ff8a2b] hover:bg-[#ffa85c] text-[#040915]'
                            : 'bg-white/5 text-[#6884a6] cursor-not-allowed'
                    }`}
                  >
                    {equipped
                      ? 'EQUIPPED'
                      : owned
                        ? 'EQUIP SHIP'
                        : `BUY · ${ship.cost.toLocaleString()} CR`}
                  </button>
                  {owned && onCustomizeShip && (
                    <button
                      type="button"
                      onClick={() => onCustomizeShip(ship.id)}
                      className="glass-card rounded-lg cursor-pointer hover:bg-white/10 text-[#eef7ff] font-mono-hud text-[10px] font-bold px-2.5 py-1.5 transition-colors"
                    >
                      STUDIO
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-sky-300/15 font-mono-hud text-xs text-[#b4d2f0]">
          <span>
            SHOWING {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} OF {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="glass-card rounded-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 px-2.5 py-1 text-[11px]"
            >
              PREV
            </button>
            <span className="px-2 text-[#eef7ff]">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="glass-card rounded-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 px-2.5 py-1 text-[11px]"
            >
              NEXT
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
