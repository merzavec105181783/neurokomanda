/* Курс мультфильмов. Вся логика страницы. Данные берутся из config.js. */

/* =====================================================================
   МУЛЬТФИЛЬМЫ УЧЕНИКОВ: витрина на сайте.
   Меняйте только текст в кавычках. Вёрстку править не нужно.
     file   - видео, положите файл в папку video
     poster - обложка (кадр из фильма), тоже в папке video
     title  - название фильма
     author - имя и возраст автора, например "Миша, 11 лет"
     about  - одна строка, о чём фильм
   Пока файла видео нет, карточка показывает обложку, а если нет
   и обложки, заглушку «Скоро премьера». Пустые строки не показываются.
   ===================================================================== */
// Ролики для двух бегущих лент «Такие сцены ваш ребёнок научится создавать сам».
// short: короткие сцены (3-5 секунд), long: эпизоды (10-15 секунд).
// Файлы лежат в папке video/clips. Нет файла: на его месте переливается пустая карточка.
var CLIPS = {
  short: ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"],
  long: ["l1", "l2", "l3", "l4", "l5", "l6"]
};

var FILMS = [
  { file: "video/film-1.mp4", poster: "video/poster-1.jpg", title: "", author: "", about: "" },
  { file: "video/film-2.mp4", poster: "video/poster-2.jpg", title: "", author: "", about: "" },
  { file: "video/film-3.mp4", poster: "video/poster-3.jpg", title: "", author: "", about: "" }
];

