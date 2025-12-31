// --- 1. Text Animation Setup (Fix for unconnected stroke) ---
const setupText = () => {
  const texts = document.querySelectorAll('.text-path');
  texts.forEach(text => {
    // 文字長さを取得
    const len = text.getComputedTextLength();
    // 修正ポイント: 余裕を大幅に増やして (+300) 確実に最後まで繋がるようにする
    // 前回の+150でも環境によってはギリギリ足りない場合があるため倍増
    text.style.setProperty('--len', len + 300);
  });
};
// フォント読み込み完了を待つための遅延実行
setTimeout(setupText, 100);

// --- 2. Full Screen Fireworks System (Settings) ---
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
let cw = window.innerWidth;
let ch = window.innerHeight;

const resize = () => {
  cw = window.innerWidth;
  ch = window.innerHeight;
  canvas.width = cw;
  canvas.height = ch;
  // リサイズ時も再計算
  setupText();
};
window.addEventListener('resize', resize);
resize();

const PHYSICS = {
  gravity: 0.04,
  drag: 0.95,
  launchSpeed: 14
};

const COLORS = [
  '#ff0044', '#00ffdd', '#ffcc00', '#aa00ff', '#ffffff', '#ff6600'
];

// --- Particle & Firework Logic ---
class Particle {
  constructor(x, y, color, type = 'particle') {
    this.x = x;
    this.y = y;
    this.color = color;
    this.type = type;
    this.trail = [];

    if (type === 'missile') {
      // 画面外周から発射
      const side = Math.floor(Math.random() * 4);
      if (side === 0) { this.x = Math.random() * cw; this.y = ch; }
      else if (side === 1) { this.x = 0; this.y = Math.random() * ch; }
      else if (side === 2) { this.x = cw; this.y = Math.random() * ch; }
      else { this.x = Math.random() * cw; this.y = 0; }

      // 画面全体をターゲットに
      this.tx = Math.random() * cw;
      this.ty = Math.random() * ch;

      const angle = Math.atan2(this.ty - this.y, this.tx - this.x);
      const speed = PHYSICS.launchSpeed + Math.random() * 5;

      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.alpha = 1;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.alpha = 1;
      this.decay = Math.random() * 0.015 + 0.005;
    }
  }

  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 5) this.trail.shift();

    if (this.type === 'missile') {
      const dist = Math.hypot(this.tx - this.x, this.ty - this.y);
      if (dist < 30) return false;
      this.x += this.vx;
      this.y += this.vy;
    } else {
      this.vx *= PHYSICS.drag;
      this.vy *= PHYSICS.drag;
      this.vy += PHYSICS.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.alpha -= this.decay;
    }
    return this.alpha > 0;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.type === 'missile' ? 2.5 : 1.5, 0, Math.PI * 2);
    ctx.fill();

    if (this.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let p of this.trail) ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.type === 'missile' ? 2 : 0.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}

let projectiles = [];

const explode = (x, y, color) => {
  for (let i = 0; i < 100; i++) projectiles.push(new Particle(x, y, color, 'particle'));
};

const loop = () => {
  requestAnimationFrame(loop);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(0, 0, cw, ch);
  ctx.globalCompositeOperation = 'lighter';

  if (Math.random() < 0.15) {
    const col = COLORS[Math.floor(Math.random() * COLORS.length)];
    projectiles.push(new Particle(0, 0, col, 'missile'));
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (!p.update()) {
      if (p.type === 'missile') explode(p.x, p.y, p.color);
      projectiles.splice(i, 1);
    } else {
      p.draw();
    }
  }
};

loop();