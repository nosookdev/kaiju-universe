import { previewPathPrefix } from "@/lib/preview-path-prefix";
import { hurtSelf, sizeOf, type FormId, type World } from "./sim";

export type RemotePlayer = {
  id: string;
  name: string;
  x: number;
  facing: 1 | -1;
  form: FormId;
  hp: number;
  maxHp: number;
  moving: boolean;
  size: number;
  inCave: boolean;
  anim: number;
};

export type RemoteShot = { x: number; vx: number; radius: number; life: number };

type ChatLine = { name: string; text: string };

const FORMS = new Set<FormId>(["human", "kaiju", "burn", "wong", "ooze", "noto"]);

function socketUrl() {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const prefix = previewPathPrefix(window.location.hostname, window.location.pathname) ?? "";
  return `${proto}//${window.location.host}${prefix}/pvp`;
}

export class PvpNet {
  readonly remotes = new Map<string, RemotePlayer>();
  readonly shots: RemoteShot[] = [];
  readonly chat: ChatLine[] = [];
  status = "연결 중";
  count = 1;
  private ws: WebSocket | null = null;
  private timer = 0;
  private closed = false;

  constructor(
    private readonly room: string,
    private readonly name: string,
  ) {
    this.connect();
  }

  private connect() {
    if (this.closed) return;
    let ws: WebSocket;
    try {
      ws = new WebSocket(socketUrl());
    } catch {
      this.status = "웹소켓 실패";
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      this.status = "접속";
      ws.send(JSON.stringify({ t: "join", room: this.room, name: this.name }));
    };
    ws.onmessage = (event) => this.onMessage(String(event.data));
    ws.onclose = () => {
      if (this.closed) return;
      this.status = "다시 연결";
      this.ws = null;
      window.setTimeout(() => this.connect(), 1500);
    };
    ws.onerror = () => {
      this.status = "연결 오류";
    };
  }

  private onMessage(raw: string) {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }
    if (msg.t === "hello") {
      this.count = Number(msg.count) || 1;
      this.status = "접속";
      return;
    }
    if (msg.t === "snap" && Array.isArray(msg.players)) {
      for (const row of msg.players) this.upsert(row);
      this.count = this.remotes.size + 1;
      return;
    }
    if (msg.t === "join") {
      this.upsert(msg.player);
      this.count = this.remotes.size + 1;
      return;
    }
    if (msg.t === "state") {
      this.upsert(msg);
      return;
    }
    if (msg.t === "bye" && typeof msg.id === "string") {
      this.remotes.delete(msg.id);
      this.count = this.remotes.size + 1;
      return;
    }
    if (msg.t === "chat" && typeof msg.text === "string") {
      this.chat.push({ name: String(msg.name ?? ""), text: msg.text });
      if (this.chat.length > 8) this.chat.shift();
      return;
    }
    if (msg.t === "shot") {
      this.shots.push({
        x: Number(msg.x) || 0,
        vx: Number(msg.vx) || 0,
        radius: Number(msg.radius) || 5,
        life: Number(msg.life) || 3,
      });
      return;
    }
    if (msg.t === "hurt") {
      this.pending.push({ damage: Number(msg.damage) || 0, by: String(msg.by ?? "누군가") });
    }
  }

  private upsert(row: unknown) {
    if (!row || typeof row !== "object") return;
    const data = row as Record<string, unknown>;
    const id = String(data.id ?? "");
    if (!id) return;
    const form = FORMS.has(data.form as FormId) ? (data.form as FormId) : "human";
    const prev = this.remotes.get(id);
    this.remotes.set(id, {
      id,
      name: String(data.name ?? "손님").slice(0, 12),
      x: Number(data.x) || 0,
      facing: data.facing === -1 ? -1 : 1,
      form,
      hp: Number(data.hp) || 0,
      maxHp: Number(data.maxHp) || 1,
      moving: Boolean(data.moving),
      size: Number(data.size) || 1.5,
      inCave: Boolean(data.inCave),
      anim: (prev?.anim ?? 0) + (data.moving ? 0.05 : 0),
    });
  }

  send(data: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(data));
  }

  say(text: string) {
    const clean = text.trim().slice(0, 80);
    if (!clean) return;
    this.send({ t: "chat", text: clean });
  }

  flush(world: World, now: number, dt: number) {
    if (now - this.timer > 100) {
      this.timer = now;
      const p = world.player;
      this.send({
        t: "state",
        x: p.x,
        facing: p.facing,
        form: p.form,
        hp: p.hp,
        maxHp: p.maxHp,
        moving: p.moving,
        size: sizeOf(p),
        inCave: p.inCave,
      });
    }
    for (const event of world.pvp?.splice(0) ?? []) this.send(event);
    for (const shot of this.shots) {
      shot.life -= dt;
      shot.x += shot.vx * dt;
    }
    if (this.shots.some((shot) => shot.life <= 0)) {
      this.shots.splice(0, this.shots.length, ...this.shots.filter((shot) => shot.life > 0));
    }
    for (const remote of this.remotes.values()) {
      if (remote.moving) remote.anim += dt;
    }
  }

  takeHits(world: World) {
    // Hits arrive on the socket and are applied immediately in onMessage via a queue.
    while (this.pending.length) {
      const hit = this.pending.shift()!;
      hurtSelf(world, hit.damage, hit.by);
    }
  }

  private pending: { damage: number; by: string }[] = [];

  close() {
    this.closed = true;
    this.ws?.close();
  }
}
