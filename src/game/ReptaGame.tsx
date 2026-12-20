import { useEffect, useRef, useState } from "react";
import { BEAM, BLAST, BURN_AT, BUTT, BURP, CAPACITY, CAVE_AT, CAVE_LEN, FIRE, FOSSIL_AT, GUN, NOTO_ROAR, PEOPLE, REGION_LEN, REGION_NAMES, ROAR, ROBOT, SCRATCH, SCREAM, SKULL_AT, SLASH, SLIME } from "./balance";
import {
  createWorld,
  regionOf,
  restart,
  sizeOf,
  speedOf,
  step,
  stepsToFossil,
  travel,
  type Input,
  type World,
} from "./sim";
import { PvpNet } from "./net";
import {
  beamFrames,
  burnIdle,
  burnWalk,
  caveSprite,
  cloudSprite,
  fossilSprite,
  humanIdle,
  humanWalk,
  kaijuIdle,
  kaijuWalk,
  loadImage,
  notoIdle,
  notoWalk,
  oozeIdle,
  robotSprite,
  treeSprite,
  wongIdle,
  wongWalk,
} from "./sprites";

type Probe = {
  getX: () => number;
  getSpeed: () => number;
  getYaw: () => number;
  setKeys: (codes: string[]) => void;
};

declare global {
  interface Window {
    __controlsTest?: Probe;
  }
}

const emptyInput = (): Input => ({
  left: false,
  right: false,
  gun: false,
  scratch: false,
  roar: false,
  run: false,
  beam: false,
  eternal: false,
  blast: false,
  fire: false,
  burp: false,
  scream: false,
  slime: false,
  slash: false,
  awaken: false,
  giga: false,
  spin: false,
  butt: false,
  notoRoar: false,
  interact: false,
  morph: false,
});

