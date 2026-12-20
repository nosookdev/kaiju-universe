import {
  AWAKEN,
  BEAM,
  BLAST,
  BURN,
  BURN_AT,
  BURP,
  BUTT,
  CAVE_AT,
  CAVE_ENTER,
  CAVE_LEN,
  ETERNAL,
  FIRE,
  FOSSIL_AT,
  GIGA,
  GUN,
  HUMAN,
  KAIJU,
  MAP_END,
  NOTO,
  NOTO_ROAR,
  OOZE,
  PEOPLE_PER_REGION,
  PERSON_HP,
  PLAY_UNLOCK,
  REGION_LEN,
  REGION_NAMES,
  RESPAWN,
  ROBOT,
  ROAR,
  RUN,
  SCRATCH,
  SCREAM,
  SKULL_AT,
  SLASH,
  SLIME,
  SPIN,
  STEP_M,
  WONG,
  WONG_KILLS,
} from "./balance";

export type FormId = "human" | "kaiju" | "burn" | "wong" | "ooze" | "noto";

export type Person = {
  x: number;
  vx: number;
  hostile: boolean;
  hp: number;
  alive: boolean;
  cd: number;
  flash: number;
  region: number;
  hitStamp: number;
  spinTag: number;
  shotTag: number;
};

export type Robot = {
  x: number;
  vx: number;
  hp: number;
  alive: boolean;
  cd: number;
  flash: number;
  region: number;
  facing: 1 | -1;
  hitStamp: number;
  spinTag: number;
  shotTag: number;
};

export type Player = {
  x: number;
  facing: 1 | -1;
  form: FormId;
  hp: number;
  maxHp: number;
  inCave: boolean;
  caveX: number;
  cds: {
    gun: number;
    scratch: number;
    roar: number;
    run: number;
    beam: number;
    eternal: number;
    blast: number;
    fire: number;
    burp: number;
    scream: number;
    slime: number;
    slash: number;
    awaken: number;
    giga: number;
    spin: number;
    butt: number;
    notoRoar: number;
  };
  roarLeft: number;
  runLeft: number;
  eternalLeft: number;
  cloudLeft: number;
  cloudX: number;
  cloudStamp: number;
  fireLeft: number;
  screamLeft: number;
  awakenLeft: number;
  gigaLeft: number;
  spinLeft: number;
  notoRoarLeft: number;
  swingLeft: number;
  swingRange: number;
  spinStamp: number;
  anim: number;
  moving: boolean;
  flash: number;
  beamLeft: number;
  scratchLeft: number;
  shake: number;
  owned: { kaiju: boolean; burn: boolean; wong: boolean; ooze: boolean; noto: boolean };
  formHp: { human: number; kaiju: number; burn: number; wong: number; ooze: number; noto: number };
};

export type Fx = { x: number; y: number; life: number; kind: "spark" | "hit" };

export type Shot = { id: number; x: number; vx: number; life: number; radius: number; damage: number };

export type PvpEvent =
  | { t: "atk"; range: number; damage: number }
  | { t: "boom"; x: number; radius: number; damage: number }
  | { t: "shot"; x: number; vx: number; radius: number; damage: number; life: number };

export type World = {
  player: Player;
  people: Person[];
  robots: Robot[];
  fx: Fx[];
  shots: Shot[];
  shotSeq: number;
  pvp: PvpEvent[];
  started: boolean;
  dead: boolean;
  note: string;
  kills: number;
  humanKills: number;
  playTime: number;
  lastSpeed: number;
};

export type Input = {
  left: boolean;
  right: boolean;
  gun: boolean;
  scratch: boolean;
  roar: boolean;
  run: boolean;
  beam: boolean;
  eternal: boolean;
  blast: boolean;
  fire: boolean;
  burp: boolean;
  scream: boolean;
  slime: boolean;
  slash: boolean;
  awaken: boolean;
  giga: boolean;
  spin: boolean;
  butt: boolean;
  notoRoar: boolean;
  interact: boolean;
  morph: boolean;
};

