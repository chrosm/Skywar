import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, RotateCcw } from 'lucide-react';
import { AvionicsHud } from './components/AvionicsHud';
import { PilotPortrait } from './components/PilotPortrait';
import { TitleScreen } from './components/TitleScreen';
import { FlightSimulatorEngine } from './game/simEngine';
import { soundEngine } from './game/soundEngine';
import { CommsMessage, GameState, HudSnapshot, SECTORS } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  highScore: 0,
  sector: 1,
  maxSectors: SECTORS.length,
  sectorName: SECTORS[0].name,
  hp: 5,
  maxHp: 5,
  shield: 1,
  maxShield: 3,
  weapon: 'STANDARD',
  weaponLevel: 1,
  bombs: 2,
  missiles: 4,
  maxMissiles: 4,
  wingmanActive: false,
  wingmanTimer: 0,
  wingmanCooldown: 0,
  sectorProgress: 0,
  bossActive: false,
  bossName: SECTORS[0].bossName,
  bossSubtitle: SECTORS[0].bossSubtitle,
  bossHp: 0,
  bossMaxHp: SECTORS[0].bossMaxHp,
  bossPhase: 1,
  combo: 0,
  enemiesDefeated: 0,
  bossWarning: false,
  airspeedKnots: 520,
  altitudeFt: 2890,
  headingDeg: 0,
  pitchDeg: 0,
  rollDeg: 0,
  throttlePct: 85,
  afterburner: false,
  cameraMode: 'CHASE',
  target: {
    active: false,
    locked: false,
    screenX: 0.5,
    screenY: 0.5,
    distanceMeters: 0,
    label: '',
    isBoss: false,
  },
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(() => {
    let savedHigh = 0;
    try {
      savedHigh = parseInt(localStorage.getItem('sky_vanguard_high_score_v1') || '0', 10) || 0;
    } catch {
      savedHigh = 0;
    }
    return { ...INITIAL_HUD, highScore: savedHigh };
  });

  const [comms, setComms] = useState<CommsMessage>({
    id: 'init',
    speaker: 'dhairya',
    speakerName: 'Captain Dhairya',
    callsign: 'AEGIS-02',
    text: 'All avionics green, Ved. Bank into formation and watch for Ishaan’s scouts!',
    timestamp: Date.now(),
  });

  const [musicMuted, setMusicMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [autoFire, setAutoFire] = useState(true);
  const [invertPitch, setInvertPitch] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [finalStats, setFinalStats] = useState({ score: 0, sector: 1, enemiesDefeated: 0 });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FlightSimulatorEngine | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  // Play Title OST on first user gesture while on Title Screen
  useEffect(() => {
    if (gameState !== 'TITLE_MENU') return;
    const onFirstInteract = () => {
      soundEngine.unlock();
      if (!soundEngine.isMusicMuted() && gameStateRef.current === 'TITLE_MENU') {
        soundEngine.playMusic('title');
      }
    };
    window.addEventListener('pointerdown', onFirstInteract, { once: true });
    return () => window.removeEventListener('pointerdown', onFirstInteract);
  }, [gameState]);

  // Mount Three.js WebGL Simulator once when leaving TITLE_MENU
  useEffect(() => {
    if (gameState === 'TITLE_MENU') {
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
      return;
    }

    const mount = canvasMountRef.current;
    if (!mount || engineRef.current) return;

    const engine = new FlightSimulatorEngine(mount, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onComms: (msg) => setComms(msg),
      onSectorClear: (sectorNum, score) => {
        setFinalStats((prev) => ({ ...prev, score, sector: sectorNum }));
        setGameState('SECTOR_CLEAR');
      },
      onVictory: (score, enemiesDefeated) => {
        setFinalStats({ score, sector: SECTORS.length, enemiesDefeated });
        setGameState('VICTORY');
      },
      onGameOver: (score, sector, enemiesDefeated) => {
        setFinalStats({ score, sector, enemiesDefeated });
        setGameState('GAME_OVER');
      },
      onContextLost: (lost) => setContextLost(lost),
    });

    engine.setAutoFire(autoFire);
    engine.setInvertPitch(invertPitch);
    engineRef.current = engine;
    engine.startNewCampaign();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [gameState === 'TITLE_MENU']);

  useEffect(() => {
    engineRef.current?.setAutoFire(autoFire);
  }, [autoFire]);

  useEffect(() => {
    engineRef.current?.setInvertPitch(invertPitch);
  }, [invertPitch]);

  // Global Flight Stick & Hotkey Bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) &&
        gameStateRef.current !== 'TITLE_MENU'
      ) {
        e.preventDefault();
      }

      soundEngine.unlock();

      if (gameStateRef.current === 'TITLE_MENU') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameStateRef.current === 'PLAYING') {
          engineRef.current?.setPaused(true);
          setGameState('PAUSED');
        } else if (gameStateRef.current === 'PAUSED') {
          engineRef.current?.setPaused(false);
          setGameState('PLAYING');
        }
        return;
      }

      if (e.code === 'KeyH') {
        setDockCollapsed((v) => !v);
        return;
      }

      engineRef.current?.handleKeyDown(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.handleKeyUp(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    if (engineRef.current) {
      engineRef.current.startNewCampaign();
    }
    setGameState('PLAYING');
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    const next = !musicMuted;
    setMusicMuted(next);
    soundEngine.setMusicMuted(next);
    if (!next && gameStateRef.current === 'TITLE_MENU') {
      soundEngine.playMusic('title');
    }
  }, [musicMuted]);

  const handleToggleSfx = useCallback(() => {
    soundEngine.unlock();
    const next = !sfxMuted;
    setSfxMuted(next);
    soundEngine.setSfxMuted(next);
  }, [sfxMuted]);

  const handlePauseToggle = useCallback(() => {
    if (gameState === 'PLAYING') {
      engineRef.current?.setPaused(true);
      setGameState('PAUSED');
    } else if (gameState === 'PAUSED') {
      engineRef.current?.setPaused(false);
      setGameState('PLAYING');
    }
  }, [gameState]);

  const handleNextSector = useCallback(() => {
    soundEngine.unlock();
    const nextIdx = hud.sector;
    setGameState('PLAYING');
    engineRef.current?.startSector(nextIdx);
  }, [hud.sector]);

  const handleRestartCampaign = useCallback(() => {
    soundEngine.unlock();
    setGameState('PLAYING');
    engineRef.current?.startNewCampaign();
  }, []);

  const handleReturnTitle = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    soundEngine.playMusic('title');
    setGameState('TITLE_MENU');
  }, []);

  const updatePointerStick = (clientX: number, clientY: number, active: boolean) => {
    if (!engineRef.current) return;
    if (!active) {
      engineRef.current.setPointerStick(false, 0, 0);
      return;
    }
    const nx = ((clientX / window.innerWidth) - 0.5) * 2.4;
    const ny = ((clientY / window.innerHeight) - 0.5) * 2.4;
    engineRef.current.setPointerStick(true, nx, ny);
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <TitleScreen
        highScore={hud.highScore}
        musicMuted={musicMuted}
        onToggleMusic={handleToggleMusic}
        onStartGame={handleStartGame}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-[#060911] overflow-hidden">
      {/* Dedicated Empty WebGL Mount Container (Zero sibling collisions) */}
      <div
        ref={canvasMountRef}
        onPointerDown={(e) => {
          soundEngine.unlock();
          if (e.button === 2) {
            engineRef.current?.fireHomingMissile();
          } else {
            updatePointerStick(e.clientX, e.clientY, true);
          }
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === 'touch') {
            updatePointerStick(e.clientX, e.clientY, true);
          }
        }}
        onPointerUp={() => updatePointerStick(0, 0, false)}
        onPointerCancel={() => updatePointerStick(0, 0, false)}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 touch-none cursor-crosshair"
      />

      {/* WebGL Context Lost Recovery Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-30 bg-[#060911]/95 flex items-center justify-center p-6">
          <div className="max-w-sm border border-slate-700 rounded-xl bg-[#0b1222] p-6 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-amber-400">
              Graphics Context Paused
            </h2>
            <p className="text-xs text-slate-300">
              Your browser momentarily suspended WebGL rendering. Return to the hangar or restart the sortie.
            </p>
            <button
              type="button"
              onClick={handleReturnTitle}
              className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              Return to Hangar
            </button>
          </div>
        </div>
      )}

      {/* Sleek Holographic Avionics Overlay & Collapsible Bottom Dock */}
      <AvionicsHud
        hud={hud}
        comms={comms}
        paused={gameState === 'PAUSED'}
        dockCollapsed={dockCollapsed}
        autoFire={autoFire}
        invertPitch={invertPitch}
        musicMuted={musicMuted}
        sfxMuted={sfxMuted}
        onToggleDock={() => setDockCollapsed((v) => !v)}
        onToggleCamera={() => engineRef.current?.toggleCameraMode()}
        onFireMissile={() => engineRef.current?.fireHomingMissile()}
        onNovaBomb={() => engineRef.current?.triggerNovaBomb()}
        onCallDhairya={() => engineRef.current?.triggerDhairyaAssist()}
        onToggleAutoFire={() => setAutoFire((v) => !v)}
        onToggleInvertPitch={() => setInvertPitch((v) => !v)}
        onToggleMusic={handleToggleMusic}
        onToggleSfx={handleToggleSfx}
        onTogglePause={handlePauseToggle}
      />

      {/* PAUSED OVERLAY */}
      {gameState === 'PAUSED' && (
        <div className="fixed inset-0 z-20 bg-slate-950/75 flex items-center justify-center p-6">
          <div className="w-full max-w-xs rounded-xl border border-slate-700 bg-[#0b1222] p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-amber-400">Flight Paused</h2>
            <p className="text-xs text-slate-300 font-mono-tabular">
              Sector {hud.sector} · {hud.sectorName}
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePauseToggle}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                Resume Flight
              </button>
              <button
                type="button"
                onClick={handleRestartCampaign}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium border border-slate-700 cursor-pointer"
              >
                Restart Sortie
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="w-full py-2 px-4 rounded-lg bg-transparent hover:bg-slate-800 text-slate-400 text-xs cursor-pointer"
              >
                Return to Hangar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTOR CLEAR OVERLAY */}
      {gameState === 'SECTOR_CLEAR' && (
        <div className="fixed inset-0 z-20 bg-slate-950/80 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-xl border border-amber-500/50 bg-[#0b1222] p-6 text-center space-y-4">
            <div className="flex justify-center">
              <PilotPortrait character="dhairya" alt="Captain Dhairya" className="w-16 h-16" />
            </div>
            <div className="text-xs font-mono-tabular text-emerald-400">
              Airspace Secured · Hull Repaired +1
            </div>
            <h2 className="font-display text-2xl font-bold text-amber-400">
              Sector {finalStats.sector} Cleared
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Captain Dhairya: “Outstanding flying, Ved! Ishaan’s command vessel is retreating to the next airspace—stay locked and ready!”
            </p>
            <div className="py-2 border-y border-slate-800 font-mono-tabular text-lg text-slate-100">
              Score: {finalStats.score.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={handleNextSector}
              className="w-full py-3 px-5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Launch Sector {finalStats.sector + 1}
            </button>
          </div>
        </div>
      )}

      {/* VICTORY OVERLAY */}
      {gameState === 'VICTORY' && (
        <div className="fixed inset-0 z-20 bg-slate-950/85 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-xl border border-amber-400 bg-[#0b1222] p-6 text-center space-y-4">
            <div className="flex justify-center gap-3">
              <PilotPortrait character="ved" alt="Ved" className="w-16 h-16" />
              <PilotPortrait character="dhairya" alt="Captain Dhairya" className="w-16 h-16" />
            </div>
            <h2 className="font-display text-2xl font-bold text-amber-400">Airspace Liberated</h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Ved and Captain Dhairya neutralized Commander Ishaan’s Eclipse Flagship and secured the skies!
            </p>
            <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-800 text-xs">
              <div>
                <div className="text-slate-400">Final Score</div>
                <div className="font-mono-tabular text-lg font-bold text-amber-400">
                  {finalStats.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Hostiles Down</div>
                <div className="font-mono-tabular text-lg font-bold text-slate-100">
                  {finalStats.enemiesDefeated}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleRestartCampaign}
                className="w-full py-3 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Return to Hangar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {gameState === 'GAME_OVER' && (
        <div className="fixed inset-0 z-20 bg-slate-950/85 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-xl border border-red-700 bg-[#140c12] p-6 text-center space-y-4">
            <div className="flex justify-center">
              <PilotPortrait character="ishaan" alt="Commander Ishaan" className="w-16 h-16" />
            </div>
            <h2 className="font-display text-2xl font-bold text-red-400">Valkyrie-01 Down</h2>
            <p className="text-sm text-slate-300">
              Commander Ishaan: “Your wings couldn’t hold Sector {finalStats.sector}, Ved. Come back when you’re ready for real flight combat!”
            </p>
            <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-800 text-xs">
              <div>
                <div className="text-slate-400">Final Score</div>
                <div className="font-mono-tabular text-lg font-bold text-amber-400">
                  {finalStats.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Hostiles Down</div>
                <div className="font-mono-tabular text-lg font-bold text-slate-100">
                  {finalStats.enemiesDefeated}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleRestartCampaign}
                className="w-full py-3 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Return to Hangar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
