// Tab Runner — an original offline endless-runner. No network, no assets, all canvas.

const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const W = cv.width, H = cv.height;
const GROUND = 214;               // y of ground line
const HI_KEY = "tabrunner_high";

let hi = parseInt(localStorage.getItem(HI_KEY) || "0", 10);

const player = { x: 70, y: GROUND, vy: 0, w: 42, h: 46, ducking: false, onGround: true };
const GRAV = 0.9, JUMP = -15, DUCK_H = 26;

let obstacles = [];
let state = "ready";              // ready | run | over
let score = 0, speed = 6, spawnIn = 60, frame = 0, night = false;

/* ---------- helpers ---------- */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
const palette = () => night
  ? { sky: "#1b1f2e", ground: "#3a4152", ink: "#e7ebf5", hero: "#38d0bd", obs: "#7c8bff", sub: "#8a90a0" }
  : { sky: "#fbfcfe", ground: "#c7cdd8", ink: "#2b2f3a", hero: "#22a596", obs: "#e0683c", sub: "#8a90a0" };

/* ---------- reset / start ---------- */
function reset() {
  obstacles = [];
  score = 0; speed = 6; spawnIn = 50; frame = 0; night = false;
  player.y = GROUND; player.vy = 0; player.ducking = false; player.onGround = true;
}
function start() { reset(); state = "run"; }

/* ---------- input ---------- */
function jump() {
  if (player.onGround) { player.vy = JUMP; player.onGround = false; }
}
function press() {
  if (state === "run") jump();
  else start();                    // ready or over -> (re)start
}
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); press(); }
  else if (e.code === "ArrowDown") { e.preventDefault(); if (state === "run") player.ducking = true; }
});
document.addEventListener("keyup", (e) => {
  if (e.code === "ArrowDown") player.ducking = false;
});
cv.addEventListener("mousedown", press);

/* ---------- spawning ---------- */
function spawn() {
  const roll = Math.random();
  if (roll < 0.28 && score > 200) {
    // flying bird — duck to pass
    obstacles.push({ type: "bird", x: W + 20, y: GROUND - 46, w: 40, h: 26, wing: 0 });
  } else {
    // ground obstacle (cactus-like) — jump to pass
    const h = 30 + Math.floor(Math.random() * 34);
    const w = 16 + Math.floor(Math.random() * 22);
    obstacles.push({ type: "cactus", x: W + 20, y: GROUND - h, w, h });
  }
  // gap scales a little tighter as you speed up, but always passable
  spawnIn = Math.max(28, Math.floor((70 + Math.random() * 60) - speed * 2));
}

/* ---------- update ---------- */
function update() {
  frame++;
  score += 0.25 + speed * 0.02;
  speed = 6 + score / 260;                     // gentle ramp
  night = Math.floor(score / 700) % 2 === 1;   // day/night cycle

  // player physics
  const targetH = player.ducking && player.onGround ? DUCK_H : 46;
  player.h = targetH;
  player.vy += GRAV;
  player.y += player.vy;
  if (player.y >= GROUND) { player.y = GROUND; player.vy = 0; player.onGround = true; }

  // obstacles
  if (--spawnIn <= 0) spawn();
  for (const o of obstacles) {
    o.x -= speed;
    if (o.type === "bird") o.wing = (o.wing + 0.2) % 2;
  }
  obstacles = obstacles.filter((o) => o.x + o.w > -10);

  // collision (AABB with forgiving padding)
  const pad = 6;
  const px = player.x + pad, py = player.y - player.h + pad;
  const pw = player.w - pad * 2, ph = player.h - pad * 2;
  for (const o of obstacles) {
    if (px < o.x + o.w && px + pw > o.x && py < o.y + o.h && py + ph > o.y) {
      gameOver();
      break;
    }
  }
}

function gameOver() {
  state = "over";
  if (score > hi) { hi = Math.floor(score); localStorage.setItem(HI_KEY, hi); }
}