function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createWorld(): World {
  const rand = mulberry(1995);
  const people: Person[] = [];
  for (let region = 0; region < REGION_NAMES.length; region++) {
    const minX = region * REGION_LEN + 30;
    const span = REGION_LEN - 70;
    for (let i = 0; i < PEOPLE_PER_REGION; i++) {
      people.push({
        x: minX + rand() * span,
        vx: (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.7),
        hostile: false,
        hp: PERSON_HP,
        alive: true,
        cd: 0.4 + rand() * 0.6,
        flash: 0,
        region,
        hitStamp: 0,
        spinTag: 0,
        shotTag: 0,
      });
    }
  }
  const robots: Robot[] = [];
  for (let region = 0; region < REGION_NAMES.length; region++) {
    const left = region * REGION_LEN + 160;
    const right = (region + 1) * REGION_LEN - 40;
    for (let i = 0; i < ROBOT.count; i++) {
      robots.push({
        x: left + ((i + 0.5) / ROBOT.count) * (right - left),
        vx: (i % 2 === 0 ? 1 : -1) * ROBOT.speed,
        hp: ROBOT.hp,
        alive: true,
        cd: 1 + (i % 5),
        flash: 0,
        region,
        facing: i % 2 === 0 ? 1 : -1,
        hitStamp: 0,
        spinTag: 0,
        shotTag: 0,
      });
    }
  }
  return {
    player: freshPlayer(),
    people,
    robots,
    fx: [],
    shots: [],
    shotSeq: 1,
    pvp: [],
    started: false,
    dead: false,
    note: "숲 동굴은 1995. 용암 한가운데는 버닝. 눈 한가운데는 기가노토.",
    kills: 0,
    humanKills: 0,
    playTime: 0,
    lastSpeed: 0,
  };
}

function freshPlayer(): Player {
  return {
    x: 8,
    facing: 1,
    form: "human",
    hp: HUMAN.hp,
    maxHp: HUMAN.hp,
    inCave: false,
    caveX: CAVE_ENTER,
    cds: {
      gun: 0,
      scratch: 0,
      roar: 0,
      run: 0,
      beam: 0,
      eternal: 0,
      blast: 0,
      fire: 0,
      burp: 0,
      scream: 0,
      slime: 0,
      slash: 0,
      awaken: 0,
      giga: 0,
      spin: 0,
      butt: 0,
      notoRoar: 0,
    },
    roarLeft: 0,
    runLeft: 0,
    eternalLeft: 0,
    cloudLeft: 0,
    cloudX: 0,
    cloudStamp: 0,
    fireLeft: 0,
    screamLeft: 0,
    awakenLeft: 0,
    gigaLeft: 0,
    spinLeft: 0,
    notoRoarLeft: 0,
    swingLeft: 0,
    swingRange: 0,
    spinStamp: 0,
    anim: 0,
    moving: false,
    flash: 0,
    beamLeft: 0,
    scratchLeft: 0,
    shake: 0,
    owned: { kaiju: false, burn: false, wong: false, ooze: false, noto: false },
    formHp: { human: HUMAN.hp, kaiju: KAIJU.hp, burn: BURN.hp, wong: WONG.hp, ooze: OOZE.hp, noto: NOTO.hp },
  };
}

export function restart(world: World) {
  const next = createWorld();
  world.player = next.player;
  world.people = next.people;
  world.robots = next.robots;
  world.fx = [];
  world.shots = [];
  world.shotSeq = 1;
  world.pvp = [];
  world.started = true;
  world.dead = false;
  world.note = next.note;
  world.kills = 0;
  world.humanKills = 0;
  world.playTime = 0;
  world.lastSpeed = 0;
}

