const find = selector => document.querySelector(selector);
const filters = find('.filters');
const papers = [...document.querySelectorAll('article')];
filters.hidden = false;
function selectGroup(group) {
  for (const button of filters.children) {
    button.setAttribute('aria-pressed', button.dataset.group === group);
  }
  for (const paper of papers) {
    paper.hidden = group !== 'all' && !paper.dataset.topics.split(' ').includes(group);
  }
  find('sup').textContent = String(papers.filter(p => !p.hidden).length).padStart(2, '0');
}
filters.addEventListener('click', event => {
  if (event.target.dataset.group) selectGroup(event.target.dataset.group);
});
window.addEventListener('hashchange', () => {
  const paper = papers.find(p => '#' + p.id === location.hash);
  if (paper?.hidden) {
    selectGroup('all');
    paper.scrollIntoView();
  }
});

const dialog = find('dialog');
const content = find('.content');
const copy = find('.copy');
const original = find('.original');
function showDetails(paper, citation) {
  const name = paper.querySelector('h3').textContent.split(':')[0];
  find('#dialog-title').textContent = name + (citation ? ' · BibTeX' : '');
  dialog.classList.toggle('citation', citation);
  copy.hidden = !citation;
  original.hidden = citation;
  if (citation) {
    const pre = document.createElement('pre');
    pre.textContent = paper.querySelector('template').content.textContent.trim();
    copy.textContent = 'Copy BibTeX';
    content.replaceChildren(pre);
  } else {
    const image = paper.querySelector('img').cloneNode();
    image.loading = 'eager';
    original.href = image.src;
    content.replaceChildren(image);
  }
  dialog.showModal();
}
if (dialog.showModal) {
  for (const paper of papers) {
    const cite = paper.querySelector('.cite');
    if (cite) {
      cite.hidden = false;
      cite.addEventListener('click', () => showDetails(paper, true));
    }
    paper.querySelector('.figure').addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      showDetails(paper, false);
    });
  }
  find('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(content.textContent);
      copy.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(content);
      copy.textContent = 'Text selected · Copy manually';
    }
  });
}

// A tube of moving points wound around a trefoil.
function drawOrbit() {
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = find('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI} = Math;
  const tau = PI * 2;
  const tracks = 28;
  const samples = 208;
  let width, height, paused = reduced.matches, visible = false;
  let frame, last = 0, time = 0;

  function paint() {
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width / 7.6, height / 6.15);
    const angle = .24 + .16 * sin(time * .27);
    const tilt = .54 + .22 * cos(time * .31);
    const dot = Math.min(1, scale / 50);
    ctx.save();
    ctx.translate(width / 2, height * .51);
    ctx.rotate(-.22);
    for (let r = 0; r < tracks; r++) {
      const phase = tau * r / tracks;
      const hue = 214 + 24 * cos(phase + time * .25);
      const color = 'hsl(' + hue + ', 82%, 46%)';
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.beginPath();
      const points = [];
      for (let i = 0; i <= samples; i++) {
        const t = tau * i / samples + time * .12 + r * .001;
        const twist = phase + 2 * t + time * .24;
        const radius = 2 + .44 * cos(twist);
        const x = sin(t) + radius * sin(2*t);
        const y = cos(t) - radius * cos(2*t);
        const z = -sin(3*t) + .5 * sin(twist);
        const u = x * cos(angle) + z * sin(angle);
        const v = z * cos(angle) - x * sin(angle);
        const depth = v * cos(tilt) + y * sin(tilt);
        const px = scale * u;
        const py = scale * .86 * (y * cos(tilt) - v * sin(tilt));
        ctx.lineTo(px, py);
        points.push([px, py, depth]);
      }
      ctx.globalAlpha = .135;
      ctx.lineWidth = .65;
      ctx.stroke();
      for (let i = 0; i < samples; i++) {
        const [x, y, depth] = points[i];
        const pulse = (i + r * 13) % 79 === 0;
        ctx.globalAlpha = Math.min(.98, .52 + depth * .17 + (pulse ? .3 : 0));
        ctx.beginPath();
        ctx.arc(x, y, dot * (1.07 + depth * .24 + (pulse ? 1.4 : 0)), 0, tau);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function tick(now) {
    if (now - last >= 40) {
      time += Math.min(65, now - last) / 1000;
      last = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    motion.classList.toggle('play', paused);
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', () => { paused = reduced.matches; refresh(); });
  motion.addEventListener('click', () => { paused = !paused; refresh(); });
  motion.hidden = false;
  refresh();
}
drawOrbit();
