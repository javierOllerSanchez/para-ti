const gift = document.querySelector('.gift');
const stage = document.querySelector('.stage');
const box = document.querySelector('.box');
const tray = document.querySelector('.tray');
const wrapping = document.querySelector('.wrapping');
const lid = document.querySelector('.lid');
const insert = document.querySelector('.insert');
const artwork = document.querySelector('.game-art');
const coverFallback = document.querySelector('.cover-fallback');
const interaction = document.querySelector('.interaction');
const surprise = document.querySelector('#surprise');
const canvas = document.querySelector('.particles');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#f782a1', '#fff8ec', '#e77fa5', '#fcbed2', '#d2ab82', '#f9dee4'];
let frame = 0;
let burstTimer = 0;
let phaseTimer = 0;
let drag = null;
let yaw = -28;
let pitch = 11;

function canInteract() {
  return gift.dataset.state === 'wrapped' || gift.dataset.state === 'ready';
}

function rotate(nextPitch, nextYaw) {
  pitch = Math.max(-48, Math.min(48, nextPitch));
  yaw = nextYaw;
  box.style.setProperty('--pitch', `${pitch}deg`);
  box.style.setProperty('--yaw', `${yaw}deg`);
}

function advance() {
  if (!canInteract()) return;

  const wrapped = gift.dataset.state === 'wrapped';
  const front = wrapped ? -28 : -8;
  const frontYaw = front + Math.round((yaw - front) / 360) * 360;
  const needsTurn = Math.abs(yaw - frontYaw) > 54 || Math.abs(pitch) > 32;
  rotate(wrapped ? 11 : 4, frontYaw);
  interaction.setAttribute('aria-disabled', 'true');
  if (needsTurn && !motion.matches) {
    gift.dataset.state = 'positioning';
    phaseTimer = window.setTimeout(wrapped ? unwrap : openCase, 425);
  } else {
    (wrapped ? unwrap : openCase)();
  }
}

function unwrap() {
  gift.dataset.state = 'unwrapping';
  if (motion.matches) {
    showCover();
  } else {
    phaseTimer = window.setTimeout(showCover, 820);
  }
}

function openCase() {
  gift.dataset.state = 'opening';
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
  interaction.setAttribute('aria-label', 'Abrir la caja de Rayman Legends Retold');
  interaction.setAttribute('aria-description', 'Arrastra o usa las flechas para girar la caja. Pulsa Intro o Espacio para abrirla.');
  interaction.removeAttribute('aria-disabled');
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
  interaction.hidden = true;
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

interaction.addEventListener('pointerdown', event => {
  if (!canInteract() || !event.isPrimary || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, pitch, yaw, moved: false };
  interaction.setPointerCapture(event.pointerId);
});
interaction.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  drag.moved = true;
  box.dataset.dragging = '';
  rotate(drag.pitch - dy * .46, drag.yaw + dx * .98);
});
function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const tap = event.type === 'pointerup' && !drag.moved &&
    Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8;
  drag = null;
  delete box.dataset.dragging;
  if (tap) advance();
}
interaction.addEventListener('pointerup', endDrag);
interaction.addEventListener('pointercancel', endDrag);
interaction.addEventListener('lostpointercapture', endDrag);
interaction.addEventListener('click', event => {
  if (event.detail === 0 && !drag) advance();
});
interaction.addEventListener('keydown', event => {
  if (!canInteract()) return;
  switch (event.key) {
    case 'Enter':
    case ' ':
      if (!event.repeat) advance();
      break;
    case 'ArrowLeft':
      rotate(pitch, yaw - 26);
      break;
    case 'ArrowRight':
      rotate(pitch, yaw + 26);
      break;
    case 'ArrowUp':
      rotate(pitch - 17, yaw);
      break;
    case 'ArrowDown':
      rotate(pitch + 17, yaw);
      break;
    default:
      return;
  }
  event.preventDefault();
});
wrapping.addEventListener('animationend', event => {
  if (event.animationName === 'peel-right') showCover();
});
lid.addEventListener('transitionend', event => {
  if (event.target === lid && event.propertyName === 'transform') reveal();
});
function showCoverFallback() {
  artwork.hidden = true;
  coverFallback.hidden = false;
}
artwork.addEventListener('error', showCoverFallback);
if (artwork.complete && !artwork.naturalWidth) showCoverFallback();

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  clearTimeout(burstTimer);
  stopBurst();
  showCover();
  reveal();
});