function tickCds(p: Player, dt: number) {
  p.cds.gun = Math.max(0, p.cds.gun - dt);
  p.cds.scratch = Math.max(0, p.cds.scratch - dt);
  p.cds.roar = Math.max(0, p.cds.roar - dt);
  p.cds.run = Math.max(0, p.cds.run - dt);
  p.cds.beam = Math.max(0, p.cds.beam - dt);
  p.cds.eternal = Math.max(0, p.cds.eternal - dt);
  p.cds.blast = Math.max(0, p.cds.blast - dt);
  p.cds.fire = Math.max(0, p.cds.fire - dt);
  p.cds.burp = Math.max(0, p.cds.burp - dt);
  p.cds.scream = Math.max(0, p.cds.scream - dt);
  p.cds.slime = Math.max(0, p.cds.slime - dt);
  p.cds.slash = Math.max(0, p.cds.slash - dt);
  p.cds.awaken = Math.max(0, p.cds.awaken - dt);
  p.cds.giga = Math.max(0, p.cds.giga - dt);
  p.cds.spin = Math.max(0, p.cds.spin - dt);
  p.cds.butt = Math.max(0, p.cds.butt - dt);
  p.cds.notoRoar = Math.max(0, p.cds.notoRoar - dt);
  p.roarLeft = Math.max(0, p.roarLeft - dt);
  p.runLeft = Math.max(0, p.runLeft - dt);
  const eternalWas = p.eternalLeft;
  p.eternalLeft = Math.max(0, p.eternalLeft - dt);
  if (eternalWas > 0 && p.eternalLeft === 0 && p.form === "burn") {
    p.maxHp = BURN.hp;
    p.hp = Math.min(p.hp, p.maxHp);
  }
  p.cloudLeft = Math.max(0, p.cloudLeft - dt);
  p.fireLeft = Math.max(0, p.fireLeft - dt);
  p.screamLeft = Math.max(0, p.screamLeft - dt);
  p.awakenLeft = Math.max(0, p.awakenLeft - dt);
  p.gigaLeft = Math.max(0, p.gigaLeft - dt);
  p.spinLeft = Math.max(0, p.spinLeft - dt);
  p.notoRoarLeft = Math.max(0, p.notoRoarLeft - dt);
  p.swingLeft = Math.max(0, p.swingLeft - dt);
  p.flash = Math.max(0, p.flash - dt);
  p.beamLeft = Math.max(0, p.beamLeft - dt);
  p.scratchLeft = Math.max(0, p.scratchLeft - dt);
  p.shake = Math.max(0, p.shake - dt);
}

export function speedOf(p: Player) {
  if (p.form === "human") return HUMAN.speed;
  if (p.form === "burn") return BURN.speed;
  if (p.form === "wong") return WONG.speed;
  if (p.form === "ooze") return OOZE.speed * (p.gigaLeft > 0 ? GIGA.speed : 1);
  if (p.form === "noto") return p.spinLeft > 0 ? SPIN.speed : NOTO.speed;
  return p.runLeft > 0 ? KAIJU.runSpeed : KAIJU.speed;
}

export function sizeOf(p: Player) {
  if (p.form === "human") return HUMAN.size;
  if (p.form === "burn") return BURN.size;
  if (p.form === "wong") return WONG.size;
  if (p.form === "ooze") return OOZE.size * (p.awakenLeft > 0 ? AWAKEN.size : 1);
  if (p.form === "noto") return NOTO.size;
  return KAIJU.size;
}

function hurtPerson(world: World, person: Person, dmg: number) {
  if (!person.alive) return;
  person.hp -= dmg;
  person.flash = 0.18;
  person.vx = world.player.facing * 2.4;
  if (person.hp <= 0) {
    person.alive = false;
    person.hp = 0;
    person.cd = RESPAWN;
    world.kills += 1;
    world.humanKills += 1;
    if (world.humanKills >= WONG_KILLS && !world.player.owned.wong) {
      world.player.owned.wong = true;
      world.note = `인간 ${WONG_KILLS}명. 웡크롤러를 얻었다. 변신 버튼.`;
    }
  }
}

function hurtRobot(world: World, robot: Robot, dmg: number) {
  if (!robot.alive) return;
  robot.hp -= dmg;
  robot.flash = 0.18;
  robot.vx = world.player.facing * ROBOT.speed;
  if (robot.hp <= 0) {
    robot.alive = false;
    world.kills += 1;
  }
}

function robotInFront(player: Player, origin: number, robot: Robot, range: number) {
  const half = ROBOT.size * 0.5;
  const min = robot.x - half;
  const max = robot.x + half;
  const far = origin + player.facing * range;
  const lo = Math.min(origin, far) - 0.6;
  const hi = Math.max(origin, far);
  return max >= lo && min <= hi;
}

function inFront(player: Player, origin: number, x: number, range: number) {
  const d = (x - origin) * player.facing;
  return d >= -0.6 && d <= range;
}

function markPvp(world: World, event: PvpEvent) {
  if (!world.pvp) world.pvp = [];
  if (world.pvp.length < 8) world.pvp.push(event);
}

