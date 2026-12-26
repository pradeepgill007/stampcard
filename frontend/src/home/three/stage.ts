import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { calm } from '../motion';

export type Point = [number, number, number];
/** What the stage uses from a pointer event. */
export type Pointer = Pick<PointerEvent, 'clientX' | 'clientY'>;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How a movement speeds up and slows down: from 0 to 1 over its time. */
export const ease = {
  linear: (t: number) => t,
  out: (t: number) => 1 - (1 - t) ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  /** Shoots over the goal and comes back. */
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

interface Options {
  /** Opening angle of the camera. */
  fov: number;
  /** Where the sun stands, how strong it is, and how strong sky and room light the scene. */
  sunAt: Point;
  sun: number;
  sky?: number;
  room?: number;
  /** Color that the ground throws back. */
  ground?: string;
  /** Shadows fall this far from the middle. */
  shadows: number;
  /** Lets a finger or mouse turn the scene around `home`, this far to the side and up or down. It also sways by itself. */
  turn?: { home: [number, number]; side: number; up: number; sway: number };
  onDown?: (e: Pointer) => void;
  onMove?: (e: Pointer) => void;
  onUp?: () => void;
  /** A press without a drag. */
  onTap?: (e: Pointer) => void;
}

interface Movement {
  start: number;
  seconds: number;
  run: (progress: number) => void;
  curve: (t: number) => number;
  done: () => void;
}

/** How sharp the picture is, from full to half. A slow device steps down until it keeps up. */
const LEVELS = [1, 0.8, 0.64, 0.5];

/** A see-through canvas with soft light. It only draws while it is on the screen. Up and down still scrolls the page.
 *  Throws where the browser has no WebGL. */
export class Stage {
  /** Everything in here turns with the finger. */
  readonly root = new THREE.Group();
  width = 1;
  height = 1;
  /** Places camera and things. Called at the start and after every change of the size. */
  onResize = () => {};

  private readonly canvas = document.createElement('canvas');
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly events = new AbortController();
  private readonly observers: { disconnect: () => void }[] = [];
  private readonly ticks: ((time: number, seconds: number) => void)[] = [];
  private movements: Movement[] = [];
  private time = 0;
  private yaw = 0;
  private pitch = 0;
  private held: { x: number; y: number; lastX: number; lastY: number; far: number } | null = null;

  private started = false;
  private seen = false;
  /** Far from the screen: the canvas is one dot small, to free memory. */
  private parked = false;
  private frame = 0;
  private pause = 0;
  private last = 0;
  private readonly speed = { level: 0, settled: false, warm: false, sum: 0, count: 0, before: 0, rest: 0 };

  constructor(
    private readonly host: HTMLElement,
    private readonly options: Options,
  ) {
    const { fov, sunAt, sun, sky = 1.15, room = 0.55, ground = '#d9d2c8', shadows, turn } = options;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    host.append(this.canvas);

    const light = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = light.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = room;
    light.dispose();
    const lamp = new THREE.DirectionalLight('#fff6e8', sun);
    lamp.position.set(...sunAt);
    lamp.castShadow = true;
    lamp.shadow.mapSize.setScalar(1024);
    lamp.shadow.radius = 5;
    lamp.shadow.bias = -0.0004;
    lamp.shadow.normalBias = 0.02;
    const { camera: view } = lamp.shadow;
    Object.assign(view, { left: -shadows, right: shadows, top: shadows, bottom: -shadows, near: 0.5, far: 60 });
    this.scene.add(new THREE.HemisphereLight('#ffffff', ground, sky), lamp, lamp.target, this.root);
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
    if (turn) [this.yaw, this.pitch] = turn.home;

    this.listen();
    this.observe();
  }

  get wide() {
    return innerWidth >= 900;
  }

  /** Shows the scene as soon as its shaders are ready, so that the page keeps scrolling smoothly. */
  start() {
    const show = () => {
      if (this.events.signal.aborted) return;
      this.started = true;
      this.resize();
      this.host.dataset.ready = '';
      this.go();
    };
    this.resize();
    this.renderer.compileAsync(this.scene, this.camera).then(show, show);
  }

  dispose() {
    this.events.abort();
    for (const observer of this.observers) observer.disconnect();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.pause);
    this.scene.traverse((thing) => {
      if (!(thing instanceof THREE.Mesh)) return;
      const { geometry, material } = thing as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    delete this.host.dataset.ready;
  }

  /** Runs `tick` before every picture, with the time and the seconds since the last one. */
  onFrame(tick: (time: number, seconds: number) => void) {
    this.ticks.push(tick);
  }

  /** Runs `run` from 0 to 1 over `ms`. Resolves when it is over. */
  move(ms: number, run: (progress: number) => void, curve = ease.out, delay = 0) {
    return new Promise<void>((done) => {
      if (calm()) {
        run(1);
        this.draw();
        done();
        return;
      }
      this.movements.push({ start: this.time + delay / 1000, seconds: ms / 1000, run, curve, done });
    });
  }

  /** A floor that only shows the shadows. */
  floor(y: number, color: string, opacity: number) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ color, opacity }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = y;
    floor.receiveShadow = true;
    this.root.add(floor);
    return floor;
  }

  /** Moves the camera back until a box of `width` x `height` around `target` fits, seen from `from`. */
  fit(width: number, height: number, from: Point = [0, 0, 1], target: Point = [0, 0, 0]) {
    const { camera } = this;
    camera.zoom = 1;
    camera.clearViewOffset();
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(height / 2 / slope, width / 2 / slope / camera.aspect);
    const middle = new THREE.Vector3(...target);
    camera.position.copy(new THREE.Vector3(...from).setLength(distance).add(middle));
    camera.lookAt(middle);
  }

  /** Like `fit`, for phones: the picture keeps its place between the headline and the lower edge on short and tall
   *  screens. It was made for 390 x `made.height`, with `made.top` taken by the headline and `made.bottom` left free. */
  fitBelow(
    headline: Element,
    made: { height: number; top: number; bottom: number },
    ...[width, height, from, target]: Parameters<Stage['fit']>
  ) {
    const top = headline.getBoundingClientRect().bottom - this.host.getBoundingClientRect().top;
    const bottom = 34;
    const free = (this.height - top - bottom) / (made.height - made.top - made.bottom);
    const scale = Math.max(0.35, Math.min(free, this.width / 390));
    this.fit(width, height, from, target);
    this.camera.zoom =
      (Math.min(made.height / height, 390 / width) * scale) / Math.min(this.height / height, this.width / width);
    const down = (bottom - top - scale * (made.bottom - made.top)) / 2;
    this.camera.setViewOffset(this.width, this.height, 0, down, this.width, this.height);
  }

  /** The first thing under the pointer that carries a number in `userData.hit`. */
  pick(e: Pointer): number | null {
    this.aim(e);
    for (const hit of this.raycaster.intersectObjects(this.root.children)) {
      let thing: THREE.Object3D | null = hit.object;
      while (thing && thing.userData.hit === undefined) thing = thing.parent;
      if (thing) return thing.userData.hit as number;
    }
    return null;
  }

  /** The point under the pointer on the plane z = 0. */
  spot(e: Pointer) {
    this.aim(e);
    const { origin, direction } = this.raycaster.ray;
    const way = -origin.z / direction.z;
    return { x: origin.x + direction.x * way, y: origin.y + direction.y * way };
  }

  /** Adjusts the picture to the size of the host. */
  resize() {
    if (this.parked) return;
    this.width = this.host.clientWidth || 1;
    this.height = this.host.clientHeight || 1;
    this.sharpen();
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.onResize();
    // Setting the size clears the canvas.
    if (this.started) this.step(0);
  }

  on(type: 'touchstart' | 'touchmove', listener: (e: TouchEvent) => void, passive: boolean) {
    this.canvas.addEventListener(type, listener, { passive, signal: this.events.signal });
  }

  set cursor(cursor: string) {
    this.canvas.style.cursor = cursor;
  }

  private aim(e: Pointer) {
    const box = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1;
    const y = -((e.clientY - box.top) / box.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
  }

  private listen() {
    const { signal } = this.events;
    const { turn, onDown, onMove, onUp, onTap } = this.options;
    if (turn) this.cursor = 'grab';
    this.canvas.addEventListener(
      'pointerdown',
      (e) => {
        this.held = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, far: 0 };
        if (turn) this.cursor = 'grabbing';
        onDown?.(e);
      },
      { signal },
    );
    addEventListener(
      'pointermove',
      (e) => {
        const { held } = this;
        if (!held) return;
        held.far = Math.max(held.far, Math.hypot(e.clientX - held.x, e.clientY - held.y));
        if (turn) {
          const [side, up] = turn.home;
          this.yaw = clamp(this.yaw + (e.clientX - held.lastX) * 0.008, side - turn.side, side + turn.side);
          this.pitch = clamp(this.pitch + (e.clientY - held.lastY) * 0.004, up - turn.up, up + turn.up);
        }
        held.lastX = e.clientX;
        held.lastY = e.clientY;
        onMove?.(e);
      },
      { signal },
    );
    const release = (e: PointerEvent) => {
      if (!this.held) return;
      const isTap = this.held.far < 9 && e.type === 'pointerup';
      this.held = null;
      if (turn) this.cursor = 'grab';
      onUp?.();
      if (isTap) onTap?.(e);
    };
    addEventListener('pointerup', release, { signal });
    addEventListener('pointercancel', release, { signal });
    document.addEventListener('visibilitychange', () => this.wake(), { signal });
  }

  private observe() {
    const watch = (rootMargin: string, tell: (isNear: boolean) => void) => {
      const eye = new IntersectionObserver(
        (entries) => tell(entries[entries.length - 1].isIntersecting),
        { rootMargin },
      );
      eye.observe(this.host);
      this.observers.push(eye);
    };
    watch('80px', (isNear) => {
      this.seen = isNear;
      this.wake();
    });
    watch('100% 0px', (isNear) => {
      if (this.parked === !isNear) return;
      this.parked = !isNear;
      if (this.parked) this.renderer.setSize(1, 1, false);
      else this.resize();
    });
    const size = new ResizeObserver(() => this.resize());
    size.observe(this.host);
    this.observers.push(size);
    // The headline can change its height with its font.
    void document.fonts.ready.then(() => {
      if (!this.events.signal.aborted) this.resize();
    });
  }

  private wake() {
    this.last = performance.now();
    this.go();
  }

  private go() {
    const { rest } = this.speed;
    if (this.frame || this.pause || !this.started || !this.seen || document.hidden) return;
    if (this.events.signal.aborted) return;
    const ask = () => {
      this.pause = 0;
      this.frame = requestAnimationFrame((now) => this.loop(now));
    };
    if (rest) this.pause = window.setTimeout(ask, rest);
    else ask();
  }

  private loop(now: number) {
    this.frame = 0;
    // A frame can carry an earlier time than the moment the scene woke up.
    const passed = Math.max(0, now - this.last);
    this.last = now;
    this.measure(passed - this.speed.rest);
    this.step(clamp(passed / 1000, 0.001, 0.05));
    this.go();
  }

  private step(seconds: number) {
    this.time += seconds;
    const { turn } = this.options;
    if (turn) {
      if (!this.held) {
        const back = 1 - Math.exp(-seconds * 2.4);
        this.yaw = lerp(this.yaw, turn.home[0], back);
        this.pitch = lerp(this.pitch, turn.home[1], back);
      }
      this.root.rotation.y = this.yaw + (calm() ? 0 : Math.sin(this.time * 0.7) * turn.sway);
      this.root.rotation.x = this.pitch;
    }
    const due = this.movements.filter((m) => this.time >= m.start);
    for (const movement of due) {
      const progress = clamp((this.time - movement.start) / movement.seconds);
      movement.run(movement.curve(progress));
      if (progress < 1) continue;
      this.movements = this.movements.filter((m) => m !== movement);
      movement.done();
    }
    for (const tick of this.ticks) tick(this.time, seconds);
    this.draw();
  }

  private draw() {
    this.renderer.render(this.scene, this.camera);
  }

  private sharpen() {
    // Very large screens get fewer dots too.
    const most = Math.max(1, Math.sqrt(4.5e6 / (this.width * this.height)));
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, most) * LEVELS[this.speed.level]);
  }

  /** Watches how long the pictures take, and makes them less sharp when the device can't keep up. */
  private measure(ms: number) {
    const { speed } = this;
    speed.sum += clamp(ms, 0, 1000);
    speed.count += 1;
    if (speed.count < 3 || (speed.count < 40 && speed.sum < 1400)) return;
    const average = speed.sum / speed.count;
    speed.sum = speed.count = 0;
    if (!speed.warm) {
      speed.warm = true; // The first pictures always take longer.
      return;
    }
    // A very slow device also gets time for taps and scrolling between two pictures.
    speed.rest = average > 70 ? average : 0;
    if (speed.settled) return;
    if (speed.before && average > speed.before * 0.9) {
      // Fewer dots did not help, so take them back.
      speed.level -= 1;
      speed.settled = true;
      this.sharpen();
      return;
    }
    speed.before = average > 24 && speed.level < LEVELS.length - 1 ? average : 0;
    if (!speed.before) return;
    speed.level += 1;
    this.sharpen();
  }
}
