import { Volume2, VolumeX, Play, Trophy, Crosshair, Shield, Plane } from 'lucide-react';
import { PilotPortrait } from './PilotPortrait';

interface TitleScreenProps {
  highScore: number;
  musicMuted: boolean;
  onToggleMusic: () => void;
  onStartGame: () => void;
}

const ARSENAL_ITEMS = [
  { code: 'L', name: 'Plasma Laser', desc: 'High-velocity piercing beam system (Lv. 1–3)', badge: 'bg-cyan-600 border-cyan-300' },
  { code: 'S', name: 'Aegis Shield', desc: '3D geodesic energy barrier absorbing enemy fire', badge: 'bg-blue-600 border-blue-300' },
  { code: 'W', name: 'Spread Cannon', desc: 'Wide-angle multi-bolt air superiority volley', badge: 'bg-orange-600 border-orange-300' },
  { code: 'D', name: 'Captain Dhairya', desc: 'Summons Aegis-02 wingman in 3D formation', badge: 'bg-amber-600 border-amber-300' },
  { code: 'B', name: 'Nova Overdrive', desc: 'Purges incoming enemy fire across airspace', badge: 'bg-red-600 border-red-300' },
  { code: '+', name: 'Hull Repair', desc: 'Restores 1 Valkyrie-01 airframe segment', badge: 'bg-emerald-600 border-emerald-300' },
];

export function TitleScreen({
  highScore,
  musicMuted,
  onToggleMusic,
  onStartGame,
}: TitleScreenProps) {
  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-800/80 bg-[#0a101d] px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-wider text-amber-400 whitespace-nowrap shrink-0">
            SKY VANGUARD
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <a href="#pilots" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Pilots
            </a>
            <a href="#systems" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Combat Systems
            </a>
            <a href="#flight-controls" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Flight Controls
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleMusic}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {musicMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
              <span>{musicMuted ? 'Sound Off' : 'Soundtrack On'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 md:py-10 flex flex-col gap-8">
        {/* Hero Briefing & Character Roster */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border border-slate-800/90 rounded-xl bg-[#0b1222] p-6 md:p-8">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-sky-400 font-mono-tabular">
                <span>Real-Time 3D Flight Simulator</span>
                <span aria-hidden="true">·</span>
                <span>Chase &amp; Cockpit Views</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Trophy className="w-3.5 h-3.5" />
                  Best: {highScore.toLocaleString()}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-slate-50 text-balance">
                Take Command of Valkyrie-01
              </h1>

              <p className="text-slate-300 text-base leading-relaxed">
                Bank, pitch, and engage afterburners across three 3D combat airspaces. Lock
                heat-seeking missiles onto Commander Ishaan’s dreadnoughts, activate Aegis
                Energy Shields, and fly wing-to-wing with Captain Dhairya.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Flight</span>
              </button>
              <span className="text-xs text-slate-400 font-mono-tabular">
                Press Space or Enter to launch sortie
              </span>
            </div>
          </div>

          {/* Modern Character Avatar Showcase */}
          <div id="pilots" className="lg:col-span-6 flex flex-col gap-3 justify-center">
            <div className="flex items-center gap-4 p-3.5 rounded-lg bg-[#10192e] border border-slate-800">
              <PilotPortrait character="ved" alt="Pilot Ved avatar" className="w-20 h-20 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-sky-400 font-mono-tabular inline-flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" />
                  Lead Ace · Valkyrie-01
                </div>
                <div className="font-display text-lg font-bold text-slate-50">Ved</div>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Next-gen fighter pilot flying the twin-engine Valkyrie-01 with modular Laser and Aegis Shield avionics.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-3.5 rounded-lg bg-[#10192e] border border-slate-800">
              <PilotPortrait character="dhairya" alt="Captain Dhairya avatar" className="w-20 h-20 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-amber-400 font-mono-tabular inline-flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  Wingman Commander · Aegis-02
                </div>
                <div className="font-display text-lg font-bold text-slate-50">Captain Dhairya</div>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Squadron veteran who flies tactical 3D formation alongside Ved, intercepts enemy fire, and deploys supply pods.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-3.5 rounded-lg bg-[#190f16] border border-red-900/50">
              <PilotPortrait character="ishaan" alt="Commander Ishaan avatar" className="w-20 h-20 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-red-400 font-mono-tabular inline-flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5" />
                  Antagonist · Eclipse Fleet
                </div>
                <div className="font-display text-lg font-bold text-slate-50">Commander Ishaan</div>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Rival air commander leading armored sky dreadnoughts equipped with sweeping hyper-laser arrays.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Systems & Flight Controls */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div id="systems" className="lg:col-span-7 border border-slate-800/90 rounded-xl bg-[#0b1222] p-6">
            <h2 className="font-display text-lg font-bold text-slate-100 mb-4">
              Power-Ups &amp; Tactical Systems
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ARSENAL_ITEMS.map((item) => (
                <div key={item.code} className="flex items-start gap-3 p-3 rounded-lg bg-[#10192e] border border-slate-800">
                  <div
                    className={`w-8 h-8 rounded-md shrink-0 flex items-center justify-center font-display font-bold text-sm text-white border ${item.badge}`}
                  >
                    {item.code}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-100">{item.name}</div>
                    <div className="text-xs text-slate-400 leading-snug mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div id="flight-controls" className="lg:col-span-5 border border-slate-800/90 rounded-xl bg-[#0b1222] p-6">
            <h2 className="font-display text-lg font-bold text-slate-100 mb-4">
              Simulator Controls
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Pitch &amp; Bank Roll</dt>
                <dd className="font-mono-tabular text-slate-100">WASD / Arrows / Drag Stick</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Afterburner / Brake</dt>
                <dd className="font-mono-tabular text-sky-400">Shift (Boost) · F (Brake)</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Cannons &amp; Lasers</dt>
                <dd className="font-mono-tabular text-slate-100">Space / Auto-Fire</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Homing Missile</dt>
                <dd className="font-mono-tabular text-emerald-400">M / Right Click</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Nova Bomb / Dhairya</dt>
                <dd className="font-mono-tabular text-amber-400">B (Bomb) · C (Wingman)</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-400">Camera View / Pause</dt>
                <dd className="font-mono-tabular text-slate-100">V (Cockpit) · P (Pause)</dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
    </div>
  );
}
