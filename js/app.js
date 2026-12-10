/* TravelMate — демо веб-сервиса. Чистый JS без сборки, состояние в localStorage. */
(() => {
  'use strict';

  const KEY = 'travelmate_demo_v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Форматирование ----------
  const plural = (n, one, few, many) => {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  };
  const rub = (n) => Math.round(n).toLocaleString('ru-RU') + ' ₽';
  const ptsWord = (n) => plural(n, 'балл', 'балла', 'баллов');
  const pts = (n) => `${n.toLocaleString('ru-RU')} ${ptsWord(n)}`;
  const daysWord = (n) => plural(n, 'день', 'дня', 'дней');
  const fmtDur = (h) => (h < 1 ? `${Math.round(h * 60)} мин` : `${String(h).replace('.', ',')} ч`);
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5) + 1;
  const fmtRange = (start, days) => {
    const a = parseD(start), b = parseD(addDays(start, days - 1));
    if (days === 1) return `${a.getDate()} ${MONTHS[a.getMonth()]}`;
    if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]}`;
    return `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
  };
  const dayLabel = (start, i) => { const d = parseD(addDays(start, i)); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}, ${WD[d.getDay()]}`; };
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const sortKey = (t) => { const m = toMin(t); return m < 300 ? m + 1440 : m; };
  const fromMin = (m) => { m = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

  // ---------- Данные ----------
  const cityById = (id) => CITIES.find((c) => c.id === id);
  const placeById = (city, id) => city.places.find((p) => p.id === id);
  const tierName = (i) => TIERS[i] ? TIERS[i].name : '';
  const lcFirst = (x) => x.charAt(0).toLowerCase() + x.slice(1);

  function photo(key, size = 'md') {
    const p = PHOTOS[key];
    if (!p) return '';
    let src = p.src.split('?')[0];
    if (size === 'sm') src = src.replace('/960px-', '/330px-');
    if (size === 'lg') src = src.replace('/960px-', '/1920px-');
    return src;
  }
  const img = (key, cls, size = 'md', alt = '') => {
    const s = photo(key, size);
    return s ? `<img class="${cls}" src="${s}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">` : '';
  };
  const thumb = (p, cls = 'item__img', size = 'sm') => (p.photo ? img(p.photo, cls, size, p.name) : `<div class="ph ph--${p.cat}" aria-hidden="true">${CATEGORIES[p.cat].icon}</div>`);

  // ---------- Состояние ----------
  const DEFAULT = () => ({
    v: 1, points: 0, earned: 0, history: [], flags: {}, trips: [], draft: null, results: null, rewards: [],
    search: { city: 'spb', start: '2027-06-12', end: '2027-06-14', travelers: 1, budget: 15000, interests: ['museum', 'walk'] },
    profile: { name: '', home: 'Москва', interests: [], news: true },
    guide: { open: false, searched: false, added: false },
  });
  const load = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) return Object.assign(DEFAULT(), s);
    } catch (e) { /* пусто */ }
    return DEFAULT();
  };
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* приватный режим */ } };

  // ---------- Сборка плана ----------
  function generate(cityId, days, tierIdx, interests) {
    const city = cityById(cityId);
    const cats = new Set(interests.flatMap((id) => (INTERESTS.find((i) => i.id === id) || { cats: [] }).cats));
    const foods = city.places.filter((p) => p.cat === 'food').sort((a, b) => a.price - b.price);
    const nights = city.places.filter((p) => p.cat === 'night');
    const pool = city.places
      .filter((p) => p.cat !== 'food' && p.cat !== 'night')
      .map((p, i) => ({
        p,
        s: (cats.has(p.cat) ? 10 : 0) + (p.photo ? 1 : 0) - i * 0.05
          - (tierIdx === 0 ? p.price / 400 : 0) + (tierIdx === 2 && p.price > 0 ? 1.5 : 0)
          - (p.long && days < 3 ? 20 : 0) - (p.long && !cats.has(p.cat) ? 4 : 0),
      }))
      .sort((a, b) => b.s - a.s)
      .map((x) => x.p);
    const lunch = (d) => (tierIdx === 2 ? foods[1] : foods[d % 2]);
    const dinner = () => (tierIdx === 2 ? foods[foods.length - 1] : foods[foods.length >= 4 ? foods.length - 2 : foods.length - 1]);
    const wantNight = cats.has('night') || cats.has('fun');
    const it = (p, time) => ({ pid: p.id, time: p.at || time });
    let longUsed = false;
    const plan = [];
    for (let d = 0; d < days; d++) {
      const day = [];
      const last = d === days - 1 && days > 1;
      let first = pool.shift();
      if (first && first.long && (longUsed || last)) { pool.push(first); first = pool.shift(); }
      if (first && first.long) {
        longUsed = true;
        day.push(it(first, '10:00'));
        day.push(it(lunch(d), '15:30'));
      } else {
        if (first) day.push(it(first, '10:00'));
        day.push(it(lunch(d), '13:00'));
        const idx = pool.findIndex((p) => !p.long);
        if (idx >= 0) day.push(it(pool.splice(idx, 1)[0], '14:30'));
      }
      if (!last) {
        if (tierIdx > 0) day.push(it(dinner(), '19:00'));
        const n = nights[d];
        if (n && (wantNight || d === 0)) day.push(it(n, '21:30'));
      }
      plan.push(day);
    }
    return plan;
  }

  function baseChecklist(city) {
    return [
      { k: 'transport', done: false }, { k: 'stay', done: false }, { k: 'tickets', done: false },
      { text: 'Паспорт и банковская карта', done: false },
      ...city.checklist.map((t) => ({ text: t, done: false })),
    ];
  }

  function makeTrip({ city, start, days, travelers, budget, tier, interests }) {
    const c = cityById(city);
    return {
      id: null, city, start, days, travelers, budget, tier, interests: interests.slice(),
      transport: c.transport[tier].id, stay: c.stay[tier].id,
      plan: generate(city, days, tier, interests), checklist: baseChecklist(c), checkRewarded: false,
    };
  }

  function calc(t) {
    const c = cityById(t.city);
    const tr = c.transport.find((x) => x.id === t.transport) || c.transport[0];
    const st = c.stay.find((x) => x.id === t.stay) || c.stay[0];
    const n = t.travelers, nights = Math.max(t.days - 1, 0);
    const perBed = st.note.startsWith('кровать');
    const units = perBed ? n : Math.ceil(n / 2);
    let food = 0, fun = 0, foodN = 0, paidN = 0;
    t.plan.forEach((day) => day.forEach((i) => {
      const p = placeById(c, i.pid);
      if (!p) return;
      if (p.cat === 'food') { food += p.price; foodN++; } else { fun += p.price; if (p.price > 0) paidN++; }
    }));
    const r = { transport: tr.price * n, stay: st.price * nights * units, food: food * n, fun: fun * n, tr, st, nights, units, perBed, foodN, paidN };
    r.total = r.transport + r.stay + r.food + r.fun;
    return r;
  }

  const costBar = (r) => {
    const parts = [['c-tr', r.transport, 'Дорога'], ['c-st', r.stay, 'Жильё'], ['c-food', r.food, 'Еда'], ['c-fun', r.fun, 'Досуг']];
    const tot = r.total || 1;
    return `<div class="bar" aria-hidden="true">${parts.map(([c, v]) => `<i class="${c}" style="width:${(v / tot) * 100}%"></i>`).join('')}</div>
      <div class="legend">${parts.map(([c, v, n]) => `<span class="${c.replace('c-', 'c-')}" style="background:none">${n} ${rub(v)}</span>`).join('')}</div>`;
  };

  function checkText(t, item) {
    if (!item.k) return item.text;
    const r = calc(t);
    const c = cityById(t.city);
    if (item.k === 'transport') return `Купить билеты: ${lcFirst(r.tr.name)}, ${c.from}`;
    if (item.k === 'stay') return `Забронировать жильё: ${lcFirst(r.st.name)}`;
    if (item.k === 'tickets') {
      const paid = [];
      t.plan.forEach((day) => day.forEach((i) => { const p = placeById(c, i.pid); if (p && p.price > 0 && p.cat !== 'food' && !paid.includes(p.name)) paid.push(p.name); }));
      return paid.length ? `Купить входные билеты онлайн: ${paid.slice(0, 3).join(', ')}${paid.length > 3 ? ` и ещё ${paid.length - 3}` : ''}` : null;
    }
    return item.text;
  }

  // ---------- Баллы ----------
  const levelOf = (earned) => { let i = 0; LEVELS.forEach((l, k) => { if (earned >= l.min) i = k; }); return i; };

  function earn(flag, amount, text, fromEl) {
    if (flag) S.flags[flag] = true;
    const before = levelOf(S.earned);
    if (before >= 1) amount = Math.round(amount * 1.05);
    S.points += amount;
    S.earned += amount;
    S.history.unshift({ t: Date.now(), text, amount });
    save();
    flyPoints(fromEl, amount);
    toast(`<span class="coin" aria-hidden="true"></span><span><b>+${pts(amount)}</b> ${esc(text)}</span>`);
    const after = levelOf(S.earned);
    if (after > before) setTimeout(() => toast(`<span class="toast__ic" aria-hidden="true">⭐</span><span>Новый уровень: <b>${LEVELS[after].name}</b>. ${LEVELS[after].perk}</span>`), 900);
    renderGuide();
  }

  function spend(amount, text) {
    S.points -= amount;
    S.history.unshift({ t: Date.now(), text, amount: -amount });
    save();
    setPoints(true);
  }

  let shownPoints = S.points;
  function setPoints(animate) {
    const el = $('#pointsValue');
    const chip = $('#pointsChip');
    chip.setAttribute('aria-label', `Баланс: ${pts(S.points)}`);
    if (!animate || reduced) { shownPoints = S.points; el.textContent = S.points.toLocaleString('ru-RU'); return; }
    const from = shownPoints, to = S.points, t0 = performance.now();
    shownPoints = to;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 700);
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))).toLocaleString('ru-RU');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
  }

  function flyPoints(fromEl, amount) {
    const chip = $('#pointsChip');
    if (!fromEl || reduced || !fromEl.getBoundingClientRect) { setPoints(true); return; }
    const a = fromEl.getBoundingClientRect(), b = chip.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'fly';
    f.textContent = `+${amount}`;
    f.style.left = `${a.left + a.width / 2 - 30}px`;
    f.style.top = `${a.top + a.height / 2 - 16}px`;
    document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      f.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.6)`;
      f.style.opacity = '.2';
    }));
    setTimeout(() => { f.remove(); setPoints(true); }, 900);
  }

  // ---------- Тосты и модалки ----------
  function toast(html, action) {
    const box = $('#toasts');
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = html;
    if (action) {
      const b = document.createElement('button');
      b.className = 'btn btn--sun btn--sm';
      b.textContent = action.label;
      b.style.pointerEvents = 'auto';
      b.addEventListener('click', () => { action.fn(); t.remove(); });
      t.appendChild(b);
    }
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, action ? 5000 : 3400);
  }

  let lastFocus = null;
  function openModal(html, size) {
    const m = $('#modal');
    lastFocus = document.activeElement;
    m.innerHTML = `<div class="modal__box ${size === 'sm' ? 'modal__box--sm' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    const f = m.querySelector('[autofocus], input, button');
    if (f) f.focus();
  }
  function closeModal() {
    const m = $('#modal');
    if (m.hidden) return;
    m.hidden = true;
    m.innerHTML = '';
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  function confirmModal(title, text, okLabel, fn) {
    openModal(`<div class="modal__head"><h2>${esc(title)}</h2></div>
      <div class="modal__body"><p class="muted">${esc(text)}</p>
      <div class="budget__actions"><div class="row">
        <button class="btn btn--ghost" type="button" data-close>Отмена</button>
        <button class="btn btn--primary" type="button" data-ok>${esc(okLabel)}</button>
      </div></div></div>`, 'sm');
    $('#modal [data-close]').addEventListener('click', closeModal);
    $('#modal [data-ok]').addEventListener('click', () => { closeModal(); fn(); });
  }

  // ---------- Маршрутизация ----------
  let map = null, mapLayer = null, runToken = 0;
  const ui = { day: 0, tab: 'route' };
  const routes = { '': home, plan: planner, trips: cabinet, bonus: bonusPage, profile: profilePage, shared: sharedPage };

  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const params = new URLSearchParams(qs || '');
    if (map) { map.remove(); map = null; mapLayer = null; }
    runToken++;
    closeModal();
    const fn = routes[path] || home;
    fn(params);
    const navKey = { '': 'home', plan: 'home', trips: 'trips', bonus: 'bonus', profile: 'profile' }[path] || 'home';
    $$('[data-nav]').forEach((a) => {
      if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (!params.get('keep')) window.scrollTo(0, 0);
    renderGuide();
  }
  window.addEventListener('hashchange', route);
  const go = (h) => { if (location.hash === h) route(); else location.hash = h; };

  // =====================================================================
  //  ГЛАВНАЯ
  // =====================================================================
  function home() {
    const s = S.search;
    const hero = PHOTOS.hero ? PHOTOS.hero.src.split('?')[0] : '';
    $('#app').innerHTML = `
      <section class="hero">
        <div class="hero__stage" style="--hero-img:url('${hero}')">
          <div class="hero__copy">
            <h1>Вся поездка в одной вкладке</h1>
            <p class="hero__lead">Маршрут по дням, бюджет и список дел. TravelMate соберёт план под ваши интересы, а за каждую сохранённую поездку начислит баллы.</p>
            <div class="hero__tabs" aria-label="Что внутри"><span>Маршрут по дням</span><span>Бюджет в рублях</span><span>Список дел</span></div>
          </div>
          <div class="hero__route" aria-hidden="true">
            <svg viewBox="0 0 500 400" width="500" height="400">
              <defs><mask id="routeMask"><path class="reveal" pathLength="1" d="M10 380 C 50 320, 80 270, 110 250 C 160 215, 200 300, 250 290 C 310 280, 290 130, 330 96"/></mask></defs>
              <path class="dots" mask="url(#routeMask)" d="M10 380 C 50 320, 80 270, 110 250 C 160 215, 200 300, 250 290 C 310 280, 290 130, 330 96"/>
            </svg>
            <div class="stop" style="left:95px;top:227px;animation-delay:1s"><i>1</i><div><b>Эрмитаж</b><small>10:00, 500 ₽</small></div></div>
            <div class="stop stop--coral" style="left:235px;top:267px;animation-delay:1.7s"><i>2</i><div><b>Пышечная</b><small>13:00, 350 ₽</small></div></div>
            <div class="stop stop--sun" style="left:315px;top:73px;animation-delay:2.6s"><i>3</i><div><b>Развод мостов</b><small>01:10, бесплатно</small></div></div>
          </div>
        </div>
        <form class="search" id="searchForm" autocomplete="off" novalidate>
          <div class="search__row">
            <div class="field ac">
              <label for="sCity">Куда</label>
              <input class="input" id="sCity" role="combobox" aria-expanded="false" aria-controls="sCityList" aria-autocomplete="list" value="${esc(cityById(s.city).name)}" placeholder="Город">
              <ul class="ac__list" id="sCityList" role="listbox" hidden></ul>
            </div>
            <div class="field">
              <span class="field__label" id="datesLbl">Даты</span>
              <div class="dates" role="group" aria-labelledby="datesLbl">
                <input class="input" type="date" id="sStart" value="${s.start}" min="${iso(new Date())}" aria-label="Заезд">
                <input class="input" type="date" id="sEnd" value="${s.end}" min="${s.start}" aria-label="Выезд">
              </div>
            </div>
            <div class="field">
              <span class="field__label" id="travLbl">Кто едет</span>
              <div class="stepper" role="group" aria-labelledby="travLbl">
                <button type="button" data-trav="-1" aria-label="Меньше">−</button>
                <output id="sTrav">${s.travelers} чел.</output>
                <button type="button" data-trav="1" aria-label="Больше">+</button>
              </div>
            </div>
            <div class="field">
              <label for="sBudget">Бюджет на поездку</label>
              <div class="budget-input"><input class="input num" id="sBudget" inputmode="numeric" value="${s.budget.toLocaleString('ru-RU')}"></div>
              <input class="range" type="range" id="sRange" min="5000" max="150000" step="1000" value="${s.budget}" aria-label="Бюджет, ползунок">
            </div>
            <button class="btn btn--hot" type="submit">Подобрать поездку</button>
          </div>
          <div class="search__interests">
            <span class="field__label" id="intLbl">Что интересно</span>
            <div class="chips" role="group" aria-labelledby="intLbl">
              ${INTERESTS.map((i) => `<button type="button" class="chip" data-interest="${i.id}" aria-pressed="${s.interests.includes(i.id)}">${i.name}</button>`).join('')}
            </div>
          </div>
        </form>
      </section>

      <div class="wrap">
        <div id="run"></div>
        <div id="results"></div>

        <section class="section" aria-labelledby="hDest">
          <div class="section__head">
            <h2 class="h2" id="hDest">Популярные направления</h2>
            <p class="muted small">Цена за 3 дня на одного, экономный вариант</p>
          </div>
          <div class="cities">
            ${CITIES.map((c) => {
              const r = calc(makeTrip({ city: c.id, start: s.start, days: 3, travelers: 1, budget: 0, tier: 0, interests: ['walk'] }));
              return `<button class="city" type="button" data-city="${c.id}">
                ${img(c.photo, '', 'md', '')}
                <span class="city__txt"><b>${c.name}</b><small>${c.tagline}</small><span class="city__price">от ${rub(r.total)}</span></span>
              </button>`;
            }).join('')}
          </div>
        </section>

        <section class="section" aria-labelledby="hReady">
          <div class="section__head">
            <h2 class="h2" id="hReady">Готовые планы</h2>
            <p class="muted small">Откройте и поменяйте под себя</p>
          </div>
          <div class="ready">
            ${READY_PLANS.map((p) => {
              const tier = TIERS.findIndex((t) => t.id === p.tier);
              const r = calc(makeTrip({ city: p.city, start: s.start, days: p.days, travelers: 1, budget: 0, tier, interests: p.interests }));
              return `<article class="rp">
                ${img(p.photo, 'rp__img', 'md', p.title)}
                <div class="rp__body">
                  <h3>${p.title}</h3>
                  <p class="muted small">${p.note}</p>
                  <div class="rp__meta"><span class="tag">${p.days} ${daysWord(p.days)}</span><span class="tag">${tierName(tier)}</span><span class="tag tag--sun">≈ ${rub(r.total)}</span></div>
                  <button class="btn btn--soft btn--block" type="button" data-ready="${p.id}">Открыть план</button>
                </div>
              </article>`;
            }).join('')}
          </div>
        </section>

        <section class="section" aria-labelledby="hHow">
          <div class="section__head"><h2 class="h2" id="hHow">Как это работает</h2></div>
          <ol class="how">
            <li><div class="how__n">1</div><h3>Выберите город и бюджет</h3><p>Подскажем, как доехать, где жить и что посмотреть под ваши интересы.</p></li>
            <li><div class="how__n">2</div><h3>Соберите маршрут по дням</h3><p>Добавляйте места из каталога и меняйте время — бюджет пересчитается сразу.</p></li>
            <li><div class="how__n">3</div><h3>Сохраните и копите баллы</h3><p>За первую поездку 100 баллов. Обменивайте их на аудиогиды и скидки на жильё.</p></li>
          </ol>
        </section>

        <section class="section promo" aria-labelledby="hPromo">
          <div>
            <h2 id="hPromo">Планируете — получаете баллы</h2>
            <p>Сохраните первую поездку и получите 100 баллов. Каждый новый город ставит штамп в паспорт путешественника.</p>
            <a class="btn btn--primary" href="#/bonus">Как копить баллы</a>
          </div>
          <div class="promo__stamps" aria-hidden="true">
            <div class="stamp" style="--rot:-10deg"><div><b>Петербург</b><small>июнь</small></div></div>
            <div class="stamp" style="--rot:7deg;--c:var(--coral-ink)"><div><b>Казань</b><small>август</small></div></div>
            <div class="stamp" style="--rot:-4deg;--c:var(--ink)"><div><b>Калинин&shy;град</b><small>сентябрь</small></div></div>
          </div>
        </section>
      </div>`;

    bindSearch();
    if (S.results) renderResults(false);
  }

  function bindSearch() {
    const s = S.search;
    const form = $('#searchForm');
    const cityIn = $('#sCity'), list = $('#sCityList');
    let acIdx = -1;

    const showList = (q) => {
      const ql = q.trim().toLowerCase();
      const found = CITIES.filter((c) => !ql || c.name.toLowerCase().includes(ql) || c.short.toLowerCase().includes(ql));
      acIdx = found.length ? 0 : -1;
      list.innerHTML = found.length
        ? found.map((c, i) => `<li role="option" id="ac_${c.id}" data-id="${c.id}" aria-selected="${i === 0}">${img(c.photo, '', 'sm')}<div><b>${c.name}</b><small>${c.tagline}</small></div></li>`).join('')
        : '<li aria-disabled="true"><div><b>Такого города пока нет</b><small>В демо: Петербург, Москва, Казань, Калининград, Сочи, Нижний</small></div></li>';
      list.hidden = false;
      cityIn.setAttribute('aria-expanded', 'true');
    };
    const hideList = () => { list.hidden = true; cityIn.setAttribute('aria-expanded', 'false'); };
    const pick = (id) => { s.city = id; cityIn.value = cityById(id).name; hideList(); save(); };

    cityIn.addEventListener('focus', () => { cityIn.select(); showList(''); });
    cityIn.addEventListener('input', () => showList(cityIn.value));
    cityIn.addEventListener('blur', () => setTimeout(() => {
      hideList();
      const m = CITIES.find((c) => c.name.toLowerCase() === cityIn.value.trim().toLowerCase() || c.short.toLowerCase() === cityIn.value.trim().toLowerCase());
      if (m) pick(m.id);
    }, 150));
    cityIn.addEventListener('keydown', (e) => {
      const items = $$('li[data-id]', list);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) showList(cityIn.value);
        if (!items.length) return;
        acIdx = (acIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((li, i) => li.setAttribute('aria-selected', i === acIdx));
        cityIn.setAttribute('aria-activedescendant', items[acIdx].id);
      } else if (e.key === 'Enter' && !list.hidden && items[acIdx]) {
        e.preventDefault();
        pick(items[acIdx].dataset.id);
      } else if (e.key === 'Escape') hideList();
    });
    list.addEventListener('mousedown', (e) => { const li = e.target.closest('li[data-id]'); if (li) { e.preventDefault(); pick(li.dataset.id); } });

    $('#sStart').addEventListener('change', (e) => {
      s.start = e.target.value || s.start;
      if (daysBetween(s.start, s.end) < 1) s.end = s.start;
      if (daysBetween(s.start, s.end) > 7) s.end = addDays(s.start, 6);
      $('#sEnd').value = s.end; $('#sEnd').min = s.start; save();
    });
    $('#sEnd').addEventListener('change', (e) => {
      s.end = e.target.value || s.end;
      if (daysBetween(s.start, s.end) < 1) s.end = s.start;
      if (daysBetween(s.start, s.end) > 7) { s.end = addDays(s.start, 6); toast('<span class="toast__ic">📅</span><span>Демо собирает поездки до 7 дней</span>'); }
      e.target.value = s.end; save();
    });
    $$('[data-trav]').forEach((b) => b.addEventListener('click', () => {
      s.travelers = Math.min(6, Math.max(1, s.travelers + Number(b.dataset.trav)));
      $('#sTrav').textContent = `${s.travelers} чел.`; save();
    }));
    const setBudget = (v, from) => {
      v = Math.max(1000, Math.min(1000000, Number(String(v).replace(/\D/g, '')) || 0));
      s.budget = v;
      if (from !== 'input') $('#sBudget').value = v.toLocaleString('ru-RU');
      if (from !== 'range') $('#sRange').value = v;
      save();
    };
    $('#sBudget').addEventListener('change', (e) => setBudget(e.target.value));
    $('#sRange').addEventListener('input', (e) => setBudget(e.target.value, 'range'));
    $$('[data-interest]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.interest;
      s.interests = s.interests.includes(id) ? s.interests.filter((x) => x !== id) : [...s.interests, id];
      b.setAttribute('aria-pressed', s.interests.includes(id)); save();
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      setBudget($('#sBudget').value);
      const m = CITIES.find((c) => c.name.toLowerCase() === cityIn.value.trim().toLowerCase() || c.short.toLowerCase() === cityIn.value.trim().toLowerCase());
      if (m) s.city = m.id;
      else if (cityIn.value.trim() !== cityById(s.city).name) {
        toast('<span class="toast__ic">📍</span><span>Выберите город из списка — в демо их шесть</span>');
        cityIn.focus();
        return;
      }
      runSearch();
    });
  }

  async function runSearch() {
    const token = ++runToken;
    const s = S.search;
    const c = cityById(s.city);
    const days = Math.max(1, Math.min(7, daysBetween(s.start, s.end)));
    const nights = Math.max(days - 1, 0);
    const trips = TIERS.map((t) => makeTrip({ city: c.id, start: s.start, days, travelers: s.travelers, budget: s.budget, tier: t.idx, interests: s.interests.length ? s.interests : ['walk'] }));
    const totals = trips.map((t) => calc(t).total);
    const found = [];
    trips[1].plan.forEach((d) => d.forEach((i) => { if (!found.includes(i.pid)) found.push(i.pid); }));

    $('#results').innerHTML = '';
    const run = $('#run');
    const steps = [
      ['Ищем, как добраться', `${c.transport.length} варианта ${c.from}, от ${rub(Math.min(...c.transport.map((t) => t.price)) * s.travelers)}`],
      ['Подбираем жильё', nights ? `3 подходят на ${nights} ${plural(nights, 'ночь', 'ночи', 'ночей')}` : 'Поездка на один день — жильё не нужно'],
      ['Собираем места под интересы', `${found.length} ${plural(found.length, 'место', 'места', 'мест')} в маршруте на ${days} ${daysWord(days)}`],
      ['Считаем бюджет', `3 плана: от ${rub(Math.min(...totals))} до ${rub(Math.max(...totals))}`],
    ];
    run.innerHTML = `<section class="run" aria-live="polite">
      <div>
        <h2 class="run__title">Собираем поездку: ${c.name}, ${fmtRange(s.start, days)}</h2>
        <ol class="steps">${steps.map((st, i) => `<li data-step="${i}"><span class="st-ic"><span>${i + 1}</span></span><div><b>${st[0]}</b><small></small></div></li>`).join('')}</ol>
      </div>
      <div>
        <div class="run__counter num" id="runCounter">0</div>
        <p class="muted small" id="runCounterLbl">вариантов проверено</p>
        <div class="run__feed" id="runFeed" style="margin-top:18px"></div>
      </div>
    </section>`;
    run.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });

    const counter = $('#runCounter');
    let count = 0;
    const target = 600 + (c.places.length * 37) + days * 51;
    const bump = (to, ms) => new Promise((res) => {
      const from = count, t0 = performance.now();
      const step = (now) => {
        if (token !== runToken) return res();
        const k = Math.min(1, (now - t0) / ms);
        count = Math.round(from + (to - from) * k);
        counter.textContent = count.toLocaleString('ru-RU');
        k < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
    const speed = reduced ? 0.15 : 1;
    const feed = $('#runFeed');
    for (let i = 0; i < steps.length; i++) {
      if (token !== runToken) return;
      const li = $(`[data-step="${i}"]`, run);
      li.classList.add('active');
      if (i === 0) {
        await bump(Math.round(target * 0.15), 800 * speed);
        c.transport.forEach((t) => feed.insertAdjacentHTML('beforeend', `<div class="find"><div class="ph" aria-hidden="true">${t.name.includes('Самол') ? '✈️' : '🚆'}</div><div><b>${t.name}</b><small>${rub(t.price)}</small></div></div>`));
      } else if (i === 1) {
        await bump(Math.round(target * 0.7), 1000 * speed);
        c.stay.forEach((t) => feed.insertAdjacentHTML('beforeend', `<div class="find"><div class="ph" aria-hidden="true">🛏️</div><div><b>${t.name}</b><small>${rub(t.price)} в сутки</small></div></div>`));
      } else if (i === 2) {
        for (const pid of found) {
          if (token !== runToken) return;
          const p = placeById(c, pid);
          feed.insertAdjacentHTML('beforeend', `<div class="find">${thumb(p, '', 'sm')}<div><b>${p.name}</b><small>${p.price ? rub(p.price) : 'бесплатно'}</small></div></div>`);
          count += 13; counter.textContent = count.toLocaleString('ru-RU');
          await sleep(160 * speed);
        }
      } else {
        await bump(target, 600 * speed);
      }
      if (token !== runToken) return;
      li.classList.remove('active');
      li.classList.add('done');
      $('small', li).textContent = steps[i][1];
      await sleep(250 * speed);
    }
    if (token !== runToken) return;
    S.results = { city: c.id, start: s.start, days, travelers: s.travelers, budget: s.budget, trips };
    S.guide.searched = true;
    save();
    renderResults(true);
    renderGuide();
  }

  function renderResults(scroll) {
    const R = S.results;
    if (!R) return;
    const c = cityById(R.city);
    const calcs = R.trips.map(calc);
    const fits = calcs.map((r) => r.total <= R.budget);
    let best = -1;
    fits.forEach((f, i) => { if (f) best = i; });
    if (best < 0) best = 0;
    const used = new Set();
    const pickPhoto = (t) => {
      for (const day of t.plan) for (const i of day) { const p = placeById(c, i.pid); if (p && p.photo && !used.has(p.photo)) { used.add(p.photo); return p.photo; } }
      return c.photo;
    };
    const earnTxt = S.flags.firstSave ? '+50 баллов за сохранение' : '+100 баллов за первое сохранение';
    $('#results').innerHTML = `<section class="section" style="margin-top:40px" aria-labelledby="hRes">
      <div class="section__head">
        <div>
          <h2 class="h2" id="hRes">${c.name}: три готовых плана</h2>
          <p class="muted" style="margin-top:6px">${fmtRange(R.start, R.days)}, ${R.travelers} чел., бюджет ${rub(R.budget)}</p>
        </div>
        <button class="btn btn--ghost btn--sm" type="button" data-action="rerun">Подобрать заново</button>
      </div>
      <div class="tickets">
        ${R.trips.map((t, i) => {
          const r = calcs[i];
          const diff = R.budget - r.total;
          const ph = pickPhoto(t);
          return `<article class="ticket ${i === best ? 'ticket--best' : ''}">
            <div class="ticket__photo" style="background-image:url('${photo(ph)}')">
              ${i === best ? '<span class="tag tag--best">Лучший под ваш бюджет</span>' : ''}
            </div>
            <div class="ticket__body">
              <h3>${TIERS[i].name}</h3>
              <p>${r.tr.name} и ${lcFirst(r.st.name)}</p>
              <ul class="ticket__days">
                ${t.plan.map((d, k) => `<li><span>День ${k + 1}</span><div>${d.map((x) => placeById(c, x.pid)).filter((p) => p.cat !== 'food').map((p) => esc(p.name)).slice(0, 3).join(', ') || 'Отдых и дорога'}</div></li>`).join('')}
              </ul>
            </div>
            <div class="ticket__cut" aria-hidden="true"></div>
            <div class="ticket__stub">
              <div class="ticket__price"><b class="num">${rub(r.total)}</b>${diff >= 0 ? `<span class="tag tag--ok">Запас ${rub(diff)}</span>` : `<span class="tag tag--over">+${rub(-diff)} к бюджету</span>`}</div>
              ${costBar(r)}
              <button class="btn ${i === best ? 'btn--primary' : 'btn--soft'} btn--block" type="button" data-open-result="${i}">Открыть в конструкторе</button>
              <div class="ticket__earn"><span class="coin" aria-hidden="true"></span>${earnTxt}</div>
            </div>
          </article>`;
        }).join('')}
      </div>
    </section>`;
    if (scroll) $('#results').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  // =====================================================================
  //  КОНСТРУКТОР
  // =====================================================================
  function planner() {
    const d = S.draft;
    if (!d) {
      $('#app').innerHTML = `<div class="wrap">
        <h1 class="page-title">Конструктор поездки</h1>
        <p class="page-sub">Начните с подбора на главной или выберите город — соберём черновик маршрута.</p>
        <div class="cities" style="margin-top:28px">${CITIES.map((c) => `<button class="city" type="button" data-blank="${c.id}">${img(c.photo, '', 'md')}<span class="city__txt"><b>${c.name}</b><small>${c.tagline}</small></span></button>`).join('')}</div>
      </div>`;
      return;
    }
    const c = cityById(d.city);
    ui.day = Math.min(ui.day, d.days - 1);
    $('#app').innerHTML = `<div class="wrap">
      <div class="planner-head" id="pHead"></div>
      <div class="planner">
        <section class="panel" aria-label="Маршрут и дела">
          <div class="tabs" role="tablist">
            <button role="tab" type="button" data-tab="route" aria-selected="${ui.tab === 'route'}">Маршрут</button>
            <button role="tab" type="button" data-tab="check" aria-selected="${ui.tab === 'check'}">Список дел <span class="tab-count" id="checkCount"></span></button>
          </div>
          <div id="pBody"></div>
        </section>
        <aside class="side">
          <div class="map" id="map"><div class="map__fallback">Загружаем карту…</div></div>
          <section class="panel budget" id="budget" aria-label="Бюджет поездки"></section>
        </aside>
      </div>
    </div>`;
    renderHead();
    renderBody();
    renderBudget();
    initMap(c);
  }

  function renderHead() {
    const d = S.draft, c = cityById(d.city);
    $('#pHead').innerHTML = `
      ${img(c.photo, 'planner-head__img', 'sm', c.name)}
      <div>
        <h1>${c.name}, ${d.days} ${daysWord(d.days)}</h1>
        <div class="planner-head__meta">
          <span class="tag">${fmtRange(d.start, d.days)}</span>
          <span class="tag">${d.travelers} чел.</span>
          ${d.id ? '<span class="tag tag--ok">Сохранена</span>' : '<span class="tag tag--sun">Черновик</span>'}
        </div>
      </div>
      <div class="planner-head__ctrl">
        <div class="field"><label for="pStart">Начало</label><input class="input" type="date" id="pStart" value="${d.start}" min="${iso(new Date())}"></div>
        <div class="field"><span class="field__label" id="pDaysLbl">Дней</span>
          <div class="stepper" role="group" aria-labelledby="pDaysLbl"><button type="button" data-pdays="-1" aria-label="Меньше дней">−</button><output>${d.days}</output><button type="button" data-pdays="1" aria-label="Больше дней">+</button></div></div>
        <div class="field"><span class="field__label" id="pTravLbl">Кто едет</span>
          <div class="stepper" role="group" aria-labelledby="pTravLbl"><button type="button" data-ptrav="-1" aria-label="Меньше">−</button><output>${d.travelers} чел.</output><button type="button" data-ptrav="1" aria-label="Больше">+</button></div></div>
      </div>`;
    $('#pStart').addEventListener('change', (e) => { if (e.target.value) { d.start = e.target.value; touch(); renderHead(); renderBody(); } });
    $$('[data-pdays]', $('#pHead')).forEach((b) => b.addEventListener('click', () => {
      const n = Math.min(7, Math.max(1, d.days + Number(b.dataset.pdays)));
      if (n === d.days) return;
      if (n > d.days) d.plan.push([]);
      else {
        const removed = d.plan.pop();
        if (removed.length) toast(`<span class="toast__ic">🗓️</span><span>День ${d.days} убран вместе с ${removed.length} ${plural(removed.length, 'местом', 'местами', 'местами')}</span>`);
      }
      d.days = n; ui.day = Math.min(ui.day, n - 1);
      touch(); renderHead(); renderBody(); renderBudget(); updateMap();
    }));
    $$('[data-ptrav]', $('#pHead')).forEach((b) => b.addEventListener('click', () => {
      d.travelers = Math.min(6, Math.max(1, d.travelers + Number(b.dataset.ptrav)));
      touch(); renderHead(); renderBudget();
    }));
  }

  const touch = () => { save(); };

  function renderBody() {
    const d = S.draft;
    const visible = d.checklist.filter((it) => checkText(d, it) !== null);
    $('#checkCount').textContent = `${visible.filter((x) => x.done).length}/${visible.length}`;
    if (ui.tab === 'check') return renderChecklist();
    const c = cityById(d.city);
    const items = d.plan[ui.day].slice().sort((a, b) => sortKey(a.time) - sortKey(b.time));
    $('#pBody').innerHTML = `
      <div class="days" role="tablist" aria-label="Дни поездки">
        ${d.plan.map((day, i) => `<button class="day-btn" role="tab" type="button" data-day="${i}" aria-selected="${i === ui.day}"><b>День ${i + 1}</b><small>${dayLabel(d.start, i)}, ${day.length} ${plural(day.length, 'место', 'места', 'мест')}</small></button>`).join('')}
      </div>
      ${items.length ? `<ol class="items">${items.map((it, k) => {
        const p = placeById(c, it.pid);
        return `<li class="item" data-pid="${p.id}">
          <span class="item__n">${k + 1}</span>
          <input class="item__time" type="time" value="${it.time}" data-time="${p.id}" aria-label="Время: ${esc(p.name)}">
          ${thumb(p)}
          <div class="item__name"><b>${esc(p.name)}</b><small>${CATEGORIES[p.cat].name}, ${fmtDur(p.dur)}</small></div>
          <span class="item__price ${p.price ? '' : 'free'}">${p.price ? rub(p.price) : 'Бесплатно'}</span>
          <span class="item__ctrl">
            <button class="icon-btn" type="button" data-move="${p.id}" data-dir="-1" aria-label="Раньше" ${k === 0 ? 'disabled' : ''}>↑</button>
            <button class="icon-btn" type="button" data-move="${p.id}" data-dir="1" aria-label="Позже" ${k === items.length - 1 ? 'disabled' : ''}>↓</button>
            <button class="icon-btn icon-btn--danger" type="button" data-remove="${p.id}" aria-label="Убрать ${esc(p.name)}">✕</button>
          </span>
        </li>`;
      }).join('')}</ol>` : `<div class="empty"><b>День пока свободен</b>Добавьте места из каталога или доверьте выбор нам.</div>`}
      <div class="add-row">
        <button class="btn btn--primary" type="button" data-action="add-place">+ Добавить место</button>
        <button class="btn btn--ghost" type="button" data-action="suggest">Подобрать за меня</button>
      </div>`;

    $$('[data-day]').forEach((b) => b.addEventListener('click', () => { ui.day = Number(b.dataset.day); renderBody(); updateMap(); }));
    $$('[data-time]').forEach((inp) => inp.addEventListener('change', () => {
      const it = d.plan[ui.day].find((x) => x.pid === inp.dataset.time);
      if (it && inp.value) { it.time = inp.value; touch(); renderBody(); updateMap(); }
    }));
    $$('.item').forEach((li) => {
      li.addEventListener('mouseenter', () => highlight(li.dataset.pid, true));
      li.addEventListener('mouseleave', () => highlight(li.dataset.pid, false));
    });
  }

  function moveItem(pid, dir) {
    const d = S.draft;
    const items = d.plan[ui.day].slice().sort((a, b) => sortKey(a.time) - sortKey(b.time));
    const i = items.findIndex((x) => x.pid === pid), j = i + dir;
    if (i < 0 || j < 0 || j >= items.length) return;
    const t = items[i].time; items[i].time = items[j].time; items[j].time = t;
    touch(); renderBody(); updateMap();
  }

  function removeItem(pid) {
    const d = S.draft, c = cityById(d.city);
    const day = d.plan[ui.day];
    const idx = day.findIndex((x) => x.pid === pid);
    if (idx < 0) return;
    const [it] = day.splice(idx, 1);
    const dayIdx = ui.day;
    touch(); renderBody(); renderBudget(); updateMap();
    toast(`<span class="toast__ic">🗑️</span><span>«${esc(placeById(c, pid).name)}» убрали из дня ${dayIdx + 1}</span>`, {
      label: 'Вернуть',
      fn: () => { if (S.draft === d) { d.plan[dayIdx].push(it); touch(); if (location.hash.startsWith('#/plan')) { renderBody(); renderBudget(); updateMap(); } } },
    });
  }

  function nextSlot(day, dur) {
    const c = cityById(S.draft.city);
    const busy = day.map((it) => { const p = placeById(c, it.pid); const a = sortKey(it.time); return [a, a + (p ? p.dur * 60 : 60)]; });
    const need = Math.max(30, Math.round((dur || 1) * 60));
    for (let t = 600; t <= 20 * 60; t += 30) {
      if (busy.every(([a, b]) => t + need <= a || t >= b)) return fromMin(t);
    }
    return '20:00';
  }

  function addPlace(pid, btn) {
    const d = S.draft, c = cityById(d.city);
    const day = d.plan[ui.day];
    if (day.some((x) => x.pid === pid)) return;
    const p = placeById(c, pid);
    day.push({ pid, time: p.at || nextSlot(day, p.dur) });
    S.guide.added = true;
    touch(); renderBody(); renderBudget(); updateMap(); renderGuide();
    const li = $(`.item[data-pid="${pid}"]`);
    if (li) li.classList.add('added');
    if (btn) { btn.textContent = 'В маршруте'; btn.disabled = true; }
    return p;
  }

  function scorePlace(p, interests) {
    const cats = new Set(interests.flatMap((id) => (INTERESTS.find((i) => i.id === id) || { cats: [] }).cats));
    return (cats.has(p.cat) ? 10 : 0) + (p.photo ? 1 : 0) - (p.long ? 3 : 0);
  }

  function suggest(btn) {
    const d = S.draft, c = cityById(d.city);
    const used = new Set(d.plan.flat().map((x) => x.pid));
    const cand = c.places.filter((p) => !used.has(p.id) && p.cat !== 'food').sort((a, b) => scorePlace(b, d.interests || []) - scorePlace(a, d.interests || []));
    const p = cand[0] || c.places.find((x) => !d.plan[ui.day].some((y) => y.pid === x.id));
    if (!p) { toast('<span class="toast__ic">✨</span><span>В этом дне уже всё лучшее из каталога</span>'); return; }
    addPlace(p.id);
    const why = (d.interests || []).map((id) => INTERESTS.find((i) => i.id === id)).find((i) => i && i.cats.includes(p.cat));
    toast(`<span class="toast__ic">✨</span><span>Добавили «${esc(p.name)}»${why ? ` — подходит под «${why.name}»` : ''}</span>`);
  }

  function openCatalog() {
    const d = S.draft, c = cityById(d.city);
    let cat = 'all', q = '';
    openModal(`<div class="modal__head"><h2>Добавить место в день ${ui.day + 1}</h2><button class="icon-btn" type="button" data-close aria-label="Закрыть">✕</button></div>
      <div class="modal__tools">
        <input class="input" id="catQ" placeholder="Найти место или кафе" aria-label="Поиск по каталогу" autofocus>
        <div class="chips" id="catF">
          <button type="button" class="chip" data-cf="all" aria-pressed="true">Все</button>
          ${Object.entries(CATEGORIES).filter(([k]) => c.places.some((p) => p.cat === k)).map(([k, v]) => `<button type="button" class="chip" data-cf="${k}" aria-pressed="false">${v.icon} ${v.many}</button>`).join('')}
        </div>
      </div>
      <div class="modal__body"><div class="catalog" id="catGrid"></div></div>`);
    const draw = () => {
      const inDay = new Set(d.plan[ui.day].map((x) => x.pid));
      const list = c.places.filter((p) => (cat === 'all' || p.cat === cat) && (!q || (p.name + ' ' + p.desc).toLowerCase().includes(q)));
      $('#catGrid').innerHTML = list.length ? list.map((p) => `<article class="pc">
        ${p.photo ? img(p.photo, 'pc__img', 'sm', p.name) : `<div class="ph ph--${p.cat}" aria-hidden="true">${CATEGORIES[p.cat].icon}</div>`}
        <div class="pc__body"><b>${esc(p.name)}</b><p>${esc(p.desc)}</p>
          <div class="pc__row"><span class="item__price ${p.price ? '' : 'free'}">${p.price ? rub(p.price) : 'Бесплатно'}</span>
          <button class="btn btn--soft" type="button" data-addp="${p.id}" ${inDay.has(p.id) ? 'disabled' : ''}>${inDay.has(p.id) ? 'В маршруте' : 'Добавить'}</button></div>
        </div></article>`).join('') : '<div class="empty" style="grid-column:1/-1"><b>Ничего не нашли</b>Попробуйте другое слово или снимите фильтр.</div>';
    };
    draw();
    $('#modal [data-close]').addEventListener('click', closeModal);
    $('#catQ').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    $('#catF').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cf]'); if (!b) return;
      cat = b.dataset.cf; $$('[data-cf]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw();
    });
    $('#catGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-addp]'); if (!b) return;
      const p = addPlace(b.dataset.addp, b);
      if (p) toast(`<span class="toast__ic">📍</span><span>«${esc(p.name)}» в дне ${ui.day + 1}, ${p.at || d.plan[ui.day].find((x) => x.pid === p.id).time}</span>`);
    });
  }

  function renderChecklist() {
    const d = S.draft;
    const visible = d.checklist.map((it, i) => ({ it, i, text: checkText(d, it) })).filter((x) => x.text !== null);
    const doneN = visible.filter((x) => x.it.done).length;
    $('#pBody').innerHTML = `
      <div class="check-progress"><div class="limit__bar"><i style="width:${(doneN / Math.max(1, visible.length)) * 100}%"></i></div><b class="num">${doneN} из ${visible.length}</b></div>
      <p class="muted small" style="margin-top:8px">${d.checkRewarded ? 'Всё готово — баллы за чек-лист начислены.' : 'Отметьте все дела — начислим 50 баллов.'}</p>
      <ul class="checklist">${visible.map((x) => `<li><label class="check ${x.it.done ? 'done' : ''}"><input type="checkbox" data-check="${x.i}" ${x.it.done ? 'checked' : ''}><span>${esc(x.text)}</span>${x.it.k ? '' : `<button class="icon-btn icon-btn--danger" type="button" data-uncheck="${x.i}" aria-label="Удалить дело">✕</button>`}</label></li>`).join('')}</ul>
      <form class="add-row" id="checkAdd"><input class="input" id="checkNew" placeholder="Своё дело, например «Купить адаптер»" aria-label="Новое дело" style="flex:1;min-width:200px"><button class="btn btn--primary" type="submit">Добавить</button></form>`;
    $('#checkAdd').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#checkNew').value.trim();
      if (!v) return;
      d.checklist.push({ text: v.slice(0, 120), done: false });
      touch(); renderBody();
      $('#checkNew').focus();
    });
    $$('[data-check]').forEach((cb) => cb.addEventListener('change', () => {
      d.checklist[Number(cb.dataset.check)].done = cb.checked;
      const vis = d.checklist.filter((it) => checkText(d, it) !== null);
      if (vis.every((x) => x.done) && !d.checkRewarded) {
        d.checkRewarded = true;
        syncSaved();
        earn(null, 50, `Список дел готов: ${cityById(d.city).short}`, cb);
      }
      touch(); renderBody();
    }));
    $$('[data-uncheck]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); d.checklist.splice(Number(b.dataset.uncheck), 1); touch(); renderBody(); }));
  }

  function syncSaved() {
    const d = S.draft;
    if (!d || !d.id) return;
    const i = S.trips.findIndex((t) => t.id === d.id);
    if (i >= 0) { S.trips[i].checklist = clone(d.checklist); S.trips[i].checkRewarded = d.checkRewarded; }
  }

  function renderBudget() {
    const d = S.draft, c = cityById(d.city);
    const r = calc(d);
    const diff = d.budget - r.total;
    const pct = Math.min(100, (r.total / Math.max(1, d.budget)) * 100);
    const cheaperStay = c.stay.filter((s) => s.price < r.st.price).sort((a, b) => b.price - a.price)[0];
    const cheaperTr = c.transport.filter((t) => t.price < r.tr.price).sort((a, b) => b.price - a.price)[0];
    const saveStay = cheaperStay ? calc({ ...d, stay: cheaperStay.id }).total : 0;
    const saveTr = cheaperTr ? calc({ ...d, transport: cheaperTr.id }).total : 0;
    const earnLine = d.id ? 'Поездка в «Моих поездках»' : (S.flags.firstSave ? '+50 баллов за сохранение' : '+100 баллов за первое сохранение');
    $('#budget').innerHTML = `
      <h2>Бюджет поездки</h2>
      <div class="brow"><span>Транспорт</span><b>${rub(r.transport)}</b>
        <select class="select" data-sel="transport" aria-label="Транспорт">${c.transport.map((t) => `<option value="${t.id}" ${t.id === r.tr.id ? 'selected' : ''}>${t.name}, ${rub(t.price)} на чел.</option>`).join('')}</select>
        <small>${r.tr.note}, ${c.from}</small></div>
      <div class="brow"><span>Жильё</span><b>${rub(r.stay)}</b>
        <select class="select" data-sel="stay" aria-label="Жильё">${c.stay.map((t) => `<option value="${t.id}" ${t.id === r.st.id ? 'selected' : ''}>${t.name}, ${rub(t.price)} в сутки</option>`).join('')}</select>
        <small>${r.nights ? `${r.nights} ${plural(r.nights, 'ночь', 'ночи', 'ночей')} × ${rub(r.st.price)}${r.units > 1 ? ` × ${r.units} ${r.perBed ? plural(r.units, 'место', 'места', 'мест') : plural(r.units, 'номер', 'номера', 'номеров')}` : ''}` : 'Поездка на один день'}</small></div>
      <div class="brow"><span>Еда</span><b>${rub(r.food)}</b><small>${r.foodN} ${plural(r.foodN, 'кафе', 'кафе', 'кафе')} по маршруту</small></div>
      <div class="brow"><span>Досуг и билеты</span><b>${rub(r.fun)}</b><small>${r.paidN ? `${r.paidN} ${plural(r.paidN, 'платное место', 'платных места', 'платных мест')}` : 'Только бесплатные места'}</small></div>
      <div class="btotal"><span>Итого</span><b class="num">${rub(r.total)}</b></div>
      <div class="limit">
        <div class="limit__bar" aria-hidden="true"><i class="${diff < 0 ? 'over' : ''}" style="width:${pct}%"></i></div>
        <div class="limit__txt"><label for="pBudget">Мой бюджет</label><span>${diff >= 0 ? `Запас ${rub(diff)}` : `<b style="color:var(--coral-ink)">Перебор ${rub(-diff)}</b>`}</span></div>
        <div class="budget-input" style="margin-top:8px"><input class="input num" id="pBudget" inputmode="numeric" value="${d.budget.toLocaleString('ru-RU')}"></div>
      </div>
      ${diff < 0 && (cheaperStay || cheaperTr) ? `<div class="tip"><span><b>Не укладываемся.</b> Можно сэкономить:</span>
        ${cheaperStay ? `<button class="btn btn--ghost btn--sm" type="button" data-cheaper="stay" data-id="${cheaperStay.id}">${esc(cheaperStay.name)}: −${rub(r.total - saveStay)}</button>` : ''}
        ${cheaperTr ? `<button class="btn btn--ghost btn--sm" type="button" data-cheaper="transport" data-id="${cheaperTr.id}">${esc(cheaperTr.name)}: −${rub(r.total - saveTr)}</button>` : ''}
      </div>` : ''}
      <div class="budget__actions">
        <button class="btn btn--hot btn--block" type="button" data-action="save-trip">${d.id ? 'Сохранить изменения' : 'Сохранить поездку'}</button>
        <button class="btn btn--ghost btn--block" type="button" data-action="share">Поделиться планом</button>
        <div class="earn-hint"><span class="coin" aria-hidden="true" style="width:18px;height:18px"></span>${earnLine}</div>
      </div>`;
    $$('[data-sel]', $('#budget')).forEach((s) => s.addEventListener('change', () => { d[s.dataset.sel] = s.value; touch(); renderBudget(); if (ui.tab === 'check') renderBody(); }));
    $$('[data-cheaper]', $('#budget')).forEach((b) => b.addEventListener('click', () => {
      d[b.dataset.cheaper] = b.dataset.id; touch(); renderBudget();
      toast('<span class="toast__ic">💸</span><span>Заменили — бюджет пересчитан</span>');
    }));
    $('#pBudget').addEventListener('change', (e) => {
      d.budget = Math.max(1000, Number(e.target.value.replace(/\D/g, '')) || d.budget);
      touch(); renderBudget();
    });
  }

  function saveTrip(btn) {
    const d = S.draft;
    if (!d) return;
    const c = cityById(d.city);
    const r = calc(d);
    const isNew = !d.id;
    const hadCity = S.trips.some((t) => t.city === d.city);
    if (isNew) {
      d.id = 't' + Date.now().toString(36);
      d.savedAt = Date.now();
      S.trips.unshift(clone(d));
    } else {
      const i = S.trips.findIndex((t) => t.id === d.id);
      if (i >= 0) S.trips[i] = clone(d); else S.trips.unshift(clone(d));
    }
    save();
    if (isNew) {
      if (!S.flags.firstSave) earn('firstSave', 100, 'за первое сохранение поездки', btn);
      else earn(null, 50, `за поездку: ${c.short}`, btn);
      if (r.total <= d.budget && !S.flags.budgetFit) setTimeout(() => earn('budgetFit', 30, 'поездка укладывается в бюджет', btn), 700);
      const stamps = new Set(S.trips.map((t) => t.city));
      if (stamps.size === CITIES.length && !S.flags.allStamps) setTimeout(() => earn('allStamps', 500, 'все шесть штампов в паспорте', btn), 1300);
      setTimeout(() => go(`#/trips?fresh=${d.id}${hadCity ? '' : `&stamp=${d.city}`}`), 1500);
    } else {
      toast('<span class="toast__ic">✔</span><span>Изменения сохранены</span>');
      renderHead(); renderBudget();
    }
  }

  // ---------- Карта ----------
  function initMap(c) {
    const el = $('#map');
    if (!window.L) { el.innerHTML = '<div class="map__fallback">Карта не загрузилась — проверьте интернет. Маршрут и бюджет работают без неё.</div>'; return; }
    el.innerHTML = '';
    map = L.map(el, { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView(c.center, c.zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    mapLayer = L.layerGroup().addTo(map);
    updateMap();
  }

  const markers = {};
  function updateMap() {
    if (!map || !S.draft) return;
    const d = S.draft, c = cityById(d.city);
    mapLayer.clearLayers();
    Object.keys(markers).forEach((k) => delete markers[k]);
    const items = d.plan[ui.day].slice().sort((a, b) => sortKey(a.time) - sortKey(b.time)).map((it) => placeById(c, it.pid)).filter(Boolean);
    const lls = items.map((p) => p.ll);
    if (lls.length > 1) L.polyline(lls, { color: '#00A362', weight: 3, dashArray: '1 9', lineCap: 'round' }).addTo(mapLayer);
    items.forEach((p, i) => {
      const m = L.marker(p.ll, {
        icon: L.divIcon({ className: '', html: `<div class="mk ${p.cat === 'food' ? 'mk--food' : ''}"><span>${i + 1}</span></div>`, iconSize: [30, 30], iconAnchor: [15, 36] }),
        title: p.name, keyboard: false,
      }).bindTooltip(`${esc(p.name)}`, { direction: 'top', offset: [0, -34] }).addTo(mapLayer);
      markers[p.id] = m;
    });
    if (lls.length > 1) map.fitBounds(L.latLngBounds(lls), { padding: [36, 36], maxZoom: 14 });
    else if (lls.length === 1) map.setView(lls[0], 14);
    else map.setView(c.center, c.zoom);
    setTimeout(() => map && map.invalidateSize(), 60);
  }
  function highlight(pid, on) {
    const m = markers[pid];
    if (!m) return;
    const el = m.getElement && m.getElement();
    if (el) { const mk = el.querySelector('.mk'); if (mk) mk.classList.toggle('mk--hl', on); }
    if (on) m.openTooltip(); else m.closeTooltip();
  }

  // ---------- Поделиться ----------
  const b64e = (s) => btoa(unescape(encodeURIComponent(s))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const b64d = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  function shareLink(t) {
    const o = { c: t.city, s: t.start, d: t.days, n: t.travelers, b: t.budget, tr: t.transport, st: t.stay, i: t.interests || [], p: t.plan.map((day) => day.map((x) => `${x.pid}@${x.time}`)) };
    return `${location.origin}${location.pathname}#/shared?d=${b64e(JSON.stringify(o))}`;
  }
  function decodeShared(code) {
    const o = JSON.parse(b64d(code));
    const c = cityById(o.c);
    if (!c) throw new Error('city');
    const plan = o.p.map((day) => day.map((x) => { const [pid, time] = x.split('@'); return { pid, time }; }).filter((x) => placeById(c, x.pid)));
    return { id: null, city: c.id, start: o.s, days: plan.length, travelers: o.n, budget: o.b, tier: 1, interests: o.i || [], transport: o.tr, stay: o.st, plan, checklist: baseChecklist(c), checkRewarded: false };
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  }

  function openShare(t, btn) {
    const link = shareLink(t);
    const c = cityById(t.city);
    openModal(`<div class="modal__head"><h2>Поделиться планом</h2><button class="icon-btn" type="button" data-close aria-label="Закрыть">✕</button></div>
      <div class="modal__body">
        <p class="muted">Друг откроет маршрут «${c.name}, ${t.days} ${daysWord(t.days)}» и сможет сохранить его себе.</p>
        <input class="input share-input" id="shareLink" readonly value="${esc(link)}" style="margin-top:14px" aria-label="Ссылка на план">
        <div class="budget__actions"><button class="btn btn--primary btn--block" type="button" id="copyLink">Скопировать ссылку</button>
        ${S.flags.share ? '' : '<div class="earn-hint"><span class="coin" aria-hidden="true" style="width:18px;height:18px"></span>+150 баллов за первую отправку</div>'}</div>
      </div>`, 'sm');
    $('#modal [data-close]').addEventListener('click', closeModal);
    $('#copyLink').addEventListener('click', async (e) => {
      const ok = await copyText(link);
      if (!ok) { $('#shareLink').select(); }
      e.target.textContent = ok ? 'Ссылка скопирована' : 'Выделили — скопируйте вручную';
      if (!S.flags.share) earn('share', 150, 'за то, что поделились планом', e.target);
    });
  }

  // =====================================================================
  //  ОБЩИЙ ПЛАН (по ссылке)
  // =====================================================================
  function sharedPage(params) {
    let t;
    try { t = decodeShared(params.get('d') || ''); } catch (e) { t = null; }
    if (!t) {
      $('#app').innerHTML = `<div class="wrap"><h1 class="page-title">Ссылка не открылась</h1><p class="page-sub">Похоже, она обрезалась при копировании. Попросите прислать её ещё раз или подберите поездку сами.</p><a class="btn btn--primary" style="margin-top:20px" href="#/">Подобрать поездку</a></div>`;
      return;
    }
    const c = cityById(t.city), r = calc(t);
    $('#app').innerHTML = `<div class="wrap">
      <div class="shared-banner"><div><b class="h3">Вам прислали план поездки</b><p>${c.name}, ${fmtRange(t.start, t.days)}, ${rub(r.total)} на ${t.travelers} чел.</p></div>
        <button class="btn btn--sun" type="button" data-action="adopt">Сохранить себе и редактировать</button></div>
      <div class="planner" style="margin-top:24px">
        <section class="panel">${t.plan.map((day, i) => `<h3 class="h3" style="margin:${i ? '22px' : '0'} 0 12px">День ${i + 1}, ${dayLabel(t.start, i)}</h3>
          <ol class="items">${day.slice().sort((a, b) => sortKey(a.time) - sortKey(b.time)).map((it, k) => { const p = placeById(c, it.pid); return `<li class="item" style="grid-template-columns:30px 60px 60px minmax(0,1fr) auto"><span class="item__n">${k + 1}</span><b class="num">${it.time}</b>${thumb(p)}<div class="item__name"><b>${esc(p.name)}</b><small>${CATEGORIES[p.cat].name}</small></div><span class="item__price ${p.price ? '' : 'free'}">${p.price ? rub(p.price) : 'Бесплатно'}</span></li>`; }).join('')}</ol>`).join('')}
        </section>
        <aside class="panel budget"><h2>Бюджет</h2>
          <div class="brow"><span>Транспорт</span><b>${rub(r.transport)}</b><small>${r.tr.name}</small></div>
          <div class="brow"><span>Жильё</span><b>${rub(r.stay)}</b><small>${r.st.name}</small></div>
          <div class="brow"><span>Еда</span><b>${rub(r.food)}</b></div>
          <div class="brow"><span>Досуг и билеты</span><b>${rub(r.fun)}</b></div>
          <div class="btotal"><span>Итого</span><b>${rub(r.total)}</b></div>
          ${costBar(r)}
        </aside>
      </div></div>`;
    $('[data-action="adopt"]').addEventListener('click', () => { S.draft = t; ui.day = 0; ui.tab = 'route'; save(); go('#/plan'); });
  }

  // =====================================================================
  //  ЛИЧНЫЙ КАБИНЕТ / МОИ ПОЕЗДКИ
  // =====================================================================
  function walletCard() {
    const li = levelOf(S.earned);
    const next = LEVELS[li + 1];
    const last = S.history.find((h) => h.amount > 0);
    const prog = next ? ((S.earned - LEVELS[li].min) / (next.min - LEVELS[li].min)) * 100 : 100;
    return `<section class="wallet" aria-label="Мои бонусы">
      <h2>Мои бонусы</h2>
      <div class="wallet__value num">${S.points.toLocaleString('ru-RU')}<small>${ptsWord(S.points)}</small></div>
      <p class="wallet__last">${last ? `+${last.amount} ${esc(last.text)}` : 'Сохраните первую поездку — начислим 100 баллов'}</p>
      <div class="level">
        <div class="level__row"><span>Уровень «${LEVELS[li].name}»</span><span>${next ? `до «${next.name}» ${pts(next.min - S.earned)}` : 'максимальный'}</span></div>
        <div class="level__bar"><i style="width:${Math.max(3, prog)}%"></i></div>
        <p class="level__note">Баллы тратятся внутри сервиса: аудиогиды, маршруты от гидов, скидки на жильё у партнёров.</p>
      </div>
      <a class="btn btn--primary" href="#/bonus">Потратить баллы</a>
    </section>`;
  }

  function cabinet(params) {
    const fresh = params.get('fresh');
    $('#app').innerHTML = `<div class="wrap">
      <h1 class="page-title">Личный кабинет</h1>
      <p class="page-sub">Поездки и баллы в одном месте</p>
      <div class="cabinet">
        ${walletCard()}
        <section aria-labelledby="hTrips">
          <div class="section__head" style="margin-bottom:14px"><h2 class="h2" id="hTrips">Мои поездки</h2><button class="btn btn--soft btn--sm" type="button" data-action="new-trip">Новая поездка</button></div>
          ${S.trips.length ? `<div class="trips">${S.trips.map((t) => {
            const c = cityById(t.city), r = calc(t);
            const vis = t.checklist.filter((it) => checkText(t, it) !== null);
            const dn = vis.filter((x) => x.done).length;
            return `<article class="trip ${t.id === fresh ? 'fresh' : ''}">
              ${img(c.photo, 'trip__img', 'sm', c.name)}
              <div><h3>${c.name}</h3>
                <div class="trip__meta"><span class="tag">${fmtRange(t.start, t.days)}</span><span class="tag">${t.days} ${daysWord(t.days)}</span><span class="tag tag--sun">${rub(r.total)}</span>
                ${dn === vis.length ? '<span class="tag tag--ok">Всё готово</span>' : `<span class="tag">Дела ${dn} из ${vis.length}</span>`}
                ${r.total <= t.budget ? '<span class="tag tag--ok">В бюджете</span>' : '<span class="tag tag--over">Выше бюджета</span>'}</div>
              </div>
              <div class="trip__actions"><button class="btn btn--primary btn--sm" type="button" data-open-trip="${t.id}">Открыть маршрут</button><button class="btn btn--ghost btn--sm" type="button" data-del-trip="${t.id}">Удалить</button></div>
            </article>`;
          }).join('')}</div>` : `<div class="empty"><b>Здесь появятся ваши поездки</b>Подберите первую — за сохранение начислим 100 баллов.<br><button class="btn btn--primary" style="margin-top:16px" type="button" data-action="new-trip">Подобрать поездку</button></div>`}
          <p style="margin-top:18px"><a href="#/bonus">История начислений и доступные награды</a></p>
        </section>
      </div>
    </div>`;
    const stamp = params.get('stamp');
    if (stamp) setTimeout(() => toast(`<span class="toast__ic">🛂</span><span>Новый штамп в паспорте: <b>${cityById(stamp).short}</b></span>`), 400);
  }

  // =====================================================================
  //  БОНУСЫ
  // =====================================================================
  function bonusPage() {
    const li = levelOf(S.earned);
    const stamped = new Map();
    S.trips.slice().reverse().forEach((t) => { if (!stamped.has(t.city)) stamped.set(t.city, t.savedAt || Date.now()); });
    const rot = [-9, 6, -4, 10, -7, 4];
    const colors = ['var(--lagoon-ink)', 'var(--coral-ink)', 'var(--ink)', '#6B4FD8', 'var(--lagoon-deep)', '#B8860B'];
    const hasTrip = S.trips.length > 0 || !!S.draft;
    const tasks = EARN_RULES.map((r) => {
      let done = false, action = '';
      if (r.id === 'firstSave') { done = !!S.flags.firstSave; action = '<a class="btn btn--soft btn--sm" href="#/">Подобрать поездку</a>'; }
      if (r.id === 'nextSave') { done = false; action = S.flags.firstSave ? '<button class="btn btn--soft btn--sm" type="button" data-action="new-trip">Новая поездка</button>' : ''; }
      if (r.id === 'budgetFit') { done = !!S.flags.budgetFit; action = '<a class="btn btn--soft btn--sm" href="#/plan">Открыть конструктор</a>'; }
      if (r.id === 'checklist') { done = S.trips.some((t) => t.checkRewarded); action = hasTrip ? '<button class="btn btn--soft btn--sm" type="button" data-action="open-check">Открыть список дел</button>' : ''; }
      if (r.id === 'profile') { done = !!S.flags.profile; action = '<a class="btn btn--soft btn--sm" href="#/profile">Заполнить профиль</a>'; }
      if (r.id === 'share') { done = !!S.flags.share; action = hasTrip ? '<button class="btn btn--soft btn--sm" type="button" data-action="share-any">Поделиться планом</button>' : '<small>Сначала соберите поездку</small>'; }
      if (r.id === 'invite') { done = !!S.flags.invite; action = '<button class="btn btn--soft btn--sm" type="button" data-action="invite">Скопировать приглашение</button>'; }
      const repeat = !r.once;
      return `<div class="task ${done ? 'done' : ''}"><b>${r.title}</b><span class="task__amt">${done ? '✓ ' : '+'}${r.amount}</span>
        <small>${done ? 'Выполнено' : repeat ? 'Можно повторять' : 'Один раз'}</small>${done ? '' : action}</div>`;
    }).join('');

    $('#app').innerHTML = `<div class="wrap">
      <h1 class="page-title">Бонусы</h1>
      <p class="page-sub">Копите баллы за планирование и тратьте их на впечатления в поездке</p>
      <div class="bonus-top">
        ${walletCard()}
        <section class="panel" aria-labelledby="hLvl">
          <h2 class="h3" id="hLvl" style="margin-bottom:14px">Уровни</h2>
          <ol class="ladder">${LEVELS.map((l, i) => `<li class="${i === li ? 'cur' : i < li ? 'passed' : ''}"><span class="ladder__ic" aria-hidden="true">${['🎒', '🧭', '🏔️', '👑'][i]}</span><div><b>${l.name}</b><small>${l.perk}</small></div><em>${l.min ? `от ${l.min.toLocaleString('ru-RU')}` : 'старт'}</em></li>`).join('')}</ol>
        </section>
      </div>

      <section class="passport" aria-labelledby="hPass">
        <div><h2 id="hPass">Паспорт путешественника</h2><p>Каждый новый город в сохранённых поездках ставит штамп. Соберите все шесть — начислим 500 баллов.</p>
          <p style="margin-top:16px;color:#fff;font-weight:600">${stamped.size} из ${CITIES.length} штампов</p></div>
        <div class="passport__grid">${CITIES.map((c, i) => {
          const at = stamped.get(c.id);
          return at ? `<div class="stamp ${c.short.length > 9 ? 'stamp--long' : ''}" style="--rot:${rot[i]}deg;--c:${colors[i]}"><div><b>${c.short}</b><small>${new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</small></div></div>`
            : `<div class="stamp stamp--empty ${c.short.length > 9 ? 'stamp--long' : ''}"><div><b>${c.short}</b></div></div>`;
        }).join('')}</div>
      </section>

      <section class="section" aria-labelledby="hEarn"><div class="section__head"><h2 class="h2" id="hEarn">Как получить баллы</h2></div><div class="earn">${tasks}</div></section>

      <section class="section" aria-labelledby="hShop">
        <div class="section__head"><h2 class="h2" id="hShop">Обменять баллы</h2><p class="muted small">Баллы действуют внутри TravelMate и у партнёров</p></div>
        <div class="shop">${REWARDS.map((w) => {
          const got = S.rewards.find((x) => x.id === w.id);
          const lack = w.cost - S.points;
          return `<article class="rw"><div class="rw__ic" aria-hidden="true">${w.icon}</div><b>${w.title}</b><p>${w.note}</p>
            <div class="rw__cost"><span class="coin" aria-hidden="true"></span>${pts(w.cost)}</div>
            ${got ? `<div class="rw__got">Получено, код ${got.code}</div>` : `<button class="btn ${lack > 0 ? 'btn--ghost' : 'btn--sun'} btn--sm" type="button" data-reward="${w.id}" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `Не хватает ${lack}` : 'Обменять'}</button>`}
          </article>`;
        }).join('')}</div>
      </section>

      <section class="section" aria-labelledby="hHist">
        <div class="section__head"><h2 class="h2" id="hHist">История</h2></div>
        ${S.history.length ? `<ul class="history">${S.history.map((h) => `<li><span>${h.amount > 0 ? 'Начисление' : 'Списание'}: ${esc(h.text)}</span><b class="${h.amount > 0 ? 'plus' : 'minus'}">${h.amount > 0 ? '+' : '−'}${Math.abs(h.amount)}</b><small>${new Date(h.t).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small></li>`).join('')}</ul>`
          : '<div class="empty"><b>Пока пусто</b>Сохраните первую поездку — здесь появится начисление.</div>'}
      </section>
    </div>`;
  }

  function claimReward(id, btn) {
    const w = REWARDS.find((x) => x.id === id);
    if (!w || S.points < w.cost) return;
    const code = 'TM-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    spend(w.cost, w.title);
    S.rewards.push({ id, code, t: Date.now() });
    save();
    renderGuide();
    openModal(`<div class="modal__head"><h2>${esc(w.title)}</h2><button class="icon-btn" type="button" data-close aria-label="Закрыть">✕</button></div>
      <div class="modal__body"><p class="muted">Покажите код партнёру или введите при оплате. Списали ${pts(w.cost)}.</p>
      <div class="reward-code">${code}</div>
      <button class="btn btn--primary btn--block" type="button" data-close>Готово</button></div>`, 'sm');
    $$('#modal [data-close]').forEach((b) => b.addEventListener('click', () => { closeModal(); bonusPage(); }));
  }

  // =====================================================================
  //  ПРОФИЛЬ
  // =====================================================================
  function profilePage() {
    const p = S.profile;
    const li = levelOf(S.earned);
    const initials = (p.name || 'Путешественник').trim().split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
    $('#app').innerHTML = `<div class="wrap">
      <h1 class="page-title">Профиль</h1>
      <p class="page-sub">По этим данным мы подбираем поездки точнее</p>
      <div class="profile">
        <aside class="profile__card">
          <div class="avatar" aria-hidden="true">${esc(initials)}</div>
          <div><b class="h3">${esc(p.name || 'Путешественник')}</b><p class="muted small" style="margin-top:4px">${esc(p.home)}</p></div>
          <span class="tag tag--ok">Уровень «${LEVELS[li].name}»</span>
          <div class="muted small">${S.trips.length} ${plural(S.trips.length, 'поездка', 'поездки', 'поездок')}, ${pts(S.points)}</div>
        </aside>
        <form class="panel form" id="profileForm">
          <div class="row2">
            <div class="field"><label for="pfName">Как вас зовут</label><input class="input" id="pfName" value="${esc(p.name)}" placeholder="Например, Аня" maxlength="40"></div>
            <div class="field"><label for="pfHome">Откуда обычно едете</label><select class="select" id="pfHome">${['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск', 'Нижний Новгород'].map((x) => `<option ${x === p.home ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
          </div>
          <div class="field"><span class="field__label" id="pfIntLbl">Что любите в поездках</span>
            <div class="chips" role="group" aria-labelledby="pfIntLbl">${INTERESTS.map((i) => `<button type="button" class="chip" data-pint="${i.id}" aria-pressed="${p.interests.includes(i.id)}">${i.name}</button>`).join('')}</div></div>
          <label class="switch"><input type="checkbox" id="pfNews" ${p.news ? 'checked' : ''}> Присылать подборки поездок на выходные</label>
          <div class="add-row"><button class="btn btn--primary" type="submit">Сохранить профиль</button>${S.flags.profile ? '' : '<span class="earn-hint"><span class="coin" aria-hidden="true" style="width:18px;height:18px"></span>+50 баллов за заполненный профиль</span>'}</div>
        </form>
      </div>
    </div>`;
    const sel = new Set(p.interests);
    $$('[data-pint]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.pint;
      sel.has(id) ? sel.delete(id) : sel.add(id);
      b.setAttribute('aria-pressed', sel.has(id));
    }));
    $('#profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      p.name = $('#pfName').value.trim().slice(0, 40);
      p.home = $('#pfHome').value;
      p.interests = [...sel];
      p.news = $('#pfNews').checked;
      if (p.interests.length) S.search.interests = p.interests.slice();
      save();
      const btn = e.submitter || $('#profileForm button[type=submit]');
      if (!S.flags.profile && p.name && p.interests.length) earn('profile', 50, 'за заполненный профиль', btn);
      else if (!p.name || !p.interests.length) toast('<span class="toast__ic">✎</span><span>Сохранено. Укажите имя и интересы — начислим 50 баллов</span>');
      else toast('<span class="toast__ic">✔</span><span>Профиль сохранён</span>');
      setTimeout(profilePage, 900);
    });
  }

  // =====================================================================
  //  Сценарий для показа, источники фото
  // =====================================================================
  function renderGuide() {
    const steps = [
      { t: 'Подберите поездку на главной', ok: S.guide.searched, href: '#/' },
      { t: 'Откройте план и добавьте место', ok: S.guide.added, href: '#/plan' },
      { t: 'Сохраните поездку и получите 100 баллов', ok: !!S.flags.firstSave, href: '#/plan' },
      { t: 'Обменяйте баллы на награду', ok: S.rewards.length > 0, href: '#/bonus' },
    ];
    const done = steps.filter((s) => s.ok).length;
    const next = steps.findIndex((s) => !s.ok);
    $('#guide').className = `guide ${S.guide.open ? '' : 'closed'}`;
    const peek = next >= 0 ? `Далее: ${steps[next].t.charAt(0).toLowerCase()}${steps[next].t.slice(1)}` : 'Сценарий пройден';
    $('#guide').innerHTML = `<button class="guide__head" type="button" data-action="guide" aria-expanded="${S.guide.open}"><span>Демо-сценарий<small>${done} из 4</small><em class="guide__peek">${peek}</em></span><span class="chev" aria-hidden="true">▾</span></button>
      <div class="guide__body"><ol>${steps.map((s, i) => `<li><a href="${s.href}" class="${s.ok ? 'ok' : i === next ? 'next' : ''}"><i>${s.ok ? '✓' : i + 1}</i><span>${s.t}</span></a></li>`).join('')}</ol></div>`;
  }

  function openCredits() {
    const keys = Object.keys(PHOTOS).filter((k) => k !== 'hero');
    openModal(`<div class="modal__head"><h2>Источники фото</h2><button class="icon-btn" type="button" data-close aria-label="Закрыть">✕</button></div>
      <div class="modal__body"><p class="muted small" style="margin-bottom:14px">Фотографии из Wikimedia Commons под свободными лицензиями. Нажмите на название, чтобы открыть страницу файла.</p>
      <ul class="credits">${keys.map((k) => { const p = PHOTOS[k]; return `<li>${img(k, '', 'sm')}<span><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.title)}</a>, ${esc(p.author)}, ${esc(p.license)}</span></li>`; }).join('')}</ul></div>`);
    $('#modal [data-close]').addEventListener('click', closeModal);
  }

  // ---------- Делегирование кликов ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action], [data-city], [data-ready], [data-open-result], [data-blank], [data-move], [data-remove], [data-tab], [data-open-trip], [data-del-trip], [data-reward]');
    if (!t) return;
    const a = t.dataset.action;
    if (a === 'new-trip') {
      if (location.hash === '' || location.hash === '#/' || location.hash === '#') {
        $('#searchForm') && $('#searchForm').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
        setTimeout(() => $('#sCity') && $('#sCity').focus(), 350);
      } else { location.hash = '#/'; setTimeout(() => { const f = $('#searchForm'); if (f) { f.scrollIntoView({ block: 'center' }); $('#sCity').focus(); } }, 80); }
    } else if (a === 'rerun') runSearch();
    else if (a === 'add-place') openCatalog();
    else if (a === 'suggest') suggest(t);
    else if (a === 'save-trip') saveTrip(t);
    else if (a === 'share') openShare(S.draft, t);
    else if (a === 'share-any') { const tr = S.draft || S.trips[0]; if (tr) openShare(tr, t); }
    else if (a === 'open-check') { if (!S.draft && S.trips[0]) S.draft = clone(S.trips[0]); ui.tab = 'check'; save(); go('#/plan'); }
    else if (a === 'invite') {
      copyText(`${location.origin}${location.pathname}#/?invite=demo`).then(() => {
        toast('<span class="toast__ic">🔗</span><span>Приглашение скопировано. В демо считаем, что друг сразу зарегистрировался</span>');
        if (!S.flags.invite) setTimeout(() => { earn('invite', 300, 'за приглашённого друга', t); bonusPage(); }, 1100);
      });
    } else if (a === 'guide') { S.guide.open = !S.guide.open; save(); renderGuide(); }
    else if (a === 'credits') openCredits();
    else if (a === 'reset') confirmModal('Сбросить демо?', 'Удалим поездки, баллы и историю в этом браузере. Начнёте с чистого листа.', 'Сбросить', () => {
      localStorage.removeItem(KEY); S = DEFAULT(); shownPoints = 0; setPoints(false); go('#/'); toast('<span class="toast__ic">↺</span><span>Демо сброшено</span>');
    });
    else if (t.dataset.city) {
      S.search.city = t.dataset.city; save();
      $('#sCity').value = cityById(t.dataset.city).name;
      runSearch();
    } else if (t.dataset.ready) {
      const p = READY_PLANS.find((x) => x.id === t.dataset.ready);
      const tier = TIERS.findIndex((x) => x.id === p.tier);
      S.draft = makeTrip({ city: p.city, start: S.search.start, days: p.days, travelers: S.search.travelers, budget: S.search.budget, tier, interests: p.interests });
      ui.day = 0; ui.tab = 'route'; save(); go('#/plan');
    } else if (t.dataset.openResult !== undefined) {
      S.draft = clone(S.results.trips[Number(t.dataset.openResult)]);
      ui.day = 0; ui.tab = 'route'; save(); go('#/plan');
    } else if (t.dataset.blank) {
      const c = cityById(t.dataset.blank);
      S.draft = makeTrip({ city: c.id, start: S.search.start, days: 2, travelers: S.search.travelers, budget: S.search.budget, tier: 1, interests: S.search.interests });
      ui.day = 0; ui.tab = 'route'; save(); planner();
    } else if (t.dataset.move) moveItem(t.dataset.move, Number(t.dataset.dir));
    else if (t.dataset.remove) removeItem(t.dataset.remove);
    else if (t.dataset.tab) { ui.tab = t.dataset.tab; $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b === t)); renderBody(); }
    else if (t.dataset.openTrip) {
      const tr = S.trips.find((x) => x.id === t.dataset.openTrip);
      if (tr) { S.draft = clone(tr); ui.day = 0; ui.tab = 'route'; save(); go('#/plan'); }
    } else if (t.dataset.delTrip) {
      const tr = S.trips.find((x) => x.id === t.dataset.delTrip);
      if (!tr) return;
      confirmModal(`Удалить поездку: ${cityById(tr.city).name}?`, 'Маршрут и список дел пропадут. Начисленные баллы останутся у вас.', 'Удалить', () => {
        S.trips = S.trips.filter((x) => x.id !== tr.id);
        if (S.draft && S.draft.id === tr.id) S.draft.id = null;
        save(); cabinet(new URLSearchParams());
        toast('<span class="toast__ic">🗑️</span><span>Поездка удалена</span>');
      });
    } else if (t.dataset.reward) claimReward(t.dataset.reward, t);
  });

  // ---------- Старт ----------
  setPoints(false);
  route();
})();