function strikeFront(world: World, range: number, dmg: number) {
  const p = world.player;
  if (p.inCave) return 0;
  markPvp(world, { t: "atk", range, damage: dmg });
  const nose = p.x + p.facing * sizeOf(p) * 0.35;
  let n = 0;
  for (const person of world.people) {
    if (!person.alive) continue;
    if (inFront(p, nose, person.x, range)) {
      hurtPerson(world, person, dmg);
      n += 1;
    }
  }
  for (const robot of world.robots) {
    if (!robot.alive) continue;
    if (robotInFront(p, nose, robot, range)) {
      hurtRobot(world, robot, dmg);
      n += 1;
    }
  }
  return n;
}

function pushFx(world: World, x: number, kind: Fx["kind"]) {
  const slot = world.fx.find((f) => f.life <= 0);
  const fx = slot ?? { x: 0, y: 0, life: 0, kind };
  fx.x = x;
  fx.y = 0;
  fx.life = 0.35;
  fx.kind = kind;
  if (!slot) {
    if (world.fx.length < 48) world.fx.push(fx);
  }
}

function gun(world: World) {
  const p = world.player;
  if (p.form !== "human" || p.cds.gun > 0) return;
  p.cds.gun = GUN.cooldown;
  p.flash = 0.08;
  const n = strikeFront(world, GUN.range, GUN.damage);
  world.note = n > 0 ? `총. ${n}명에게 ${GUN.damage}` : "총. 앞에 아무도 없다.";
}

function scratch(world: World) {
  const p = world.player;
  if (p.form !== "kaiju" || p.cds.scratch > 0) return;
  p.cds.scratch = SCRATCH.cooldown;
  p.scratchLeft = 0.28;
  p.shake = 0.12;
  const n = strikeFront(world, SCRATCH.range, SCRATCH.damage);
  world.note = `할퀴기 ${SCRATCH.range}m · ${SCRATCH.damage}${n ? ` · ${n}명` : ""}`;
}

function roar(world: World) {
  const p = world.player;
  if (p.form !== "kaiju" || p.cds.roar > 0 || p.inCave) return;
  p.cds.roar = ROAR.cooldown;
  p.roarLeft = ROAR.duration;
  p.shake = 0.2;
  markPvp(world, { t: "boom", x: p.x, radius: ROAR.range, damage: ROAR.damage });
  let n = 0;
  for (const person of world.people) {
    if (!person.alive) continue;
    if (Math.abs(person.x - p.x) <= ROAR.range) {
      hurtPerson(world, person, ROAR.damage);
      n += 1;
    }
  }
  for (const robot of world.robots) {
    if (!robot.alive) continue;
    if (Math.abs(robot.x - p.x) - ROBOT.size * 0.5 <= ROAR.range) {
      hurtRobot(world, robot, ROAR.damage);
      n += 1;
    }
  }
  world.note = `공포의 포효. ${ROAR.range}m 안 ${n}에게 ${ROAR.damage}`;
}

function deathRun(world: World) {
  const p = world.player;
  if (p.form !== "kaiju" || p.cds.run > 0) return;
  p.cds.run = RUN.cooldown;
  p.runLeft = RUN.duration;
  world.note = `죽음의 달리기. ${RUN.duration}초 동안 속도 ${KAIJU.runSpeed}`;
}

function beam(world: World) {
  const p = world.player;
  if (p.form !== "kaiju" || p.cds.beam > 0) return;
  p.cds.beam = BEAM.cooldown;
  p.beamLeft = 0.45;
  p.shake = 0.28;
  const n = strikeFront(world, BEAM.range, BEAM.damage);
  pushFx(world, p.x + p.facing * BEAM.range * 0.5, "spark");
  world.note = `광선 ${BEAM.range}m · ${BEAM.damage}${n ? ` · ${n}` : ""}`;
}

function eternal(world: World) {
  const p = world.player;
  if (p.form !== "burn" || p.cds.eternal > 0 || p.eternalLeft > 0) return;
  p.cds.eternal = ETERNAL.cooldown;
  p.eternalLeft = ETERNAL.duration;
  p.maxHp = BURN.hp * 2;
  p.hp = Math.min(p.maxHp, p.hp * 2);
  world.note = `이터널 체력. ${ETERNAL.duration}초 동안 체력 2배.`;
}