export function ReptaGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<World>(createWorld());
  const keysRef = useRef<Set<string>>(new Set());
  const holdRef = useRef({ left: false, right: false });
  const edgeRef = useRef(emptyInput());
  const hudRef = useRef<HTMLDivElement | null>(null);
  const noteRef = useRef<HTMLParagraphElement | null>(null);
  const [phase, setPhase] = useState<"title" | "play" | "dead">("title");
  const [online, setOnline] = useState(1);
  const [link, setLink] = useState("대기");
  const [chatLog, setChatLog] = useState<string[]>([]);
  const nameRef = useRef("손님");
  const roomRef = useRef("kaiju");
  const netRef = useRef<PvpNet | null>(null);
  const chatBox = useRef<HTMLInputElement>(null);
  const [morph, setMorph] = useState<"human" | "kaiju" | "burn" | "wong" | "ooze" | "noto">("human");
  const [region, setRegion] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const world = worldRef.current;
    let raf = 0;
    let last = performance.now();
    let ppm = 56;
    let hudTick = 0;
    let deadSent = false;
    let morphSent: "human" | "kaiju" | "burn" | "wong" | "ooze" | "noto" = "human";
    let regionSent = 0;
    const paintHud = () => {
      const el = hudRef.current;
      const note = noteRef.current;
      if (!el || !note) return;
      const p = world.player;
      const names = { human: "인간", kaiju: "1995", burn: "버닝", wong: "웡크롤러", ooze: "녹괴", noto: "기가노토해저드" } as const;
      const form = names[p.form];
      const rid = regionOf(p.x);
      const where = p.inCave
        ? `동굴 ${stepsToFossil(p.caveX)}걸음`
        : `${REGION_NAMES[rid]} ${Math.round(p.x - rid * REGION_LEN)}m`;
      el.textContent = `${form}  체력 ${Math.ceil(p.hp)}/${p.maxHp}  속도 ${speedOf(p)}  키 ${sizeOf(p)}m  ${where}`;
      note.textContent = world.note;
    };

    const frameOf = (moving: boolean, anim: number, idle: string[], walk: string[]) => {
      if (!moving || walk.length < 2) return loadImage(idle[0] ?? walk[0]);
      return loadImage(walk[Math.floor(anim / 0.16) % walk.length] ?? walk[0]);
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawActor = (
      img: HTMLImageElement,
      sx: number,
      ground: number,
      height: number,
      facing: number,
      angle = 0,
    ) => {
      if (!img.complete || img.naturalWidth === 0) return;
      const aspect = img.naturalWidth / img.naturalHeight;
      const dw = height * aspect;
      ctx.save();
      ctx.translate(sx, ground);
      ctx.rotate(angle);
      ctx.scale(facing, 1);
      ctx.drawImage(img, -dw * 0.5, -height, dw, height);
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const keys = keysRef.current;
      const hold = holdRef.current;
      const edge = edgeRef.current;
      const input: Input = {
        left: hold.left || keys.has("KeyA") || keys.has("ArrowLeft"),
        right: hold.right || keys.has("KeyD") || keys.has("ArrowRight"),
        gun: edge.gun,
        scratch: edge.scratch,
        roar: edge.roar,
        run: edge.run,
        beam: edge.beam,
        eternal: edge.eternal,
        blast: edge.blast,
        fire: edge.fire,
        burp: edge.burp,
        scream: edge.scream,
        slime: edge.slime,
        slash: edge.slash,
        awaken: edge.awaken,
        giga: edge.giga,
        spin: edge.spin,
        butt: edge.butt,
        notoRoar: edge.notoRoar,
        interact: edge.interact,
        morph: edge.morph,
      };
      edge.gun = false;
      edge.scratch = false;
      edge.roar = false;
      edge.run = false;
      edge.beam = false;
      edge.eternal = false;
      edge.blast = false;
      edge.fire = false;
      edge.burp = false;
      edge.scream = false;
      edge.slime = false;
      edge.slash = false;
      edge.awaken = false;
      edge.giga = false;
      edge.spin = false;
      edge.butt = false;
      edge.notoRoar = false;
      edge.interact = false;
      edge.morph = false;
      step(world, dt, input);
      netRef.current?.takeHits(world);
      netRef.current?.flush(world, now, dt);
      if (world.dead && !deadSent) {
        deadSent = true;
        setPhase("dead");
      }
      if (!world.dead) deadSent = false;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const p = world.player;
      if (p.form !== morphSent) {
        morphSent = p.form;
        setMorph(p.form);
      }
      const place = p.inCave ? 0 : regionOf(p.x);
      if (place !== regionSent) {
        regionSent = place;
        setRegion(place);
      }
      const targetPpm =
        p.form === "human" ? 56 : p.form === "kaiju" ? 22 : p.form === "wong" ? 16 : p.form === "ooze" ? 6 : p.form === "noto" ? 3.2 : 7;
      ppm += (targetPpm - ppm) * Math.min(1, dt * 3);
      const focus = p.inCave ? p.caveX : p.x;
      const shake = p.shake > 0 ? Math.sin(now * 0.08) * 6 * p.shake : 0;
      const ground = h * 0.78;
      const toX = (meters: number) => (meters - focus) * ppm + w * 0.38 + shake;

      ctx.clearRect(0, 0, w, h);
      const biome = p.inCave ? 0 : place;
      const skies: [string, string, string][] = [
        ["#1a2836", "#6e5844", "#8d7350"],
        ["#9eb4c8", "#d5e2ec", "#eef3f6"],
        ["#e7b15a", "#d9843a", "#f0d7a2"],
        ["#140806", "#5a1c10", "#c2410c"],
      ];
      const grounds = ["#3f6a3a", "#f4f7fb", "#e2c07a", "#2a1410"];
      const dirts = ["#4a3a28", "#b7c4d0", "#c4924a", "#120c0a"];
      const sky = ctx.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, skies[biome][0]);
      sky.addColorStop(0.72, skies[biome][1]);
      sky.addColorStop(1, skies[biome][2]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, ground);
      ctx.fillStyle = grounds[biome];
      ctx.fillRect(0, ground - 10, w, 18);
      ctx.fillStyle = dirts[biome];
      ctx.fillRect(0, ground + 6, w, h - ground);

      const treeImg = loadImage(treeSprite);
      const paintTree = (tx: number, th: number, flip: number, snow: boolean) => {
        if (!treeImg.complete || treeImg.naturalWidth === 0) return;
        const aspect = treeImg.naturalWidth / treeImg.naturalHeight;
        const tw = th * aspect;
        ctx.save();
        ctx.translate(tx, ground);
        ctx.scale(flip, 1);
        ctx.drawImage(treeImg, -tw * 0.5, -th, tw, th);
        if (snow) {
          ctx.fillStyle = "rgba(255,255,255,0.88)";
          ctx.beginPath();
          ctx.ellipse(0, -th * 0.78, tw * 0.22, th * 0.06, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };
      const span = (step: number) => {
        const left = Math.max(biome * REGION_LEN, focus - w / ppm - 24);
        const right = Math.min((biome + 1) * REGION_LEN, focus + w / ppm + 24);
        const start = Math.ceil(left / step) * step;
        return { start, right };
      };

      if (p.inCave) {
        ctx.fillStyle = "#100e0c";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#3a3228";
        ctx.fillRect(0, ground, w, h - ground);
        const fossil = loadImage(fossilSprite);
        const fossilX = toX(FOSSIL_AT);
        if (fossil.complete && fossil.naturalWidth > 0) {
          const fh = 2.2 * ppm;
          const fw = fh * (fossil.naturalWidth / fossil.naturalHeight);
          ctx.drawImage(fossil, fossilX - fw * 0.5, ground - fh * 0.82, fw, fh);
        }
        const exitX = toX(CAVE_LEN - 0.6);
        ctx.fillStyle = "#8d7350";
        ctx.fillRect(exitX, ground - 80, 22, 80);
      } else {
        if (biome === 0 || biome === 1) {
          const { start, right } = span(18);
          for (let x = start; x < right; x += 18) {
            const n = Math.abs(Math.sin(x * 12.9898) * 43758.5453);
            const frac = n - Math.floor(n);
            paintTree(toX(x), (8 + frac * 8) * ppm, frac > 0.5 ? 1 : -1, biome === 1);
          }
        } else if (biome === 2) {
          const { start, right } = span(26);
          for (let x = start; x < right; x += 26) {
            const sx = toX(x);
            const ch = (3.2 + (x % 5) * 0.35) * ppm;
            ctx.fillStyle = "#2f6b3a";
            ctx.fillRect(sx - 4, ground - ch, 8, ch);
            ctx.fillRect(sx - 16, ground - ch * 0.62, 14, 6);
            ctx.fillRect(sx + 2, ground - ch * 0.48, 14, 6);
          }
        } else {
          ctx.strokeStyle = "#ff6a1a";
          ctx.globalAlpha = 0.55 + Math.sin(now * 0.004) * 0.2;
          ctx.lineWidth = 3;
          const { start, right } = span(22);
          for (let x = start; x < right; x += 22) {
            const sx = toX(x);
            ctx.beginPath();
            ctx.moveTo(sx - 18, ground + 2);
            ctx.lineTo(sx, ground - 8);
            ctx.lineTo(sx + 20, ground + 4);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        if (biome === 1) {
          ctx.fillStyle = "#ffffff";
          for (let i = 0; i < 36; i++) {
            ctx.globalAlpha = 0.65;
            ctx.fillRect(((i * 97 + now * 0.03) % (w + 16)) - 8, (i * 53 + now * 0.06) % ground, 2, 2);
          }
          ctx.globalAlpha = 1;
        }
        if (biome === 0) {
          const cave = loadImage(caveSprite);
          const cx = toX(CAVE_AT);
          if (cave.complete && cave.naturalWidth > 0 && cx > -240 && cx < w + 240) {
            const ch = 8 * ppm;
            const cw = ch * (cave.naturalWidth / cave.naturalHeight);
            ctx.drawImage(cave, cx - cw * 0.5, ground - ch + ch * 0.22, cw, ch);
          }
        }
        const personImg = loadImage(humanIdle[0] ?? humanWalk[0]);
        for (const person of world.people) {
          if (!person.alive || person.region !== biome) continue;
          const sx = toX(person.x);
          if (sx < -40 || sx > w + 40) continue;
          drawActor(personImg, sx, ground, 1.5 * ppm, person.vx >= 0 ? 1 : -1);
        }
        const robotImg = loadImage(robotSprite);
        for (const robot of world.robots) {
          if (!robot.alive) continue;
          const sx = toX(robot.x);
          const rh = ROBOT.size * ppm;
          if (sx < -rh || sx > w + rh) continue;
          if (robot.flash > 0) {
            ctx.strokeStyle = "#ffb020";
            ctx.globalAlpha = Math.min(1, robot.flash * 4);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(sx, ground - rh * 0.72);
            ctx.lineTo(sx + robot.facing * ROBOT.range * ppm, ground - rh * 0.2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          drawActor(robotImg, sx, ground, rh, robot.facing);
          const bw = Math.min(72, rh * 0.2);
          ctx.fillStyle = "#1a1613";
          ctx.fillRect(sx - bw / 2, ground - rh - 8, bw, 4);
          ctx.fillStyle = "#e07a3d";
          ctx.fillRect(sx - bw / 2, ground - rh - 8, bw * Math.max(0, robot.hp / ROBOT.hp), 4);
        }
        if (biome === 3) {
          const fossil = loadImage(burnIdle[0]);
          const fx = toX(BURN_AT);
          if (fx > -200 && fx < w + 200) drawActor(fossil, fx, ground, 8 * ppm, 1);
        }
        if (biome === 1) {
          const sx = toX(SKULL_AT);
          if (sx > -120 && sx < w + 120) {
            const sh = 6 * ppm;
            ctx.save();
            ctx.translate(sx, ground - sh * 0.35);
            ctx.fillStyle = "#d7c4a8";
            ctx.beginPath();
            ctx.ellipse(0, 0, sh * 0.42, sh * 0.34, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#efe6d4";
            ctx.beginPath();
            ctx.ellipse(0, -sh * 0.55, sh * 0.16, sh * 0.28, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#1a1613";
            ctx.beginPath();
            ctx.arc(-sh * 0.14, -sh * 0.02, sh * 0.08, 0, Math.PI * 2);
            ctx.arc(sh * 0.14, -sh * 0.02, sh * 0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      const actorH = sizeOf(p) * ppm;
      const sets =
        p.form === "human"
          ? [humanIdle, humanWalk]
          : p.form === "kaiju"
            ? [kaijuIdle, kaijuWalk]
            : p.form === "wong"
              ? [wongIdle, wongWalk]
              : p.form === "ooze"
                ? [oozeIdle, oozeIdle]
                : p.form === "noto"
                  ? [notoIdle, notoWalk]
                  : [burnIdle, burnWalk];
      const img = frameOf(p.moving, p.anim, sets[0], sets[1]);
      const ax = toX(focus);
      if (p.cloudLeft > 0 && !p.inCave) {
        const cloud = loadImage(cloudSprite);
        if (cloud.complete && cloud.naturalWidth > 0) {
          const cw = BLAST.size * ppm;
          const ch = cw * (cloud.naturalHeight / cloud.naturalWidth);
          const cx = toX(p.cloudX);
          ctx.save();
          ctx.globalAlpha = 0.92;
          ctx.drawImage(cloud, cx - cw * 0.5, ground - ch * 0.78, cw, ch);
          ctx.restore();
        }
      }
      if (p.swingLeft > 0) {
        ctx.strokeStyle = p.form === "wong" ? "#7dce4a" : p.form === "ooze" ? "#1f7a32" : "#f2e2cf";
        ctx.globalAlpha = Math.min(1, p.swingLeft / 0.28);
        ctx.lineWidth = Math.max(4, actorH * 0.06);
        ctx.beginPath();
        ctx.moveTo(ax, ground - actorH * 0.55);
        ctx.lineTo(ax + p.facing * p.swingRange * ppm, ground - actorH * 0.35);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (p.screamLeft > 0 || p.notoRoarLeft > 0) {
        const left = p.screamLeft > 0 ? p.screamLeft : p.notoRoarLeft;
        const total = p.screamLeft > 0 ? SCREAM.duration : NOTO_ROAR.duration;
        ctx.strokeStyle = p.screamLeft > 0 ? "#8fd15a" : "#e2582a";
        ctx.globalAlpha = Math.min(0.7, left / total);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ax, ground - actorH * 0.55, Math.min(w, (p.screamLeft > 0 ? 18 : 80) * ppm) * (1 - left / total), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      for (const shot of world.shots) {
        if (shot.life <= 0) continue;
        const sx = toX(shot.x);
        const rr = shot.radius * ppm;
        if (sx < -rr || sx > w + rr) continue;
        ctx.fillStyle = "#5cbf3a";
        ctx.beginPath();
        ctx.arc(sx, ground - rr, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.fireLeft > 0) {
        ctx.strokeStyle = "#ff4d1a";
        ctx.globalAlpha = Math.min(1, p.fireLeft / 0.35);
        ctx.lineWidth = Math.max(4, actorH * 0.08);
        ctx.beginPath();
        ctx.moveTo(ax + p.facing * actorH * 0.15, ground - actorH * 0.62);
        ctx.lineTo(ax + p.facing * FIRE.range * ppm, ground - actorH * 0.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (p.beamLeft > 0) {
        const b = loadImage(beamFrames[Math.floor(now / 80) % beamFrames.length] ?? beamFrames[0]);
        const len = BEAM.range * ppm;
        const bh = Math.max(18, actorH * 0.18);
        if (b.complete && b.naturalWidth > 0) {
          ctx.save();
          ctx.translate(ax, ground - actorH * 0.62);
          ctx.scale(p.facing, 1);
          ctx.globalAlpha = 0.9;
          ctx.drawImage(b, sizeOf(p) * ppm * 0.2, -bh * 0.5, len, bh);
          ctx.restore();
        }
      }
      if (p.scratchLeft > 0) {
        ctx.strokeStyle = "#efe6d6";
        ctx.globalAlpha = p.scratchLeft / 0.28;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const reach = SCRATCH.range * ppm;
        ctx.moveTo(ax, ground - actorH * 0.45);
        ctx.lineTo(ax + p.facing * reach, ground - actorH * 0.55);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (p.roarLeft > 0 && !p.inCave) {
        ctx.strokeStyle = "#e07a3d";
        ctx.globalAlpha = Math.min(0.55, p.roarLeft / ROAR.duration);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax, ground - actorH * 0.5, Math.min(w, ROAR.range * ppm) * (1 - p.roarLeft / ROAR.duration), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.save();
      if (p.flash > 0) ctx.globalAlpha = 0.72;
      drawActor(img, ax, ground + 2, actorH, p.facing, p.spinLeft > 0 ? now * 0.02 : 0);
      const net = netRef.current;
      if (net && !p.inCave) {
        ctx.textAlign = "center";
        ctx.font = "14px sans-serif";
        for (const remote of net.remotes.values()) {
          if (remote.inCave || remote.hp <= 0) continue;
          const rx = toX(remote.x);
          const rh = Math.max(12, remote.size * ppm);
          if (rx < -rh || rx > w + rh) continue;
          const rsets =
            remote.form === "human"
              ? [humanIdle, humanWalk]
              : remote.form === "kaiju"
                ? [kaijuIdle, kaijuWalk]
                : remote.form === "wong"
                  ? [wongIdle, wongWalk]
                  : remote.form === "ooze"
                    ? [oozeIdle, oozeIdle]
                    : remote.form === "noto"
                      ? [notoIdle, notoWalk]
                      : [burnIdle, burnWalk];
          drawActor(frameOf(remote.moving, remote.anim, rsets[0], rsets[1]), rx, ground + 2, rh, remote.facing);
          ctx.fillStyle = "#f4efe4";
          ctx.fillText(remote.name, rx, ground - rh - 16);
          ctx.fillStyle = "#3a2a22";
          ctx.fillRect(rx - 18, ground - rh - 12, 36, 4);
          ctx.fillStyle = "#d4543c";
          ctx.fillRect(rx - 18, ground - rh - 12, 36 * Math.max(0, Math.min(1, remote.hp / remote.maxHp)), 4);
        }
        for (const shot of net.shots) {
          const sx = toX(shot.x);
          const rr = shot.radius * ppm;
          if (sx < -rr || sx > w + rr) continue;
          ctx.fillStyle = "#5cbf3a";
          ctx.beginPath();
          ctx.arc(sx, ground - rr, rr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (++hudTick % 15 === 0) {
        paintHud();
        const live = netRef.current;
        if (live) {
          setOnline(live.count);
          setLink(live.status);
          setChatLog(live.chat.map((line) => `${line.name}: ${line.text}`));
        }
      }
      raf = requestAnimationFrame(loop);
    };

    paintHud();
    raf = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.repeat) return;
      keysRef.current.add(e.code);
      const edge = edgeRef.current;
      const form = world.player.form;
      if (e.code === "Space" || e.code === "Digit1") {
        e.preventDefault();
        if (form === "human") edge.gun = true;
        else if (form === "kaiju") edge.scratch = true;
        else if (form === "burn") edge.eternal = true;
        else if (form === "wong") edge.burp = true;
        else if (form === "ooze") edge.slash = true;
        else edge.spin = true;
      } else if (e.code === "Digit2") {
        if (form === "kaiju") edge.roar = true;
        else if (form === "burn") edge.blast = true;
        else if (form === "wong") edge.scream = true;
        else if (form === "ooze") edge.awaken = true;
        else if (form === "noto") edge.butt = true;
      } else if (e.code === "Digit3") {
        if (form === "kaiju") edge.run = true;
        else if (form === "burn") edge.fire = true;
        else if (form === "wong") edge.slime = true;
        else if (form === "ooze") edge.giga = true;
        else if (form === "noto") edge.notoRoar = true;
      } else if (e.code === "Digit4" && form === "kaiju") edge.beam = true;
      else if (e.code === "KeyE") edge.interact = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => keysRef.current.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    window.__controlsTest = {
      getX: () => (world.player.inCave ? world.player.caveX : world.player.x),
      getSpeed: () => world.lastSpeed,
      getYaw: () => (world.player.facing > 0 ? 0 : Math.PI),
      setKeys: (codes: string[]) => {
        world.started = true;
        keysRef.current = new Set(codes);
      },
    };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      delete window.__controlsTest;
      netRef.current?.close();
    };
  }, []);

  const poke = (key: keyof Input) => {
    edgeRef.current[key] = true;
  };

  const begin = () => {
    netRef.current?.close();
    netRef.current = new PvpNet(roomRef.current || "kaiju", nameRef.current || "손님");
    worldRef.current.started = true;
    setPhase("play");
  };

  const again = () => {
    restart(worldRef.current);
    setMorph("human");
    setRegion(0);
    setPhase("play");
  };

  const shown = morph;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-bg text-fg">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-1 p-3">
        <div className="flex items-end justify-between gap-3">
          <h1 className="font-display text-2xl leading-none text-fg">카이주유니버스</h1>
          <nav className="pointer-events-auto flex flex-wrap justify-end gap-1">
            {REGION_NAMES.map((name, index) => (
              <button
                key={name}
                type="button"
                onClick={() => travel(worldRef.current, index)}
                className={
                  index === region
                    ? "h-9 rounded-lg bg-accent px-3 text-sm text-bg"
                    : "h-9 rounded-lg bg-surface px-3 text-sm text-fg"
                }
              >
                {name}
              </button>
            ))}
          </nav>
          <p className="text-sm text-muted">
            사람 {PEOPLE}/{CAPACITY}
          </p>
        </div>
        <div ref={hudRef} className="text-sm text-fg" />
        <p ref={noteRef} className="max-w-xl text-sm text-accent" />
      </header>

      {phase === "title" ? (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-bg/80 p-6 sm:items-center">
          <div className="w-full max-w-md rounded-lg bg-surface p-6">
            <p className="font-display text-3xl text-fg">카이주유니버스</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              인간으로 시작한다. 위 버튼으로 숲, 눈, 사막, 용암.
              사람 30명을 쓰러뜨리면 웡크롤러. 5분을 버티면 녹괴. 눈 지역 한가운데 두개골은 기가노토.
              같은 방 이름을 쓰면 웹소켓으로 같이 움직이고, 공격이 닿으면 대미지가 들어가고, 메시지를 주고받는다.
            </p>
            <label className="mt-4 block text-sm text-muted">
              이름
              <input
                defaultValue="손님"
                maxLength={12}
                onChange={(e) => {
                  nameRef.current = e.target.value;
                }}
                className="mt-1 h-10 w-full rounded-lg bg-bg px-3 text-fg"
              />
            </label>
            <label className="mt-3 block text-sm text-muted">
              방
              <input
                defaultValue="kaiju"
                maxLength={24}
                onChange={(e) => {
                  roomRef.current = e.target.value;
                }}
                className="mt-1 h-10 w-full rounded-lg bg-bg px-3 text-fg"
              />
            </label>
            <button
              type="button"
              onClick={begin}
              className="mt-5 h-12 w-full rounded-lg bg-accent text-bg"
            >
              시작
            </button>
          </div>
        </div>
      ) : null}

      {phase === "dead" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-bg/80 p-6">
          <button type="button" onClick={again} className="h-12 rounded-lg bg-accent px-6 text-bg">
            다시
          </button>
        </div>
      ) : null}

      {phase === "play" ? (
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 p-3 pb-4">
          <div className="flex flex-wrap gap-2">
            {shown === "human" ? (
              <Act label={`총 ${GUN.damage}`} onPress={() => poke("gun")} />
            ) : shown === "kaiju" ? (
              <>
                <Act label="할퀴기" onPress={() => poke("scratch")} />
                <Act label="포효" onPress={() => poke("roar")} />
                <Act label="달리기" onPress={() => poke("run")} />
                <Act label="광선" onPress={() => poke("beam")} />
              </>
            ) : shown === "burn" ? (
              <>
                <Act label="이터널" onPress={() => poke("eternal")} />
                <Act label="폭파" onPress={() => poke("blast")} />
                <Act label="파이어" onPress={() => poke("fire")} />
              </>
            ) : shown === "wong" ? (
              <>
                <Act label="트름" onPress={() => poke("burp")} />
                <Act label="괴성" onPress={() => poke("scream")} />
                <Act label="슬라임" onPress={() => poke("slime")} />
              </>
            ) : shown === "ooze" ? (
              <>
                <Act label="슬래시" onPress={() => poke("slash")} />
                <Act label="각성" onPress={() => poke("awaken")} />
                <Act label="기가속" onPress={() => poke("giga")} />
              </>
            ) : (
              <>
                <Act label="회전" onPress={() => poke("spin")} />
                <Act label="박치기" onPress={() => poke("butt")} />
                <Act label="포효" onPress={() => poke("notoRoar")} />
              </>
            )}
            <Act label="조사" onPress={() => poke("interact")} />
            <Act label="변신" onPress={() => poke("morph")} />
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const box = chatBox.current;
              if (!box) return;
              netRef.current?.say(box.value);
              box.value = "";
            }}
          >
            <input
              ref={chatBox}
              maxLength={80}
              placeholder="메시지"
              className="h-10 min-w-0 flex-1 rounded-lg bg-surface px-3 text-sm text-fg"
            />
            <button type="submit" className="h-10 rounded-lg bg-surface px-3 text-sm text-fg">
              보내기
            </button>
          </form>
          <p className="text-xs text-muted">
            {link} · 같은 방 {online}명
            {chatLog.length ? ` · ${chatLog[chatLog.length - 1]}` : ""}
          </p>
          <div className="flex gap-2">
            <Hold
              label="왼쪽"
              onDown={() => {
                holdRef.current.left = true;
              }}
              onUp={() => {
                holdRef.current.left = false;
              }}
            />
            <Hold
              label="오른쪽"
              onDown={() => {
                holdRef.current.right = true;
              }}
              onUp={() => {
                holdRef.current.right = false;
              }}
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}

function Act({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} className="h-12 min-w-16 rounded-lg bg-surface px-3 text-sm text-fg">
      {label}
    </button>
  );
}

function Hold({ label, onDown, onUp }: { label: string; onDown: () => void; onUp: () => void }) {
  return (
    <button
      type="button"
      className="h-14 flex-1 rounded-lg bg-surface text-fg"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onDown();
      }}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onUp}
    >
      {label}
    </button>
  );
}
