const find = selector => document.querySelector(selector);
const group = selector => [...document.querySelectorAll(selector)];
const shots = group('[data-shot]');
const modal = find('#gameplay-view');
const strip = find('.strip');
let current = shots.findIndex(button => button.matches('[aria-pressed=true]'));
function select(buttons, selected) {
  for (const button of buttons) button.setAttribute('aria-pressed', button === selected);
}
// Keep the browser's fading control gradient off the footage.
function clipPlayer(video) {
  const box = document.createElement('div');
  box.className = 'clip-player';
  box.innerHTML = `<div class="clip-bar">
    <button type="button">Play</button>
    <output aria-live="off">0:00</output>
    <input type="range" min="0" max="0" step="0.1" value="0" aria-label="Video position">
    <button type="button">Mute</button>
    <button type="button" aria-label="Full screen"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
  </div>`;
  box.prepend(video);
  const [toggle, mute, full] = box.querySelectorAll('button');
  const seek = box.querySelector('input');
  const time = box.querySelector('output');
  const clock = t => Math.floor(t/60) + ':' + String(Math.floor(t%60)).padStart(2,'0');
  video.onclick = toggle.onclick = () => video.paused ? video.play().catch(() => video.controls = true) : video.pause();
  video.onplay = () => toggle.textContent = 'Pause';
  video.onpause = () => toggle.textContent = 'Play';
  video.onloadedmetadata = () => seek.max = video.duration;
  video.ontimeupdate = () => {
    seek.value = video.currentTime;
    time.textContent = clock(video.currentTime);
    seek.setAttribute('aria-valuetext', time.textContent + ' of ' + clock(video.duration));
  };
  seek.oninput = () => video.currentTime = seek.valueAsNumber;
  mute.onclick = () => video.muted = !video.muted;
  video.onvolumechange = () => mute.textContent = video.muted ? 'Unmute' : 'Mute';
  full.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
  full.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.fullscreenEnabled) box.requestFullscreen();
    else video.webkitEnterFullscreen();
  };
  box.onfullscreenchange = () => full.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
  return box;
}

