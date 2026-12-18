import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createBossModel,
  createDhairyaFighter,
  createEnemyJet,
  createPowerUpBeacon,
  createVedFighter,
} from './models3d';
import { flightSoundEngineProxy } from './simAudioBridge';
import {
  CameraMode,
  CommsMessage,
  HudSnapshot,
  PowerUpType,
  SECTORS,
  SectorConfig,
  WeaponType,
} from './types';

// Reusable module-scope math helpers (Zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();

const HIGH_SCORE_KEY = 'sky_vanguard_high_score_v1';

interface Projectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  damage: number;
  kind: 'STANDARD' | 'LASER' | 'SPREAD' | 'DHAIRYA' | 'MISSILE';
  pierce: number;
  hitIds: Set<number>;
  life: number;
  targetId?: number;
}

interface EnemyProjectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface Enemy3D {
  id: number;
  kind: 'SCOUT' | 'BOMBER' | 'TURRET';
  group: THREE.Group;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  scoreValue: number;
  fireTimer: number;
  age: number;
  phase: number;
  dropPowerUp?: PowerUpType;
}

interface PowerUp3D {
  group: THREE.Group;
  type: PowerUpType;
  age: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface BossLaser3D {
  mesh: THREE.Mesh;
  xOffset: number;
  yOffset: number;
  chargeTime: number;
  activeTime: number;
}

interface Boss3D {
  group: THREE.Group;
  hp: number;
  maxHp: number;
  phase: number;
  age: number;
  vx: number;
  vy: number;
  fireTimer: number;
  specialTimer: number;
  dyingTimer: number;
  lasers: BossLaser3D[];
}

export interface SimCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onComms: (msg: CommsMessage) => void;
  onSectorClear: (sector: number, score: number) => void;
  onVictory: (score: number, enemiesDefeated: number) => void;
  onGameOver: (score: number, sector: number, enemiesDefeated: number) => void;
  onContextLost: (lost: boolean) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function terrainHeightAt(x: number, z: number): number {
  const ridge1 = Math.sin(x * 0.022) * Math.cos(z * 0.018) * 18;
  const ridge2 = Math.sin(x * 0.055 + 1.4) * Math.sin(z * 0.048) * 8;
  const valley = Math.min(1, Math.abs(x) / 65);
  return (ridge1 + ridge2) * (0.35 + valley * 0.95) - 22;
}

export class FlightSimulatorEngine {
  private container: HTMLElement;
  private callbacks: SimCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private terrainA!: THREE.Mesh;
  private terrainB!: THREE.Mesh;
  private cloudInstanced!: THREE.InstancedMesh;
  private cloudData: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];

  private playerGroup: THREE.Group;
  private playerShieldDome: THREE.Mesh | null = null;
  private playerFlames: THREE.Mesh[] = [];
  private wingmanGroup: THREE.Group;
  private wingmanFlames: THREE.Mesh[] = [];

  private frameId = 0;
  private isTimeoutId = false;
  private lastTime = 0;
  private destroyed = false;
  private running = false;
  private paused = false;

  // Flight Physics State
  private flight = {
    x: 0,
    y: 34,
    z: 0, // world forward cursor
    pitch: 0, // radians (+ nose up)
    roll: 0, // radians (+ bank left)
    yaw: 0,
    speed: 520, // knots display
    forwardWorldSpeed: 135, // world units / sec
    hp: 5,
    maxHp: 5,
    shield: 1,
    maxShield: 3,
    weapon: 'STANDARD' as WeaponType,
    weaponLevel: 1,
    bombs: 2,
    missiles: 4,
    maxMissiles: 4,
    missileRegenTimer: 0,
    invulnTimer: 0,
    fireCooldown: 0,
    cameraMode: 'CHASE' as CameraMode,
    invertPitch: false,
    autoFire: true,
    afterburner: false,
    airbrake: false,
  };

  private wingman = {
    active: false,
    x: 16,
    y: 32,
    z: 10,
    timer: 0,
    cooldown: 0,
    fireTimer: 0,
  };

  // Input
  private keys = new Set<string>();
  private pointerStick = { active: false, nx: 0, ny: 0 };

  // Campaign State
  private score = 0;
  private highScore = 0;
  private sectorIndex = 0;
  private sectorElapsed = 0;
  private waveTimer = 0;
  private waveIndex = 0;
  private combo = 0;
  private comboTimer = 0;
  private enemiesDefeated = 0;
  private nextEntityId = 1;
  private hudEmitTimer = 0;
  private lockChirpTimer = 0;

