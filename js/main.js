/* Нейрокоманда. Вся логика страницы. Данные берутся из config.js. */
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
      if (days > 1) parts.push('Старт ' + dayMonth(start) + ', через ' + days + ' ' + plural(days, 'день', 'дня', 'дней'));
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
  function fillUrgency() {
    $$('[data-urgency]').forEach(function (n) { n.textContent = urgencyText(n.getAttribute('data-urgency')); });
  }

  /* ---------- «Переслать папе или себе» ---------- */
  function shareText() {
    var start = parseDate(C.startDate);
    var url = clean(C.siteUrl);
    if (!url) { try { if (window.self === window.top) url = location.href.split('#')[0]; } catch (e) { url = ''; } }
    return 'Посмотри курс для ребёнка: «Нейрокоманда». 8 живых онлайн-занятий в группе до 6 детей. Ребёнок сам создаёт трёх ИИ-помощников и учится проверять нейросеть, а не списывать у неё.'
      + (start ? ' Старт ' + dayMonth(start) + '.' : '')
      + (PRICE ? ' Цена ' + PRICE + '.' : '')
      + ' Если после первого занятия не понравится, деньги возвращают.'
      + (url ? ' ' + url : '');
  }
  function bindShare(btn) {
    btn.addEventListener('click', function () {
      var text = shareText();
      var note = btn.nextElementSibling;
      if (!note || !note.classList.contains('share-note')) {
        note = el('p', 'share-note'); note.setAttribute('role', 'status');
        btn.parentNode.insertBefore(note, btn.nextSibling);
      }
      function fallback() {
        note.textContent = 'Выделите текст и скопируйте:';
        var ta = el('textarea', 'share-text'); ta.readOnly = true; ta.rows = 5; ta.value = text;
        note.appendChild(ta); ta.focus(); ta.select();
      }
      try {
        navigator.clipboard.writeText(text).then(function () {
          note.textContent = 'Текст о курсе скопирован. Вставьте его в чат с папой или в «Избранное».';
        }, fallback);
      } catch (e) { fallback(); }
    });
  }

  /* ---------- Тексты из config ---------- */
  function fillBasics() {
    var name = clean(C.authorName);
    $$('[data-author-name]').forEach(function (n) { if (name) n.textContent = name; });
    var firstName = name.split(' ')[0];
    $$('[data-author-first]').forEach(function (n) { if (firstName) n.textContent = firstName; });

    var mono = $('#authorMono'), photo = $('#authorPhoto'), src = safeUrl(C.authorPhoto);
    if (mono && firstName) mono.textContent = firstName.charAt(0).toUpperCase();
    if (photo && src) {
      photo.addEventListener('load', function () { show(photo, true); show(mono, false); });
      // То же фото в строке «кто ведёт» на первом экране.
      $$('[data-author-photo]').forEach(function (img) {
        img.addEventListener('load', function () { show(img, true); show(img.parentNode.querySelector('[data-author-mono]'), false); });
        img.src = src;
      });
      photo.src = src;
    }
    var note = clean(C.authorNote);
    if (note) { $('#authorNote').textContent = note; show($('#authorNote'), true); }

    $$('[data-author-mono]').forEach(function (n) { if (firstName) n.textContent = firstName.charAt(0).toUpperCase(); });
    var center = safeUrl(C.centerLink);
    if (/^https?:/i.test(center) && $('#centerLink')) { $('#centerLink').href = center; show($('#centerLine'), true); }

    var start = parseDate(C.startDate);
    $$('[data-start-date]').forEach(function (n) {
      if (start) n.textContent = dayMonth(start);
      else show(n.closest('[data-start-wrap]'), false);
    });

    var first = clean(C.priceFirstGroup), regular = clean(C.priceRegular), rub = clean(C.priceRub);
    var alt = rub ? 'или ' + rub : '';
    // Если главная валюта рубли, крупно показываем рубли, а доллары строкой ниже.
    if (rub && clean(C.mainCurrency).toLowerCase() === 'rub') {
      alt = first ? 'или ' + first + ' при оплате зарубежной картой' : '';
      first = rub;
      regular = clean(C.priceRegularRub);
    }
    PRICE = first;
    $$('[data-price-first]').forEach(function (n) { n.textContent = first; });
    $$('[data-price-regular]').forEach(function (n) { n.textContent = regular; show(n, !!regular && regular !== first); });
    $$('[data-price-rub]').forEach(function (n) { n.textContent = alt; show(n, !!alt); });

    // Цена одного занятия: считается сама из цены первой группы.
    var m = /^([^\d]*)([\d\s.,]+)(.*)$/.exec(first);
    var per = $('#perLesson');
    if (m && per) {
      var num = parseFloat(m[2].replace(/\s/g, '').replace(',', '.'));
      if (num > 0) {
        var one = Math.round(num / 8 * 10) / 10;
        var pre = m[1].trim(), unit = m[3].trim();
        var oneText = one >= 1000 ? String(Math.round(one)).replace(/\B(?=(\d{3})+$)/g, ' ') : String(one).replace('.', ',');
        per.textContent = 'это ' + (pre ? pre + ' ' : '') + oneText + (unit ? ' ' + unit : '') + ' за живое занятие в мини-группе';
        show(per, true);
      }
    }

    var deadline = parseDate(C.discountDeadline);
    var dl = $('#deadlineLine');
    if (dl && deadline) {
      dl.textContent = 'Цена первой группы действует до ' + dayMonth(deadline) + '.';
      show(dl, true);
    }

    var sched = clean(C.scheduleText), tz = clean(C.timezoneLabel);
    var line = $('#scheduleLine');
    if (line && sched) {
      line.textContent = 'Расписание: ' + sched + (tz ? ', ' + tz : '') + '.';
      show(line, true);
    }
  }

  /* ---------- Программа: даты занятий ---------- */
  function fillProgram() {
    var start = parseDate(C.startDate);
    var slots = $$('[data-lesson]');
    if (!start || !slots.length) return;

    var days = (Array.isArray(C.lessonWeekdays) ? C.lessonWeekdays : [])
      .map(function (n) { return (+n) % 7; })            // 7 (воскресенье) превращается в 0
      .filter(function (n) { return n >= 0 && n <= 6; });

    var dates = [start];
    if (days.length) {
      var d = new Date(start);
      var guard = 0;
      while (dates.length < slots.length && guard++ < 120) {
        d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
        if (days.indexOf(d.getDay()) !== -1) dates.push(d);
      }
    }
    slots.forEach(function (slot, i) {
      if (dates[i]) slot.textContent = dayMonth(dates[i]) + ', ' + WEEKDAYS[dates[i].getDay()];
    });
    show($('#programNote'), !days.length);
  }

  /* ---------- Обратный отсчёт ---------- */
  function initCountdown() {
    var box = $('#countdown');
    var date = clean(C.startDate);
    if (!box || !parseDate(date)) return;
    var time = /^\d{1,2}:\d{2}$/.test(clean(C.startTime)) ? clean(C.startTime) : '00:00';
    if (time.length === 4) time = '0' + time;
    var offset = /^[+-]\d{2}:\d{2}$/.test(clean(C.utcOffset)) ? clean(C.utcOffset) : '+03:00';
    var target = new Date(date + 'T' + time + ':00' + offset).getTime();
    if (isNaN(target)) return;

    var ids = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM') };
    var labels = { d: $('#cdDl'), h: $('#cdHl'), m: $('#cdMl') };
    var timer;

    function tick() {
      var left = target - Date.now();
      if (left <= 0) {
        $('#countdownTitle').textContent = 'Первая группа уже стартовала. Напишите нам, подскажем ближайшую дату.';
        show(box.querySelector('.countdown__row'), false);
        clearInterval(timer);
        return;
      }
      var s = Math.floor(left / 1000);
      var v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
      ids.d.textContent = v.d; ids.h.textContent = v.h; ids.m.textContent = v.m;
      labels.d.textContent = plural(v.d, 'день', 'дня', 'дней');
      labels.h.textContent = plural(v.h, 'час', 'часа', 'часов');
      labels.m.textContent = plural(v.m, 'минута', 'минуты', 'минут');
    }
    show(box, true);
    tick();
    timer = setInterval(tick, 15000);     // секунды не показываем: тикающие цифры отвлекают от чтения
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

  /* ---------- Что будет с подарком к лету ---------- */
  function fillGifts() {
    var list = (Array.isArray(C.gifts) ? C.gifts : []).filter(function (g) { return g && clean(g.title); });
    if (!list.length) return;
    var box = $('#giftsTable');
    function row(g, cls) {
      var r = el('div', 'grow' + (cls ? ' ' + cls : ''));
      r.setAttribute('role', 'row');
      var name = el('span', 'grow__name', clean(g.title)); name.setAttribute('role', 'cell');
      var jan = el('span', 'grow__cell', clean(g.january)); jan.setAttribute('role', 'cell'); jan.setAttribute('data-label', 'В январе');
      var jun = el('span', 'grow__cell', clean(g.june)); jun.setAttribute('role', 'cell'); jun.setAttribute('data-label', 'К июню');
      r.appendChild(name); r.appendChild(jan); r.appendChild(jun);
      box.appendChild(r);
    }
    list.forEach(function (g) { row(g); });
    if (C.giftCourse && clean(C.giftCourse.title)) row(C.giftCourse, 'grow--course');
    show($('#gifts'), true);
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

  function fillFaq() {
    var list = (Array.isArray(C.faq) ? C.faq : []).filter(function (f) { return f && clean(f.q) && clean(f.a); });
    if (!list.length) return;
    var box = $('#faqList');
    list.forEach(function (f) {
      var d = el('details');
      d.appendChild(el('summary', '', clean(f.q)));
      d.appendChild(el('p', '', clean(f.a)));
      box.appendChild(d);
    });
    show($('#faq'), true);
  }

  /* ---------- Контакты и реквизиты ---------- */
  var HELLO = 'Здравствуйте! Хочу узнать о курсе «Нейрокоманда».';

  function telegramUrl(text) {
    var base = safeUrl(C.telegramLink);
    if (!base) return '';
    return base + (base.indexOf('?') === -1 ? '?' : '&') + 'text=' + encodeURIComponent(text);
  }

  function fillContacts() {
    var phone = clean(C.phone), digits = phone.replace(/\D/g, '');
    var any = false;

    if (digits.length >= 10) {
      var p = $('#phoneLink');
      p.textContent = phone; p.href = 'tel:+' + digits; show(p, true); p.setAttribute('data-goal', 'contact_call');
      var wa = $('#waLink');
      wa.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent(HELLO); show(wa, true);
      any = true;
    }
    var max = safeUrl(C.maxLink);
    if (max) { $('#maxLink').href = max; show($('#maxLink'), true); any = true; }

    var tg = telegramUrl(HELLO);
    if (tg) { $('#tgLink').href = tg; show($('#tgLink'), true); any = true; }

    show($('.contacts__call'), digits.length >= 10);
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
      var share = el('button', 'share', 'Переслать описание курса папе или себе');
      share.type = 'button'; bindShare(share);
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

      var age = picked('age'), time = picked('time'), channel = picked('channel'), q = f.question.value.trim();
      var lines = ['Заявка на курс «Нейрокоманда»', 'Имя родителя: ' + name, 'Контакт: ' + contact];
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
        var payload = { subject: 'Заявка: курс «Нейрокоманда»', name: name, contact: contact, channel: channel, age: age, time: time, question: q, message: text };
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
      var file = safeUrl(v.file), poster = safeUrl(v.poster) || safeUrl(C.authorPhoto);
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
    if (!canvas || !canvas.getContext) { show(btn, false); return; }
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, on = false, last = 0;

    function saved() { try { return localStorage.getItem('nk-snow'); } catch (e) { return null; } }
    function save(v) { try { localStorage.setItem('nk-snow', v); } catch (e) { /* файл открыт локально */ } }

    // Заготовки рисуются один раз: снежинка с шестью лучами и искра-звёздочка.
    function sprite(kind) {
      var c = doc.createElement('canvas'), S = 64, g = c.getContext('2d');
      c.width = c.height = S;
      g.translate(S / 2, S / 2);
      g.lineCap = 'round';
      function rays(color, width, blur) {
        g.strokeStyle = color; g.lineWidth = width; g.shadowColor = 'rgba(70, 160, 255, 0.95)'; g.shadowBlur = blur;
        var n = kind === 'spark' ? 4 : 6, R = kind === 'spark' ? 24 : 22;
        for (var i = 0; i < n; i++) {
          g.save(); g.rotate(i * Math.PI * 2 / n);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R);
          if (kind !== 'spark') { g.moveTo(0, -13); g.lineTo(-6, -19); g.moveTo(0, -13); g.lineTo(6, -19); }
          g.stroke(); g.restore();
        }
      }
      rays('#6fc0ff', kind === 'spark' ? 5 : 6, 8);       // голубая подложка: снежинку видно и на белом
      rays('#ffffff', kind === 'spark' ? 2.2 : 3, 0);
      g.shadowBlur = 10; g.fillStyle = '#fff';
      g.beginPath(); g.arc(0, 0, kind === 'spark' ? 4 : 3, 0, 6.283); g.fill();
      return c;
    }
    var SPR = { flake: sprite('flake'), spark: sprite('spark') };

    function make(anywhere) {
      var spark = Math.random() < 0.3;
      return {
        img: spark ? SPR.spark : SPR.flake,
        x: Math.random() * W, y: anywhere ? Math.random() * H : -30,
        size: spark ? 7 + Math.random() * 7 : 9 + Math.random() * 11,
        v: 22 + Math.random() * 38, sway: Math.random() * 6.283,
        rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 1.2,
        tw: Math.random() * 6.283, twSpeed: 1.5 + Math.random() * 3.5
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
        if (f.y > H + 30) flakes[i] = f = make(false);
        var glint = Math.abs(Math.sin(f.tw));                 // мерцание
        var k = f.size * (0.85 + glint * 0.3) * (W < 600 ? 0.75 : 1);   // на телефоне снежинки мельче, чтобы не мешать читать
        var cos = Math.cos(f.rot) * dpr, sin = Math.sin(f.rot) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr);
        ctx.globalAlpha = 0.25 + glint * 0.5;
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

  /* ---------- Живой чат на первом экране ---------- */
  function initHeroChat() {
    var chat = $('#heroChat');
    if (!chat) return;
    var steps = $$('#heroChat [data-step]');
    var typed = chat.querySelector('[data-type]');
    var full = typed ? typed.textContent : '';
    var timers = [];
    var playing = false;

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      steps.forEach(function (s) { s.classList.remove('is-shown'); });
    }
    function showAll() {
      if (typed) typed.textContent = full;
      steps.forEach(function (s) { s.classList.add('is-shown'); });
    }

    function play() {
      reset();
      if (reduceMotion || !typed) { showAll(); return; }
      playing = true;
      // Текст печатается по букве, но место под него занято заранее: блок не прыгает.
      typed.textContent = '';
      var done = el('span'), rest = el('span', 'type-rest', full);
      typed.appendChild(done); typed.appendChild(rest);
      done.className = 'type-caret';
      steps[0].classList.add('is-shown');
      var i = 0;
      (function type() {
        i++;
        done.textContent = full.slice(0, i);
        rest.textContent = full.slice(i);
        if (i < full.length) later(type, full.charAt(i - 1) === '.' ? 260 : 24);
        else {
          done.className = '';
          var t = 500;
          steps.slice(1).forEach(function (s, n) {
            later(function () { s.classList.add('is-shown'); if (n === steps.length - 2) playing = false; }, t);
            t += 1500;
          });
        }
      })();
    }

    var replay = $('#chatReplay');
    if (replay) replay.addEventListener('click', play);

    if (!('IntersectionObserver' in window)) { showAll(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !playing) { play(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(chat);
  }

  /* ---------- Игра «Поймайте нейросеть на ошибке» ---------- */
  function initCatch() {
    var game = $('#catchGame'), result = $('#catchResult');
    if (!game || !result) return;
    var solved = false;
    $$('#catchGame .catch__msg').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (solved) return;
        result.textContent = '';
        if (btn.hasAttribute('data-bad')) {
          solved = true;
          btn.classList.add('is-caught');
          $$('#catchGame .catch__msg').forEach(function (b) { if (b !== btn) b.classList.add('is-fine'); b.disabled = b !== btn; });
          result.className = 'catch__result';
          result.appendChild(el('b', '', 'Поймали!'));
          result.appendChild(doc.createTextNode('2/5 меньше половины. А мы к половине ещё прибавили треть, так что ответ не может быть меньше. Правильно: 5/6. Именно так рассуждают дети на третьем занятии. Привычка усомниться в уверенном ответе пригодится им и через двадцать лет.'));
          var go = el('a', 'btn btn--primary catch__cta', 'Хочу, чтобы мой ребёнок так умел');
          go.href = '#signup'; go.setAttribute('data-goal', 'cta_catch');
          track('catch_solved');
          result.appendChild(go);
        } else {
          btn.classList.remove('is-miss');
          void btn.offsetWidth;                  // перезапуск анимации
          btn.classList.add('is-miss');
          result.className = 'catch__result is-hint';
          result.appendChild(doc.createTextNode('Здесь всё верно. Попробуйте ещё раз: подсказка спрятана в сообщении про пиццу.'));
        }
        show(result, true);
      });
    });
  }

  /* ---------- Конструктор помощника ---------- */
  var ROLES = {
    tutor:  'Ты мой репетитор по математике. Объясняй дроби на простых примерах и проверяй, понял ли я.',
    arguer: 'Ты спорщик. Вежливо возражай на любое моё утверждение, чтобы я учился подбирать доводы.',
    gm:     'Ты мастер игры. Веди текстовое приключение, где сюжет зависит от моих решений.',
    coach:  'Ты тренер выступлений. Слушай мой доклад и задавай вопросы, которые могут задать в классе.'
  };
  var TONES = {
    calm:   'Говори спокойно и коротко.',
    fun:    'Шути, но по делу.',
    pirate: 'Говори как пират.'
  };
  var REPLIES = {
    tutor: {
      calm:   'Начнём с простого. Яблоко разрезали на 4 равные части, ты съел одну. Какую часть яблока ты съел?',
      fun:    'Дроби нужны, чтобы при делёжке пиццы тебе не достался самый маленький кусок. Пиццу разрезали на 4 части, ты съел одну. Сколько это от всей пиццы?',
      pirate: 'Йо-хо-хо! Сундук золота делим на четверых, юнга. Какая часть сундука твоя?'
    },
    arguer: {
      calm:   'Допустим, ты говоришь: «Собаки лучше кошек». Возражу: кошку не нужно выгуливать в мороз. Какой у тебя довод?',
      fun:    'Собаки лучше кошек? Ха! Кошка хотя бы не съест твою домашку. Хотя стоп, это довод за собаку. Твой ход!',
      pirate: 'Тысяча чертей! Говоришь, собаки лучше кошек? На корабле мышей ловит кошка, а не пёс. Чем ответишь, юнга?'
    },
    gm: {
      calm:   'Ты стоишь у входа в заброшенную обсерваторию. Дверь приоткрыта, внутри мигает свет. Войдёшь или обойдёшь здание?',
      fun:    'Ты у входа в заброшенную обсерваторию. Дверь скрипит так, будто её не смазывали со времён динозавров. Войдёшь или сначала вежливо постучишь?',
      pirate: 'Разрази меня гром! Перед тобой остров с заброшенным маяком, в окне мигает свет. Высаживаемся или обходим на шлюпке?'
    },
    coach: {
      calm:   'Я послушал твой доклад о вулканах. Вопрос из класса: почему вулканы есть не везде? Как ответишь?',
      fun:    'Доклад о вулканах огонь, в прямом смысле. Но с задней парты уже тянут руку: «А почему вулканы есть не везде?» Что скажешь?',
      pirate: 'Славный доклад о вулканах, юнга! Но команда спрашивает: почему вулканы есть не на каждом острове? Отвечай, не робей!'
    }
  };

  function initBuilder() {
    var box = $('#builder');
    if (!box) return;
    var state = { role: 'tutor', tone: 'calm' };
    var rule = $('#builderRule'), reply = $('#builderReply'), bot = $('#builderBot');
    var timer;

    function render(animate) {
      rule.textContent = ROLES[state.role] + ' ' + TONES[state.tone];
      clearTimeout(timer);
      if (!animate || reduceMotion) { reply.textContent = REPLIES[state.role][state.tone]; return; }
      reply.textContent = '…';
      timer = setTimeout(function () {
        reply.textContent = REPLIES[state.role][state.tone];
        bot.classList.remove('is-new'); void bot.offsetWidth; bot.classList.add('is-new');
      }, 450);
    }

    $$('#builder .chips').forEach(function (group) {
      var key = group.getAttribute('data-group');
      var chips = Array.prototype.slice.call(group.querySelectorAll('.chip'));
      chips.forEach(function (chip) {
        chip.setAttribute('aria-pressed', chip.classList.contains('is-on') ? 'true' : 'false');
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.toggle('is-on', c === chip); c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
          state[key] = chip.getAttribute('data-v');
          render(true);
        });
      });
    });
    render(false);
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

  /* ---------- Программа на телефоне: занятия раскрываются по нажатию ---------- */
  function initSteps() {
    var steps = $$('#programList .step');
    steps.forEach(function (step, i) {
      if (i === 0) step.classList.add('is-open');
      step.addEventListener('click', function () { step.classList.toggle('is-open'); });
    });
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
  fillProgram();
  fillSeats();
  fillPayments();
  fillGifts();
  fillReviews();
  fillFaq();
  fillContacts();
  fillLegal();
  fillUrgency();
  $$('[data-share]').forEach(bindShare);
  initCountdown();
  initForm();
  initVideo();
  initHeroChat();
  initCatch();
  initBuilder();
  initSnow();
  initScroll();
  initSteps();
  initCalmForm();
})();
