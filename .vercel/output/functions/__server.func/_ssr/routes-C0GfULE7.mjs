import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-C0GfULE7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CAVE_ENTER = 20.2;
var FOSSIL_AT = 5.2;
var STEP_M = .75;
var CAPACITY = 2e3;
var HUMAN = {
	speed: 10,
	size: 1.5,
	hp: 10
};
var KAIJU = {
	speed: 8,
	runSpeed: 13,
	size: 12,
	hp: 5e3
};
var GUN = {
	cooldown: 1,
	damage: 1,
	range: 10
};
var SCRATCH = {
	cooldown: 5,
	damage: 30,
	range: 4
};
var ROAR = {
	cooldown: 20,
	damage: 10,
	range: 30,
	duration: 5
};
var RUN = {
	cooldown: 20,
	duration: 10
};
var BEAM = {
	cooldown: 40,
	damage: 100,
	range: 10
};
function mulberry(seed) {
	let s = seed >>> 0;
	return () => {
		s = s * 1664525 + 0x3c6ef35f >>> 0;
		return s / 4294967296;
	};
}
function createWorld() {
	const rand = mulberry(1995);
	const people = [];
	const span = 192;
	for (let i = 0; i < 700; i++) {
		const hostile = i < 50;
		people.push({
			x: 6 + rand() * span,
			vx: (rand() < .5 ? -1 : 1) * (.35 + rand() * .7),
			hostile,
			hp: 12,
			alive: true,
			cd: .4 + rand() * .6,
			flash: 0
		});
	}
	return {
		player: freshPlayer(),
		people,
		fx: [],
		started: false,
		dead: false,
		note: "오른쪽으로 숲 끝까지. 동굴에서 화석을 찾으면 변신한다.",
		kills: 0,
		lastSpeed: 0
	};
}
function freshPlayer() {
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
			beam: 0
		},
		roarLeft: 0,
		runLeft: 0,
		anim: 0,
		moving: false,
		flash: 0,
		beamLeft: 0,
		scratchLeft: 0,
		shake: 0
	};
}
function restart(world) {
	const next = createWorld();
	world.player = next.player;
	world.people = next.people;
	world.fx = [];
	world.started = true;
	world.dead = false;
	world.note = next.note;
	world.kills = 0;
	world.lastSpeed = 0;
}
function tickCds(p, dt) {
	p.cds.gun = Math.max(0, p.cds.gun - dt);
	p.cds.scratch = Math.max(0, p.cds.scratch - dt);
	p.cds.roar = Math.max(0, p.cds.roar - dt);
	p.cds.run = Math.max(0, p.cds.run - dt);
	p.cds.beam = Math.max(0, p.cds.beam - dt);
	p.roarLeft = Math.max(0, p.roarLeft - dt);
	p.runLeft = Math.max(0, p.runLeft - dt);
	p.flash = Math.max(0, p.flash - dt);
	p.beamLeft = Math.max(0, p.beamLeft - dt);
	p.scratchLeft = Math.max(0, p.scratchLeft - dt);
	p.shake = Math.max(0, p.shake - dt);
}
function speedOf(p) {
	if (p.form === "human") return HUMAN.speed;
	return p.runLeft > 0 ? KAIJU.runSpeed : KAIJU.speed;
}
function sizeOf(p) {
	return p.form === "human" ? HUMAN.size : KAIJU.size;
}
function hurtPerson(world, person, dmg) {
	if (!person.alive) return;
	person.hp -= dmg;
	person.flash = .18;
	person.vx = world.player.facing * 2.4;
	if (person.hp <= 0) {
		person.alive = false;
		world.kills += 1;
	}
}
function inFront(player, origin, x, range) {
	const d = (x - origin) * player.facing;
	return d >= -.6 && d <= range;
}
function strikeFront(world, range, dmg) {
	const p = world.player;
	if (p.inCave) return 0;
	const nose = p.x + p.facing * sizeOf(p) * .35;
	let n = 0;
	for (const person of world.people) {
		if (!person.alive) continue;
		if (inFront(p, nose, person.x, range)) {
			hurtPerson(world, person, dmg);
			n += 1;
		}
	}
	return n;
}
function pushFx(world, x, kind) {
	const slot = world.fx.find((f) => f.life <= 0);
	const fx = slot ?? {
		x: 0,
		y: 0,
		life: 0,
		kind
	};
	fx.x = x;
	fx.y = 0;
	fx.life = .35;
	fx.kind = kind;
	if (!slot) {
		if (world.fx.length < 48) world.fx.push(fx);
	}
}
function gun(world) {
	const p = world.player;
	if (p.form !== "human" || p.cds.gun > 0) return;
	p.cds.gun = GUN.cooldown;
	p.flash = .08;
	const n = strikeFront(world, GUN.range, GUN.damage);
	world.note = n > 0 ? `총. ${n}명에게 ${GUN.damage}` : "총. 앞에 아무도 없다.";
}
function scratch(world) {
	const p = world.player;
	if (p.form !== "kaiju" || p.cds.scratch > 0) return;
	p.cds.scratch = SCRATCH.cooldown;
	p.scratchLeft = .28;
	p.shake = .12;
	const n = strikeFront(world, SCRATCH.range, SCRATCH.damage);
	world.note = `할퀴기 ${SCRATCH.range}m · ${SCRATCH.damage}${n ? ` · ${n}명` : ""}`;
}
function roar(world) {
	const p = world.player;
	if (p.form !== "kaiju" || p.cds.roar > 0 || p.inCave) return;
	p.cds.roar = ROAR.cooldown;
	p.roarLeft = ROAR.duration;
	p.shake = .2;
	let n = 0;
	for (const person of world.people) {
		if (!person.alive) continue;
		if (Math.abs(person.x - p.x) <= ROAR.range) {
			hurtPerson(world, person, ROAR.damage);
			n += 1;
		}
	}
	world.note = `공포의 포효. ${ROAR.range}m 안 ${n}명에게 ${ROAR.damage}`;
}
function deathRun(world) {
	const p = world.player;
	if (p.form !== "kaiju" || p.cds.run > 0) return;
	p.cds.run = RUN.cooldown;
	p.runLeft = RUN.duration;
	world.note = `죽음의 달리기. ${RUN.duration}초 동안 속도 ${KAIJU.runSpeed}`;
}
function beam(world) {
	const p = world.player;
	if (p.form !== "kaiju" || p.cds.beam > 0) return;
	p.cds.beam = BEAM.cooldown;
	p.beamLeft = .45;
	p.shake = .28;
	const n = strikeFront(world, BEAM.range, BEAM.damage);
	pushFx(world, p.x + p.facing * BEAM.range * .5, "spark");
	world.note = `광선 ${BEAM.range}m · ${BEAM.damage}${n ? ` · ${n}명` : ""}`;
}
function interact(world) {
	const p = world.player;
	if (p.inCave) {
		if (p.form === "human" && Math.abs(p.caveX - 5.2) < 2.4) {
			p.form = "kaiju";
			p.hp = KAIJU.hp;
			p.maxHp = KAIJU.hp;
			p.shake = .35;
			world.note = "화석이 붙었다. 레프타. 속도 8, 키 12m, 체력 5000.";
			return;
		}
		if (p.caveX > 20.4) {
			p.inCave = false;
			p.x = 208;
			world.note = "동굴 밖. 숲으로 나왔다.";
		}
		return;
	}
	if (Math.abs(p.x - 208) < 5) {
		p.inCave = true;
		p.caveX = CAVE_ENTER;
		world.note = "동굴. 왼쪽으로 약 20걸음이면 화석.";
	}
}
function movePeople(world, dt) {
	const p = world.player;
	if (p.inCave) return;
	const near = 28;
	for (const person of world.people) {
		if (!person.alive) continue;
		person.flash = Math.max(0, person.flash - dt);
		person.cd = Math.max(0, person.cd - dt);
		const dx = p.x - person.x;
		const adx = Math.abs(dx);
		if (adx < near) {
			if (p.form === "kaiju" && adx < 16) person.vx = Math.sign(person.x - p.x) * 3.2 || 3.2;
			else if (person.hostile && p.form === "human" && adx < 10) {
				person.vx = Math.sign(dx) * 2.1 || 2.1;
				if (adx < 1.35 && person.cd <= 0 && p.hp > 0) {
					p.hp -= 2;
					p.flash = .12;
					person.cd = .85;
					if (p.hp <= 0) {
						p.hp = 0;
						world.dead = true;
						world.note = "쓰러졌다.";
					}
				}
			}
		}
		person.x += person.vx * dt;
		if (person.x < 3 || person.x > 202) person.vx *= -1;
	}
}
function stepsToFossil(caveX) {
	return Math.max(0, Math.round((caveX - FOSSIL_AT) / STEP_M));
}
function step(world, dt, input) {
	if (!world.started || world.dead) {
		if (world.started && world.dead && input.interact) restart(world);
		world.lastSpeed = 0;
		return;
	}
	const p = world.player;
	const capped = Math.min(dt, .05);
	tickCds(p, capped);
	let dir = 0;
	if (input.left) dir -= 1;
	if (input.right) dir += 1;
	if (dir !== 0) p.facing = dir;
	const spd = speedOf(p);
	const dx = dir * spd * capped;
	p.moving = dir !== 0;
	p.anim += p.moving ? capped : capped * .35;
	world.lastSpeed = Math.abs(dir) * spd;
	if (p.inCave) p.caveX = clamp(p.caveX + dx, .4, 22);
	else p.x = clamp(p.x + dx, 1, 240);
	if (input.gun) gun(world);
	if (input.scratch) scratch(world);
	if (input.roar) roar(world);
	if (input.run) deathRun(world);
	if (input.beam) beam(world);
	if (input.interact) interact(world);
	movePeople(world, capped);
	for (const fx of world.fx) fx.life -= capped;
}
function clamp(v, a, b) {
	return Math.max(a, Math.min(b, v));
}
var walk_1_default$1 = "/assets/walk-1-CyFw2Sxf.png";
var walk_2_default$1 = "/assets/walk-2-Dqyu1tF-.png";
var walk_3_default$1 = "/assets/walk-3-B8aRI3gH.png";
var walk_4_default$1 = "/assets/walk-4-bGafW2_y.png";
var idle_1_default$1 = "/assets/idle-1-DpmgVnUY.png";
var idle_2_default$1 = "/assets/idle-2-4OaoLzQG.png";
var idle_3_default$1 = "/assets/idle-3-D2Xov3RW.png";
var idle_4_default$1 = "/assets/idle-4-CJg-zjA2.png";
var walk_1_default = "/assets/walk-1-CyMzdbeK.png";
var walk_2_default = "/assets/walk-2-ByE6NfqX.png";
var walk_3_default = "/assets/walk-3-1Wm0X_VU.png";
var walk_4_default = "/assets/walk-4-Bv3QrUpM.png";
var idle_1_default = "/assets/idle-1-CMsUvPEF.png";
var idle_2_default = "/assets/idle-2-SbvPt5IK.png";
var idle_3_default = "/assets/idle-3-CWoEIWb9.png";
var idle_4_default = "/assets/idle-4-CAv-XfTm.png";
var fx_1_default = "data:image/png;base64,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";
var fx_2_default = "/assets/fx-2-fd0kQH1j.png";
var fx_3_default = "/assets/fx-3-DlLzs4gZ.png";
var fx_4_default = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAEwElEQVR4nO3YW2wUVQAG4P+cme7sTtttS+mCbS2UixBejCIYA7JIooYH8MUlImhMTNB4JzGG+OAGNVGe0BCDITFiJCayb/hgSBRYoqkXSLgTyyUsdG13u13Y2cvs7O7M8aG0gYQHU9F14f/eZubMzJlz/jlz5gBERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERERER/hwKEmve6cRBhvTxnw1vqoY2qOPeZtQCgwmG93vX7vxH1rsDtoq4/iwDU5L6uaIvTeilsFN1DSM21x49v9caLQSlEJTCsOT14YiD5x/7HEK/Vp/b1c0e8EQqQAvAAQC3e1FTNi6VNjhcsNR+/15iOQDFjJltSW4/deIpCVF4Pg2fjZbt18QKBo/G61L+eGjoAB8NhfTQeUgIxdxCfGhVklZUZ3hc01ZPQizBbSkCoDO9qYE+5f8sHmUxyrDf/9VgUSgoIL7/wzfU+IU4YZz85oJJKALtuur6aHFDWSYTTAlgJxOFdD84tR51Gc0d8AuxFG15qClhb8umuitk0ch+CJ5VauMTTQu1KdJZRHQ0JaZuy5lQTvtzoNWSrenGkmjarLSvssrezLb37DQWIRu7IqWroEcCev/41p9A+4NlDazX/yGxDH4MbtJS+QAq9V2pebzvcOfOg2YA3VkYgUZ7tprJQHX60LOlDMZevCdd4Nme/b2Qc4221750CICAAtRcRbXUoON1T5lxpWqtN0+lyzeaLbk37PXB810EViWg42RG6Zjt2R+Kra/Vui6lq6AD4m50derkCveoCxcuAytdUaIamLXsAogB4s0PQ1zwN9+oQ5OlLqpJLqMx5TeLBHq/nvbXVYMoxkLQ68eOpTUOHh78UEL+oSERDLOZG5s3ULbv0nazVOqR0u2VbzZRtFUjL+xnAcgz0+pxAcZvp8/cDeLTebTFVDR2AWslvleBuFG5Q91WXzm+S57d5mSIqPwxCM2ZBlVLwAgdQjl/wRG+H17JxlS6O57/1D6b82PL9U5cDvs1S+q9ox5J2btA6BQCIxTwAEOd3OLnuV1e3pNJ5e07HTDtrrNBspbwmYwAAMLS97AeeV4s2T6tfC/xzDR2AqtW+JjjS9dP4pEzC6l213Jd3Volk1fD8uoZaQbju6Zr/aFF3kpD2LMup+c0T04bz+/HbxV9Do7mili8kfNa+IxPXvHEe0PbnZ2MAgIu4DGDPjfeeKCfObM/+N0/777gjJoEKYR2IewLSK3Z+1O01X3nF0N13bbdQDfqlr+gYQznL25nOnvumG6HMDMQKAFC5/zlbKpzUFpQfQTotRPzmdQA12T5RgfAhCQCIr5z8C5go08iTx4YOwF5EtHWIuRPbChFNIOYmOqPd3f1HzukKpjXa97FsV9tbT3yeHl/+AVQkoiG9SDjpRD8A+M/uPtfoHTlVDR2AW5lY4Kk+/PgXutO8LDccuiBF9YXWkb4x4IwQiHm4Czv6rjK+xAtkpn3YU5r1Yjbdt+Ge8f03B14hKifKEhEREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREd0+fwECtNqM88fvHwAAAABJRU5ErkJggg==";
var single_1_default$1 = "/assets/single-1-B_pVBmk3.png";
var single_1_default = "/assets/single-1-CcIoigw6.png";
var humanWalk = [
	walk_1_default$1,
	walk_2_default$1,
	walk_3_default$1,
	walk_4_default$1
];
var humanIdle = [
	idle_1_default$1,
	idle_2_default$1,
	idle_3_default$1,
	idle_4_default$1
];
var kaijuWalk = [
	walk_1_default,
	walk_2_default,
	walk_3_default,
	walk_4_default
];
var kaijuIdle = [
	idle_1_default,
	idle_2_default,
	idle_3_default,
	idle_4_default
];
var beamFrames = [
	fx_1_default,
	fx_2_default,
	fx_3_default,
	fx_4_default
];
var caveSprite = single_1_default$1;
var fossilSprite = single_1_default;
var cache = /* @__PURE__ */ new Map();
function loadImage(src) {
	let img = cache.get(src);
	if (!img) {
		img = new Image();
		img.src = src;
		cache.set(src, img);
	}
	return img;
}
var emptyInput = () => ({
	left: false,
	right: false,
	gun: false,
	scratch: false,
	roar: false,
	run: false,
	beam: false,
	interact: false
});
function ReptaGame() {
	const canvasRef = (0, import_react.useRef)(null);
	const worldRef = (0, import_react.useRef)(createWorld());
	const keysRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const holdRef = (0, import_react.useRef)({
		left: false,
		right: false
	});
	const edgeRef = (0, import_react.useRef)(emptyInput());
	const hudRef = (0, import_react.useRef)(null);
	const noteRef = (0, import_react.useRef)(null);
	const [phase, setPhase] = (0, import_react.useState)("title");
	const [morph, setMorph] = (0, import_react.useState)("human");
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const world = worldRef.current;
		let raf = 0;
		let last = performance.now();
		let ppm = 56;
		let hudTick = 0;
		let deadSent = false;
		let morphSent = "human";
		const trees = Array.from({ length: 28 }, (_, i) => ({
			x: 4 + i * 8.2,
			h: 6 + i * 17 % 5
		}));
		const paintHud = () => {
			const el = hudRef.current;
			const note = noteRef.current;
			if (!el || !note) return;
			const p = world.player;
			const form = p.form === "human" ? "인간" : "레프타";
			const where = p.inCave ? `동굴 ${stepsToFossil(p.caveX)}걸음` : `숲 ${Math.round(p.x)}m`;
			el.textContent = `${form}  체력 ${Math.ceil(p.hp)}/${p.maxHp}  속도 ${speedOf(p)}  키 ${sizeOf(p)}m  ${where}`;
			note.textContent = world.note;
		};
		const frameOf = (moving, anim, idle, walk) => {
			const list = moving ? walk : idle;
			return loadImage(list[Math.floor(anim / (moving ? .11 : .22)) % list.length] ?? list[0]);
		};
		const resize = () => {
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			const w = canvas.clientWidth;
			const h = canvas.clientHeight;
			canvas.width = Math.max(1, Math.floor(w * dpr));
			canvas.height = Math.max(1, Math.floor(h * dpr));
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		const drawActor = (img, sx, ground, height, facing) => {
			if (!img.complete || img.naturalWidth === 0) return;
			const w = height * (img.naturalWidth / img.naturalHeight);
			ctx.save();
			ctx.translate(sx, ground);
			ctx.scale(facing, 1);
			ctx.drawImage(img, -w * .5, -height, w, height);
			ctx.restore();
		};
		const loop = (now) => {
			const dt = Math.min(.05, (now - last) / 1e3);
			last = now;
			const keys = keysRef.current;
			const hold = holdRef.current;
			const edge = edgeRef.current;
			const input = {
				left: hold.left || keys.has("KeyA") || keys.has("ArrowLeft"),
				right: hold.right || keys.has("KeyD") || keys.has("ArrowRight"),
				gun: edge.gun,
				scratch: edge.scratch,
				roar: edge.roar,
				run: edge.run,
				beam: edge.beam,
				interact: edge.interact
			};
			edge.gun = edge.scratch = edge.roar = edge.run = edge.beam = edge.interact = false;
			step(world, dt, input);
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
			const targetPpm = p.form === "human" ? 56 : 22;
			ppm += (targetPpm - ppm) * Math.min(1, dt * 3);
			const focus = p.inCave ? p.caveX : p.x;
			const shake = p.shake > 0 ? Math.sin(now * .08) * 6 * p.shake : 0;
			const ground = h * .78;
			const toX = (meters) => (meters - focus) * ppm + w * .38 + shake;
			ctx.clearRect(0, 0, w, h);
			const sky = ctx.createLinearGradient(0, 0, 0, ground);
			sky.addColorStop(0, "#100e0c");
			sky.addColorStop(1, "#3a2c24");
			ctx.fillStyle = sky;
			ctx.fillRect(0, 0, w, ground);
			ctx.fillStyle = "#1a1613";
			ctx.fillRect(0, ground, w, h - ground);
			ctx.fillStyle = "#efe6d6";
			ctx.globalAlpha = .35;
			ctx.fillRect(0, ground, w, 2);
			ctx.globalAlpha = 1;
			if (p.inCave) {
				ctx.fillStyle = "#0c0b0a";
				ctx.fillRect(0, 0, w, h);
				ctx.fillStyle = "#2a211c";
				ctx.fillRect(0, ground, w, h - ground);
				const fossil = loadImage(fossilSprite);
				const fossilX = toX(FOSSIL_AT);
				if (fossil.complete && fossil.naturalWidth > 0) {
					const fh = 2.2 * ppm;
					const fw = fh * (fossil.naturalWidth / fossil.naturalHeight);
					ctx.drawImage(fossil, fossilX - fw * .5, ground - fh, fw, fh);
				}
				const exitX = toX(21.4);
				ctx.fillStyle = "#3a2c24";
				ctx.fillRect(exitX, ground - 70, 18, 70);
			} else {
				for (const tree of trees) {
					const tx = toX(tree.x);
					if (tx < -80 || tx > w + 80) continue;
					const th = tree.h * ppm * .55;
					ctx.fillStyle = "#171411";
					ctx.beginPath();
					ctx.moveTo(tx, ground - th);
					ctx.lineTo(tx - th * .28, ground);
					ctx.lineTo(tx + th * .28, ground);
					ctx.fill();
				}
				const cave = loadImage(caveSprite);
				const cx = toX(208);
				if (cave.complete && cave.naturalWidth > 0 && cx > -200 && cx < w + 200) {
					const ch = 7 * ppm;
					const cw = ch * (cave.naturalWidth / cave.naturalHeight);
					ctx.drawImage(cave, cx - cw * .5, ground - ch, cw, ch);
				}
				for (const person of world.people) {
					if (!person.alive) continue;
					const sx = toX(person.x);
					if (sx < -20 || sx > w + 20) continue;
					ctx.fillStyle = person.flash > 0 ? "#e07a3d" : person.hostile ? "#c45a3a" : "#cfc4b0";
					ctx.fillRect(sx - 4, ground - 16, 8, 16);
				}
			}
			const actorH = sizeOf(p) * ppm;
			const img = frameOf(p.moving, p.anim, p.form === "human" ? humanIdle : kaijuIdle, p.form === "human" ? humanWalk : kaijuWalk);
			const ax = toX(focus);
			if (p.beamLeft > 0) {
				const b = loadImage(beamFrames[Math.floor(now / 80) % beamFrames.length] ?? beamFrames[0]);
				const len = BEAM.range * ppm;
				const bh = Math.max(18, actorH * .18);
				if (b.complete && b.naturalWidth > 0) {
					ctx.save();
					ctx.translate(ax, ground - actorH * .62);
					ctx.scale(p.facing, 1);
					ctx.globalAlpha = .9;
					ctx.drawImage(b, sizeOf(p) * ppm * .2, -bh * .5, len, bh);
					ctx.restore();
				}
			}
			if (p.scratchLeft > 0) {
				ctx.strokeStyle = "#efe6d6";
				ctx.globalAlpha = p.scratchLeft / .28;
				ctx.lineWidth = 3;
				ctx.beginPath();
				const reach = SCRATCH.range * ppm;
				ctx.moveTo(ax, ground - actorH * .45);
				ctx.lineTo(ax + p.facing * reach, ground - actorH * .55);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
			if (p.roarLeft > 0 && !p.inCave) {
				ctx.strokeStyle = "#e07a3d";
				ctx.globalAlpha = Math.min(.55, p.roarLeft / ROAR.duration);
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(ax, ground - actorH * .5, Math.min(w, ROAR.range * ppm) * (1 - p.roarLeft / ROAR.duration), 0, Math.PI * 2);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
			ctx.save();
			if (p.flash > 0) ctx.globalAlpha = .72;
			drawActor(img, ax, ground + 2, actorH, p.facing);
			ctx.restore();
			if (++hudTick % 8 === 0) paintHud();
			raf = requestAnimationFrame(loop);
		};
		paintHud();
		raf = requestAnimationFrame(loop);
		const onKeyDown = (e) => {
			if (e.repeat) return;
			keysRef.current.add(e.code);
			const edge = edgeRef.current;
			if (e.code === "Space" || e.code === "Digit1") {
				e.preventDefault();
				if (world.player.form === "human") edge.gun = true;
				else edge.scratch = true;
			} else if (e.code === "Digit2") edge.roar = true;
			else if (e.code === "Digit3") edge.run = true;
			else if (e.code === "Digit4") edge.beam = true;
			else if (e.code === "KeyE") edge.interact = true;
		};
		const onKeyUp = (e) => {
			keysRef.current.delete(e.code);
		};
		const onBlur = () => keysRef.current.clear();
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		window.addEventListener("blur", onBlur);
		window.__controlsTest = {
			getX: () => world.player.inCave ? world.player.caveX : world.player.x,
			getSpeed: () => world.lastSpeed,
			getYaw: () => world.player.facing > 0 ? 0 : Math.PI,
			setKeys: (codes) => {
				world.started = true;
				keysRef.current = new Set(codes);
			}
		};
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
			window.removeEventListener("blur", onBlur);
			delete window.__controlsTest;
		};
	}, []);
	const poke = (key) => {
		edgeRef.current[key] = true;
	};
	const begin = () => {
		worldRef.current.started = true;
		setPhase("play");
	};
	const again = () => {
		restart(worldRef.current);
		setMorph("human");
		setPhase("play");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "relative h-dvh w-full overflow-hidden bg-bg text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: canvasRef,
				className: "absolute inset-0 h-full w-full touch-none"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-1 p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-end justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-2xl leading-none text-fg",
							children: "레프타"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: [
								"사람 ",
								700,
								"/",
								CAPACITY,
								" · 적대 ",
								50
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						ref: hudRef,
						className: "text-sm text-fg"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						ref: noteRef,
						className: "max-w-xl text-sm text-accent"
					})
				]
			}),
			phase === "title" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-0 z-20 flex items-end justify-center bg-bg/80 p-6 sm:items-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-lg bg-surface p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-3xl text-fg",
							children: "레프타"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm leading-relaxed text-muted",
							children: "인간으로 시작한다. 속도 10, 키 1.5m, 체력 10. 숲을 오른쪽으로 가면 동굴. 들어가 왼쪽으로 스무 걸음, 화석을 누르면 스케치의 거대 파충이 된다."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: begin,
							className: "mt-5 h-12 w-full rounded-lg bg-accent text-bg",
							children: "시작"
						})
					]
				})
			}) : null,
			phase === "dead" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-0 z-20 flex items-center justify-center bg-bg/80 p-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: again,
					className: "h-12 rounded-lg bg-accent px-6 text-bg",
					children: "다시"
				})
			}) : null,
			phase === "play" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 p-3 pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [morph === "human" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Act, {
						label: `총 ${GUN.damage}`,
						onPress: () => poke("gun")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Act, {
							label: "할퀴기",
							onPress: () => poke("scratch")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Act, {
							label: "포효",
							onPress: () => poke("roar")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Act, {
							label: "달리기",
							onPress: () => poke("run")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Act, {
							label: "광선",
							onPress: () => poke("beam")
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Act, {
						label: "조사",
						onPress: () => poke("interact")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hold, {
						label: "왼쪽",
						onDown: () => {
							holdRef.current.left = true;
						},
						onUp: () => {
							holdRef.current.left = false;
						}
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hold, {
						label: "오른쪽",
						onDown: () => {
							holdRef.current.right = true;
						},
						onUp: () => {
							holdRef.current.right = false;
						}
					})]
				})]
			}) : null
		]
	});
}
function Act({ label, onPress }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick: onPress,
		className: "h-12 min-w-16 rounded-lg bg-surface px-3 text-sm text-fg",
		children: label
	});
}
function Hold({ label, onDown, onUp }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		className: "h-14 flex-1 rounded-lg bg-surface text-fg",
		onPointerDown: (e) => {
			e.currentTarget.setPointerCapture(e.pointerId);
			onDown();
		},
		onPointerUp: onUp,
		onPointerCancel: onUp,
		onPointerLeave: onUp,
		children: label
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReptaGame, {});
}
export { Home as component };