/* ---------- draw ---------- */
function drawPlayer(p) {
  const c = palette();
  const top = p.y - p.h;
  ctx.fillStyle = c.hero;
  rr(p.x, top, p.w, p.h, 12); ctx.fill();
  // eye
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(p.x + p.w - 12, top + 14, 6, 0, 7); ctx.fill();
  ctx.fillStyle = "#1b1f2e";
  ctx.beginPath(); ctx.arc(p.x + p.w - 10, top + 14, 3, 0, 7); ctx.fill();
  // legs (simple run animation) only when on ground & running
  ctx.fillStyle = c.hero;
  if (state === "run" && p.onGround) {
    const swing = Math.floor(frame / 5) % 2 === 0;
    ctx.fillRect(p.x + 8, p.y - 6, 8, 6 + (swing ? 0 : 3));
    ctx.fillRect(p.x + p.w - 16, p.y - 6, 8, 6 + (swing ? 3 : 0));
  } else {
    ctx.fillRect(p.x + 8, p.y - 6, 8, 6);
    ctx.fillRect(p.x + p.w - 16, p.y - 6, 8, 6);
  }
}

function drawObstacle(o) {
  const c = palette();
  ctx.fillStyle = c.obs;
  if (o.type === "cactus") {
    rr(o.x, o.y, o.w, o.h, 5); ctx.fill();
    // a little arm
    rr(o.x - 5, o.y + o.h * 0.4, 6, 12, 3); ctx.fill();
    rr(o.x + o.w - 1, o.y + o.h * 0.25, 6, 12, 3); ctx.fill();
  } else {
    // bird: body + flapping wings
    rr(o.x, o.y + 8, o.w, 12, 6); ctx.fill();
    const up = o.wing < 1;
    ctx.beginPath();
    ctx.moveTo(o.x + 10, o.y + 12);
    ctx.lineTo(o.x + 22, o.y + (up ? -2 : 22));
    ctx.lineTo(o.x + 30, o.y + 12);
    ctx.closePath(); ctx.fill();
  }
}

function draw() {
  const c = palette();
  ctx.fillStyle = c.sky; ctx.fillRect(0, 0, W, H);
  // ground line
  ctx.strokeStyle = c.ground; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, GROUND + 1); ctx.lineTo(W, GROUND + 1); ctx.stroke();

  obstacles.forEach(drawObstacle);
  drawPlayer(player);

  // score
  ctx.fillStyle = c.ink;
  ctx.font = "bold 16px -apple-system, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(String(Math.floor(score)).padStart(5, "0"), W - 14, 26);
  ctx.fillStyle = c.sub;
  ctx.font = "12px -apple-system, Arial, sans-serif";
  ctx.fillText("HI " + String(hi).padStart(5, "0"), W - 80, 26);

  // overlays
  ctx.textAlign = "center";
  ctx.fillStyle = c.ink;
  if (state === "ready") {
    ctx.font = "bold 22px -apple-system, Arial, sans-serif";
    ctx.fillText("Tab Runner", W / 2, H / 2 - 8);
    ctx.font = "13px -apple-system, Arial, sans-serif";
    ctx.fillStyle = c.sub;
    ctx.fillText("Press Space or click to start", W / 2, H / 2 + 16);
  } else if (state === "over") {
    ctx.font = "bold 22px -apple-system, Arial, sans-serif";
    ctx.fillText("Game Over", W / 2, H / 2 - 8);
    ctx.font = "13px -apple-system, Arial, sans-serif";
    ctx.fillStyle = c.sub;
    ctx.fillText("Score " + Math.floor(score) + " · Space to try again", W / 2, H / 2 + 16);
  }
}

/* ---------- loop (fixed 60Hz timestep, refresh-rate independent) ---------- */
const STEP = 1000 / 60;
let last = 0, acc = 0;
function frameLoop(t) {
  const delta = last ? t - last : STEP;
  last = t;
  if (state === "run") {
    acc += delta;
    if (acc > 250) acc = 250;            // avoid spiral after tab was backgrounded
    while (acc >= STEP && state === "run") { update(); acc -= STEP; }
  } else {
    acc = 0;
  }
  draw();
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