  // Active 3D Entities
  private projectiles: Projectile[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private enemies: Enemy3D[] = [];
  private powerUps: PowerUp3D[] = [];
  private particles: Particle3D[] = [];
  private boss: Boss3D | null = null;
  private bossSpawned = false;
  private bossWarningTimer = 0;
  private screenShake = 0;

  // Shared Projectile Geometries & Materials
  private sharedGeos = {
    bolt: new THREE.BoxGeometry(0.28, 0.28, 3.2),
    laser: new THREE.BoxGeometry(0.45, 0.45, 9.5),
    spread: new THREE.SphereGeometry(0.42, 8, 8),
    missile: new THREE.CylinderGeometry(0.18, 0.22, 2.4, 8).rotateX(Math.PI / 2),
    enemyOrb: new THREE.SphereGeometry(0.75, 8, 8),
    particle: new THREE.BoxGeometry(0.6, 0.6, 0.6),
  };
  private sharedMats = {
    standard: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    laser: new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    spread: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    dhairya: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    missile: new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.3 }),
    enemyOrb: new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    bossLaserWarn: new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.45 }),
    bossLaserBeam: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  };

  constructor(container: HTMLElement, callbacks: SimCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = parseInt(saved, 10) || 0;
    } catch {
      this.highScore = 0;
    }

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    // 2. Scene & Camera
    this.scene = new THREE.Scene();
    const sector = SECTORS[0];
    this.scene.background = new THREE.Color(sector.skyColor);
    this.scene.fog = new THREE.FogExp2(sector.fogColor, 0.0032);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.5, 650);

    // 3. Studio PBR Environment Reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // 4. 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(sector.sunColor, 2.1);
    this.sunLight.position.set(45, 95, 35);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 250;
      const d = 75;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.sunLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rimLight.position.set(-40, 25, -60);
    this.scene.add(rimLight);

    // 5. Scrolling Procedural Terrain & Instanced Clouds
    this.buildTerrain(sector);
    this.buildClouds();

    // 6. Player (Ved) & Wingman (Captain Dhairya)
    this.playerGroup = createVedFighter();
    this.playerShieldDome = (this.playerGroup.userData.shieldDome as THREE.Mesh) || null;
    this.playerFlames = (this.playerGroup.userData.flames as THREE.Mesh[]) || [];
    this.scene.add(this.playerGroup);

    this.wingmanGroup = createDhairyaFighter();
    this.wingmanFlames = (this.wingmanGroup.userData.flames as THREE.Mesh[]) || [];
    this.wingmanGroup.visible = false;
    this.scene.add(this.wingmanGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.onResize);
    this.updateCamera(1);
    this.renderer.render(this.scene, this.camera);
  }

  private buildTerrain(sector: SectorConfig) {
    const size = 560;
    const segs = 56;
    const makeTile = (zOffset: number) => {
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cLow = new THREE.Color(sector.terrainPrimary);
      const cHigh = new THREE.Color(sector.terrainPeak);
      const cTmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const h = terrainHeightAt(vx, vz);
        pos.setY(i, h);
        const t = THREE.MathUtils.clamp((h + 38) / 36, 0, 1);
        cTmp.copy(cLow).lerp(cHigh, t);
        colors[i * 3] = cTmp.r;
        colors[i * 3 + 1] = cTmp.g;
        colors[i * 3 + 2] = cTmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.12,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, -14, zOffset);
      mesh.receiveShadow = !this.isSoftwareGl;
      return mesh;
    };

    if (this.terrainA) {
      this.scene.remove(this.terrainA);
      this.terrainA.geometry.dispose();
      (this.terrainA.material as THREE.Material).dispose();
    }
    if (this.terrainB) {
      this.scene.remove(this.terrainB);
      this.terrainB.geometry.dispose();
      (this.terrainB.material as THREE.Material).dispose();
    }

    this.terrainA = makeTile(0);
    this.terrainB = makeTile(-560);
    this.scene.add(this.terrainA, this.terrainB);
  }

  private buildClouds() {
    const count = 48;
    const geo = new THREE.DodecahedronGeometry(6, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.36,
    });
    this.cloudInstanced = new THREE.InstancedMesh(geo, mat, count);
    this.cloudInstanced.frustumCulled = false;

    this.cloudData = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      this.cloudData.push({
        x: side * (28 + Math.random() * 140),
        y: 12 + Math.random() * 58,
        z: -Math.random() * 520,
        sx: 1.8 + Math.random() * 2.5,
        sy: 0.65 + Math.random() * 0.7,
        sz: 2.2 + Math.random() * 3.0,
      });
    }
    this.syncCloudMatrices();
    this.scene.add(this.cloudInstanced);
  }

  private syncCloudMatrices() {
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      _vec3A.set(c.x, c.y, c.z);
      _vec3B.set(c.sx, c.sy, c.sz);
      _quat.identity();
      _mat4.compose(_vec3A, _quat, _vec3B);
      this.cloudInstanced.setMatrixAt(i, _mat4);
    }
    this.cloudInstanced.instanceMatrix.needsUpdate = true;
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  // ---- PUBLIC CONTROLS ----

  public startNewCampaign() {
    this.score = 0;
    this.combo = 0;
    this.enemiesDefeated = 0;
    this.flight.hp = 5;
    this.flight.maxHp = 5;
    this.flight.shield = 1;
    this.flight.weapon = 'STANDARD';
    this.flight.weaponLevel = 1;
    this.flight.bombs = 2;
    this.flight.missiles = 4;
    this.wingman.cooldown = 0;
    this.startSector(0);
  }

  public startSector(index: number) {
    this.sectorIndex = index;
    const sector = this.getCurrentSector();

    // Update sky/fog/terrain palette for sector
    this.scene.background = new THREE.Color(sector.skyColor);
    this.scene.fog = new THREE.FogExp2(sector.fogColor, 0.0032);
    this.sunLight.color.setHex(sector.sunColor);
    this.buildTerrain(sector);

    // Clear entities
    this.clearActiveEntities();

    this.sectorElapsed = 0;
    this.waveTimer = 0.8;
    this.waveIndex = 0;
    this.bossSpawned = false;
    this.bossWarningTimer = 0;

    this.flight.x = 0;
    this.flight.y = 34;
    this.flight.pitch = 0;
    this.flight.roll = 0;
    this.flight.yaw = 0;
    this.flight.invulnTimer = 1.6;
    this.wingman.active = false;
    this.wingmanGroup.visible = false;

    this.paused = false;
    this.running = true;

    this.emitComms('dhairya', 'Captain Dhairya', 'AEGIS-02', sector.dhairyaBriefing);
    flightSoundEngineProxy.playMusic('stage');

    this.scheduleNextTick();
    this.emitHud();
  }

  private clearActiveEntities() {
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.enemyProjectiles.forEach((p) => this.scene.remove(p.mesh));
    this.enemyProjectiles = [];
    this.enemies.forEach((e) => this.scene.remove(e.group));
    this.enemies = [];
    this.powerUps.forEach((p) => this.scene.remove(p.group));
    this.powerUps = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    if (this.boss) {
      this.boss.lasers.forEach((l) => this.scene.remove(l.mesh));
      this.scene.remove(this.boss.group);
      this.boss = null;
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) {
      this.lastTime = performance.now();
    }
  }

  public setAutoFire(enabled: boolean) {
    this.flight.autoFire = enabled;
  }

  public setInvertPitch(inverted: boolean) {
    this.flight.invertPitch = inverted;
  }

  public toggleCameraMode(): CameraMode {
    this.flight.cameraMode = this.flight.cameraMode === 'CHASE' ? 'COCKPIT' : 'CHASE';
    this.playerGroup.visible = this.flight.cameraMode === 'CHASE';
    this.emitHud();
    return this.flight.cameraMode;
  }

  public setPointerStick(active: boolean, nx: number, ny: number) {
    this.pointerStick.active = active;
    this.pointerStick.nx = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerStick.ny = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public handleKeyDown(code: string) {
    this.keys.add(code);
    if (!this.running || this.paused) return;

    if (code === 'KeyB') this.triggerNovaBomb();
    if (code === 'KeyC' || code === 'KeyE') this.triggerDhairyaAssist();
    if (code === 'KeyM') this.fireHomingMissile();
    if (code === 'KeyV') this.toggleCameraMode();
  }

  public handleKeyUp(code: string) {
    this.keys.delete(code);
  }

  public fireHomingMissile(): boolean {
    if (!this.running || this.paused || this.flight.missiles <= 0) return false;
    const lock = this.findLockedTarget();
    this.flight.missiles--;
    flightSoundEngineProxy.playMissileLaunch();

    const mesh = new THREE.Mesh(this.sharedGeos.missile, this.sharedMats.missile);
    mesh.position.set(this.flight.x, this.flight.y - 0.6, -2);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      vel: new THREE.Vector3(0, 0, -210),
      damage: 95,
      kind: 'MISSILE',
      pierce: 1,
      hitIds: new Set(),
      life: 3.4,
      targetId: lock ? lock.id : undefined,
    });
    this.emitHud();
    return true;
  }

  public triggerNovaBomb(): boolean {
    if (!this.running || this.paused || this.flight.bombs <= 0) return false;
    this.flight.bombs--;
    this.screenShake = 1.6;
    flightSoundEngineProxy.playOverdriveBomb();

    const cleared = this.enemyProjectiles.length;
    for (const p of this.enemyProjectiles) {
      this.spawnExplosion(p.mesh.position, 0x38bdf8, 2);
      this.scene.remove(p.mesh);
    }
    this.enemyProjectiles = [];
    if (cleared > 0) this.addScore(cleared * 30);

    for (const e of this.enemies) {
      e.hp -= 160;
      this.spawnExplosion(e.group.position, 0xfacc15, 8);
    }

    if (this.boss && this.boss.dyingTimer <= 0) {
      this.boss.hp -= 240;
      this.spawnExplosion(this.boss.group.position, 0xfacc15, 14);
    }

    this.emitComms('ved', 'Ved', 'VALKYRIE-01', 'Nova Overdrive deployed! Airspace clear!');
    this.emitHud();
    return true;
  }

  public triggerDhairyaAssist(): boolean {
    if (!this.running || this.paused) return false;
    if (this.wingman.active || this.wingman.cooldown > 0) return false;
    this.activateWingman(14);
    this.wingman.cooldown = 22;
    this.emitHud();
    return true;
  }

  private activateWingman(duration: number) {
    this.wingman.active = true;
    this.wingman.timer = Math.max(this.wingman.timer, duration);
    this.wingman.x = this.flight.x + (this.flight.x > 0 ? -18 : 18);
    this.wingman.y = this.flight.y - 3;
    this.wingman.z = 25;
    this.wingmanGroup.visible = true;
    flightSoundEngineProxy.playPowerUp();
    this.emitComms(
      'dhairya',
      'Captain Dhairya',
      'AEGIS-02',
      'Aegis-02 locked onto your wingtip, Ved! Engaging hostiles with twin gold cannons!'
    );
  }

  private getCurrentSector(): SectorConfig {
    return SECTORS[this.sectorIndex] || SECTORS[0];
  }

  // ---- LOOP SCHEDULING (Software WebGL Pacing Safe) ----

  private scheduleNextTick() {
    if (this.destroyed || !this.running) return;
    if (this.frameId) return;
    this.lastTime = performance.now();
    this.isTimeoutId = false;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.isTimeoutId = true;
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.isTimeoutId = true;
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.isTimeoutId = true;
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.isTimeoutId = true;
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    this.frameId = 0;
    if (this.destroyed || !this.running) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (!this.paused) {
      this.update(dt);
    }
    this.renderer.render(this.scene, this.camera);

    if (this.running && !this.destroyed) {
      if (this.isSoftwareGl) {
        this.afterDraw(this.tick);
      } else {
        this.isTimeoutId = false;
        this.frameId = requestAnimationFrame(this.tick);
      }
    }
  };

  // ---- SIMULATION UPDATE ----

  private update(dt: number) {
    const sector = this.getCurrentSector();

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 4.5);
    if (this.flight.invulnTimer > 0) this.flight.invulnTimer = Math.max(0, this.flight.invulnTimer - dt);
    if (this.flight.fireCooldown > 0) this.flight.fireCooldown = Math.max(0, this.flight.fireCooldown - dt);
    if (this.wingman.cooldown > 0) this.wingman.cooldown = Math.max(0, this.wingman.cooldown - dt);
    if (this.lockChirpTimer > 0) this.lockChirpTimer -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Regenerate homing missiles slowly
    if (this.flight.missiles < this.flight.maxMissiles) {
      this.flight.missileRegenTimer += dt;
      if (this.flight.missileRegenTimer >= 4.5) {
        this.flight.missileRegenTimer = 0;
        this.flight.missiles++;
      }
    }

    // 1. Flight Controls & 6-DOF Banking Physics
    let rollInput = 0;
    let pitchInput = 0;

    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) rollInput -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) rollInput += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) pitchInput += 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) pitchInput -= 1;

    if (rollInput === 0 && pitchInput === 0 && this.pointerStick.active) {
      rollInput = this.pointerStick.nx;
      pitchInput = -this.pointerStick.ny;
    }

    if (this.flight.invertPitch) {
      pitchInput = -pitchInput;
    }

    this.flight.afterburner = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyR');
    this.flight.airbrake = this.keys.has('KeyF') || this.keys.has('ControlLeft');

    const targetWorldSpeed = this.flight.afterburner ? 215 : this.flight.airbrake ? 95 : 140;
    this.flight.forwardWorldSpeed = THREE.MathUtils.damp(
      this.flight.forwardWorldSpeed,
      targetWorldSpeed,
      5,
      dt
    );
    this.flight.speed = Math.round(this.flight.forwardWorldSpeed * 3.85);

    // Smooth Roll & Banked Lateral Turning
    const targetRoll = -rollInput * 0.88; // bank angle ~50 deg
    const targetPitch = pitchInput * 0.56; // pitch ~32 deg
    this.flight.roll = THREE.MathUtils.damp(this.flight.roll, targetRoll, 8, dt);
    this.flight.pitch = THREE.MathUtils.damp(this.flight.pitch, targetPitch, 7.5, dt);
    this.flight.yaw = THREE.MathUtils.damp(this.flight.yaw, -rollInput * 0.18, 6, dt);

    const lateralSpeed = 58 * (this.flight.afterburner ? 1.15 : 1.0);
    const verticalSpeed = 42;
    this.flight.x += -Math.sin(this.flight.roll) * lateralSpeed * dt;
    this.flight.y += Math.sin(this.flight.pitch) * verticalSpeed * dt;

    // Airspace Bounds (natural canyon/altitude floor + high sky ceiling)
    this.flight.x = THREE.MathUtils.clamp(this.flight.x, -56, 56);
    this.flight.y = THREE.MathUtils.clamp(this.flight.y, 11, 66);

    // Update Ved 3D Aircraft Pose
    this.playerGroup.position.set(this.flight.x, this.flight.y, 0);
    this.playerGroup.rotation.set(this.flight.pitch, this.flight.yaw, this.flight.roll, 'YXZ');

    // Flicker during invulnerability
    if (this.flight.cameraMode === 'CHASE') {
      this.playerGroup.visible =
        this.flight.invulnTimer <= 0 || Math.floor(this.flight.invulnTimer * 18) % 2 === 0;
    }

    // Afterburner plumes
    const flameScaleZ = (this.flight.afterburner ? 1.9 : this.flight.airbrake ? 0.55 : 1.0) + Math.random() * 0.25;
    for (const f of this.playerFlames) {
      f.scale.set(this.flight.afterburner ? 1.25 : 1.0, this.flight.afterburner ? 1.25 : 1.0, flameScaleZ);
    }

    // Aegis Shield Dome animation
    if (this.playerShieldDome) {
      this.playerShieldDome.visible = this.flight.shield > 0;
      if (this.playerShieldDome.visible) {
        this.playerShieldDome.rotation.y += dt * 1.8;
        this.playerShieldDome.rotation.x += dt * 0.9;
        const mat = this.playerShieldDome.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.22 + this.flight.shield * 0.12;
      }
    }

    // 2. Scroll Terrain & Clouds toward player (+Z) for Supersonic Forward Sensation
    const worldStep = this.flight.forwardWorldSpeed * dt;
    this.terrainA.position.z += worldStep;
    this.terrainB.position.z += worldStep;
    if (this.terrainA.position.z >= 560) this.terrainA.position.z -= 1120;
    if (this.terrainB.position.z >= 560) this.terrainB.position.z -= 1120;

    for (const c of this.cloudData) {
      c.z += worldStep * 1.1;
      if (c.z > 60) {
        c.z -= 560;
        c.x = (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 145);
      }
    }
    this.syncCloudMatrices();

    // 3. Firing Primary Weapons
    const wantFire = this.flight.autoFire || this.keys.has('Space') || this.keys.has('KeyZ');
    if (wantFire && this.flight.fireCooldown <= 0) {
      this.firePlayerWeapon();
    }

    // 4. Captain Dhairya Wingman Update
    if (this.wingman.active) {
      this.wingman.timer -= dt;
      const desiredX = this.flight.x + (this.flight.x > 0 ? -15 : 15);
      const desiredY = this.flight.y - 1.5;
      this.wingman.x = THREE.MathUtils.damp(this.wingman.x, desiredX, 4.5, dt);
      this.wingman.y = THREE.MathUtils.damp(this.wingman.y, desiredY, 4.5, dt);
      this.wingman.z = THREE.MathUtils.damp(this.wingman.z, 3.5, 4.0, dt);

      this.wingmanGroup.position.set(this.wingman.x, this.wingman.y, this.wingman.z);
      this.wingmanGroup.rotation.set(this.flight.pitch * 0.85, this.flight.yaw, this.flight.roll * 0.85, 'YXZ');

      for (const f of this.wingmanFlames) {
        f.scale.set(1, 1, 1.1 + Math.random() * 0.3);
      }

      this.wingman.fireTimer -= dt;
      if (this.wingman.fireTimer <= 0) {
        this.wingman.fireTimer = 0.24;
        [-1.4, 1.4].forEach((xOff) => {
          const m = new THREE.Mesh(this.sharedGeos.bolt, this.sharedMats.dhairya);
          m.position.set(this.wingman.x + xOff, this.wingman.y, this.wingman.z - 2.5);
          this.scene.add(m);
          this.projectiles.push({
            mesh: m,
            vel: new THREE.Vector3(0, 0, -290),
            damage: 14,
            kind: 'DHAIRYA',
            pierce: 1,
            hitIds: new Set(),
            life: 1.6,
          });
        });
      }

      if (this.wingman.timer <= 0) {
        this.wingman.active = false;
        this.wingmanGroup.visible = false;
        this.emitComms(
          'dhairya',
          'Captain Dhairya',
          'AEGIS-02',
          'Breaking off for fuel cycle—stay aggressive, Ved!'
        );
      }
    }

    // 5. Sector Wave Progression & Boss Trigger
    if (!this.bossSpawned) {
      this.sectorElapsed += dt;
      if (this.sectorElapsed >= sector.durationSec) {
        this.bossSpawned = true;
        this.bossWarningTimer = 2.8;
        flightSoundEngineProxy.playBossWarning();
        flightSoundEngineProxy.playMusic('boss');
        this.emitComms('ishaan', 'Commander Ishaan', 'ECLIPSE-CMD', sector.ishaanTaunt);
      } else {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          this.spawnWave();
          this.waveTimer = Math.max(1.8, 3.0 - this.sectorIndex * 0.3);
        }
      }
    } else if (this.bossWarningTimer > 0) {
      this.bossWarningTimer -= dt;
      if (this.bossWarningTimer <= 0) {
        this.spawnBoss();
      }
    }

    // 6. Update Projectiles, Enemies, Boss, PowerUps, Particles
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    if (this.boss) this.updateBoss(dt);
    this.updateEnemyProjectiles(dt);
    this.updatePowerUps(dt);
    this.updateParticles(dt);

    // 7. Smooth Chase/Cockpit Camera
    this.updateCamera(dt);

    // 8. Emit HUD & Avionics Telemetry (~20Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateCamera(dt: number) {
    const targetFov = this.flight.afterburner ? 74 : this.flight.airbrake ? 56 : 62;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;

    if (this.flight.cameraMode === 'COCKPIT') {
      this.camera.position.set(
        this.flight.x + shakeX * 0.3,
        this.flight.y + 1.05 + shakeY * 0.3,
        -1.15
      );
      _vec3A.set(
        this.flight.x - Math.sin(this.flight.roll) * 28,
        this.flight.y + Math.sin(this.flight.pitch) * 65,
        -110
      );
      this.camera.lookAt(_vec3A);
      this.camera.rotation.z += this.flight.roll * 0.45;
    } else {
      const camTargetX = this.flight.x + Math.sin(this.flight.roll) * 2.5;
      const camTargetY = this.flight.y + 5.2 - Math.sin(this.flight.pitch) * 2.2;
      const camTargetZ = 17.5;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 7, dt) + shakeX;
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 7, dt) + shakeY;
      this.camera.position.z = camTargetZ;

      _vec3A.set(
        this.flight.x - Math.sin(this.flight.roll) * 6,
        this.flight.y + 1.2 + Math.sin(this.flight.pitch) * 14,
        -48
      );
      this.camera.lookAt(_vec3A);
      this.camera.rotation.z = this.flight.roll * 0.22;
    }
  }

  private firePlayerWeapon() {
    const mode = this.flight.weapon;
    const lvl = this.flight.weaponLevel;
    flightSoundEngineProxy.playShoot(mode);

    const aimVx = -Math.sin(this.flight.roll) * 16;
    const aimVy = Math.sin(this.flight.pitch) * 140;

    const spawnBolt = (xOff: number, vxOff: number, geo: THREE.BufferGeometry, mat: THREE.Material, dmg: number, pierce: number, speed = 310) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(this.flight.x + xOff, this.flight.y - 0.2, -3.5);
      mesh.rotation.x = this.flight.pitch * 0.4;
      this.scene.add(mesh);
      this.projectiles.push({
        mesh,
        vel: new THREE.Vector3(aimVx + vxOff, aimVy, -speed),
        damage: dmg,
        kind: mode,
        pierce,
        hitIds: new Set(),
        life: 1.4,
      });
    };

    if (mode === 'STANDARD') {
      this.flight.fireCooldown = Math.max(0.1, 0.14 - lvl * 0.015);
      spawnBolt(-1.1, 0, this.sharedGeos.bolt, this.sharedMats.standard, 16 + lvl * 3, 1);
      spawnBolt(1.1, 0, this.sharedGeos.bolt, this.sharedMats.standard, 16 + lvl * 3, 1);
      if (lvl >= 2) {
        spawnBolt(0, 0, this.sharedGeos.bolt, this.sharedMats.standard, 18, 1);
      }
      if (lvl >= 3) {
        spawnBolt(-2.2, -14, this.sharedGeos.bolt, this.sharedMats.standard, 14, 1);
        spawnBolt(2.2, 14, this.sharedGeos.bolt, this.sharedMats.standard, 14, 1);
      }
    } else if (mode === 'LASER') {
      this.flight.fireCooldown = 0.13;
      const pierce = 2 + lvl;
      if (lvl === 1) {
        spawnBolt(0, 0, this.sharedGeos.laser, this.sharedMats.laser, 28, pierce, 390);
      } else {
        spawnBolt(-1.2, 0, this.sharedGeos.laser, this.sharedMats.laser, 26, pierce, 400);
        spawnBolt(1.2, 0, this.sharedGeos.laser, this.sharedMats.laser, 26, pierce, 400);
        if (lvl >= 3) {
          spawnBolt(0, 0, this.sharedGeos.laser, this.sharedMats.laser, 32, pierce + 1, 420);
        }
      }
    } else if (mode === 'SPREAD') {
      this.flight.fireCooldown = 0.17;
      const count = lvl === 1 ? 3 : lvl === 2 ? 5 : 7;
      const half = Math.floor(count / 2);
      for (let i = -half; i <= half; i++) {
        spawnBolt(i * 0.5, i * 26, this.sharedGeos.spread, this.sharedMats.spread, 17 + lvl * 2, 1, 280);
      }
    }
  }

  private spawnWave() {
    this.waveIndex++;
    const s = this.sectorIndex;
    const roll = this.waveIndex % 4;

    if (roll === 1) {
      const cx = (Math.random() - 0.5) * 55;
      const cy = 24 + Math.random() * 24;
      const count = 3 + s;
      for (let i = 0; i < count; i++) {
        const off = i - Math.floor(count / 2);
        this.spawnEnemy('SCOUT', cx + off * 11, cy + Math.abs(off) * 3, -240 - Math.abs(off) * 16, i === 0 ? 'LASER' : undefined);
      }
    } else if (roll === 2) {
      const startX = Math.random() < 0.5 ? -28 : 28;
      for (let i = 0; i < 3 + s; i++) {
        this.spawnEnemy('SCOUT', startX, 30 + (i % 2) * 8, -230 - i * 22, i === 1 ? 'SHIELD' : undefined);
      }
    } else if (roll === 3) {
      const bx = (Math.random() - 0.5) * 44;
      const drop: PowerUpType = this.waveIndex % 2 === 0 ? 'SPREAD' : 'DHAIRYA';
      this.spawnEnemy('BOMBER', bx, 36, -245, drop);
      this.spawnEnemy('SCOUT', bx - 14, 34, -230);
      this.spawnEnemy('SCOUT', bx + 14, 34, -230);
    } else {
      this.spawnEnemy('TURRET', -26, 26, -235, 'REPAIR');
      this.spawnEnemy('TURRET', 26, 40, -255, 'BOMB');
    }
  }

  private spawnEnemy(
    kind: 'SCOUT' | 'BOMBER' | 'TURRET',
    x: number,
    y: number,
    z: number,
    dropPowerUp?: PowerUpType
  ) {
    const group = createEnemyJet(kind);
    group.position.set(x, y, z);
    this.scene.add(group);

    const hpScale = 1 + this.sectorIndex * 0.35;
    const baseHp = kind === 'BOMBER' ? 110 : kind === 'TURRET' ? 75 : 32;
    const vz = kind === 'BOMBER' ? 42 : kind === 'TURRET' ? 38 : 66;
    const scoreValue = kind === 'BOMBER' ? 350 : kind === 'TURRET' ? 260 : 120;

    let drop = dropPowerUp;
    if (!drop && Math.random() < 0.18) {
      const pool: PowerUpType[] = ['LASER', 'SHIELD', 'SPREAD', 'DHAIRYA', 'REPAIR'];
      drop = pool[Math.floor(Math.random() * pool.length)];
    }

    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      group,
      vel: new THREE.Vector3(0, 0, vz),
      hp: Math.round(baseHp * hpScale),
      maxHp: Math.round(baseHp * hpScale),
      scoreValue,
      fireTimer: 0.9 + Math.random() * 0.8,
      age: 0,
      phase: Math.random() * Math.PI * 2,
      dropPowerUp: drop,
    });
  }

  private spawnBoss() {
    const sector = this.getCurrentSector();
    const group = createBossModel(sector.id);
    group.position.set(0, 42, -260);
    this.scene.add(group);

    this.boss = {
      group,
      hp: sector.bossMaxHp,
      maxHp: sector.bossMaxHp,
      phase: 1,
      age: 0,
      vx: 22 + this.sectorIndex * 5,
      vy: 9,
      fireTimer: 1.4,
      specialTimer: 5.0,
      dyingTimer: 0,
      lasers: [],
    };
    this.emitHud();
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      // Homing missile tracking
      if (p.kind === 'MISSILE') {
        let targetPos: THREE.Vector3 | null = null;
        if (p.targetId === 999999 && this.boss) {
          targetPos = this.boss.group.position;
        } else if (p.targetId !== undefined) {
          const found = this.enemies.find((e) => e.id === p.targetId);
          if (found) targetPos = found.group.position;
        }
        if (targetPos) {
          _vec3A.copy(targetPos).sub(p.mesh.position).normalize().multiplyScalar(225);
          p.vel.lerp(_vec3A, Math.min(1, dt * 7.5));
        }
        if (Math.random() < 0.6) {
          this.spawnExplosion(p.mesh.position, 0xfbbf24, 1);
        }
      }

      p.mesh.position.addScaledVector(p.vel, dt);

      if (p.life <= 0 || p.mesh.position.z < -340) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      let removed = false;

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (p.hitIds.has(e.id)) continue;
        const hitRadius = e.kind === 'BOMBER' ? 5.2 : 3.5;
        if (p.mesh.position.distanceTo(e.group.position) < hitRadius) {
          e.hp -= p.damage;
          p.hitIds.add(e.id);
          p.pierce--;
          this.spawnExplosion(p.mesh.position, p.kind === 'LASER' ? 0x22d3ee : 0xfde047, 3);
          if (p.pierce <= 0) {
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }

      if (removed) continue;

      if (this.boss && this.boss.dyingTimer <= 0 && !p.hitIds.has(999999)) {
        const bx = this.boss.group.position;
        if (
          Math.abs(p.mesh.position.x - bx.x) < 12.5 &&
          Math.abs(p.mesh.position.y - bx.y) < 5.5 &&
          Math.abs(p.mesh.position.z - bx.z) < 9.5
        ) {
          this.boss.hp -= p.damage;
          p.hitIds.add(999999);
          this.addScore(20);
          this.spawnExplosion(p.mesh.position, p.kind === 'LASER' ? 0x22d3ee : 0xf97316, 4);
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.handleEnemyDestroyed(e);
        this.scene.remove(e.group);
        this.enemies.splice(i, 1);
        continue;
      }

      e.age += dt;
      if (e.kind === 'SCOUT') {
        e.vel.x = Math.sin(e.age * 2.4 + e.phase) * 18;
        e.group.rotation.z = -e.vel.x * 0.03;
      }
      if (e.kind === 'TURRET' && e.group.userData.spinRing) {
        (e.group.userData.spinRing as THREE.Mesh).rotation.z += dt * 2.2;
      }

      e.group.position.addScaledVector(e.vel, dt);

      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.group.position.z < -28 && e.group.position.z > -220) {
        e.fireTimer = e.kind === 'BOMBER' ? 1.7 : 2.1;
        this.fireEnemyOrb(e.group.position, 130);
      }

      // Collision with Ved
      if (
        this.flight.invulnTimer <= 0 &&
        e.group.position.distanceTo(this.playerGroup.position) < 4.8
      ) {
        e.hp = 0;
        this.handleEnemyDestroyed(e);
        this.scene.remove(e.group);
        this.enemies.splice(i, 1);
        this.damagePlayer();
        continue;
      }

      if (e.group.position.z > 28) {
        this.scene.remove(e.group);
        this.enemies.splice(i, 1);
      }
    }
  }

  private handleEnemyDestroyed(e: Enemy3D) {
    flightSoundEngineProxy.playExplosion(e.kind === 'BOMBER');
    this.spawnExplosion(e.group.position, e.kind === 'BOMBER' ? 0xf97316 : 0xf43f5e, e.kind === 'BOMBER' ? 16 : 10);
    this.enemiesDefeated++;
    this.combo++;
    this.comboTimer = 3.0;
    const pts = Math.round(e.scoreValue * (1 + Math.min(2.0, this.combo * 0.1)));
    this.addScore(pts);

    if (e.dropPowerUp) {
      const beacon = createPowerUpBeacon(e.dropPowerUp, this.renderer.capabilities.getMaxAnisotropy());
      beacon.position.copy(e.group.position);
      this.scene.add(beacon);
      this.powerUps.push({ group: beacon, type: e.dropPowerUp, age: 0 });
    }
  }

  private updateBoss(dt: number) {
    const boss = this.boss!;
    const sector = this.getCurrentSector();

    if (boss.group.userData.rotors) {
      for (const r of boss.group.userData.rotors as THREE.Object3D[]) {
        r.rotation.y += dt * 16;
      }
    }

    if (boss.dyingTimer > 0) {
      boss.dyingTimer -= dt;
      if (Math.random() < 0.5) {
        _vec3A.copy(boss.group.position).add(
          _vec3B.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 10)
        );
        this.spawnExplosion(_vec3A, Math.random() < 0.5 ? 0xf97316 : 0xfacc15, 8);
        flightSoundEngineProxy.playExplosion(false);
      }
      if (boss.dyingTimer <= 0) {
        this.handleBossDefeated();
      }
      return;
    }

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.dyingTimer = 1.7;
      boss.lasers.forEach((l) => this.scene.remove(l.mesh));
      boss.lasers = [];
      this.enemyProjectiles.forEach((p) => this.scene.remove(p.mesh));
      this.enemyProjectiles = [];
      this.screenShake = 2.2;
      flightSoundEngineProxy.playExplosion(true);
      this.emitComms(
        'ishaan',
        'Commander Ishaan',
        'ECLIPSE-CMD',
        sector.id === 3
          ? 'No! Eclipse Flagship reactors destabilizing... You beat me in open sky, Ved!'
          : 'Tch! Hull compromised—pulling back to the next defense corridor!'
      );
      this.emitHud();
      return;
    }

    boss.age += dt;
    // Approach to combat range (-115 Z)
    if (boss.group.position.z < -115) {
      boss.group.position.z += 52 * dt;
      return;
    }

    const hpRatio = boss.hp / boss.maxHp;
    const newPhase = hpRatio < 0.35 && sector.id === 3 ? 3 : hpRatio < 0.55 ? 2 : 1;
    if (newPhase > boss.phase) {
      boss.phase = newPhase;
      this.screenShake = 1.0;
      flightSoundEngineProxy.playBossWarning();
      const beacon = createPowerUpBeacon(
        boss.phase === 2 ? 'SHIELD' : 'LASER',
        this.renderer.capabilities.getMaxAnisotropy()
      );
      beacon.position.set(boss.group.position.x, boss.group.position.y, boss.group.position.z + 10);
      this.scene.add(beacon);
      this.powerUps.push({
        group: beacon,
        type: boss.phase === 2 ? 'SHIELD' : 'LASER',
        age: 0,
      });
      this.emitComms(
        'dhairya',
        'Captain Dhairya',
        'AEGIS-02',
        `Boss entering Phase ${boss.phase}! Supply pod dropped ahead—grab it, Ved!`
      );
    }

    // Smooth 3D figure-8 evasion patrol
    const mult = boss.phase === 1 ? 1 : boss.phase === 2 ? 1.35 : 1.6;
    boss.group.position.x += boss.vx * mult * dt;
    boss.group.position.y += boss.vy * mult * dt;
    boss.group.rotation.z = THREE.MathUtils.damp(boss.group.rotation.z, -boss.vx * 0.012, 4, dt);

    if (boss.group.position.x > 34) boss.vx = -Math.abs(boss.vx);
    if (boss.group.position.x < -34) boss.vx = Math.abs(boss.vx);
    if (boss.group.position.y > 54) boss.vy = -Math.abs(boss.vy);
    if (boss.group.position.y < 22) boss.vy = Math.abs(boss.vy);

    // Boss Orb Barrages
    boss.fireTimer -= dt;
    if (boss.fireTimer <= 0) {
      boss.fireTimer = boss.phase === 1 ? 1.05 : boss.phase === 2 ? 0.72 : 0.55;
      _vec3A.copy(boss.group.position);
      _vec3A.x -= 6;
      this.fireEnemyOrb(_vec3A, 145);
      _vec3A.x += 12;
      this.fireEnemyOrb(_vec3A, 145);
    }

    // Telegraphed 3D Hyper-Laser Beams
    boss.specialTimer -= dt;
    if (boss.specialTimer <= 0 && boss.lasers.length === 0) {
      boss.specialTimer = boss.phase >= 2 ? 4.8 : 6.0;
      const offsets = boss.phase >= 2 ? [-6, 6] : [0];
      for (const xOff of offsets) {
        const beamGeo = new THREE.CylinderGeometry(0.45, 0.45, 160, 8).rotateX(Math.PI / 2);
        const mesh = new THREE.Mesh(beamGeo, this.sharedMats.bossLaserWarn);
        this.scene.add(mesh);
        boss.lasers.push({
          mesh,
          xOffset: xOff,
          yOffset: -0.5,
          chargeTime: 1.05,
          activeTime: 1.0,
        });
      }
      if (sector.id >= 2 && this.enemies.length < 3) {
        this.spawnEnemy('SCOUT', -28, 36, -190);
        this.spawnEnemy('SCOUT', 28, 36, -190);
      }
    }

    for (let i = boss.lasers.length - 1; i >= 0; i--) {
      const l = boss.lasers[i];
      l.mesh.position.set(
        boss.group.position.x + l.xOffset,
        boss.group.position.y + l.yOffset,
        boss.group.position.z + 82
      );

      if (l.chargeTime > 0) {
        l.chargeTime -= dt;
        l.mesh.scale.set(0.5, 0.5, 1);
      } else {
        l.mesh.material = this.sharedMats.bossLaserBeam;
        l.mesh.scale.set(2.8, 2.8, 1);
        l.activeTime -= dt;
        if (
          this.flight.invulnTimer <= 0 &&
          Math.abs(this.flight.x - (boss.group.position.x + l.xOffset)) < 3.6 &&
          Math.abs(this.flight.y - (boss.group.position.y + l.yOffset)) < 3.6
        ) {
          this.damagePlayer();
        }
        if (l.activeTime <= 0) {
          this.scene.remove(l.mesh);
          l.mesh.geometry.dispose();
          boss.lasers.splice(i, 1);
        }
      }
    }
  }

  private handleBossDefeated() {
    const sector = this.getCurrentSector();
    this.addScore(2000 * sector.id);
    if (this.boss) {
      this.boss.lasers.forEach((l) => this.scene.remove(l.mesh));
      this.scene.remove(this.boss.group);
      this.boss = null;
    }
    this.flight.hp = Math.min(this.flight.maxHp, this.flight.hp + 1);
    this.running = false;
    flightSoundEngineProxy.playMusic('victory');
    this.emitHud();

    if (this.sectorIndex >= SECTORS.length - 1) {
      this.callbacks.onVictory(this.score, this.enemiesDefeated);
    } else {
      this.callbacks.onSectorClear(sector.id, this.score);
    }
  }

  private fireEnemyOrb(origin: THREE.Vector3, speed: number) {
    const mesh = new THREE.Mesh(this.sharedGeos.enemyOrb, this.sharedMats.enemyOrb);
    mesh.position.copy(origin);
    this.scene.add(mesh);

    _vec3B.copy(this.playerGroup.position).sub(origin).normalize().multiplyScalar(speed);
    this.enemyProjectiles.push({
      mesh,
      vel: _vec3B.clone(),
      life: 3.2,
    });
  }

  private updateEnemyProjectiles(dt: number) {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      if (p.life <= 0 || p.mesh.position.z > 25) {
        this.scene.remove(p.mesh);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (
        this.wingman.active &&
        p.mesh.position.distanceTo(this.wingmanGroup.position) < 4.5
      ) {
        this.spawnExplosion(p.mesh.position, 0xfacc15, 3);
        this.scene.remove(p.mesh);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (
        this.flight.invulnTimer <= 0 &&
        p.mesh.position.distanceTo(this.playerGroup.position) < 3.1
      ) {
        this.scene.remove(p.mesh);
        this.enemyProjectiles.splice(i, 1);
        this.damagePlayer();
      }
    }
  }

  private damagePlayer() {
    if (this.flight.invulnTimer > 0) return;

    if (this.flight.shield > 0) {
      this.flight.shield--;
      this.flight.invulnTimer = 1.25;
      this.screenShake = 0.7;
      flightSoundEngineProxy.playShieldDeflect();
      this.spawnExplosion(this.playerGroup.position, 0x22d3ee, 14);
      this.emitHud();
      return;
    }

    this.flight.hp--;
    this.flight.invulnTimer = 1.7;
    this.combo = 0;
    this.screenShake = 1.4;
    flightSoundEngineProxy.playPlayerHit();
    this.spawnExplosion(this.playerGroup.position, 0xef4444, 16);

    if (this.flight.weaponLevel > 1) this.flight.weaponLevel--;

    if (this.flight.hp <= 0) {
      this.flight.hp = 0;
      this.running = false;
      flightSoundEngineProxy.playMusic('gameover');
      this.emitHud();
      this.callbacks.onGameOver(this.score, this.sectorIndex + 1, this.enemiesDefeated);
    } else {
      this.emitComms('ved', 'Ved', 'VALKYRIE-01', 'Taking hull damage! Rerouting avionics!');
      this.emitHud();
    }
  }

  private updatePowerUps(dt: number) {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.age += dt;
      p.group.position.z += 52 * dt;
      const core = p.group.userData.core as THREE.Object3D | undefined;
      const ring = p.group.userData.ring as THREE.Object3D | undefined;
      if (core) core.rotation.y += dt * 3;
      if (ring) {
        ring.rotation.x += dt * 2;
        ring.rotation.y += dt * 2.5;
      }

      if (p.group.position.distanceTo(this.playerGroup.position) < 6.8) {
        this.applyPowerUp(p.type);
        this.spawnExplosion(p.group.position, 0xfacc15, 10);
        this.scene.remove(p.group);
        this.powerUps.splice(i, 1);
        continue;
      }

      if (p.group.position.z > 24) {
        this.scene.remove(p.group);
        this.powerUps.splice(i, 1);
      }
    }
  }

  private applyPowerUp(type: PowerUpType) {
    flightSoundEngineProxy.playPowerUp();
    this.addScore(180);

    if (type === 'LASER') {
      if (this.flight.weapon === 'LASER') this.flight.weaponLevel = Math.min(3, this.flight.weaponLevel + 1);
      else this.flight.weapon = 'LASER';
    } else if (type === 'SPREAD') {
      if (this.flight.weapon === 'SPREAD') this.flight.weaponLevel = Math.min(3, this.flight.weaponLevel + 1);
      else this.flight.weapon = 'SPREAD';
    } else if (type === 'SHIELD') {
      this.flight.shield = Math.min(this.flight.maxShield, this.flight.shield + 2);
    } else if (type === 'DHAIRYA') {
      this.activateWingman(14);
    } else if (type === 'BOMB') {
      this.flight.bombs = Math.min(5, this.flight.bombs + 1);
    } else if (type === 'REPAIR') {
      this.flight.hp = Math.min(this.flight.maxHp, this.flight.hp + 1);
    }
    this.emitHud();
  }

  private spawnExplosion(pos: THREE.Vector3, colorHex: number, count: number) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sharedGeos.particle, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      const maxLife = 0.25 + Math.random() * 0.35;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 38,
          (Math.random() - 0.5) * 38,
          (Math.random() - 0.5) * 38
        ),
        life: maxLife,
        maxLife,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private findLockedTarget(): { id: number; pos: THREE.Vector3; label: string; isBoss: boolean } | null {
    if (this.boss && this.boss.dyingTimer <= 0 && this.boss.group.position.z < -8) {
      return {
        id: 999999,
        pos: this.boss.group.position,
        label: this.getCurrentSector().bossName,
        isBoss: true,
      };
    }

    let best: Enemy3D | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.group.position.z > -6) continue;
      const d = e.group.position.distanceTo(this.playerGroup.position);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (!best) return null;
    return {
      id: best.id,
      pos: best.group.position,
      label: best.kind,
      isBoss: false,
    };
  }

  private addScore(pts: number) {
    this.score += pts;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // ignore storage errors
      }
    }
  }

  private emitComms(
    speaker: 'ved' | 'dhairya' | 'ishaan',
    speakerName: string,
    callsign: string,
    text: string
  ) {
    flightSoundEngineProxy.playCommsBleep();
    this.callbacks.onComms({
      id: `${Date.now()}-${Math.random()}`,
      speaker,
      speakerName,
      callsign,
      text,
      timestamp: Date.now(),
    });
  }

  private emitHud() {
    const sector = this.getCurrentSector();
    const lock = this.findLockedTarget();
    let targetHud = {
      active: false,
      locked: false,
      screenX: 0.5,
      screenY: 0.5,
      distanceMeters: 0,
      label: '',
      isBoss: false,
    };

    if (lock) {
      _vec3C.copy(lock.pos).project(this.camera);
      if (_vec3C.z < 1) {
        const sx = (_vec3C.x + 1) * 0.5;
        const sy = (1 - _vec3C.y) * 0.5;
        const inCone = Math.abs(sx - 0.5) < 0.28 && Math.abs(sy - 0.5) < 0.28;
        if (inCone && this.lockChirpTimer <= 0) {
          this.lockChirpTimer = 1.6;
        }
        targetHud = {
          active: true,
          locked: inCone,
          screenX: THREE.MathUtils.clamp(sx, 0.06, 0.94),
          screenY: THREE.MathUtils.clamp(sy, 0.08, 0.88),
          distanceMeters: Math.round(lock.pos.distanceTo(this.playerGroup.position) * 14),
          label: lock.label,
          isBoss: lock.isBoss,
        };
      }
    }

    const headingRaw = Math.round(((this.flight.yaw * 180) / Math.PI + 360) % 360);

    this.callbacks.onHudUpdate({
      score: this.score,
      highScore: this.highScore,
      sector: sector.id,
      maxSectors: SECTORS.length,
      sectorName: sector.name,
      hp: this.flight.hp,
      maxHp: this.flight.maxHp,
      shield: this.flight.shield,
      maxShield: this.flight.maxShield,
      weapon: this.flight.weapon,
      weaponLevel: this.flight.weaponLevel,
      bombs: this.flight.bombs,
      missiles: this.flight.missiles,
      maxMissiles: this.flight.maxMissiles,
      wingmanActive: this.wingman.active,
      wingmanTimer: Math.max(0, this.wingman.timer),
      wingmanCooldown: Math.max(0, this.wingman.cooldown),
      sectorProgress: this.bossSpawned ? 1 : Math.min(1, this.sectorElapsed / sector.durationSec),
      bossActive: Boolean(this.boss),
      bossName: sector.bossName,
      bossSubtitle: sector.bossSubtitle,
      bossHp: this.boss ? this.boss.hp : 0,
      bossMaxHp: sector.bossMaxHp,
      bossPhase: this.boss ? this.boss.phase : 1,
      combo: this.combo,
      enemiesDefeated: this.enemiesDefeated,
      bossWarning: this.bossWarningTimer > 0,
      airspeedKnots: this.flight.speed,
      altitudeFt: Math.round(this.flight.y * 85),
      headingDeg: headingRaw,
      pitchDeg: Math.round((this.flight.pitch * 180) / Math.PI),
      rollDeg: Math.round((this.flight.roll * 180) / Math.PI),
      throttlePct: this.flight.afterburner ? 120 : this.flight.airbrake ? 45 : 85,
      afterburner: this.flight.afterburner,
      cameraMode: this.flight.cameraMode,
      target: targetHud,
    });
  }

  public dispose() {
    this.destroyed = true;
    this.running = false;
    if (this.frameId) {
      if (this.isTimeoutId) clearTimeout(this.frameId);
      else cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    }

    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.clearActiveEntities();
    this.envRT?.dispose();
    Object.values(this.sharedGeos).forEach((g) => g.dispose());
    Object.values(this.sharedMats).forEach((m) => m.dispose());
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
