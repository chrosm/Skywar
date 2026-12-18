export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'SECTOR_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type WeaponType = 'STANDARD' | 'LASER' | 'SPREAD';

export type PowerUpType = 'LASER' | 'SHIELD' | 'SPREAD' | 'DHAIRYA' | 'BOMB' | 'REPAIR';

export type CameraMode = 'CHASE' | 'COCKPIT';

export type CharacterId = 'ved' | 'dhairya' | 'ishaan';

export interface CommsMessage {
  id: string;
  speaker: CharacterId;
  speakerName: string;
  callsign: string;
  text: string;
  timestamp: number;
}

export interface TargetReticle {
  active: boolean;
  locked: boolean;
  screenX: number; // 0..1 normalized viewport
  screenY: number; // 0..1 normalized viewport
  distanceMeters: number;
  label: string;
  isBoss: boolean;
}

export interface HudSnapshot {
  score: number;
  highScore: number;
  sector: number;
  maxSectors: number;
  sectorName: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  weapon: WeaponType;
  weaponLevel: number;
  bombs: number;
  missiles: number;
  maxMissiles: number;
  wingmanActive: boolean;
  wingmanTimer: number;
  wingmanCooldown: number;
  sectorProgress: number;
  bossActive: boolean;
  bossName: string;
  bossSubtitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  combo: number;
  enemiesDefeated: number;
  bossWarning: boolean;
  // Real flight simulator avionics telemetry
  airspeedKnots: number;
  altitudeFt: number;
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  throttlePct: number;
  afterburner: boolean;
  cameraMode: CameraMode;
  target: TargetReticle;
}

export const PORTRAITS: Record<CharacterId, string> = {
  ved: '/src/assets/images/avatar_ved_modern_1797587393197.jpg',
  dhairya: '/src/assets/images/avatar_dhairya_modern_1797587392571.jpg',
  ishaan: '/src/assets/images/avatar_ishaan_modern_1797587396520.jpg',
};

export interface SectorConfig {
  id: number;
  name: string;
  subtitle: string;
  skyColor: number;
  fogColor: number;
  terrainPrimary: number;
  terrainPeak: number;
  sunColor: number;
  bossName: string;
  bossSubtitle: string;
  bossMaxHp: number;
  durationSec: number;
  dhairyaBriefing: string;
  ishaanTaunt: string;
}

export const SECTORS: SectorConfig[] = [
  {
    id: 1,
    name: 'Cobalt Archipelago',
    subtitle: 'Low-Altitude Coastal Airspace',
    skyColor: 0x0b1a36,
    fogColor: 0x152c52,
    terrainPrimary: 0x123254,
    terrainPeak: 0x2e587a,
    sunColor: 0xffd29d,
    bossName: 'IRON VULTURE MK-I',
    bossSubtitle: 'Ishaan Heavy Tilt-Rotor Gunship',
    bossMaxHp: 1100,
    durationSec: 42,
    dhairyaBriefing:
      'Ved, weapons hot! Pitch and roll through the islands, grab Laser & Shield pods, and lock missiles onto Ishaan’s scouts.',
    ishaanTaunt:
      'So Dhairya sent his prize student into my airspace? Let’s see how your Valkyrie handles the Iron Vulture!',
  },
  {
    id: 2,
    name: 'Obsidian Canyon',
    subtitle: 'Sunset Tactical Air Corridor',
    skyColor: 0x1f102e,
    fogColor: 0x3b1d4a,
    terrainPrimary: 0x2a183b,
    terrainPeak: 0x6b2f5c,
    sunColor: 0xff9a62,
    bossName: 'CRIMSON HYDRA',
    bossSubtitle: 'Stealth Tri-Core Sky Cruiser',
    bossMaxHp: 1700,
    durationSec: 46,
    dhairyaBriefing:
      'Incoming stealth interceptors in the canyon, Ved. Charge your Plasma Laser and keep Aegis Shields online!',
    ishaanTaunt:
      'You survived the coast, Ved. Now face the Crimson Hydra—your avionics won’t save you here!',
  },
  {
    id: 3,
    name: 'Eclipse Citadel',
    subtitle: 'High-Altitude Storm Front',
    skyColor: 0x1a090f,
    fogColor: 0x38101a,
    terrainPrimary: 0x1f0d14,
    terrainPeak: 0x5c1a27,
    sunColor: 0xff6b6b,
    bossName: 'ECLIPSE FLAGSHIP',
    bossSubtitle: 'Commander Ishaan — Personal Command',
    bossMaxHp: 2500,
    durationSec: 50,
    dhairyaBriefing:
      'Final approach, Ved! Ishaan is at the helm of the Eclipse Flagship. Call my wing whenever you need cover!',
    ishaanTaunt:
      'Impressive flying, Ved—and Dhairya taught you well. Now witness the full might of my Eclipse Dreadnought!',
  },
];
