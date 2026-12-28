const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const icon = (name) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${name}`);
  svg.append(use);
  return svg;
};

/* Ripple: 12 invented students take CS201. Each course lists which of them also take it. */
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const hours = ['10:00', '12:00', '14:00'];
const start = '0-0';
const classes = {
  '0-0': ['MATH210', [0, 1, 2]], '1-0': ['PHYS101', [2, 3, 4, 5]], '3-0': ['BIOL201', [8, 9]], '4-0': ['CS301', [11]],
  '0-1': ['CS202', [5, 6, 7, 8, 9]], '2-2': ['ENG101', [0, 3, 4, 7, 10, 11]],
};
const away = '3-1';
let slot = start;
const people = Array.from({ length: 12 }, () => $('people').appendChild(icon('person')));
const cells = {};
days.forEach((day) => $('week').append(el('span', { textContent: day })));
hours.forEach((hour, h) => days.forEach((day, d) => {
  const key = `${d}-${h}`;
  const course = classes[key]?.[0];
  const off = key === away;
  const cell = el('button', { type: 'button', disabled: off, className: off ? 'off' : course ? 'busy' : '' }, off ? 'Dr. off' : course ?? hour);
  cell.setAttribute('aria-label', `${day} ${hour}, ${off ? 'Dr. Hassan is off' : course ?? 'free'}`);
  cell.onclick = () => { slot = key; drawWeek(); };
  cells[key] = $('week').appendChild(cell);
}));
function drawWeek() {
  const [course, hit] = classes[slot] ?? ['', []];
  for (const [key, cell] of Object.entries(cells)) {
    cell.querySelector('b')?.remove();
    cell.setAttribute('aria-pressed', key === slot);
    if (key === slot) cell.append(el('b', { textContent: 'CS201', className: hit.length ? 'bad' : '' }));
  }
  people.forEach((p, i) => p.classList.toggle('hit', hit.includes(i)));
  const n = `${hit.length} ${hit.length === 1 ? 'student' : 'students'}`;
  $('ripple-say').textContent = slot === start
    ? `Right now Dr. Hassan is double-booked, and so are ${n}. Pick another slot.`
    : hit.length ? `Not great. ${n} already ${hit.length === 1 ? 'has' : 'have'} ${course} then.`
      : 'That works. Dr. Hassan is free and so is everyone else.';
}
drawWeek();

/* FrontRow: a seat can only be booked once. */
const taken = new Set(['A3', 'A4', 'B5', 'B6', 'B7', 'C2', 'C4', 'C5', 'D1', 'D7', 'D8', 'E4', 'E5']);
const mine = new Set();
let seat = null;
for (const row of 'ABCDE') {
  const line = el('div');
  for (let n = 1; n <= 8; n++) {
    const id = row + n;
    const b = el('button', { type: 'button' });
    b.dataset.seat = id;
    b.onclick = () => {
      if (taken.has(id)) {
        b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
        setTimeout(() => b.classList.remove('no'), 600);
        $('hall-say').textContent = mine.has(id) ? `${id} is already yours.` : `Someone already has ${id}, so the booking is refused.`;
        return;
      }
      seat = id;
      $('hall-say').textContent = `${id} is free.`;
      drawHall();
    };
    line.append(b);
  }
  $('hall').append(line);
}
function drawHall() {
  document.querySelectorAll('[data-seat]').forEach((b) => {
    const id = b.dataset.seat;
    const state = mine.has(id) ? 'mine' : taken.has(id) ? 'taken' : id === seat ? 'pick' : '';
    b.className = state;
    b.setAttribute('aria-label', `Seat ${id}, ${{ mine: 'yours', taken: 'taken', pick: 'selected' }[state] ?? 'free'}`);
  });
  $('t-row').textContent = seat ? seat[0] : '-';
  $('t-seat').textContent = seat ? seat[1] : '-';
  $('book').disabled = !seat;
}
$('book').onclick = () => {
  taken.add(seat); mine.add(seat);
  $('hall-say').textContent = `Booked. ${seat} is yours, and nobody else can take it.`;
  seat = null;
  drawHall();
};
drawHall();

/* Khatwa: the same two checks the real API runs, a valid token and then the role. */
const who = { guest: 'Stranger', job_seeker: 'Job seeker', employer: 'Employer', admin: 'Admin' };
const what = {
  browse: { label: 'See jobs' },
  post: { label: 'Post a job', role: 'employer', only: 'Only employers can post jobs.' },
  category: { label: 'Add a category', role: 'admin', only: 'Only admins can add categories.' },
};
const pick = { who: 'job_seeker', what: 'post' };
function chips(box, items) {
  for (const [key, label] of items) {
    const b = el('button', { type: 'button', textContent: label });
    b.dataset.key = key;
    b.onclick = () => { pick[box] = key; ask(); };
    $(box).append(b);
  }
}
chips('who', Object.entries(who));
chips('what', Object.entries(what).map(([k, v]) => [k, v.label]));
function ask() {
  for (const box of ['who', 'what']) for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.key === pick[box]);
  const need = what[pick.what];
  const stop = !need.role ? 0 : pick.who === 'guest' ? 1 : pick.who !== need.role ? 2 : 0;
  $('gate1').className = stop === 1 ? 'shut' : 'open';
  $('gate2').className = stop === 2 ? 'shut' : stop === 1 ? '' : 'open';
  $('runner').className = stop ? `at${stop}` : 'in';
  $('khatwa-say').textContent = stop === 1 ? 'Stopped at the first guard. You need to sign in.'
    : stop === 2 ? `Signed in, but stopped at the second guard. ${need.only}`
      : need.role ? 'Both guards open. Request accepted.' : 'Anyone can see the jobs, so no guard asks.';
}
ask();

/* ParkSense */
const paint = ['#ff6f4e', '#ffc93c', '#cfc0ff', '#ffffff', '#ff6f4e', '#b9ecd8', '#ffc93c', '#cfc0ff'];
const spaces = paint.map((color, i) => {
  const car = icon('car');
  car.setAttribute('fill', color);
  car.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const b = el('button', { type: 'button' }, car);
  b.setAttribute('aria-pressed', [0, 2, 3, 5, 7].includes(i));
  b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); count(); };
  return $('lot').appendChild(b);
});
function count() {
  let free = 0;
  spaces.forEach((b, i) => {
    const full = b.getAttribute('aria-pressed') === 'true';
    free += !full;
    b.setAttribute('aria-label', `Space ${i + 1}, ${full ? 'car parked' : 'free'}`);
  });
  $('free').textContent = free || 'Full';
  $('free-word').textContent = free ? (free === 1 ? 'space free' : 'spaces free') : '';
}
count();

document.querySelectorAll('[data-copy]').forEach((b) => {
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch { b.textContent = 'Failed'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 2000);
  };
});