function blast(world: World) {
  const p = world.player;
  if (p.form !== "burn" || p.cds.blast > 0 || p.inCave) return;
  p.cds.blast = BLAST.cooldown;
  p.cloudLeft = BLAST.duration;
  p.cloudX = p.x;
  p.cloudStamp += 1;
  markPvp(world, { t: "boom", x: p.x, radius: BLAST.radius, damage: BLAST.damage });
  p.hp -= BLAST.self;
  p.shake = 0.35;
  if (p.hp <= 0) {
    p.hp = 0;
    world.dead = true;
    world.note = "폭파에 쓰러졌다.";
    return;
  }
  world.note = `버닝 폭파. ${BLAST.size}m 구름 ${BLAST.duration}초, 자신 ${BLAST.self}.`;
}

function fire(world: World) {
  const p = world.player;
  if (p.form !== "burn" || p.cds.fire > 0) return;
  p.cds.fire = FIRE.cooldown;
  p.fireLeft = 0.35;
  const n = strikeFront(world, FIRE.range, FIRE.damage);
  world.note = `버닝 파이어 ${FIRE.range}m · ${FIRE.damage}${n ? ` · ${n}` : ""}`;
}

function scorch(world: World) {
  const p = world.player;
  if (p.cloudLeft <= 0 || p.inCave) return;
  for (const person of world.people) {
    if (!person.alive || person.hitStamp === p.cloudStamp) continue;
    if (Math.abs(person.x - p.cloudX) <= BLAST.radius) {
      person.hitStamp = p.cloudStamp;
      hurtPerson(world, person, BLAST.damage);
    }
  }
  for (const robot of world.robots) {
    if (!robot.alive || robot.hitStamp === p.cloudStamp) continue;
    if (Math.abs(robot.x - p.cloudX) - ROBOT.size * 0.5 <= BLAST.radius) {
      robot.hitStamp = p.cloudStamp;
      hurtRobot(world, robot, BLAST.damage);
    }
  }
}

function baseHp(form: FormId) {
  if (form === "human") return HUMAN.hp;
  if (form === "kaiju") return KAIJU.hp;
  if (form === "wong") return WONG.hp;
  if (form === "ooze") return OOZE.hp;
  if (form === "noto") return NOTO.hp;
  return BURN.hp;
}

function remember(p: Player) {
  if (p.form === "burn" && p.eternalLeft > 0) {
    p.eternalLeft = 0;
    p.hp = Math.min(p.hp, BURN.hp);
  }
  p.formHp[p.form] = Math.max(1, p.hp);
}

function become(world: World, form: FormId, fresh: boolean) {
  const p = world.player;
  remember(p);
  p.form = form;
  p.maxHp = baseHp(form);
  p.hp = fresh ? p.maxHp : Math.min(p.maxHp, p.formHp[form]);
  p.formHp[form] = p.hp;
  p.eternalLeft = 0;
  p.cloudLeft = 0;
  p.runLeft = 0;
  p.screamLeft = 0;
  p.awakenLeft = 0;
  p.gigaLeft = 0;
  p.spinLeft = 0;
  p.notoRoarLeft = 0;
  p.anim = 0;
  p.shake = 0.2;
}

const FORM_LABEL: Record<FormId, string> = {
  human: "인간",
  kaiju: "1995",
  burn: "버닝",
  wong: "웡크롤러",
  ooze: "녹괴",
  noto: "기가노토해저드",
};

function cycleForm(world: World) {
  const p = world.player;
  const order: FormId[] = ["human"];
  if (p.owned.kaiju) order.push("kaiju");
  if (p.owned.burn) order.push("burn");
  if (p.owned.wong) order.push("wong");
  if (p.owned.ooze) order.push("ooze");
  if (p.owned.noto) order.push("noto");
  if (order.length < 2) {
    world.note = "아직 얻은 모프가 없다.";
    return;
  }
  const at = Math.max(0, order.indexOf(p.form));
  const next = order[(at + 1) % order.length];
  become(world, next, false);
  world.note = `변신. ${FORM_LABEL[next]}.`;
}

function swing(p: Player, range: number) {
  p.swingLeft = 0.28;
  p.swingRange = range;
}

function burp(world: World) {
  const p = world.player;
  if (p.form !== "wong" || p.cds.burp > 0) return;
  p.cds.burp = BURP.cooldown;
  swing(p, BURP.range);
  const n = strikeFront(world, BURP.range, BURP.damage);
  world.note = `트름 ${BURP.range}m · ${BURP.damage}${n ? ` · ${n}` : ""}`;
}

