const gift = document.querySelector('.gift');
const stage = document.querySelector('.stage');
const box = document.querySelector('.box');
const wrapping = document.querySelector('.wrapping');
const lid = document.querySelector('.lid');
const insert = document.querySelector('.insert');
const artwork = document.querySelector('.game-art');
const coverFallback = document.querySelector('.cover-fallback');
const interaction = document.querySelector('.interaction');
const surprise = document.querySelector('#surprise');
const canvas = document.querySelector('.particles');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sparkleColors = ['#fff8e4', '#ffdb69', '#e778a7', '#fff0a7'];
const confettiColors = ['#d4568d', '#fbadcc', '#f8ce59', '#76b38f', '#538d7c', '#fff5db'];
const easeOut = getComputedStyle(gift).getPropertyValue('--ease-out').trim();
let frame = 0;
let burstTimer = 0;
let phaseTimer = 0;
let wrapTimer = 0;
let impactAnimation;
let wrapHits = 0;
let wrapPhase = 0;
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

function finishArrival() {
  delete gift.dataset.entering;
}

function advance() {
  if (!canInteract()) return;
  finishArrival();

  if (gift.dataset.state === 'ready') {
    turnToFront(false);
  } else if (wrapHits < 3) {
    wrapHits++;
    if (!wrapTimer) playWrapPhase();
  }
}

function playWrapPhase() {
  wrapPhase++;
  gift.dataset.taps = wrapPhase;
  if (wrapPhase === 3) {
    turnToFront(true);
    return;
  }

  const firstPull = wrapPhase === 1;
  interaction.setAttribute('aria-label', firstPull ? 'Soltar la cinta' : 'Abrir el papel');
  interaction.setAttribute('aria-description', firstPull ? 'Quedan dos toques para desenvolver el regalo.' : 'Queda un toque para desenvolver el regalo.');
  if (motion.matches) return;

  nudgeBox(firstPull ? 5 : -8, 260);
  wrapTimer = window.setTimeout(continueWrapping, firstPull ? 235 : 465);
}

function continueWrapping() {
  clearTimeout(wrapTimer);
  wrapTimer = 0;
  while (wrapPhase < wrapHits && !wrapTimer) playWrapPhase();
}

