const gift = document.querySelector('.gift');
const box = document.querySelector('.box');
const tray = document.querySelector('.tray');
const openButton = document.querySelector('.action-open');
const replayButton = document.querySelector('.replay');
const surprise = document.querySelector('#surprise');
const title = document.querySelector('#gift-title');
const canvas = document.querySelector('.particles');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#ffc6a5', '#ff859a', '#fdf0be', '#f7a16b', '#c4b0fa', '#f9adc8'];
let frame = 0;
let burstTimer = 0;
let revealTimer = 0;

function openGift() {
  if (gift.dataset.state !== 'closed') return;

  gift.dataset.state = 'opening';
  openButton.disabled = true;
  if (motion.matches) {
    reveal();
    return;
  }
  burstTimer = window.setTimeout(burst, 155);
  revealTimer = window.setTimeout(reveal, 655);
}

function reveal() {
  gift.dataset.state = 'open';
  openButton.setAttribute('aria-expanded', 'true');
  openButton.hidden = true;
  surprise.hidden = false;
  replayButton.hidden = false;
  title.focus();
}

function resetGift() {
  stopBurst();
  gift.dataset.state = 'closed';
  surprise.hidden = true;
  replayButton.hidden = true;
  openButton.hidden = false;
  openButton.disabled = false;
  openButton.setAttribute('aria-expanded', 'false');
  openButton.focus();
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
  const reach = Math.min(bounds.width * .77, 320);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.scale(pixelRatio, pixelRatio);

  const particles = Array.from({ length: 64 }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = (.28 + Math.random() * .72) * reach;
    return {
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed - reach * .42,
      spin: (Math.random() - .5) * 11,
      size: 2 + Math.random() * 5,
      delay: index < 43 ? Math.random() * .085 : .085 + Math.random() * .14,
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

openButton.addEventListener('click', openGift);
box.addEventListener('click', openGift);
replayButton.addEventListener('click', resetGift);
motion.addEventListener('change', () => {
  if (!motion.matches) return;
  stopBurst();
  if (gift.dataset.state === 'opening') {
    clearTimeout(burstTimer);
    clearTimeout(revealTimer);
    reveal();
  }
});