function scream(world: World) {
  const p = world.player;
  if (p.form !== "wong" || p.cds.scream > 0) return;
  p.cds.scream = SCREAM.cooldown;
  p.screamLeft = SCREAM.duration;
  p.shake = 0.2;
  world.note = `괴성 ${SCREAM.duration}초.`;
}

function slime(world: World) {
  const p = world.player;
  if (p.form !== "wong" || p.cds.slime > 0 || p.inCave) return;
  p.cds.slime = SLIME.cooldown;
  world.shotSeq += 1;
  world.shots.push({
    id: world.shotSeq,
    x: p.x + p.facing * sizeOf(p) * 0.45,
    vx: p.facing * SLIME.speed,
    life: SLIME.life,
    radius: SLIME.size * 0.5,
    damage: SLIME.damage,
  });
  if (world.shots.length > 6) world.shots.shift();
  const shot = world.shots[world.shots.length - 1];
  if (shot) markPvp(world, { t: "shot", x: shot.x, vx: shot.vx, radius: shot.radius, damage: shot.damage, life: shot.life });
  world.note = `슬라임 그린. ${SLIME.size}m, 속도 ${SLIME.speed}, ${SLIME.life}초.`;
}

function slash(world: World) {
  const p = world.player;
  if (p.form !== "ooze" || p.cds.slash > 0) return;
  p.cds.slash = SLASH.cooldown;
  const mult = p.awakenLeft > 0 ? AWAKEN.damage : 1;
  swing(p, SLASH.range);
  const n = strikeFront(world, SLASH.range, SLASH.damage * mult);
  world.note = `분노 슬래시 ${SLASH.range}m · ${SLASH.damage * mult}${n ? ` · ${n}` : ""}`;
}

function awaken(world: World) {
  const p = world.player;
  if (p.form !== "ooze" || p.cds.awaken > 0 || p.awakenLeft > 0) return;
  p.cds.awaken = AWAKEN.cooldown;
  p.awakenLeft = AWAKEN.duration;
  p.shake = 0.3;
  world.note = `각성 ${AWAKEN.duration}초. 키 ${AWAKEN.size}배, 공격 ${AWAKEN.damage}배.`;
}

function gigaSpeed(world: World) {
  const p = world.player;
  if (p.form !== "ooze" || p.cds.giga > 0) return;
  p.cds.giga = GIGA.cooldown;
  p.gigaLeft = GIGA.duration;
  world.note = `기가 속도 ${GIGA.duration}초. 속도 ${GIGA.speed}배.`;
}

function spin(world: World) {
  const p = world.player;
  if (p.form !== "noto" || p.cds.spin > 0 || p.inCave) return;
  p.cds.spin = SPIN.cooldown;
  p.spinLeft = SPIN.duration;
  p.spinStamp += 1;
  markPvp(world, { t: "atk", range: SPIN.reach, damage: SPIN.damage });
  p.shake = 0.25;
  world.note = `회전 스파이크 ${SPIN.duration}초. 속도 ${SPIN.speed}, 앞 ${SPIN.reach}m는 ${SPIN.damage}.`;
}

function headbutt(world: World) {
  const p = world.player;
  if (p.form !== "noto" || p.cds.butt > 0) return;
  p.cds.butt = BUTT.cooldown;
  swing(p, BUTT.range);
  const n = strikeFront(world, BUTT.range, BUTT.damage);
  world.note = `박치기 ${BUTT.range}m · ${BUTT.damage}${n ? ` · ${n}` : ""}`;
}

function notoRoar(world: World) {
  const p = world.player;
  if (p.form !== "noto" || p.cds.notoRoar > 0) return;
  p.cds.notoRoar = NOTO_ROAR.cooldown;
  p.notoRoarLeft = NOTO_ROAR.duration;
  p.shake = 0.35;
  world.note = `기가노토 포효 ${NOTO_ROAR.duration}초.`;
}

function spinHit(world: World) {
  const p = world.player;
  if (p.spinLeft <= 0 || p.inCave) return;
  const reach = SPIN.reach;
  for (const person of world.people) {
    if (!person.alive || person.spinTag === p.spinStamp) continue;
    const d = (person.x - p.x) * p.facing;
    if (d < -8 || d > reach) continue;
    person.spinTag = p.spinStamp;
    hurtPerson(world, person, SPIN.damage);
  }
  for (const robot of world.robots) {
    if (!robot.alive || robot.spinTag === p.spinStamp) continue;
    const d = (robot.x - p.x) * p.facing;
    if (d < -ROBOT.size || d > reach) continue;
    robot.spinTag = p.spinStamp;
    hurtRobot(world, robot, SPIN.damage);
  }
}