(function () {
  'use strict';

  var C = window.SITE_CONFIG || {};
  var doc = document;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel) { return doc.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); }

  // Убирает незаполненные заготовки вида [ФАМИЛИЯ] и лишние пробелы.
  function clean(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  }

  function el(tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function show(node, on) { if (node) node.hidden = !on; }

  function safeUrl(v) {
    var u = clean(v);
    return /^(https?:\/\/|mailto:|tel:|[\w.\/-]+$)/i.test(u) ? u : '';
  }

  /* ---------- Даты ---------- */
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(s));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d) ? null : d;
  }
  function dayMonth(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }

  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }

  var PRICE = '';
  var COURSE = clean(C.courseName);
  var COURSE_Q = COURSE ? ' «' + COURSE + '»' : ' мультфильмов';      // «курс «Название»» или «курс мультфильмов»
  var LESSONS = parseInt(C.lessonsCount, 10) || 0;

  /* ---------- Статистика: цели Яндекс Метрики ---------- */
  var metrikaId = clean(C.metrikaId).replace(/\D/g, '');
  function track(goal) {
    try { if (metrikaId && typeof window.ym === 'function') window.ym(+metrikaId, 'reachGoal', goal); } catch (e) { /* не критично */ }
  }
  function initMetrika() {
    if (metrikaId) {
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = +new Date();
      var sc = doc.createElement('script');
      sc.async = true; sc.src = 'https://mc.yandex.ru/metrika/tag.js';
      doc.head.appendChild(sc);
      window.ym(+metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
    }
    doc.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-goal]') : null;
      if (t) track(t.getAttribute('data-goal'));
    });
  }

  /* ---------- Срочность: дата старта и места (только настоящие данные из config) ---------- */
  function urgencyText(only) {
    var parts = [];
    var start = parseDate(C.startDate);
    if (start) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var days = Math.round((start - today) / 86400000);
      var lastStart = parseDate(C.startLastDate);
      if (lastStart && lastStart > start) { if (today <= lastStart) parts.push('Группы стартуют с ' + dayMonth(start) + ' по ' + dayMonth(lastStart)); }
      else if (days > 1) parts.push('Старт ' + dayMonth(start) + ', через ' + days + ' ' + plural(days, 'день', 'дня', 'дней'));
      else if (days === 1) parts.push('Старт уже завтра, ' + dayMonth(start));
      else if (days === 0) parts.push('Старт сегодня');
    }
    var total = parseInt(C.seats, 10), taken = parseInt(C.seatsTaken, 10) || 0;
    if (total > 0 && only !== 'date') {
      var free = total - Math.min(Math.max(taken, 0), total);
      if (free === 0) parts.push('мест в этой группе нет, запишем в следующую');
      else if (taken > 0) parts.push(plural(free, 'осталось ', 'осталось ', 'осталось ') + free + ' ' + plural(free, 'место', 'места', 'мест') + ' из ' + total);
      else parts.push('в группе всего ' + total + ' ' + plural(total, 'место', 'места', 'мест'));
    }
    var text = parts.join(' · ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  /* ---------- Последний день старта групп и срок бесплатных уроков ---------- */
  function fillExtraDates() {
    var last = parseDate(C.startLastDate), free = parseDate(C.freeLessonDeadline);
    $$('[data-start-end]').forEach(function (n) {
      if (last) n.textContent = dayMonth(last);
      else show(n.closest('[data-start-end-wrap]'), false);
    });
    if (free) $$('[data-free-date]').forEach(function (n) { n.textContent = dayMonth(free); });
  }
  function fillUrgency() {
    $$('[data-urgency]').forEach(function (n) { n.textContent = urgencyText(n.getAttribute('data-urgency')); });
  }

  /* ---------- «Переслать»: папе, себе или другому родителю ---------- */
  function shareLink() {
    var url = clean(C.siteUrl);
    if (!url) { try { if (window.self === window.top) url = location.href.split('#')[0].split('?')[0]; } catch (e) { url = ''; } }
    return /^https?:\/\//i.test(url) ? url : '';
  }
  // kind: "family" — посоветоваться дома, иначе — позвать другого родителя.
  function shareText(kind) {
    var start = parseDate(C.startDate);
    return 'Посмотри курс для детей 9-14 лет' + (COURSE ? ' «' + COURSE + '»' : '') + ': за 8 занятий ребёнок снимает свой мультфильм с помощью ИИ. Придумывает сам, нейросеть только рисует. Живые онлайн-занятия с педагогом, группа до 6 детей одного возраста.'
      + (start ? ' Старт ' + dayMonth(start) + '.' : '')
      + (PRICE ? ' Цена ' + PRICE + '.' : '')
      + ' Не понравится первое занятие, деньги возвращают.'
      + (kind === 'family' ? '' : ' Может, наши пойдут вместе?');
  }
  function bindShare(btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-share');
      var text = shareText(kind), url = shareLink();
      var full = text + (url ? ' ' + url : '');

      // На телефоне открывается обычное окно «Поделиться»: Telegram, WhatsApp, Max и всё, что установлено.
      if (navigator.share && url) {
        navigator.share({ title: doc.title, text: text, url: url }).then(function () { track('share_done'); }, function () { /* закрыли окно */ });
        return;
      }

      var note = btn.nextElementSibling;
      if (note && note.classList.contains('share-note')) { note.parentNode.removeChild(note); return; }   // второе нажатие сворачивает
      note = el('div', 'share-note'); note.setAttribute('role', 'status');
      btn.parentNode.insertBefore(note, btn.nextSibling);

      if (url) {
        var row = el('div', 'share-row');
        [['Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)],
         ['WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(full)]
        ].forEach(function (l) {
          var a = el('a', 'share-chip', l[0]); a.href = l[1]; a.target = '_blank'; a.rel = 'noopener';
          a.addEventListener('click', function () { track('share_done'); });
          row.appendChild(a);
        });
        var copy = el('button', 'share-chip', 'Скопировать текст'); copy.type = 'button';
        row.appendChild(copy);
        note.appendChild(row);
      }
      var msg = el('p', 'share-msg'); note.appendChild(msg);
      function fallback() {
        msg.textContent = 'Выделите текст и скопируйте:';
        var ta = el('textarea', 'share-text'); ta.readOnly = true; ta.rows = 5; ta.value = full;
        note.appendChild(ta); ta.focus(); ta.select();
      }
      function doCopy() {
        try {
          navigator.clipboard.writeText(full).then(function () {
            msg.textContent = 'Текст о курсе скопирован. Вставьте его в любой чат.'; track('share_done');
          }, fallback);
        } catch (e) { fallback(); }
      }
      if (url) copy.addEventListener('click', doCopy); else doCopy();
    });
  }

  /* ---------- Тексты из config ---------- */
  function fillBasics() {
    if (COURSE) $$('[data-course-name]').forEach(function (n) { n.textContent = COURSE; });
    if (LESSONS) $$('[data-lessons-line]').forEach(function (n) {
      n.textContent = LESSONS + ' ' + plural(LESSONS, 'живое занятие', 'живых занятия', 'живых занятий') + ' по 60 минут';
    });

    // Новогоднее оформление (снег, шапки, ёлка) остаётся, только если старт до 31 декабря.
    var startDay = parseDate(C.startDate);
    var xmas = !!startDay && startDay.getMonth() === 11;
    doc.documentElement.classList.toggle('no-xmas', !xmas);

    var name = clean(C.authorName);
    $$('[data-author-name]').forEach(function (n) { if (name) n.textContent = name; });
    var firstName = name.split(' ')[0];
    $$('[data-author-first]').forEach(function (n) { if (firstName) n.textContent = firstName; });

    var start = parseDate(C.startDate);
    $$('[data-start-date]').forEach(function (n) {
      if (start) n.textContent = dayMonth(start);
      else show(n.closest('[data-start-wrap]'), false);
    });

    // Цена только в рублях, без зачёркнутой.
    var first = clean(C.priceRub);
    PRICE = first;
    $$('[data-price-first]').forEach(function (n) { if (first) n.textContent = first; });
    $$('[data-price-wrap]').forEach(function (n) { show(n, !!first); });      // цены нет: место под неё не показываем

    // Цена одного занятия: считается сама из цены курса и числа занятий.
    var total = parseInt(first.replace(/\D/g, ''), 10);
    if (total > 0 && LESSONS > 0) $$('[data-per-lesson]').forEach(function (n) {
      n.textContent = 'Это ' + Math.round(total / LESSONS) + ' ₽ за живое занятие в группе до 6 детей.';
      show(n, true);
    });

    var deadline = parseDate(C.discountDeadline);
    if (deadline) $$('[data-deadline-date]').forEach(function (n) { n.textContent = dayMonth(deadline); });

    var sched = clean(C.scheduleText), tz = clean(C.timezoneLabel);
    var line = $('#scheduleLine');
    if (line && sched) {
      line.textContent = 'Расписание: ' + sched + (tz ? ', ' + tz : '') + '.';
      show(line, true);
    }
  }

  /* ---------- Места ---------- */
  function fillSeats() {
    var total = parseInt(C.seats, 10), taken = parseInt(C.seatsTaken, 10) || 0;
    if (!(total > 0)) return;
    taken = Math.min(Math.max(taken, 0), total);
    var free = total - taken;
    var dots = $('#seatsDots');
    // Пока никто не записался, кружки не рисуем: шесть пустых мест читаются как «никто не купил».
    if (taken > 0) for (var i = 0; i < total; i++) dots.appendChild(el('i', i < taken ? '' : 'is-free'));
    var text;
    if (free === 0) text = 'Все места заняты. Оставьте заявку, сообщим о следующей группе.';
    else if (taken === 0) text = 'В группе всего ' + total + ' ' + plural(total, 'место', 'места', 'мест');
    else text = plural(free, 'Осталось ', 'Осталось ', 'Осталось ') + free + ' ' + plural(free, 'место', 'места', 'мест') + ' из ' + total;
    $('#seatsText').textContent = text;
    show($('#seats'), true);
  }

  /* ---------- Оплата ---------- */
  function fillPayments() {
    var box = $('#payButtons');
    var list = (Array.isArray(C.payments) ? C.payments : []).slice(0, 3);
    var count = 0;
    list.forEach(function (p) {
      var title = clean(p && p.title), link = safeUrl(p && p.link);
      if (!title || !link) return;
      var a = el('a', 'btn ' + (count === 0 ? 'btn--primary' : 'btn--ghost'), title);
      a.href = link; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-goal', 'pay_click');
      box.appendChild(a);
      count++;
    });
    // Если есть кнопки оплаты, кнопка «Занять место» становится второстепенной.
    var cta = $('#priceCta');
    if (count && cta) { cta.className = 'btn btn--ghost btn--big'; cta.textContent = 'Сначала оставить заявку'; }
  }

  /* ---------- Отзывы, вопросы ---------- */
  function fillReviews() {
    var list = (Array.isArray(C.reviews) ? C.reviews : []).filter(function (r) { return r && clean(r.text); });
    if (!list.length) return;                               // пусто: блок остаётся скрытым
    var box = $('#reviewsList');
    list.forEach(function (r) {
      var card = el('article', 'review');
      var head = el('div', 'review__head');
      var photo = safeUrl(r.photo);
      if (photo) { var pic = el('img'); pic.src = photo; pic.alt = ''; pic.loading = 'lazy'; head.appendChild(pic); }
      if (clean(r.name)) head.appendChild(el('p', 'review__name', clean(r.name)));
      if (head.children.length) card.appendChild(head);
      card.appendChild(el('p', 'review__text', String(r.text).trim()));
      box.appendChild(card);
    });
    show($('#reviews'), true);
  }

  /* ---------- Витрина: мультфильмы учеников ---------- */
  /* ---------- Бегущие ленты с ИИ-роликами ---------- */
  function fillReel() {
    var rows = [['#reelShort', CLIPS.short], ['#reelLong', CLIPS.long]];
    var canWatch = 'IntersectionObserver' in window;
    rows.forEach(function (r) {
      var row = doc.querySelector(r[0]), names = r[1] || [];
      if (!row || !names.length) { show(row, false); return; }
      var track = el('div', 'reel__track');
      track.style.setProperty('--dur', (names.length * 7) + 's');
      // Список повторяется дважды: когда первая половина уехала, вторая стоит ровно на её месте.
      names.concat(names).forEach(function (name, i) {
        var card = el('div', 'clip');
        if (i >= names.length) card.setAttribute('aria-hidden', 'true');
        var v = doc.createElement('video');
        v.muted = true; v.loop = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
        v.poster = 'img/clips/' + name + '.jpg';         // кадр виден сразу, пока ролик грузится
        v.src = 'video/clips/' + name + '.mp4';
        v.addEventListener('playing', function () { card.classList.add('is-ready'); });
        card.appendChild(v);
        track.appendChild(card);
      });
      row.appendChild(track);
      // Ролики играют, только пока лента на экране.
      function run(on) {
        [].forEach.call(row.querySelectorAll('video'), function (v) {
          if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          else v.pause();
        });
      }
      if (canWatch) new IntersectionObserver(function (e) { run(e[0].isIntersecting); }, { rootMargin: '200px' }).observe(row);
      else run(true);
    });
  }

  function fillFilms() {
    var box = $('#filmsList');
    var list = (typeof FILMS !== 'undefined' && Array.isArray(FILMS)) ? FILMS : [];
    if (!box || !list.length) { show($('#films'), false); return; }
    var players = [];

    list.forEach(function (f) {
      var file = safeUrl(f && f.file), poster = safeUrl(f && f.poster);
      var card = el('article', 'film reveal');
      var screen = el('div', 'film__screen');
      var soon = el('p', 'film__soon', 'Скоро премьера');
      screen.appendChild(soon);
      card.appendChild(screen);

      var title = clean(f && f.title), author = clean(f && f.author), about = clean(f && f.about);
      if (title || author || about) {
        var info = el('div', 'film__info');
        if (title) info.appendChild(el('h3', '', title));
        if (author) info.appendChild(el('p', 'film__author', author));
        if (about) info.appendChild(el('p', 'film__about', about));
        card.appendChild(info);
      }
      box.appendChild(card);

      // Обложка: появляется, только если файл действительно открылся.
      if (poster) {
        var img = el('img', 'film__poster');
        img.alt = title ? 'Кадр из мультфильма «' + title + '»' : '';
        img.hidden = true;
        img.addEventListener('load', function () {
          img.hidden = false; screen.classList.add('has-poster');
          var v = screen.querySelector('video'); if (v) v.poster = poster;
        });
        img.addEventListener('error', function () { if (img.parentNode) img.parentNode.removeChild(img); });
        screen.insertBefore(img, screen.firstChild);
        img.src = poster;
      }
      if (!file || !window.fetch) return;

      // Видео: кнопка «пуск» появляется, только если файл лежит на месте. Само видео до нажатия не грузится.
      fetch(file, { method: 'HEAD' }).then(function (r) {
        if (!r.ok) return;
        var video = doc.createElement('video');
        video.preload = 'none';
        video.setAttribute('playsinline', '');
        if (poster && screen.classList.contains('has-poster')) video.poster = poster;
        video.src = file;
        video.hidden = true;
        var play = el('button', 'film__play');
        play.type = 'button';
        play.setAttribute('aria-label', 'Смотреть мультфильм' + (title ? ' «' + title + '»' : ''));
        play.setAttribute('data-goal', 'film_play');
        play.addEventListener('click', function () {
          players.forEach(function (v) { if (v !== video) v.pause(); });
          show(video, true); show(play, false);
          video.controls = true;
          video.muted = false;                       // со звуком: запуск идёт по нажатию зрителя
          var p = video.play();
          if (p && p.catch) p.catch(function () { /* зритель нажмёт «пуск» в плеере */ });
        });
        video.addEventListener('play', function () { players.forEach(function (v) { if (v !== video) v.pause(); }); });
        players.push(video);
        show(doc.getElementById('filmsWrap'), true);   // работы учеников видны, только когда есть хотя бы один фильм
        screen.appendChild(video);
        screen.appendChild(play);
        screen.classList.add('has-video');
      }).catch(function () { /* файла пока нет: остаётся обложка или заглушка */ });
    });
  }

  /* ---------- Фото и видео из папки assets ---------- */
  // Показываются, только если файл лежит на месте. Нет файла: нет ни рамки, ни заглушки.
  function fillMedia() {
    function ready(node) {
      show(node, true);
      var box = node.closest('[data-media-box]');
      if (box) show(box, true);
      var flag = node.closest('[data-media-flag]');
      if (flag) flag.classList.add(flag.getAttribute('data-media-flag'));
    }
    $$('img[data-src]').forEach(function (img) {
      img.addEventListener('load', function () { ready(img); });
      img.addEventListener('error', function () { if (img.parentNode) img.parentNode.removeChild(img); });
      img.src = img.getAttribute('data-src');
    });
    if (!window.fetch) return;
    var players = [];
    $$('[data-video]').forEach(function (fig) {
      var file = safeUrl(fig.getAttribute('data-video'));
      if (!file) return;
      fetch(file, { method: 'HEAD' }).then(function (r) {
        if (!r.ok) return;
        var video = doc.createElement('video');
        video.controls = true;                       // без автозапуска: пуск нажимает зритель
        video.preload = 'metadata';
        video.setAttribute('playsinline', '');
        video.src = file;
        video.addEventListener('play', function () { players.forEach(function (v) { if (v !== video) v.pause(); }); });
        players.push(video);
        fig.insertBefore(video, fig.firstChild);
        ready(fig);
      }).catch(function () { /* файла пока нет */ });
    });
  }

  /* ---------- Контакты и реквизиты ---------- */
  var HELLO = 'Здравствуйте! Хочу узнать о курсе' + COURSE_Q + '.';

  function telegramUrl(text) {
    var base = safeUrl(C.telegramLink);
    if (!base) return '';
    return base + (base.indexOf('?') === -1 ? '?' : '&') + 'text=' + encodeURIComponent(text);
  }

  function fillContacts() {
    var phone = clean(C.phone), digits = phone.replace(/\D/g, '');
    var any = false;

    if (digits.length >= 10) {
      var wa = $('#waLink');
      wa.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent(HELLO); show(wa, true);
      any = true;
    }
    var max = safeUrl(C.maxLink);
    if (max) { $('#maxLink').href = max; show($('#maxLink'), true); any = true; }

    var tg = telegramUrl(HELLO);
    if (tg) { $('#tgLink').href = tg; show($('#tgLink'), true); any = true; }

    show($('#contacts'), any);
  }

  function fillLegal() {
    var L = C.legal || {};
    var parts = [];
    if (clean(L.name)) parts.push(clean(L.name));
    if (clean(L.inn)) parts.push('ИНН ' + clean(L.inn));
    if (clean(L.ogrnip)) parts.push('ОГРНИП ' + clean(L.ogrnip));
    if (parts.length) { $('#legalLine').textContent = parts.join(', '); show($('#legalLine'), true); }

    var policy = safeUrl(L.policyLink), offer = safeUrl(L.offerLink);
    var links = $('#legalLinks');
    function add(href, text) {
      var a = el('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener';
      links.appendChild(a);
    }
    if (policy) add(policy, 'Политика обработки персональных данных');
    if (offer) add(offer, 'Договор-оферта');
    show(links, !!(policy || offer));

    var consent = $('#consent');
    consent.textContent = 'Нажимая кнопку, вы соглашаетесь на обработку персональных данных';
    if (policy) {
      consent.appendChild(doc.createTextNode(' согласно '));
      var a = el('a', '', 'политике обработки данных'); a.href = policy; a.target = '_blank'; a.rel = 'noopener';
      consent.appendChild(a);
    }
    consent.appendChild(doc.createTextNode('.'));

    if (!policy) console.warn('Не публиковать: нет политики обработки данных');
  }

  /* ---------- Форма заявки ---------- */
  // Куда можно отправить заявку одним нажатием, если нет автоматической отправки.
  function messengerLinks(text) {
    var out = [];
    var tg = telegramUrl(text);
    if (tg) out.push({ title: 'Отправить в Telegram', href: tg });
    var digits = clean(C.phone).replace(/\D/g, '');
    if (digits.length >= 10) out.push({ title: 'Отправить в WhatsApp', href: 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text) });
    var max = safeUrl(C.maxLink);
    if (max) out.push({ title: 'Отправить в Max', href: max, copy: true });
    return out;
  }

  function initForm() {
    var form = $('#leadForm');
    if (!form) return;
    var status = $('#formStatus'), done = $('#leadDone');
    var btn = form.querySelector('button[type="submit"]');
    var f = form.elements;

    // Черновик: если мама отвлеклась и вернулась, имя и контакт на месте.
    try {
      var draft = JSON.parse(localStorage.getItem('nk-lead') || '{}');
      if (draft.parent) f.parent.value = draft.parent;
      if (draft.contact) f.contact.value = draft.contact;
    } catch (e) { /* хранилище недоступно, не страшно */ }
    var started = false;
    form.addEventListener('input', function () {
      if (!started) { started = true; track('form_start'); }
      try { localStorage.setItem('nk-lead', JSON.stringify({ parent: f.parent.value, contact: f.contact.value })); } catch (e) { /* не критично */ }
    });

    function say(text, isError) {
      status.textContent = text;
      status.classList.toggle('is-error', !!isError);
    }
    function picked(name) {
      return $$('#leadForm input[name="' + name + '"]:checked').map(function (i) { return i.value; }).join(', ');
    }

    // Экран после заявки: что произошло и что будет дальше.
    function finish(mode, name, text, links) {
      done.textContent = '';
      if (mode === 'sent') {
        done.appendChild(el('h3', '', 'Заявка у нас' + (name ? ', ' + name : '') + '!'));
        done.appendChild(el('p', '', 'Платить сейчас ничего не нужно. Вот что будет дальше:'));
      } else {
        done.appendChild(el('h3', '', 'Остался один шаг' + (name ? ', ' + name : '')));
        done.appendChild(el('p', '', 'Нажмите кнопку: откроется чат с уже готовым сообщением. Отправьте его, и мы ответим лично.'));
        var box = el('div', 'done__buttons');
        links.forEach(function (l, i) {
          var a = el('a', 'btn ' + (i === 0 ? 'btn--primary' : 'btn--ghost'), l.title);
          a.href = l.href; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-goal', 'lead_messenger');
          if (l.copy) a.addEventListener('click', function () {
            try { navigator.clipboard.writeText(text); } catch (e) { /* вставят вручную */ }
          });
          box.appendChild(a);
        });
        done.appendChild(box);
        if (links.some(function (l) { return l.copy; })) done.appendChild(el('p', '', 'Для Max текст заявки копируется сам: вставьте его в чат.'));
        done.appendChild(el('p', 'done__label', 'После этого:'));
      }
      var steps = el('ol', 'done__steps');
      ['Ответим вам лично по контакту, который вы оставили.',
       'Расскажем про расписание и ответим на все вопросы.',
       'Оплата только после этого. Не понравится первое занятие, вернём всю сумму.'
      ].forEach(function (t) { steps.appendChild(el('li', '', t)); });
      done.appendChild(steps);

      // Тем, кто уже решил: оплатить сразу, не дожидаясь ответа.
      var pays = $$('#payButtons a');
      if (pays.length) {
        done.appendChild(el('p', 'done__label', 'Уже решили? Можно оплатить сразу и закрепить место:'));
        var pbox = el('div', 'done__buttons');
        pays.forEach(function (p) { var c = p.cloneNode(true); c.className = 'btn btn--ghost'; pbox.appendChild(c); });
        done.appendChild(pbox);
      }
      done.appendChild(el('p', 'done__label', 'Вдвоём с другом интереснее: позовите в группу ещё одного ребёнка.'));
      var share = el('button', 'share share--pill', 'Переслать курс другому родителю');
      share.type = 'button'; share.setAttribute('data-share', 'friend'); share.setAttribute('data-goal', 'share_done_screen'); bindShare(share);
      done.appendChild(share);

      show(form, false); show(done, true);
      try { localStorage.removeItem('nk-lead'); } catch (e) { /* не критично */ }
      done.focus();
      done.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = f.parent.value.trim(), contact = f.contact.value.trim();
      // Контакт: либо номер из 10+ цифр, либо ник.
      var digits = contact.replace(/\D/g, '').length;
      var looksLikeNick = /[a-zа-яё_@]/i.test(contact);
      var contactOk = looksLikeNick ? contact.replace(/^@/, '').length >= 4 : digits >= 10;
      f.parent.classList.toggle('is-invalid', !name);
      f.contact.classList.toggle('is-invalid', !contactOk);
      if (!name) { say('Напишите, пожалуйста, как к вам обращаться.', true); f.parent.focus(); return; }
      if (!contactOk) {
        say(contact && !looksLikeNick ? 'Проверьте номер: кажется, в нём не хватает цифр.' : 'Оставьте телефон или ник в Telegram, чтобы мы могли ответить.', true);
        f.contact.focus(); return;
      }

      var age = picked('age'), channel = picked('channel'), time = picked('time'), q = f.question.value.trim();
      var lines = ['Заявка на бесплатный урок, курс' + COURSE_Q, 'Имя родителя: ' + name, 'Контакт: ' + contact];
      if (channel) lines.push('Удобнее ответить: ' + channel);
      if (age) lines.push('Возраст ребёнка: ' + age);
      if (time) lines.push('Удобное время: ' + time);
      if (q) lines.push('Вопрос: ' + q);
      var text = lines.join('\n');
      var links = messengerLinks(text);
      // Первой идёт кнопка того мессенджера, который мама выбрала сама.
      links.sort(function (a, b) { return (b.title.indexOf(channel) !== -1 && !!channel) - (a.title.indexOf(channel) !== -1 && !!channel); });
      var endpoint = clean(C.leadEndpoint);

      if (/^https:\/\//i.test(endpoint)) {
        var payload = { subject: 'Заявка на бесплатный урок: курс' + COURSE_Q, name: name, contact: contact, channel: channel, age: age, time: time, question: q, message: text };
        if (clean(C.leadAccessKey)) payload.access_key = clean(C.leadAccessKey);
        btn.disabled = true;
        say('Отправляем…', false);
        fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); say('', false); track('lead_sent'); finish('sent', name, text, links); })
          .catch(function (err) {
            console.warn('Форма: автоматическая отправка не удалась', err);
            btn.disabled = false;
            if (links.length) { say('', false); finish('messenger', name, text, links); }
            else say('Не получилось отправить. Проверьте интернет и нажмите ещё раз.', true);
          });
        return;
      }
      if (links.length) { say('', false); finish('messenger', name, text, links); return; }

      say('Форма пока не подключена: заполните в config.js leadEndpoint или контакты (telegramLink, phone, maxLink).', true);
      console.warn('Форма: в config.js нет ни leadEndpoint, ни контактов');
    });
  }

  /* ---------- Видеокружки ---------- */
  function initVideo() {
    var modal = $('#vmodal'), video = $('#vmodalVideo'), closeBtn = $('#vmodalClose');
    var videos = C.videos || {};
    var lastFocus = null;

    function open(file) {
      lastFocus = doc.activeElement;
      show(modal, true);
      doc.body.style.overflow = 'hidden';
      video.src = file;
      video.muted = false;                      // звук включается только после нажатия
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* зритель нажмёт «пуск» сам */ });
      closeBtn.focus();
    }
    function close() {
      if (modal.hidden) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
      show(modal, false);
      doc.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    video.addEventListener('ended', close);

    $$('[data-bubble]').forEach(function (slot) {
      var v = videos[slot.getAttribute('data-bubble')] || {};
      var file = safeUrl(v.file), poster = safeUrl(v.poster);
      if (!file) return;
      // Кружок появляется, только если файл видео действительно открывается.
      var probe = doc.createElement('video');
      probe.preload = 'metadata'; probe.muted = true;
      probe.addEventListener('loadedmetadata', function () {
        var btn = el('button', 'bubble');
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Смотреть короткое видео автора');
        if (poster) { var img = el('img'); img.src = poster; img.alt = ''; btn.appendChild(img); }
        btn.addEventListener('click', function () { open(file); });
        slot.appendChild(btn);
      });
      probe.src = file;
    });
  }

  /* ---------- Снег: сверкающие снежинки ---------- */
  function initSnow() {
    var canvas = $('#snow'), btn = $('#snowToggle');
    if (!canvas || !canvas.getContext || doc.documentElement.classList.contains('no-xmas')) { show(btn, false); show(canvas, false); return; }
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, on = false, last = 0;

    function saved() { try { return localStorage.getItem('nk-snow'); } catch (e) { return null; } }
    function save(v) { try { localStorage.setItem('nk-snow', v); } catch (e) { /* файл открыт локально */ } }

    // Заготовки рисуются один раз: три узорные снежинки и мягкий снежный шарик.
    // Каждая линия кладётся в несколько слоёв (тень, синий край, белое тело, блик), так снежинка выглядит объёмной.
    function flakeSprite(kind) {
      var c = doc.createElement('canvas'), S = 128, R = 54, g = c.getContext('2d');
      c.width = c.height = S;
      g.lineCap = 'round'; g.lineJoin = 'round';
      function twig(d, len) {
        var dx = len * 0.866, dy = len * 0.5;
        g.moveTo(0, -d); g.lineTo(-dx, -d - dy); g.moveTo(0, -d); g.lineTo(dx, -d - dy);
      }
      function arms() {
        for (var i = 0; i < 6; i++) {
          g.save(); g.rotate(i * Math.PI / 3); g.beginPath();
          if (kind === 0) {
            g.moveTo(0, 0); g.lineTo(0, -R);
            twig(R * 0.3, 11); twig(R * 0.52, 16); twig(R * 0.76, 10);
          } else if (kind === 1) {
            var hx = R * 0.36;
            g.moveTo(0, 0); g.lineTo(0, -R * 0.74);
            g.moveTo(0, -hx); g.lineTo(hx * 0.866, -hx * 0.5);
            g.moveTo(0, -R * 0.74); g.lineTo(7, -R * 0.87); g.lineTo(0, -R); g.lineTo(-7, -R * 0.87); g.closePath();
            twig(R * 0.52, 9);
          } else {
            g.moveTo(0, 0); g.lineTo(0, -R * 0.94);
            twig(R * 0.2, 15); twig(R * 0.36, 13); twig(R * 0.52, 11); twig(R * 0.68, 8); twig(R * 0.82, 5);
            g.moveTo(3, -R * 0.94); g.arc(0, -R * 0.94, 3, 0, 6.283);
          }
          g.stroke(); g.restore();
        }
      }
      function pass(dx, dy, color, width) {
        g.setTransform(1, 0, 0, 1, S / 2 + dx, S / 2 + dy);
        g.strokeStyle = color; g.lineWidth = width; arms();
      }
      var w = kind === 2 ? 4 : 5;
      pass(2.5, 3.5, 'rgba(30, 80, 160, 0.3)', w + 3);   // тень: снежинка приподнята над страницей
      pass(0, 0, '#3f8fe0', w + 3.5);                    // синий край, чтобы было видно и на белом
      pass(0, 0, '#bfe2ff', w + 0.5);
      pass(-0.6, -0.8, '#ffffff', w - 1.5);
      pass(-1.2, -1.4, 'rgba(255, 255, 255, 0.95)', 1.2);  // блик
      g.setTransform(1, 0, 0, 1, S / 2, S / 2);
      var grad = g.createRadialGradient(-2, -2, 0, 0, 0, 8);
      grad.addColorStop(0, '#fff'); grad.addColorStop(1, '#8fc8ff');
      g.fillStyle = grad; g.strokeStyle = '#3f8fe0'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(0, 0, 6.5, 0, 6.283); g.fill(); g.stroke();
      return c;
    }
    function ballSprite() {
      var c = doc.createElement('canvas'), S = 64, g = c.getContext('2d');
      c.width = c.height = S;
      var grad = g.createRadialGradient(S * 0.38, S * 0.34, 1, S / 2, S / 2, S / 2);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.45, '#eaf6ff');
      grad.addColorStop(0.8, 'rgba(120, 180, 240, 0.95)'); grad.addColorStop(1, 'rgba(90, 150, 230, 0)');
      g.fillStyle = grad; g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 6.283); g.fill();
      return c;
    }
    var SPR = { flakes: [flakeSprite(0), flakeSprite(1), flakeSprite(2)], ball: ballSprite() };

    function make(anywhere) {
      var ball = Math.random() < 0.2, depth = Math.random();   // depth: 0 далеко, 1 близко
      return {
        img: ball ? SPR.ball : SPR.flakes[(Math.random() * 3) | 0], ball: ball,
        x: Math.random() * W, y: anywhere ? Math.random() * H : -50,
        size: ball ? 5 + depth * 11 : 15 + depth * depth * 30,
        alpha: ball ? 0.55 + depth * 0.35 : 0.6 + depth * 0.4,
        v: 18 + depth * 46, sway: Math.random() * 6.283,
        rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 1.1,
        tw: Math.random() * 6.283, twSpeed: 0.7 + Math.random() * 1.6
      };
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      var need = Math.max(8, Math.min(26, Math.round(W * H / 52000)));
      while (flakes.length < need) flakes.push(make(true));
      flakes.length = need;
    }
    function frame(t) {
      var dt = Math.min((t - last) / 1000, 0.05); last = t;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.v * dt; f.sway += dt; f.rot += f.spin * dt; f.tw += f.twSpeed * dt;
        f.x += Math.sin(f.sway) * 14 * dt;
        if (f.y > H + 50) flakes[i] = f = make(false);
        var glint = Math.abs(Math.sin(f.tw * 2));              // мерцание
        var k = f.size * (W < 600 ? 0.72 : 1);                 // на телефоне снежинки мельче, чтобы не мешать читать
        var flip = f.ball ? 1 : 0.3 + 0.7 * Math.abs(Math.cos(f.tw));   // снежинка кувыркается: поворачивается ребром
        var cos = Math.cos(f.rot) * dpr, sin = Math.sin(f.rot) * dpr;
        ctx.setTransform(cos, sin, -sin * flip, cos * flip, f.x * dpr, f.y * dpr);
        ctx.globalAlpha = f.alpha * (0.78 + glint * 0.22);
        ctx.drawImage(f.img, -k / 2, -k / 2, k, k);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function start() { if (raf) return; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    function set(state) {
      on = state;
      if (btn) {
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? 'Выключить снег' : 'Включить снег');
      }
      apply();
    }
    // У цены и формы снег замирает: там мама читает и печатает.
    var quiet = {};
    function isQuiet() { for (var k in quiet) if (quiet[k]) return true; return false; }
    function apply() {
      var visible = on && !isQuiet();
      canvas.style.display = visible ? '' : 'none';
      if (visible && !doc.hidden) start(); else stop();
    }
    if ('IntersectionObserver' in window) {
      ['#price', '#signup'].forEach(function (sel) {
        var node = $(sel);
        if (!node) return;
        new IntersectionObserver(function (en) { quiet[sel] = en[0].isIntersecting; apply(); }, { threshold: 0.15 }).observe(node);
      });
    }

    if (btn) btn.addEventListener('click', function () { set(!on); save(on ? 'on' : 'off'); });
    window.addEventListener('resize', resize);
    doc.addEventListener('visibilitychange', apply);

    resize();
    var pref = saved();
    set(pref ? pref === 'on' : !reduceMotion);     // при «меньше движения» снег по умолчанию выключен
  }

  /* ---------- Куб на первом экране: на каждой грани свой ролик ---------- */
  function initCube() {
    var cube = $('.holo__cube');
    if (!cube) return;
    var vids = [].slice.call(cube.querySelectorAll('video'));
    if (!vids.length || reduceMotion) return;          // при «меньше движения» остаются кадры-заставки
    vids.forEach(function (v) { v.muted = true; v.src = v.getAttribute('data-cube-src'); });
    function run(on) {
      vids.forEach(function (v) {
        if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { run(e[0].isIntersecting); }).observe(cube.parentNode);
    else run(true);
  }

  /* ---------- Подарки: карточка переворачивается и показывает, что даёт курс ---------- */
  function initSwap() {
    var cards = $$('.swap__card');
    if (!cards.length) return;
    var hover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    function film(card, on) {
      var v = card.querySelector('.swap__face--back video');
      if (!v) return;
      if (on && !reduceMotion) {
        if (!v.getAttribute('src')) { v.muted = true; v.src = v.getAttribute('data-swap-src'); }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else v.pause();
    }
    function flip(card, on) {
      card.classList.toggle('is-flipped', on);
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
      film(card, on);
    }
    cards.forEach(function (card) {
      if (hover) {
        card.addEventListener('mouseenter', function () { film(card, true); });
        card.addEventListener('mouseleave', function () { if (!card.classList.contains('is-flipped')) film(card, false); });
      } else {
        card.addEventListener('click', function () { flip(card, !card.classList.contains('is-flipped')); });
      }
      card.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        flip(card, !card.classList.contains('is-flipped'));
      });
    });
    // На телефоне первая карточка каждого блока один раз переворачивается сама: так понятно, что на них можно нажимать.
    if (!hover && !reduceMotion && 'IntersectionObserver' in window) {
      $$('.swap').forEach(function (box) {
        var first = box.querySelector('.swap__card');
        if (!first) return;
        var peek = new IntersectionObserver(function (en) {
          if (!en[0].isIntersecting) return;
          peek.disconnect();
          setTimeout(function () { if (!first.classList.contains('is-flipped')) flip(first, true); }, 700);
        }, { threshold: 0.8 });
        peek.observe(first);
      });
    }
  }

  /* ---------- Ролики в карточках: играют, только пока карточка на экране ---------- */
  function initAutoVideos() {
    var vids = $$('video[data-auto-src]');
    if (!vids.length || reduceMotion || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (!v.getAttribute('src')) { v.muted = true; v.src = v.getAttribute('data-auto-src'); }
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else v.pause();
      });
    }, { rootMargin: '100px' });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* ---------- Премьера: имя ребёнка в титрах ---------- */
  function initCredits() {
    var input = $('#creditName'), box = $('#credits');
    if (!input || !box) return;
    var names = $$('[data-credit-name]'), base = names.length ? names[0].textContent : '';
    var tracked = false;
    input.addEventListener('input', function () {
      var v = input.value.replace(/\s+/g, ' ').trim();
      names.forEach(function (n) { n.textContent = v || base; });
      box.classList.toggle('is-typed', !!v);          // пока имя вписано, титры стоят на месте и не уезжают
      if (v && !tracked) { tracked = true; track('credits_name'); }
    });
  }

  /* ---------- Бесплатный урок: ролики сменяют друг друга ---------- */
  function initFreeReels() {
    $$('.free__media[data-clips]').forEach(function (box) {
      var names = box.getAttribute('data-clips').split(/\s+/).filter(Boolean);
      var layers = [].slice.call(box.querySelectorAll('video'));
      if (!names.length || layers.length < 2) return;
      layers[0].classList.add('is-on');
      if (reduceMotion || !('IntersectionObserver' in window)) return;
      var i = 0, cur = 0, seen = false, started = false;
      function src(k) { return 'video/hd/' + names[k % names.length] + '.mp4'; }
      function load(v, k) { v.muted = true; v.poster = 'img/hd/' + names[k % names.length] + '.jpg'; v.src = src(k); v.load(); }
      function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      function next() {
        var a = layers[cur], b = layers[1 - cur];
        i = (i + 1) % names.length;
        play(b);
        b.classList.add('is-on'); a.classList.remove('is-on');
        cur = 1 - cur;
        setTimeout(function () { a.pause(); load(a, i + 1); }, 900);   // следующий ролик грузится заранее
      }
      layers.forEach(function (v) { v.addEventListener('ended', function () { if (v === layers[cur] && seen) next(); }); });
      new IntersectionObserver(function (en) {
        seen = en[0].isIntersecting;
        if (seen) {
          if (!started) { started = true; load(layers[0], 0); load(layers[1], 1); }
          play(layers[cur]);
        } else layers.forEach(function (v) { v.pause(); });
      }, { rootMargin: '150px' }).observe(box);
    });
  }

  /* ---------- Прокрутка: прогресс, шапка, появление блоков, кнопка ---------- */
  function initScroll() {
    var bar = $('#progressBar'), header = $('#header');
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var max = doc.documentElement.scrollHeight - window.innerHeight;
        var y = window.scrollY || window.pageYOffset;
        if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
        if (header) header.classList.toggle('is-stuck', y > 8);
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    var reveals = $$('.reveal');
    var sticky = $('#stickyCta'), heroCta = $('#heroCta'), signup = $('#signup');

    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (r) { r.classList.add('is-in'); });
      if (sticky) { show(sticky, true); sticky.classList.add('is-visible'); }
      return;
    }

    var once = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        once.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (n) { once.observe(n); });

    if (sticky && heroCta && signup) {
      var heroSeen = true, formSeen = false;
      show(sticky, true);
      var upd = function () { sticky.classList.toggle('is-visible', !heroSeen && !formSeen); };
      new IntersectionObserver(function (e) { heroSeen = e[0].isIntersecting; upd(); }).observe(heroCta);
      new IntersectionObserver(function (e) { formSeen = e[0].isIntersecting; upd(); }).observe(signup);
    }
  }

  /* ---------- Пока родитель заполняет форму, снег не мешает ---------- */
  function initCalmForm() {
    var form = $('#leadForm'), signup = $('#signup');
    if (form) {
      form.addEventListener('focusin', function () { doc.body.classList.add('is-typing'); });
      form.addEventListener('focusout', function () { doc.body.classList.remove('is-typing'); });
    }
    if (signup && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { doc.body.classList.toggle('is-signup', e[0].isIntersecting); }, { threshold: 0.05 }).observe(signup);
    }
  }

  /* ---------- Запуск ---------- */
  initMetrika();
  fillBasics();
  fillSeats();
  fillPayments();
  fillReviews();
  fillReel();
  fillFilms();
  fillMedia();
  fillContacts();
  fillLegal();
  fillUrgency();
  fillExtraDates();
  $$('[data-share]').forEach(bindShare);
  initForm();
  initVideo();
  initSnow();
  initCube();
  initSwap();
  initAutoVideos();
  initFreeReels();
  initCredits();
  initScroll();
  initCalmForm();
})();
