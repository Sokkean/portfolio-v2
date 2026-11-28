/**
 * Particle network engine: dots joined by thin lines (docs/features/portal/animations.md,
 * "Hero background"). Pure TypeScript on one canvas; used by PortalParticleNetwork and
 * the "Connect" click effect.
 */
export interface ParticleOptions {
  density: 'low' | 'medium' | 'high';
  linkDistance: number;
  speed: number;
  interactive: boolean;
  clickAddsDots: boolean;
  depthLayers: boolean;
  /** CSS color for dots and lines, e.g. "#4f7cff". */
  color: string;
  /** Idle frame cap; the slow drift looks the same at 30 fps and costs far less GPU. Interaction runs at 60. */
  maxFps?: number;
  /** Max canvas pixel ratio: the dots are a faint background, so 1 looks the same and draws far fewer pixels. */
  maxPixelRatio?: number;
  /** Dot opacity (0–1); lines use `lineAlpha` at their closest. */
  dotAlpha: number;
  lineAlpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  layer: 0 | 1; // 0 = far (dim, slow), 1 = near
  born: number;
  ttl: number; // ms, 0 = forever
}

const DENSITY = { low: 40, medium: 80, high: 120 };
const MAX_EXTRA = 20;

export class ParticleNetwork {
  private readonly ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private width = 0;
  private height = 0;
  private dpr = 1;
  private raf = 0;
  private running = false;
  /** Until this time the network runs at full 60 fps (mouse movement, click bursts); otherwise at the idle cap. */
  private boostUntil = 0;
  private pointer: { x: number; y: number } | null = null;
  private rgb = '79, 124, 255';
  private startedAt = performance.now();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private options: ParticleOptions,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.setColor(options.color);
    this.resize();
  }

  setColor(color: string) {
    this.options.color = color;
    const hex = color.trim().replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hex)) {
      this.rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');
    }
  }

  setAlpha(dotAlpha: number, lineAlpha: number) {
    this.options.dotAlpha = dotAlpha;
    this.options.lineAlpha = lineAlpha;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    // 1.5× is sharp enough for thin dots/lines and draws ~45% fewer pixels than 2× on high-DPI screens.
    this.dpr = Math.min(window.devicePixelRatio || 1, this.options.maxPixelRatio ?? 1);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.seed();
  }

  /** Dot count scales with screen area: ~80 desktop, ~40 tablet, ~25 mobile at "medium". */
  private seed() {
    const base = DENSITY[this.options.density];
    const area = (this.width * this.height) / (1440 * 900);
    const count = Math.max(18, Math.round(base * Math.min(1.2, area)));
    this.particles = Array.from({ length: count }, () => this.create());
  }

  private create(x?: number, y?: number, ttl = 0): Particle {
    const layer: 0 | 1 = this.options.depthLayers && Math.random() < 0.45 ? 0 : 1;
    const big = Math.random() < 0.15;
    const speed = this.options.speed * (layer === 0 ? 0.5 : 1);
    const angle = Math.random() * Math.PI * 2;
    const velocity = (0.3 + Math.random() * 0.7) * speed;
    return {
      x: x ?? Math.random() * this.width,
      y: y ?? Math.random() * this.height,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      r: big ? 3.5 + Math.random() * 0.5 : 1.5 + Math.random() * 1.5,
      layer,
      born: performance.now(),
      ttl,
    };
  }

  setPointer(x: number | null, y?: number) {
    if (x !== null) this.boostUntil = performance.now() + 600;
    this.pointer = x === null || !this.options.interactive ? null : { x, y: y ?? 0 };
  }

  /** "Connect" click effect: nearby dots pulse toward the point; two temporary dots are added. */
  burst(x: number, y: number) {
    this.boostUntil = performance.now() + 2000;
    for (const p of this.particles) {
      const dx = x - p.x;
      const dy = y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < this.options.linkDistance * 1.4 && d > 0) {
        p.vx += (dx / d) * 0.6;
        p.vy += (dy / d) * 0.6;
      }
    }
    if (!this.options.clickAddsDots) return;
    const extra = this.particles.filter((p) => p.ttl > 0).length;
    if (extra >= MAX_EXTRA) return;
    this.particles.push(this.create(x + 8, y - 6, 10_000), this.create(x - 6, y + 8, 10_000));
  }

  start() {
    if (this.running) return;
    this.running = true;
    const idleFrameMs = 1000 / (this.options.maxFps ?? 30) - 2;
    let last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const elapsed = now - last;
      if (elapsed < (now < this.boostUntil ? 0 : idleFrameMs)) return; // frame cap (none while boosted)
      last = now;
      this.step(Math.min(elapsed, 50) / (1000 / 60)); // movement in "60 fps frames", capped after tab switches
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** One still frame (reduced motion). */
  drawStatic() {
    this.draw();
  }

  destroy() {
    this.stop();
    this.particles = [];
  }

  /** Advances the simulation by `f` frames at 60 fps (time-based, independent of the real frame rate). */
  private step(f: number) {
    const now = performance.now();
    const maxSpeed = Math.max(0.4, this.options.speed * 3);
    this.particles = this.particles.filter((p) => !p.ttl || now - p.born < p.ttl);
    for (const p of this.particles) {
      if (this.pointer && p.layer === 1) {
        const dx = this.pointer.x - p.x;
        const dy = this.pointer.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 160 && d > 1) {
          p.vx += (dx / d) * 0.02 * f;
          p.vy += (dy / d) * 0.02 * f;
        }
      }
      // Ease back toward cruising speed after pulls.
      const v = Math.hypot(p.vx, p.vy);
      if (v > maxSpeed) {
        const damp = Math.pow(0.96, f);
        p.vx *= damp;
        p.vy *= damp;
      }
      p.x += p.vx * f;
      p.y += p.vy * f;
      if (p.x < 0 || p.x > this.width) p.vx *= -1;
      if (p.y < 0 || p.y > this.height) p.vy *= -1;
      p.x = Math.min(Math.max(p.x, 0), this.width);
      p.y = Math.min(Math.max(p.y, 0), this.height);
    }
  }

  private draw() {
    const { ctx, width, height } = this;
    const { linkDistance, dotAlpha, lineAlpha } = this.options;
    const now = performance.now();
    const fadeIn = Math.min(1, (now - this.startedAt) / 800);
    ctx.clearRect(0, 0, width, height);

    // Spatial grid with numeric keys: only compare dots in neighbouring cells, no string garbage per frame.
    const cell = linkDistance;
    const key = (gx: number, gy: number) => (gx + 2) * 8192 + (gy + 2);
    const grid = new Map<number, Particle[]>();
    for (const p of this.particles) {
      const k = key(Math.floor(p.x / cell), Math.floor(p.y / cell));
      (grid.get(k) ?? grid.set(k, []).get(k)!).push(p);
    }

    // Lines are grouped into a few opacity levels and drawn with one stroke per level
    // (a handful of draw calls per frame instead of one per line).
    const lines = Array.from({ length: ALPHA_LEVELS }, () => new Path2D());
    const addLine = (strength: number, x1: number, y1: number, x2: number, y2: number) => {
      const level = Math.min(ALPHA_LEVELS - 1, Math.floor(strength * ALPHA_LEVELS));
      lines[level]!.moveTo(x1, y1);
      lines[level]!.lineTo(x2, y2);
    };
    for (const p of this.particles) {
      const cx = Math.floor(p.x / cell);
      const cy = Math.floor(p.y / cell);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          for (const q of grid.get(key(gx, gy)) ?? []) {
            if (q === p || q.x < p.x || (q.x === p.x && q.y <= p.y)) continue;
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > cell * cell) continue;
            const layerFactor = p.layer === 0 || q.layer === 0 ? 0.5 : 1;
            addLine((1 - Math.sqrt(d2) / cell) * layerFactor, p.x, p.y, q.x, q.y);
          }
        }
      }
      if (this.pointer && p.layer === 1) {
        const d = Math.hypot(p.x - this.pointer.x, p.y - this.pointer.y);
        if (d < 160) addLine(1 - d / 160, p.x, p.y, this.pointer.x, this.pointer.y);
      }
    }
    ctx.lineWidth = 1;
    lines.forEach((path, level) => {
      ctx.strokeStyle = `rgba(${this.rgb}, ${((level + 0.5) / ALPHA_LEVELS) * lineAlpha * fadeIn})`;
      ctx.stroke(path);
    });

    // Dots: one fill per layer (temporary dots fading out are drawn separately).
    const far = new Path2D();
    const near = new Path2D();
    for (const p of this.particles) {
      if (p.ttl) {
        const life = Math.max(0, 1 - (now - p.born) / p.ttl);
        ctx.fillStyle = `rgba(${this.rgb}, ${dotAlpha * fadeIn * life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const path = p.layer === 0 ? far : near;
      const r = p.layer === 0 ? p.r * 0.7 : p.r;
      path.moveTo(p.x + r, p.y);
      path.arc(p.x, p.y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = `rgba(${this.rgb}, ${dotAlpha * 0.55 * fadeIn})`;
    ctx.fill(far);
    ctx.fillStyle = `rgba(${this.rgb}, ${dotAlpha * fadeIn})`;
    ctx.fill(near);
  }
}

/** Number of opacity levels lines are grouped into (visually indistinguishable from per-line opacity). */
const ALPHA_LEVELS = 8;
