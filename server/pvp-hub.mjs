// @ts-nocheck
import { WebSocketServer } from "ws";

const rooms = new Map();

function roomOf(code) {
  let room = rooms.get(code);
  if (!room) {
    room = { players: new Map(), shots: [] };
    rooms.set(code, room);
  }
  return room;
}

function send(ws, data) {
  if (ws.readyState === 1) ws.send(JSON.stringify(data));
}

function others(room, id) {
  const list = [];
  for (const player of room.players.values()) {
    if (player.id !== id) list.push(player);
  }
  return list;
}

function snapshot(player) {
  return {
    id: player.id,
    name: player.name,
    x: player.x,
    facing: player.facing,
    form: player.form,
    hp: player.hp,
    maxHp: player.maxHp,
    moving: player.moving,
    size: player.size,
    inCave: player.inCave,
  };
}

function hurt(player, damage, by) {
  send(player.ws, { t: "hurt", damage, by });
}

let seq = 1;
let ticking = false;

function tickShots() {
  const dt = 0.05;
  for (const room of rooms.values()) {
    for (const shot of room.shots) {
      shot.life -= dt;
      shot.x += shot.vx * dt;
      if (shot.life <= 0) continue;
      for (const player of room.players.values()) {
        if (player.id === shot.owner || shot.hit.has(player.id) || player.inCave) continue;
        const reach = shot.radius + Math.max(1, player.size) * 0.25;
        if (Math.abs(player.x - shot.x) <= reach) {
          shot.hit.add(player.id);
          hurt(player, shot.damage, shot.by);
        }
      }
    }
    room.shots = room.shots.filter((shot) => shot.life > 0);
  }
}

function ensureTick() {
  if (ticking) return;
  ticking = true;
  setInterval(tickShots, 50);
}

function clamp(n, lo, hi, fallback) {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(hi, Math.max(lo, v));
}

function cleanName(value) {
  const text = String(value ?? "")
    .replace(/[\r\n\t]/g, " ")
    .trim()
    .slice(0, 12);
  return text || "손님";
}

function cleanRoom(value) {
  const text = String(value ?? "")
    .replace(/[^\w가-힣-]/g, "")
    .slice(0, 24);
  return text || "kaiju";
}

function onMessage(ws, raw) {
  let msg;
  try {
    msg = JSON.parse(String(raw));
  } catch {
    return;
  }
  if (!msg || typeof msg !== "object") return;
  const player = ws.player;

  if (msg.t === "join" && !player) {
    const id = `p${seq++}`;
    const code = cleanRoom(msg.room);
    const room = roomOf(code);
    const next = {
      id,
      name: cleanName(msg.name),
      room: code,
      ws,
      x: 8,
      facing: 1,
      form: "human",
      hp: 10,
      maxHp: 10,
      moving: false,
      size: 1.5,
      inCave: false,
      lastAtk: 0,
      lastChat: 0,
    };
    ws.player = next;
    room.players.set(id, next);
    send(ws, { t: "hello", id, room: code, count: room.players.size });
    send(ws, { t: "snap", players: others(room, id).map(snapshot) });
    for (const other of others(room, id)) {
      send(other.ws, { t: "join", player: snapshot(next) });
    }
    return;
  }
  if (!player) return;
  const room = rooms.get(player.room);
  if (!room) return;

  if (msg.t === "state") {
    player.x = clamp(msg.x, 0, 8000, player.x);
    player.facing = msg.facing === -1 ? -1 : 1;
    player.form = typeof msg.form === "string" ? msg.form.slice(0, 12) : player.form;
    player.hp = clamp(msg.hp, 0, 100000, player.hp);
    player.maxHp = clamp(msg.maxHp, 1, 100000, player.maxHp);
    player.moving = Boolean(msg.moving);
    player.size = clamp(msg.size, 0.5, 300, player.size);
    player.inCave = Boolean(msg.inCave);
    const body = { t: "state", ...snapshot(player) };
    for (const other of others(room, player.id)) send(other.ws, body);
    return;
  }

  const now = Date.now();
  if (msg.t === "atk" || msg.t === "boom") {
    if (now - player.lastAtk < 250 || player.inCave) return;
    player.lastAtk = now;
    const damage = clamp(msg.damage, 0, 500, 0);
    if (damage <= 0) return;
    if (msg.t === "atk") {
      const range = clamp(msg.range, 0, 500, 0);
      const nose = player.x + player.facing * player.size * 0.35;
      for (const other of others(room, player.id)) {
        if (other.inCave) continue;
        const along = (other.x - nose) * player.facing;
        if (along >= -1 && along <= range) hurt(other, damage, player.name);
      }
    } else {
      const x = clamp(msg.x, 0, 8000, player.x);
      const radius = clamp(msg.radius, 0, 400, 0);
      for (const other of others(room, player.id)) {
        if (other.inCave) continue;
        if (Math.abs(other.x - x) <= radius + other.size * 0.25) hurt(other, damage, player.name);
      }
    }
    return;
  }

  if (msg.t === "shot") {
    if (now - player.lastAtk < 250 || player.inCave) return;
    player.lastAtk = now;
    const shot = {
      owner: player.id,
      by: player.name,
      x: clamp(msg.x, 0, 8000, player.x),
      vx: clamp(msg.vx, -80, 80, 0),
      radius: clamp(msg.radius, 0.5, 40, 5),
      damage: clamp(msg.damage, 0, 100, 0),
      life: clamp(msg.life, 0.2, 5, 3),
      hit: new Set(),
    };
    if (shot.damage <= 0) return;
    room.shots.push(shot);
    const body = { t: "shot", x: shot.x, vx: shot.vx, radius: shot.radius, life: shot.life };
    for (const other of others(room, player.id)) send(other.ws, body);
    return;
  }

  if (msg.t === "chat") {
    if (now - player.lastChat < 400) return;
    player.lastChat = now;
    const text = String(msg.text ?? "")
      .replace(/[\r\n\t]/g, " ")
      .trim()
      .slice(0, 80);
    if (!text) return;
    const body = { t: "chat", id: player.id, name: player.name, text };
    for (const member of room.players.values()) send(member.ws, body);
  }
}

function onClose(ws) {
  const player = ws.player;
  if (!player) return;
  const room = rooms.get(player.room);
  if (!room) return;
  room.players.delete(player.id);
  for (const other of room.players.values()) send(other.ws, { t: "bye", id: player.id });
  if (room.players.size === 0) rooms.delete(player.room);
}

export function attachPvp(httpServer) {
  if (!httpServer || httpServer.__pvp) return;
  httpServer.__pvp = true;
  ensureTick();
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on("upgrade", (req, socket, head) => {
    const path = (req.url ?? "").split("?")[0];
    if (path !== "/pvp") return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.on("message", (raw) => onMessage(ws, raw));
      ws.on("close", () => onClose(ws));
      ws.on("error", () => onClose(ws));
    });
  });
}
