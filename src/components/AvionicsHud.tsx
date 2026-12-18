import {
  Bomb,
  Camera,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Heart,
  Pause,
  Plane,
  Play,
  Shield,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CommsMessage, HudSnapshot } from '../game/types';
import { PilotPortrait } from './PilotPortrait';

interface AvionicsHudProps {
  hud: HudSnapshot;
  comms: CommsMessage;
  paused: boolean;
  dockCollapsed: boolean;
  autoFire: boolean;
  invertPitch: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  onToggleDock: () => void;
  onToggleCamera: () => void;
  onFireMissile: () => void;
  onNovaBomb: () => void;
  onCallDhairya: () => void;
  onToggleAutoFire: () => void;
  onToggleInvertPitch: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onTogglePause: () => void;
}

export function AvionicsHud({
  hud,
  comms,
  paused,
  dockCollapsed,
  autoFire,
  invertPitch,
  musicMuted,
  sfxMuted,
  onToggleDock,
  onToggleCamera,
  onFireMissile,
  onNovaBomb,
  onCallDhairya,
  onToggleAutoFire,
  onToggleInvertPitch,
  onToggleMusic,
  onToggleSfx,
  onTogglePause,
}: AvionicsHudProps) {
  const bossHpPct = hud.bossMaxHp > 0 ? Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100) : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 select-none">
      {/* TOP BAR: Compact Status Strip + Boss Telemetry */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Flight Status (Compact, Zero Center Occlusion) */}
        <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-[#080e1c]/90 border border-slate-700/80">
          <PilotPortrait character="ved" alt="Pilot Ved" className="w-11 h-11 shrink-0" />
          <div className="space-y-1 min-w-[190px]">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-display font-bold text-slate-100">Ved · Valkyrie-01</span>
              <span className="font-mono-tabular text-amber-400 font-bold">
                {hud.score.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono-tabular">
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Heart className="w-3 h-3" />
                HP {hud.hp}/{hud.maxHp}
              </span>
              <span className="inline-flex items-center gap-1 text-cyan-400">
                <Shield className="w-3 h-3" />
                SHD {hud.shield}/{hud.maxShield}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Zap className="w-3 h-3" />
                {hud.weapon} L{hud.weaponLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center Sector Progress OR Active Ishaan Boss Bar */}
        <div className="flex-1 max-w-md mx-auto">
          {hud.bossActive ? (
            <div className="px-3.5 py-2 rounded-lg bg-[#1a0b12]/90 border border-red-700/80 flex items-center gap-3">
              <PilotPortrait character="ishaan" alt="Commander Ishaan" className="w-10 h-10 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <span className="font-display font-bold text-red-400 truncate">{hud.bossName}</span>
                  <span className="font-mono-tabular text-amber-300 shrink-0">
                    Phase {hud.bossPhase} · {Math.max(0, Math.round(hud.bossHp))}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-950 rounded-sm overflow-hidden border border-red-900/70">
                  <div
                    className="h-full bg-red-500 transition-all duration-100"
                    style={{ width: `${bossHpPct}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="px-4 py-2 rounded-lg bg-[#080e1c]/85 border border-slate-800 flex items-center justify-between gap-4 text-xs">
              <span className="font-display font-semibold text-slate-200 truncate">
                Sector {hud.sector}/{hud.maxSectors} · {hud.sectorName}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-400 font-mono-tabular">Boss Approach</span>
                <div className="w-20 h-1.5 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{ width: `${Math.round(hud.sectorProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Compact Wingman & Ordnance Status */}
        <div className="pointer-events-auto hidden md:flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-[#080e1c]/90 border border-slate-700/80">
          <PilotPortrait character="dhairya" alt="Captain Dhairya" className="w-11 h-11 shrink-0" />
          <div className="text-xs space-y-1">
            <div className="font-display font-bold text-amber-400">Captain Dhairya</div>
            <div className="font-mono-tabular text-[11px] text-slate-300">
              {hud.wingmanActive
                ? `Formation · ${hud.wingmanTimer.toFixed(1)}s`
                : hud.wingmanCooldown > 0
                  ? `Rearming · ${Math.ceil(hud.wingmanCooldown)}s`
                  : 'Aegis-02 Standby'}
            </div>
          </div>
        </div>
      </div>

      {/* CENTER HOLOGRAPHIC FLIGHT AVIONICS OVERLAY (Artificial Horizon, Speed/Alt Tapes, Target Lock) */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden">
        {/* Left Airspeed Tape */}
        <div className="hidden sm:flex flex-col items-end gap-1 absolute left-6 top-1/2 -translate-y-1/2 font-mono-tabular text-xs text-emerald-400/90">
          <div className="text-[10px] text-emerald-500/80">AIRSPEED</div>
          <div className="px-2.5 py-1 border border-emerald-500/50 bg-[#061210]/70 text-sm font-bold">
            {hud.airspeedKnots} KTS
          </div>
          <div className="text-[10px] text-sky-400">
            {hud.afterburner ? 'AFTERBURNER 120%' : `THRUST ${hud.throttlePct}%`}
          </div>
        </div>

        {/* Right Altitude & Heading Tape */}
        <div className="hidden sm:flex flex-col items-start gap-1 absolute right-6 top-1/2 -translate-y-1/2 font-mono-tabular text-xs text-emerald-400/90">
          <div className="text-[10px] text-emerald-500/80">ALTITUDE</div>
          <div className="px-2.5 py-1 border border-emerald-500/50 bg-[#061210]/70 text-sm font-bold">
            {hud.altitudeFt.toLocaleString()} FT
          </div>
          <div className="text-[10px] text-slate-300">
            HDG {String(hud.headingDeg).padStart(3, '0')}° · PITCH {hud.pitchDeg > 0 ? `+${hud.pitchDeg}` : hud.pitchDeg}°
          </div>
        </div>

        {/* Artificial Horizon Pitch & Roll Ladder */}
        <div
          className="w-56 h-56 flex items-center justify-center opacity-70 transition-transform duration-75"
          style={{
            transform: `rotate(${-hud.rollDeg}deg) translateY(${hud.pitchDeg * 1.1}px)`,
          }}
        >
          <svg viewBox="0 0 200 200" className="w-full h-full stroke-emerald-400/75 fill-none">
            {/* Horizon line */}
            <line x1="22" y1="100" x2="76" y2="100" strokeWidth="1.5" />
            <line x1="124" y1="100" x2="178" y2="100" strokeWidth="1.5" />
            {/* Pitch +15 / -15 */}
            <line x1="56" y1="70" x2="80" y2="70" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1="120" y1="70" x2="144" y2="70" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1="56" y1="130" x2="80" y2="130" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1="120" y1="130" x2="144" y2="130" strokeWidth="1.2" strokeDasharray="4 3" />
          </svg>
        </div>

        {/* Fixed Center Boresight Crosshair */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-80">
          <svg viewBox="0 0 40 40" className="w-8 h-8 stroke-emerald-300 fill-none">
            <path d="M8 20 H15 L20 25 L25 20 H32" strokeWidth="1.8" />
            <circle cx="20" cy="20" r="1.5" className="fill-emerald-300" />
          </svg>
        </div>

        {/* Dynamic 3D Projected Target Lock-On Reticle */}
        {hud.target.active && (
          <div
            className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: `${hud.target.screenX * 100}vw`,
              top: `${hud.target.screenY * 100}vh`,
            }}
          >
            <div
              className={`w-12 h-12 border-2 flex items-center justify-center ${
                hud.target.locked
                  ? 'border-red-500'
                  : 'border-emerald-400/80'
              }`}
            >
              <Crosshair
                className={`w-4 h-4 ${
                  hud.target.locked ? 'text-red-400' : 'text-emerald-400'
                }`}
              />
            </div>
            <div
              className={`mt-1 text-center font-mono-tabular text-[10px] whitespace-nowrap px-1 bg-slate-950/80 ${
                hud.target.locked ? 'text-red-400' : 'text-emerald-300'
              }`}
            >
              {hud.target.locked ? 'LOCKED' : hud.target.label} · {hud.target.distanceMeters}m
            </div>
          </div>
        )}

        {/* Boss Incoming Warning */}
        {hud.bossWarning && (
          <div className="px-6 py-3 rounded-lg bg-red-950/90 border border-red-500 text-center">
            <div className="font-display font-bold text-lg text-red-300 tracking-wider">
              WARNING: HOSTILE DREADNOUGHT DETECTED
            </div>
            <div className="font-mono-tabular text-xs text-amber-300 mt-0.5">
              {hud.bossName} · {hud.bossSubtitle}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM REGION: Live Radio Comms + Collapsible Control Dock */}
      <div className="flex flex-col items-center gap-2 max-w-[940px] w-full mx-auto">
        {/* Live Tactical Radio Comms Strip */}
        <div className="pointer-events-auto w-full max-w-xl rounded-lg bg-[#080e1c]/90 border border-slate-700/80 px-3.5 py-2 flex items-center gap-3">
          <PilotPortrait
            character={comms.speaker}
            alt={comms.speakerName}
            className="w-11 h-11 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`font-display font-bold ${
                  comms.speaker === 'ishaan'
                    ? 'text-red-400'
                    : comms.speaker === 'dhairya'
                      ? 'text-amber-400'
                      : 'text-sky-400'
                }`}
              >
                {comms.speakerName}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono-tabular text-[11px] text-slate-400">{comms.callsign}</span>
            </div>
            <p className="text-xs text-slate-200 leading-snug mt-0.5 truncate">
              “{comms.text}”
            </p>
          </div>
        </div>

        {/* Collapse / Expand Dock Toggle */}
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#0b1222]/90 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-medium text-slate-300 cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Flight Dock' : 'Hide Flight Dock'}</span>
        </button>

        {/* Single Sleek Bottom Control Dock */}
        {!dockCollapsed && (
          <div className="pointer-events-auto w-full rounded-xl bg-[#080e1c]/92 border border-slate-700/80 px-3 py-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onToggleCamera}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-sky-400" />
              <span>{hud.cameraMode === 'CHASE' ? 'Chase Cam (V)' : 'Cockpit Cam (V)'}</span>
            </button>

            <button
              type="button"
              disabled={hud.missiles <= 0}
              onClick={onFireMissile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 text-white border border-emerald-500/50 disabled:border-slate-700 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Missile (M) x{hud.missiles}</span>
            </button>

            <button
              type="button"
              disabled={hud.bombs <= 0}
              onClick={onNovaBomb}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-red-700 hover:bg-red-600 disabled:bg-slate-800 disabled:text-slate-500 text-white border border-red-500/50 disabled:border-slate-700 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Bomb className="w-3.5 h-3.5" />
              <span>Nova (B) x{hud.bombs}</span>
            </button>

            <button
              type="button"
              disabled={hud.wingmanActive || hud.wingmanCooldown > 0}
              onClick={onCallDhairya}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 border border-amber-300/60 disabled:border-slate-700 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Plane className="w-3.5 h-3.5" />
              <span>
                {hud.wingmanActive
                  ? `Dhairya ${hud.wingmanTimer.toFixed(0)}s`
                  : hud.wingmanCooldown > 0
                    ? `Dhairya ${Math.ceil(hud.wingmanCooldown)}s`
                    : 'Call Dhairya (C)'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoFire}
              className="px-2.5 py-1.5 rounded-md text-xs font-mono-tabular bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Auto-Fire: {autoFire ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={onToggleInvertPitch}
              className="px-2.5 py-1.5 rounded-md text-xs font-mono-tabular bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pitch: {invertPitch ? 'Sim' : 'Arcade'}
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle Music"
            >
              {musicMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
              <span>Music</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle Sound Effects"
            >
              {sfxMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-sky-400" />}
              <span>SFX</span>
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