function turnToFront(wrapped) {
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

function nudgeBox(kick, duration) {
  impactAnimation?.cancel();
  impactAnimation = box.animate?.([
    { translate: '0px 0px', scale: '1' },
    { translate: `${kick}px ${-Math.abs(kick) * .55}px`, scale: '.985 1.032', offset: .21 },
    { translate: `${-kick * .25}px 2px`, scale: '1.022 .988', offset: .53 },
    { translate: '0px 0px', scale: '1' },
  ], { duration, easing: easeOut });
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
  stopBurst();
  gift.dataset.state = 'opening';
  if (motion.matches) {
    reveal();
    return;
  }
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
  if (!motion.matches) {
    nudgeBox(-4, 380);
    burst('cover', box);
  }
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
  if (!motion.matches) burstTimer = window.setTimeout(() => burst('note', surprise), 165);
}

function stopBurst() {
  cancelAnimationFrame(frame);
  canvas.width = 0;
  canvas.height = 0;
}

function drawBeams(context, rays, x, y, reach, elapsed) {
  const sweep = 1 - Math.exp(-7 * elapsed);
  const brightness = Math.min(1, elapsed * 16) * Math.max(0, 1 - elapsed / 1.03) ** 1.6;
  if (!brightness) return;

  context.save();
  context.translate(x, y);
  context.globalAlpha = brightness;

  for (const ray of rays) {
    context.save();
    context.rotate(ray.angle + elapsed * .14);
    const length = ray.length * (.28 + sweep * .72);
    const start = reach * .26;
    context.fillStyle = ray.color;
    context.beginPath();
    context.moveTo(start, 0);
    context.lineTo(length * .88, -ray.width);
    context.lineTo(length, ray.width * .38);
    context.closePath();
    context.fill();
    context.fillStyle = '#fff8db';
    context.beginPath();
    context.moveTo(start + reach * .1, 0);
    context.lineTo(length * .7, -ray.width * .4);
    context.lineTo(length * .94, ray.width * .25);
    context.fill();
    context.restore();
  }
  context.restore();
}

function burst(kind, anchor) {
  if (motion.matches) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  stopBurst();
  const bounds = canvas.getBoundingClientRect();
  const origin = anchor.getBoundingClientRect();
  const x = origin.left + origin.width / 2 - bounds.left;
  const y = origin.top + origin.height * .5 - bounds.top;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  const cover = kind === 'cover';
  const reach = Math.min(bounds.width * (cover ? .78 : .8), cover ? 455 : 465);
  const colors = cover ? sparkleColors : confettiColors;
  const rays = cover ? Array.from({ length: 14 }, (_, index) => ({
    angle: index * Math.PI / 7 + Math.random() * .18,
    length: reach * (1.04 + Math.random() * .8),
    width: 8 + Math.random() * 23,
    color: ['#ffd86c', '#fff8dd', '#f9a5c5'][index % 3],
  })) : [];
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.scale(pixelRatio, pixelRatio);

  const particles = Array.from({ length: cover ? 38 : 82 }, (_, index) => {
    const side = index % 2 ? 1 : -1;
    const angle = cover ? Math.random() * Math.PI * 2 : -(.52 + Math.random() * 1.04);
    const speed = (.42 + Math.random() * .58) * reach;
    return {
      x: cover ? 0 : side * origin.width * .31,
      dx: Math.cos(angle) * speed * (cover ? 1 : side * .82),
      dy: Math.sin(angle) * speed - reach * (cover ? .2 : .13),
      spin: (Math.random() - .5) * 14,
      size: 2 + Math.random() * (cover ? 8 : 6),
      delay: Math.random() * (cover ? .31 : .22),
      life: .64 + Math.random() * (cover ? .6 : 1.15),
      color: colors[index % colors.length],
    };
  });
  const started = performance.now();

  function draw(now) {
    const elapsed = (now - started) / 1000;
    context.clearRect(0, 0, bounds.width, bounds.height);
    if (cover) drawBeams(context, rays, x, y, reach, elapsed);
    for (const particle of particles) {
      const age = elapsed - particle.delay;
      if (age < 0 || age >= particle.life) continue;

      const progress = age / particle.life;
      const travel = 1 - Math.exp(-(cover ? 3.1 : 3.9) * age);
      context.save();
      context.translate(x + particle.x + particle.dx * travel, y + particle.dy * travel + age * age * (cover ? 40 : 146));
      context.rotate(particle.spin * age);
      context.globalAlpha = Math.min(1, (1 - progress) * 2.7);
      context.fillStyle = particle.color;
      context.beginPath();
      if (cover) {
        const size = particle.size * (1 + .27 * Math.sin(age * 18));
        context.moveTo(0, -size * 1.6);
        context.quadraticCurveTo(size * .12, -size * .14, size, 0);
        context.quadraticCurveTo(size * .12, size * .14, 0, size * 1.6);
        context.quadraticCurveTo(-size * .12, size * .14, -size, 0);
        context.quadraticCurveTo(-size * .12, -size * .14, 0, -size * 1.6);
      } else {
        const width = particle.size * (.32 + .68 * Math.abs(Math.cos(age * 12 + particle.spin)));
        context.rect(-width / 2, -particle.size * .7, width, particle.size * 1.4);
      }
      context.fill();
      context.restore();
    }

    if (elapsed < (cover ? 1.55 : 2.05)) {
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
  finishArrival();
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
  if (event.key.startsWith('Arrow')) finishArrival();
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
box.addEventListener('animationend', event => {
  if (event.animationName === 'package-drop') finishArrival();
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
if (motion.matches) finishArrival();

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  finishArrival();
  continueWrapping();
  impactAnimation?.cancel();
  clearTimeout(burstTimer);
  stopBurst();
  showCover();
  reveal();
});
