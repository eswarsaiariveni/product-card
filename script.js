/* =========================================================
   Velora · Aero Swift product card
   ========================================================= */

const $ = (selector) => document.querySelector(selector);

// [name, accent colour, image filter that recolours the shoe]
const variants = [
  ['Cobalt Blue', '#244fee', 'none'],
  ['Coral Red',   '#eb4838', 'hue-rotate(138deg)'],
  ['Emerald',     '#008365', 'hue-rotate(-85deg)'],
  ['Graphite',    '#343944', 'grayscale(1)'],
];
const sizes = [7, 8, 9, 10, 11, 12];
const PRICE = 149;

let color = 0;
let size = 9;
let view = 0;

// ---------- Saved data (favourite + bag) ----------
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('velora-' + key)) ?? fallback; }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem('velora-' + key, JSON.stringify(value)); } catch {}
}

// ---------- Toast ----------
const toast = $('.toast');
let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  toast.innerHTML = '<svg><use href="#check"/></svg>' + message;
  toastTimer = setTimeout(() => (toast.textContent = ''), 2000);
}

// ---------- Option groups (colours, sizes, gallery dots) ----------
// Creates one button per label; only one can be pressed at a time.
function createOptions(selector, labels, initial, onChange) {
  const group = $(selector);

  const buttons = labels.map((label, i) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.onclick = () => select(i);
    group.append(button);
    return button;
  });

  function select(index) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index));
    onChange(index);
  }

  select(initial);
  return { buttons, select };
}

// Colours: change accent + recolour the shoe
const colorGroup = createOptions('#colors', variants.map((v) => v[0]), 0, (i) => {
  color = i;
  const [name, accent, filter] = variants[i];
  $('#color-name').textContent = name;
  document.body.style.setProperty('--accent', accent);
  document.body.style.setProperty('--tone', filter);
  $('.art img').alt = 'Aero Swift in ' + name;
});
colorGroup.buttons.forEach((b, i) => b.style.setProperty('--swatch', variants[i][1]));

// Sizes
const sizeGroup = createOptions('#sizes', sizes.map(String), 2, (i) => (size = sizes[i]));
sizeGroup.buttons.forEach((b, i) => (b.textContent = sizes[i]));

// Gallery: 3 views (side, upper close-up, heel close-up)
const gallery = createOptions('#dots', ['Side view', 'Upper detail', 'Heel detail'], 0, (i) => {
  view = i;
  $('.art').dataset.view = i;
});
const showView = (i) => gallery.select((i + 3) % 3);

$('.prev').onclick = () => showView(view - 1);
$('.next').onclick = () => showView(view + 1);

// Swipe on touch screens
const stage = $('.stage');
let touchX = 0;
stage.ontouchstart = (e) => (touchX = e.touches[0].clientX);
stage.ontouchend = (e) => {
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) showView(view + (dx < 0 ? 1 : -1));
};

// ---------- 3D tilt + parallax ----------
// We measure the still wrapper (.scene), so the tilt doesn't feed back into itself.
const scene = $('.scene');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

scene.onpointermove = (e) => {
  if (e.pointerType === 'touch' || reduceMotion.matches) return;
  const rect = scene.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;   // -0.5 → 0.5
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  const set = (name, value) => scene.style.setProperty('--' + name, value);

  set('rx', -6 * y + 'deg');   // card tilt
  set('ry', 8 * x + 'deg');
  set('x', 28 * x + 'px');     // shoe moves with the cursor
  set('y', 24 * y + 'px');
  set('bx', -20 * x + 'px');   // big word moves the other way
};
scene.onpointerleave = () => scene.removeAttribute('style');

// ---------- Favourite ----------
const heart = $('#save');
heart.setAttribute('aria-pressed', load('favorite', false));
heart.onclick = () => {
  const liked = heart.getAttribute('aria-pressed') !== 'true';
  heart.setAttribute('aria-pressed', liked);
  store('favorite', liked);
  notify(liked ? 'Saved to favorites' : 'Removed from favorites');
};

// ---------- Pop-up ----------
const dialog = $('dialog');
function openDialog(title, html, large = false) {
  $('#dialog-title').textContent = title;
  $('#dialog-content').innerHTML = html;
  dialog.classList.toggle('large', large);
  if (!dialog.open) dialog.showModal();
}

$('.zoom').onclick = () =>
  openDialog('Aero Swift / ' + variants[color][0], '<img src="shoe.webp" alt="Enlarged side view">', true);

$('#guide').onclick = () =>
  openDialog(
    'Size guide',
    '<p>US men’s sizes · Approximate foot length</p>' +
      sizes.map((s, i) => `<div class="line">US ${s}<b>${25 + i} cm</b></div>`).join('')
  );

// ---------- Bag ----------
const bag = load('bag', {});   // { "colorIndex-size": quantity }

const bagTotal = () => Object.values(bag).reduce((a, b) => a + b, 0);

function updateBag() {
  const total = bagTotal();
  $('#count').textContent = total;
  $('#open-bag').setAttribute('aria-label', `View bag, ${total} items`);
  store('bag', bag);
}

$('#add').onclick = () => {
  const key = color + '-' + size;
  bag[key] = (bag[key] || 0) + 1;
  updateBag();
  notify(`Added ${variants[color][0]} · US ${size} to bag`);
};

function renderBag() {
  const rows = Object.keys(bag).map((key) => {
    const [c, s] = key.split('-').map(Number);
    return `<div class="line">
      <span><b>Aero Swift</b><br>${variants[c][0]} · US ${s}</span>
      <button aria-label="Decrease quantity" data-key="${key}" data-step="-1"><svg><use href="#minus"/></svg></button>
      ${bag[key]}
      <button aria-label="Increase quantity" data-key="${key}" data-step="1"><svg><use href="#plus"/></svg></button>
    </div>`;
  });

  const html = rows.length
    ? rows.join('') + `<div class="line">Subtotal<b>$${(PRICE * bagTotal()).toFixed(2)}</b></div>`
    : 'Your bag is empty.';
  openDialog('Shopping bag', html);

  dialog.querySelectorAll('[data-step]').forEach((button) => {
    button.onclick = () => {
      const key = button.dataset.key;
      bag[key] += Number(button.dataset.step);
      if (!bag[key]) delete bag[key];
      updateBag();
      renderBag();
    };
  });
}

$('#open-bag').onclick = renderBag;
updateBag();