const gift = document.querySelector('.gift');
const stage = document.querySelector('.stage');
const box = document.querySelector('.box');
const tray = document.querySelector('.tray');
const wrapping = document.querySelector('.wrapping');
const lid = document.querySelector('.lid');
const insert = document.querySelector('.insert');
const artwork = document.querySelector('.game-art');
const action = document.querySelector('.action');
const surprise = document.querySelector('#surprise');
const canvas = document.querySelector('.particles');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#ffc6a5', '#ff859a', '#fdf0be', '#f7a16b', '#c4b0fa', '#f9adc8'];
let frame = 0;
let burstTimer = 0;
let phaseTimer = 0;
let dragStart = null;
let lastPointerAction = -Infinity;

function advance() {
  if (gift.dataset.state === 'wrapped') {
    gift.dataset.state = 'unwrapping';
    action.disabled = true;
    if (motion.matches) {
      showCover();
    } else {
      phaseTimer = window.setTimeout(showCover, 820);
    }
    return;
  }
  if (gift.dataset.state !== 'ready') return;

  gift.dataset.state = 'opening';
  action.disabled = true;
  if (motion.matches) {
    reveal();
    return;
  }
  burstTimer = window.setTimeout(burst, 260);
  phaseTimer = window.setTimeout(reveal, 730);
}

function showCover() {
  if (gift.dataset.state !== 'unwrapping') return;
  clearTimeout(phaseTimer);
  wrapping.hidden = true;
  gift.dataset.state = 'ready';
  action.textContent = 'Abrir la caja';
  action.setAttribute('aria-label', 'Abrir la caja de Rayman Legends Retold');
  action.disabled = false;
  action.focus({ preventScroll: true });
}

function reveal() {
  if (gift.dataset.state !== 'opening') return;
  clearTimeout(phaseTimer);
  const origin = insert.getBoundingClientRect();
  const bounds = stage.getBoundingClientRect();
  surprise.style.setProperty('--note-x', `${origin.left + origin.width / 2 - bounds.left - bounds.width / 2}px`);
  surprise.style.setProperty('--note-y', `${origin.top + origin.height / 2 - bounds.top - bounds.height / 2}px`);
  surprise.style.setProperty('--note-scale', Math.min(1, origin.width / Math.min(288, bounds.width)));
  gift.dataset.state = 'open';
  action.hidden = true;
  surprise.hidden = false;
  surprise.focus({ preventScroll: true });
}

function stopBurst() {
  cancelAnimationFrame(frame);
  canvas.width = 0;
  canvas.height = 0;
}

function burst() {
  if (motion.matches) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  const bounds = canvas.getBoundingClientRect();
  const origin = tray.getBoundingClientRect();
  const x = origin.left + origin.width * .53 - bounds.left;
  const y = origin.top + origin.height * .5 - bounds.top;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const reach = Math.min(bounds.width * .55, 250);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.scale(pixelRatio, pixelRatio);

  const particles = Array.from({ length: 42 }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = (.28 + Math.random() * .72) * reach;
    return {
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed - reach * .42,
      spin: (Math.random() - .5) * 11,
      size: 2 + Math.random() * 5,
      delay: index < 28 ? Math.random() * .085 : .085 + Math.random() * .14,
      life: .65 + Math.random() * .46,
      color: colors[index % colors.length],
      petal: index % 3 === 0,
    };
  });
  const started = performance.now();

  function draw(now) {
    const elapsed = (now - started) / 1000;
    context.clearRect(0, 0, bounds.width, bounds.height);
    for (const particle of particles) {
      const age = elapsed - particle.delay;
      if (age < 0 || age >= particle.life) continue;

      const progress = age / particle.life;
      const travel = 1 - Math.exp(-3.3 * age);
      context.save();
      context.translate(x + particle.dx * travel, y + particle.dy * travel + age * age * 210);
      context.rotate(particle.spin * age);
      context.globalAlpha = Math.min(1, (1 - progress) * 2.7);
      context.fillStyle = particle.color;
      context.beginPath();
      if (particle.petal) {
        context.ellipse(0, 0, particle.size * 1.15, particle.size * .52, .45, 0, Math.PI * 2);
      } else {
        const size = particle.size * .63;
        context.moveTo(0, -size * 1.5);
        context.lineTo(size * .64, 0);
        context.lineTo(0, size * 1.5);
        context.lineTo(-size * .64, 0);
      }
      context.fill();
      context.restore();
    }

    if (elapsed < 1.35) {
      frame = requestAnimationFrame(draw);
    } else {
      stopBurst();
    }
  }

  frame = requestAnimationFrame(draw);
}

for (const target of [action, box]) {
  target.addEventListener('click', event => {
    if (event.detail === 0 || performance.now() - lastPointerAction > 400) advance();
  });
}
action.addEventListener('pointerup', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  if (!action.contains(document.elementFromPoint(event.clientX, event.clientY))) return;
  lastPointerAction = performance.now();
  advance();
});
box.addEventListener('pointerdown', event => {
  if ((gift.dataset.state === 'wrapped' || gift.dataset.state === 'ready') && event.isPrimary && event.button === 0) {
    dragStart = { id: event.pointerId, x: event.clientX };
    box.setPointerCapture(event.pointerId);
  }
});
box.addEventListener('pointerup', event => {
  if (dragStart?.id !== event.pointerId) return;
  const distance = Math.abs(event.clientX - dragStart.x);
  dragStart = null;
  const pullingPaper = distance >= 30 && gift.dataset.state === 'wrapped';
  const tappingBox = distance < 30 && event.pointerType === 'touch';
  if (!pullingPaper && !tappingBox) return;
  lastPointerAction = performance.now();
  advance();
});
box.addEventListener('pointercancel', () => {
  dragStart = null;
});
wrapping.addEventListener('animationend', event => {
  if (event.animationName === 'peel-right') showCover();
});
lid.addEventListener('transitionend', event => {
  if (event.target === lid && event.propertyName === 'transform') reveal();
});
artwork.addEventListener('error', () => {
  artwork.hidden = true;
});
if (artwork.complete && !artwork.naturalWidth) artwork.hidden = true;

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  clearTimeout(burstTimer);
  stopBurst();
  showCover();
  reveal();
});