function renderShot(container, button, play = false) {
  const image = container.querySelector('img');
  const still = image.closest('button') || image;
  const previous = container.querySelector('video');
  if (previous) {
    previous.pause();
    previous.removeAttribute('src');
    previous.load();
    previous.closest('.clip-player').remove();
  }
  container.querySelector('.stamp').textContent = button.dataset.label || 'Real gameplay';
  still.hidden = !!button.dataset.video;
  const source = button.querySelector('img').dataset.full;
  if (!button.dataset.video) {
    image.src = source;
    image.alt = button.dataset.alt;
    return;
  }
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'none';
  video.poster = source;
  video.src = button.dataset.video;
  video.setAttribute('aria-label', button.dataset.alt);
  still.after(clipPlayer(video));
  if (play) video.play().catch(() => { /* Play remains available below the frame. */ });
}
function show(index) {
  current = (index + shots.length) % shots.length;
  const shot = shots[current];
  select(shots, shot);
  renderShot(modal.open ? modal : find('[data-gallery]'), shot, true);
  find('.controls .caption').textContent = shot.dataset.alt;
  find('.count').textContent = String(current + 1).padStart(2, '0') + ' / ' + shots.length;
  const buttonBox = shot.getBoundingClientRect();
  const box = strip.getBoundingClientRect();
  if (buttonBox.left < box.left || buttonBox.right > box.right)
    strip.scrollLeft += buttonBox.left - box.left - (box.width - buttonBox.width) / 2;
}
shots.forEach((button, index) => button.onclick = () => show(index));
group('[data-step]').forEach(button => button.onclick = () => show(current + Number(button.dataset.step)));
find('.full').onclick = () => {
  renderShot(modal, shots[current]);
  modal.showModal();
};
modal.onclose = () => {
  const player = modal.querySelector('video');
  player?.pause();
  player?.closest('.clip-player').remove();
  renderShot(find('[data-gallery]'), shots[current]);
};
modal.onclick = event => {
  if (event.target === modal || event.target.closest('#gameplay-view > button')) modal.close();
};
find('#gallery').onkeydown = modal.onkeydown = event => {
  if (event.target.closest('.clip-player')) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  if (strip.contains(event.target)) shots[current].focus({preventScroll:true});
};
const views = group('[data-hero]');
const stage = find('.hero');
const toggle = find('.switch .rotation');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches;
let visible = false;
let timer, revision = 0;
let active = views.findIndex(view => view.matches('[aria-pressed=true]'));
function schedule() {
  clearTimeout(timer);
  toggle.textContent = paused ? '▶' : 'Ⅱ';
  toggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
  if (!paused && visible && !document.hidden)
    timer = setTimeout(() => changeView((active + 1) % views.length, true), 7000);
}
async function changeView(index, automatic = false) {
  clearTimeout(timer);
  const request = ++revision;
  if (index === active) return schedule();
  const button = views[index];
  const old = stage.querySelector('picture:not(.outgoing)');
  const next = old.cloneNode(true);
  const image = next.querySelector('img');
  const path = 'img/gameplay/' + button.dataset.hero;
  next.querySelector('source').srcset = path + '-centre.webp';
  image.src = path + '.webp';
  image.alt = button.getAttribute('aria-label');
  try { await image.decode(); } catch { if (request === revision) schedule(); return; }
  if (request !== revision) return;
  if (automatic && (paused || !visible || document.hidden)) return schedule();
  stage.querySelector('.outgoing')?.remove();
  old.classList.add('outgoing');
  old.setAttribute('aria-hidden', 'true');
  old.before(next);
  active = index;
  select(views, button);
  if (motion.matches) old.remove();
  else old.querySelector('img').animate([{opacity:1},{opacity:0}], {duration:950,easing:'ease-in-out',fill:'forwards'}).finished.then(()=>old.remove());
  schedule();
}
views.forEach((button,index) => button.onclick = () => changeView(index));
toggle.onclick = () => { paused = !paused; schedule(); };
motion.onchange = () => { paused = motion.matches; schedule(); };
document.addEventListener('visibilitychange', schedule);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(stage);
schedule();
const conceptView = find('#concept-view');
const conceptImage = conceptView.querySelector('img');
group('.sheet').forEach(link => link.addEventListener('click', event => {
  if (!conceptView.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  conceptImage.src = link.href;
  conceptImage.alt = link.querySelector('img').alt;
  conceptView.showModal();
}));
conceptView.addEventListener('click', event => {
  if (event.target === conceptView || event.target.closest('button')) conceptView.close();
});

const gearFilter = find('.gear-filter');
const gearButtons = [...gearFilter.querySelectorAll('button')];
function showGear(selected) {
  select(gearButtons, selected);
  for (const button of gearButtons) {
    document.getElementById(button.getAttribute('aria-controls')).hidden = selected !== button;
  }
}
gearButtons.forEach(button => button.onclick = () => showGear(button));
showGear(gearButtons[0]);
gearFilter.hidden = false;

const missionView = find('#mission-view');
group('.capture').forEach(link => link.addEventListener('click', event => {
  if (!missionView.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const image = missionView.querySelector('img');
  image.src = link.href;
  image.alt = link.querySelector('img').alt;
  missionView.querySelector('.stamp').textContent = link.closest('figure').querySelector('.stamp')?.textContent || 'Real gameplay';
  missionView.showModal();
}));
missionView.onclick = event => {
  if (event.target === missionView || event.target.closest('button')) missionView.close();
};

const featureRows = group('#features details');
const expandFeatures = find('.fact-tools button');
function syncFeatures() {
  expandFeatures.textContent = featureRows.every(row => row.open) ? 'Collapse all' : 'Expand all';
}
featureRows.forEach(row => row.addEventListener('toggle', syncFeatures));
expandFeatures.onclick = () => {
  const expand = featureRows.some(row => !row.open);
  featureRows.forEach(row => { row.open = expand; });
  syncFeatures();
};
expandFeatures.hidden = false;
syncFeatures();