function moveShots(world: World, dt: number) {
  for (const shot of world.shots) {
    shot.life -= dt;
    shot.x += shot.vx * dt;
    if (shot.life <= 0) continue;
    for (const person of world.people) {
      if (!person.alive || person.shotTag === shot.id) continue;
      if (Math.abs(person.x - shot.x) > shot.radius + 1) continue;
      person.shotTag = shot.id;
      hurtPerson(world, person, shot.damage);
    }
    for (const robot of world.robots) {
      if (!robot.alive || robot.shotTag === shot.id) continue;
      if (Math.abs(robot.x - shot.x) - ROBOT.size * 0.5 > shot.radius) continue;
      robot.shotTag = shot.id;
      hurtRobot(world, robot, shot.damage);
    }
  }
  if (world.shots.some((s) => s.life <= 0)) world.shots = world.shots.filter((s) => s.life > 0);
}

function interact(world: World) {
  const p = world.player;
  if (p.inCave) {
    if (Math.abs(p.caveX - FOSSIL_AT) < 2.4) {
      const first = !p.owned.kaiju;
      p.owned.kaiju = true;
      if (first || p.form !== "kaiju") become(world, "kaiju", first);
      world.note = "화석이 붙었다. 1995. 속도 8, 키 12m, 체력 5000.";
      return;
    }
    if (p.caveX > CAVE_LEN - 1.6) {
      p.inCave = false;
      p.x = CAVE_AT;
      world.note = "동굴 밖. 숲으로 나왔다.";
    }
    return;
  }
  if (Math.abs(p.x - SKULL_AT) < 14) {
    const first = !p.owned.noto;
    p.owned.noto = true;
    if (first || p.form !== "noto") become(world, "noto", first);
    world.note = "눈 한가운데 두개골. 기가노토. 속도 49, 키 120m, 체력 12000.";
    return;
  }
  if (Math.abs(p.x - BURN_AT) < 12) {
    const first = !p.owned.burn;
    p.owned.burn = true;
    if (first || p.form !== "burn") become(world, "burn", first);
    world.note = "용암 화석. 버닝. 속도 20, 키 60m, 체력 3000.";
    return;
  }
  if (Math.abs(p.x - CAVE_AT) < 5) {
    p.inCave = true;
    p.caveX = CAVE_ENTER;
    world.note = "동굴. 왼쪽으로 약 20걸음이면 화석.";
  }
}

function revive(person: Person) {
  const left = person.region * REGION_LEN + 40;
  const span = REGION_LEN - 80;
  person.alive = true;
  person.hp = PERSON_HP;
  person.flash = 0;
  person.x = left + (Math.abs(Math.sin(person.x * 0.17 + person.region)) * span);
}

function movePeople(world: World, dt: number) {
  const p = world.player;
  const here = p.inCave ? -1 : regionOf(p.x);
  for (const person of world.people) {
    if (!person.alive) {
      person.cd -= dt;
      if (person.cd <= 0) revive(person);
      continue;
    }
    if (person.region !== here) continue;
    person.flash = Math.max(0, person.flash - dt);
    person.cd = Math.max(0, person.cd - dt);
    const dx = p.x - person.x;
    const adx = Math.abs(dx);
    if (adx < 28 && p.form !== "human" && adx < 16) {
      person.vx = Math.sign(person.x - p.x) * 3.2 || 3.2;
    }
    person.x += person.vx * dt;
    const left = person.region * REGION_LEN + 20;
    const right = (person.region + 1) * REGION_LEN - 20;
    if (person.x < left || person.x > right) person.vx *= -1;
  }
}

