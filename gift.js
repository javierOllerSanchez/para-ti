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
const colors = ['#da5485', '#fff8ec', '#f287b5', '#ffd0e1', '#e4aa54', '#fff0a7'];
const easeOut = getComputedStyle(gift).getPropertyValue('--ease-out').trim();
let frame = 0;
let burstTimer = 0;
let phaseTimer = 0;
let impactAnimation;
let wrapHits = 0;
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

function advance(point) {
  if (!canInteract()) return;

  const wrapped = gift.dataset.state === 'wrapped';
  if (wrapped) {
    wrapHits++;
    gift.dataset.taps = wrapHits;
    hitWrap(point);
    if (wrapHits < 3) {
      interaction.setAttribute('aria-label', wrapHits === 1 ? 'Rasgar el papel' : 'Quitar el papel');
      interaction.setAttribute('aria-description', wrapHits === 1 ? 'Quedan dos toques para desenvolver el regalo.' : 'Queda un toque para desenvolver el regalo.');
      return;
    }
  }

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

function hitWrap(point) {
  if (motion.matches) return;

  impactAnimation?.cancel();
  const sideways = wrapHits === 2 ? -1 : 1;
  const kick = 4 + wrapHits * 3;
  impactAnimation = box.animate?.([
    { translate: '0px 0px', scale: '1' },
    { translate: `${sideways * kick}px ${-kick * .38}px`, scale: `${1 - wrapHits * .019} ${1 + wrapHits * .014}`, offset: .19 },
    { translate: `${-sideways * kick * .36}px 2px`, scale: '1.018 .984', offset: .54 },
    { translate: '0px 0px', scale: '1' },
  ], { duration: 205 + wrapHits * 35, easing: easeOut });
  burst({ hit: wrapHits, point });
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
  burstTimer = window.setTimeout(() => burst({ finale: true }), 200);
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

function drawBeams(context, rays, x, y, reach, elapsed) {
  const sweep = 1 - Math.exp(-7 * elapsed);
  const brightness = Math.min(1, elapsed * 18) * Math.max(0, 1 - elapsed / .86) ** 2;
  if (!brightness) return;

  context.save();
  context.translate(x, y);
  context.globalAlpha = brightness;
  const glow = context.createRadialGradient(0, 0, 3, 0, 0, reach * .64);
  glow.addColorStop(0, '#fffce7');
  glow.addColorStop(.24, '#ffe7a0cc');
  glow.addColorStop(.54, '#ffd79b68');
  glow.addColorStop(1, '#ffc28700');
  context.fillStyle = glow;
  context.fillRect(-reach, -reach, reach * 2, reach * 2);

  for (const ray of rays) {
    context.save();
    context.rotate(ray.angle + elapsed * .14);
    const length = ray.length * (.28 + sweep * .72);
    const band = context.createLinearGradient(0, 0, length, 0);
    band.addColorStop(0, '#fffae5ef');
    band.addColorStop(.43, ray.color);
    band.addColorStop(1, '#fff1c000');
    context.fillStyle = band;
    context.beginPath();
    context.moveTo(6, -2);
    context.lineTo(length, -ray.width);
    context.lineTo(length * .94, ray.width * .38);
    context.closePath();
    context.fill();
    context.restore();
  }
  context.restore();
}

function burst({ hit = 0, point, finale = false }) {
  if (motion.matches) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  stopBurst();
  const bounds = canvas.getBoundingClientRect();
  const origin = (finale ? tray : box).getBoundingClientRect();
  const tappedObject = point && point.x >= origin.left && point.x <= origin.right &&
    point.y >= origin.top && point.y <= origin.bottom;
  const x = (tappedObject ? point.x : origin.left + origin.width * .5) - bounds.left;
  const y = (tappedObject ? point.y : origin.top + origin.height * .48) - bounds.top;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  const reach = finale ? Math.min(bounds.width * .74, 430) : 33 + hit * 24;
  const rays = finale ? Array.from({ length: 12 }, (_, index) => ({
    angle: index * Math.PI / 6 + Math.random() * .22,
    length: reach * (.94 + Math.random() * .75),
    width: 7 + Math.random() * 22,
    color: ['#ffda78bf', '#fff3c2db', '#ffd1dbc9'][index % 3],
  })) : [];
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.scale(pixelRatio, pixelRatio);

  const particles = Array.from({ length: finale ? 76 : 7 + hit * 8 }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = (.28 + Math.random() * .72) * reach;
    return {
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed - reach * (finale ? .47 : .12),
      spin: (Math.random() - .5) * 11,
      size: 1.5 + Math.random() * (finale ? 6.7 : 3.8),
      delay: Math.random() * (finale ? .24 : .06),
      life: finale ? .68 + Math.random() * .68 : .27 + Math.random() * .24,
      color: colors[index % colors.length],
      petal: finale && index % 4 === 0,
      sparkle: index % 3 === 0,
    };
  });
  const started = performance.now();

  function draw(now) {
    const elapsed = (now - started) / 1000;
    context.clearRect(0, 0, bounds.width, bounds.height);
    if (finale) drawBeams(context, rays, x, y, reach, elapsed);
    const ripple = elapsed / (finale ? .58 : .3);
    if (ripple < 1) {
      context.globalAlpha = (1 - ripple) * (finale ? .65 : .46);
      context.strokeStyle = finale ? '#fff6cf' : '#fff1ec';
      context.lineWidth = finale ? 3 : 1.6;
      context.beginPath();
      context.arc(x, y, 5 + reach * .63 * (1 - (1 - ripple) ** 2), 0, 2 * Math.PI);
      context.stroke();
      context.globalAlpha = 1;
    }
    for (const particle of particles) {
      const age = elapsed - particle.delay;
      if (age < 0 || age >= particle.life) continue;

      const progress = age / particle.life;
      const travel = 1 - Math.exp(-(finale ? 3.1 : 5.2) * age);
      context.save();
      context.translate(x + particle.dx * travel, y + particle.dy * travel + age * age * (finale ? 166 : 82));
      context.rotate(particle.spin * age);
      context.globalAlpha = Math.min(1, (1 - progress) * 2.7);
      context.fillStyle = particle.color;
      context.beginPath();
      if (particle.petal) {
        context.ellipse(0, 0, particle.size * 1.15, particle.size * .52, .45, 0, Math.PI * 2);
      } else if (particle.sparkle) {
        const size = particle.size * (1 + .21 * Math.sin(age * 21));
        context.moveTo(0, -size * 1.6);
        context.quadraticCurveTo(size * .12, -size * .14, size, 0);
        context.quadraticCurveTo(size * .12, size * .14, 0, size * 1.6);
        context.quadraticCurveTo(-size * .12, size * .14, -size, 0);
        context.quadraticCurveTo(-size * .12, -size * .14, 0, -size * 1.6);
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

    if (elapsed < (finale ? 1.65 : .58)) {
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
  if (tap) advance({ x: event.clientX, y: event.clientY });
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
  impactAnimation?.cancel();
  clearTimeout(burstTimer);
  stopBurst();
  showCover();
  reveal();
});