function moveRobots(world: World, dt: number) {
  const p = world.player;
  if (p.inCave) return;
  for (const robot of world.robots) {
    if (!robot.alive) continue;
    robot.flash = Math.max(0, robot.flash - dt);
    robot.cd = Math.max(0, robot.cd - dt);
    const left = robot.region * REGION_LEN + 20;
    const right = (robot.region + 1) * REGION_LEN - 20;
    const dx = p.x - robot.x;
    const adx = Math.abs(dx);
    const hunt = p.form !== "human" && adx < ROBOT.range;
    if (hunt) {
      robot.facing = dx >= 0 ? 1 : -1;
      robot.vx = adx > 8 ? robot.facing * ROBOT.speed : 0;
      if (robot.cd <= 0 && p.hp > 0) {
        p.hp -= ROBOT.damage;
        p.flash = 0.16;
        p.shake = 0.18;
        robot.cd = ROBOT.cooldown;
        robot.flash = 0.25;
        world.note = `로봇 공격 ${ROBOT.damage}. 사거리 ${ROBOT.range}m`;
        if (p.hp <= 0) {
          p.hp = 0;
          world.dead = true;
          world.note = "쓰러졌다.";
        }
      }
    }
    robot.x += robot.vx * dt;
    if (robot.x < left || robot.x > right) {
      robot.vx *= -1;
      robot.facing = robot.vx >= 0 ? 1 : -1;
      robot.x = Math.max(left, Math.min(right, robot.x));
    }
  }
}

export function regionOf(x: number) {
  return Math.min(REGION_NAMES.length - 1, Math.max(0, Math.floor(x / REGION_LEN)));
}

export function travel(world: World, index: number) {
  if (!world.started || world.dead) return;
  const p = world.player;
  p.inCave = false;
  p.x = index * REGION_LEN + 16;
  world.note =
    index === 3
      ? "용암 지역. 한가운데 1000m에 버닝 화석."
      : `${REGION_NAMES[index]} 지역. 길이 ${REGION_LEN}m.`;
}

export function hurtSelf(world: World, damage: number, by: string) {
  if (!world.started || world.dead || damage <= 0) return;
  const p = world.player;
  p.hp -= damage;
  p.flash = 0.2;
  p.shake = 0.2;
  if (p.hp <= 0) {
    p.hp = 0;
    world.dead = true;
    world.note = `${by}에게 쓰러졌다.`;
    return;
  }
  world.note = `${by}의 공격. ${Math.round(damage)}`;
}

export function stepsToFossil(caveX: number) {
  return Math.max(0, Math.round((caveX - FOSSIL_AT) / STEP_M));
}

export function step(world: World, dt: number, input: Input) {
  if (!world.started || world.dead) {
    if (world.started && world.dead && input.interact) restart(world);
    world.lastSpeed = 0;
    return;
  }
  const p = world.player;
  const capped = Math.min(dt, 0.05);
  tickCds(p, capped);

  let dir = 0;
  if (p.spinLeft > 0) dir = p.facing;
  else {
    if (input.left) dir -= 1;
    if (input.right) dir += 1;
    if (dir !== 0) p.facing = dir as 1 | -1;
  }
  const spd = speedOf(p);
  const dx = dir * spd * capped;
  p.moving = dir !== 0;
  if (p.moving) p.anim += capped;
  world.lastSpeed = Math.abs(dir) * spd;

  if (p.inCave) p.caveX = clamp(p.caveX + dx, 0.4, CAVE_LEN);
  else p.x = clamp(p.x + dx, 1, MAP_END);

  if (input.gun) gun(world);
  if (input.scratch) scratch(world);
  if (input.roar) roar(world);
  if (input.run) deathRun(world);
  if (input.beam) beam(world);
  if (input.eternal) eternal(world);
  if (input.blast) blast(world);
  if (input.fire) fire(world);
  if (input.burp) burp(world);
  if (input.scream) scream(world);
  if (input.slime) slime(world);
  if (input.slash) slash(world);
  if (input.awaken) awaken(world);
  if (input.giga) gigaSpeed(world);
  if (input.spin) spin(world);
  if (input.butt) headbutt(world);
  if (input.notoRoar) notoRoar(world);
  if (input.interact) interact(world);
  if (input.morph) cycleForm(world);

  movePeople(world, capped);
  moveRobots(world, capped);
  moveShots(world, capped);
  spinHit(world);
  scorch(world);

  world.playTime += capped;
  if (world.playTime >= PLAY_UNLOCK && !p.owned.ooze) {
    p.owned.ooze = true;
    world.note = "5분을 버텼다. 녹괴를 얻었다. 변신 버튼.";
  }

  for (const fx of world.fx) fx.life -= capped;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
