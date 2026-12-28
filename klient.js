// Профил и чат за Намести. Демо: сè е само во меморијата на отворената страница, ништо не се испраќа.
// За вистинска верзија: SEND_CODE/CHECK_CODE/OAUTH и ANSWER се местата што се заменуваат со сервер.
(() => {
  const $ = id => document.getElementById(id), shop = window.namesti;
  if (!shop) return;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  /* ---------- Профил ---------- */
  const user = { email: '', step: 'email' }, orders = [];

  function profile() {
    const box = $('ab'), logged = user.step === 'in';
    $('pi').classList.toggle('in', logged);
    $('pi').setAttribute('aria-label', logged ? 'Мој профил' : 'Најава');
    $('ah').textContent = $('ac').textContent = logged ? 'Мој профил' : 'Најави се или регистрирај се';
    box.classList.toggle('wide', logged);
    const msg = el('p', { className: 'err', id: 'amsg' }); msg.setAttribute('role', 'alert');

    if (logged) {
      box.replaceChildren(
        el('p', {}, 'Најавен си како ', el('b', { textContent: user.email }), '.'),
        el('h2', { textContent: 'Мои нарачки' }),
        ...(orders.length ? orders.map(o => el('div', { className: 'ord' }, el('b', { textContent: o.total }), el('p', { textContent: o.items.join(', ') }), el('span', { className: 'st', textContent: stages(o)[o.at.length - 1][0] }), el('a', { className: 'lk', href: '#naracka', textContent: `Следи нарачка ${o.no}`, onclick() { track(o); } })))
          : [el('p', { className: 'mute', textContent: 'Сè уште немаш нарачки.' }), el('a', { className: 'go', href: '#site', textContent: 'Разгледај производи' })]),
        el('button', { className: 'lk', textContent: 'Одјави се', onclick() { user.email = ''; user.step = 'email'; profile(); } }));
      return;
    }

    if (user.step === 'code') {
      const code = el('input', { id: 'acode', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6 });
      box.replaceChildren(
        el('p', {}, 'Внеси го кодот испратен на ', el('b', { textContent: user.email }), '.'),
        el('p', { className: 'note', textContent: 'Ова е пример, па не е испратена е-пошта. Внеси кои било 6 цифри.' }),
        el('form', { style: 'display:grid;gap:14px', noValidate: true, onsubmit(e) {
          e.preventDefault();
          if (!/^\d{6}$/.test(code.value)) { msg.textContent = 'Кодот има 6 цифри.'; return code.focus(); }
          user.step = 'in'; profile(); $('ah').focus();
        } }, el('label', {}, 'Код', code), msg, el('button', { className: 'go', textContent: 'Најави се' })),
        el('button', { className: 'lk', textContent: 'Смени е-пошта', onclick() { user.step = 'email'; profile(); $('amail').focus(); } }));
      return code.focus();
    }

    const mail = el('input', { id: 'amail', type: 'email', autocomplete: 'email', value: user.email });
    const other = name => el('button', { className: 'go o', type: 'button', onclick() { msg.textContent = `Ова е пример. Најавата со ${name} ќе работи кога сајтот ќе се поврзе со сервер.`; } },
      el('img', { src: `vendor/${name.toLowerCase()}.svg`, alt: '', width: 22, height: 22 }), `Продолжи со ${name}`);
    const terms = el('p', { className: 'ag' }, 'Со продолжување ги прифаќаш ', el('a', { href: '#uslovi', textContent: 'Условите за купување' }), '. Како ги користиме податоците пишува во ', el('a', { href: '#privatnost', textContent: 'Политиката за приватност' }), '.');
    box.replaceChildren(
      el('p', { textContent: 'Со профил ги гледаш своите нарачки на едно место. Можеш да нарачаш и без профил.' }),
      el('form', { style: 'display:grid;gap:14px', noValidate: true, onsubmit(e) {
        e.preventDefault();
        const v = mail.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { msg.textContent = 'Внеси е-пошта, на пр. ime@primer.mk.'; return mail.focus(); }
        user.email = v; user.step = 'code'; profile();
      } }, el('label', {}, 'Е-пошта', mail), el('button', { className: 'go', textContent: 'Продолжи' })),
      msg, el('div', { className: 'or', textContent: 'или' }), other('Google'), other('Facebook'), terms);
  }

  /* ---------- Следење нарачка ---------- */
  // Чекорите се функција од нарачката: мебел на залиха се пакува, мебел по нарачка се изработува.
  function stages(o) {
    return [
      ['Примена', 'Ја добивме нарачката.'],
      ['Потврдена', 'Ти се јавивме и ја потврдивме.'],
      o.custom ? ['Се изработува', 'Мебелот е во работилница.'] : ['Се подготвува', 'Го проверуваме и го пакуваме.'],
      ['На пат', 'Возачот ќе ти се јави пред да дојде.'],
      ['Доставена', 'Уживај во новото парче.'],
    ];
  }
  const months = ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември'];
  const day = d => `${d.getDate()} ${months[d.getMonth()]}`, ago = n => new Date(Date.now() - n * 864e5);
  const sample = { no: 1024, tel: '070555123', city: 'Битола', items: ['1 × Плакар Бел 4'], total: '52.000 ден.', custom: true, at: [ago(12), ago(11), ago(8)] };
  const digits = t => t.replace(/\D/g, '');

  shop.onOrder = data => {
    const o = { ...data, no: 1025 + orders.length, at: [new Date()] };
    orders.unshift(o); profile(); track(o);
    $('dnum').replaceChildren('Број на нарачка: ', el('b', { textContent: o.no }), '. ',
      el('a', { href: '#naracka', textContent: 'Следи ја тука', style: 'text-decoration:underline;text-underline-offset:4px', onclick() { $('cart').close(); } }));
  };

  function track(o) {
    const box = $('tb');
    if (!o) {
      const no = el('input', { inputMode: 'numeric', maxLength: 6, autocomplete: 'off' }), tel = el('input', { inputMode: 'numeric', maxLength: 4, autocomplete: 'off' });
      const msg = el('p', { className: 'err' }); msg.setAttribute('role', 'alert');
      return box.replaceChildren(el('div', { className: 'ab' },
        el('p', { textContent: 'Внеси го бројот на нарачката и последните 4 цифри од телефонот со кој нарача.' }),
        el('form', { style: 'display:grid;gap:14px', noValidate: true, onsubmit(e) {
          e.preventDefault();
          const hit = [...orders, sample].find(x => String(x.no) === digits(no.value) && digits(x.tel).slice(-4) === digits(tel.value));
          if (hit) return track(hit);
          msg.textContent = 'Не најдовме таква нарачка. Провери ги двата броја.'; no.focus();
        } }, el('label', {}, 'Број на нарачка', no), el('label', {}, 'Последни 4 цифри од телефонот', tel), msg, el('button', { className: 'go', textContent: 'Прикажи' })),
        el('p', { className: 'note', textContent: 'За пример внеси број 1024 и цифри 5123.' }),
        el('button', { className: 'lk', textContent: 'Прикажи го примерот', onclick() { track(sample); } })));
    }

    const S = stages(o), now = o.at.length - 1, last = now === S.length - 1;
    const list = el('ol', { className: 'tl' }, ...S.map(([name, text], i) => {
      const li = el('li', { className: i < now || last ? 'ok' : i === now ? 'now' : '' },
        el('b', { textContent: name }), i <= now ? el('span', { className: 'mute', textContent: day(o.at[i]) }) : '', i === now ? el('p', { textContent: text }) : '');
      if (i === now) li.setAttribute('aria-current', 'step');
      return li;
    }));
    const text = `Намести: нарачката ${o.no} е во чекор „${S[now][0]}“. ${S[now][1]}`;
    const move = step => { step > 0 ? o.at.push(new Date()) : o.at.pop(); profile(); track(o); };

    box.replaceChildren(el('div', { className: 'tg' },
      el('div', { className: 'ab wide' },
        el('div', { className: 'th2' }, el('h2', { textContent: `Нарачка ${o.no}` }), el('span', { className: 'st', textContent: S[now][0] })),
        el('p', { textContent: o.items.join(', ') }),
        el('p', { className: 'mute', textContent: `${last ? 'Вкупно' : 'При достава плаќаш'} ${o.total}, ${o.city}` }),
        list,
        el('button', { className: 'lk', textContent: 'Следи друга нарачка', onclick() { track(null); } })),
      el('aside', { className: 'ab sel' },
        el('p', { className: 'note', textContent: 'Само за приказ: ова го гледа продавачот, не купувачот.' }),
        el('h3', { textContent: 'Смени статус' }),
        el('button', { className: 'go', disabled: last, textContent: last ? 'Нарачката е завршена' : `Означи: ${S[now + 1][0]}`, onclick() { move(1); } }),
        now ? el('button', { className: 'lk', textContent: 'Врати чекор назад', onclick() { move(-1); } }) : '',
        el('h3', { textContent: 'Порака до купувачот' }),
        el('p', { className: 'pm', textContent: text }),
        el('a', { className: 'go o', href: `viber://forward?text=${encodeURIComponent(text)}`, textContent: 'Прати на Viber' }))));
  }
  track(null);
  profile();

  /* ---------- Работно време, по скопско време ---------- */
  function openNow() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Skopje', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return p.weekday !== 'Sun' && +p.hour >= 10 && +p.hour < 20;
  }

  /* ---------- Чат ---------- */
  const { P, Z, den, norm, hit } = shop, has = (t, ...w) => w.some(x => t.includes(norm(x)));
  const skip = new Set(['имате', 'имаш', 'дали', 'сакам', 'колку', 'чини', 'цена', 'треба', 'барам', 'некој', 'некоја', 'нешто', 'здраво', 'може', 'што', 'како'].map(norm));
  const small = z => den(Z[z][0]), big = z => den(Z[z][1]);

  // Враќа [текст, [[натпис, врска], ...]]
  function answer(text) {
    const t = norm(text), city = Object.keys(Z).find(z => t.includes(norm(z).slice(0, 5)));
    if (/(\+?389|0)[\d\s/-]{8,}/.test(text)) return ['Благодарам. Во вистинската продавница продавач би ти се јавил на овој број. Ова е пример, па бројот не е испратен.'];
    if (has(t, 'следи', 'статус', 'до каде', 'каде е') || (has(t, 'нарачк') && has(t, 'каде', 'кога', 'мојата'))) return ['Внеси го бројот на нарачката и ќе видиш во кој чекор е.', [['Следи нарачка', '#naracka']]];
    if (has(t, 'како нарач', 'како да нарач')) return ['Додај производ во кошничката, внеси име, телефон и адреса и потврди. Потоа ти се јавуваме за термин.', [['Помош', '#pomos']]];
    if (has(t, 'продавач', 'човек', 'оператор', 'јавете', 'повик')) return ['Остави телефонски број тука и продавач ќе ти се јави во работно време.', [['Сите начини за контакт', '#kontakt']]];
    if (has(t, 'врат', 'враќ', 'рекламац', 'замен', 'гаранц')) return ['Можеш да се предомислиш во рок од 14 дена од приемот. За недостатоци одговараме 2 години.', [['Враќање и рекламации', '#vrakanje']]];
    if (has(t, 'монтаж', 'склоп')) return ['Монтажата е по избор. Цената пишува кај секој производ, а ја додаваш во кошничката.'];
    if (has(t, 'достав', 'испорак') || city) return [city ? `Достава за ${city}: ${small(city)} за помали парчиња, ${big(city)} за крупен мебел.` : `Во Скопје доставата е ${small('Скопје')} за помали парчиња и ${big('Скопје')} за крупен мебел. За кој град ти треба?`];
    if (has(t, 'плаќ', 'картичк', 'готово', 'рати')) return ['Плаќаш при достава, кога ќе го добиеш мебелот.', [['Повеќе за плаќањето', '#pomos']]];
    if (has(t, 'мерка', 'мерки', 'димензи', 'кујна')) return ['Правиме и мебел по твои мерки. Прати ширина, висина и длабочина преку формата на почетната.', [['Кон формата', '#pomerka']]];
    if (has(t, 'работно', 'салон', 'адреса', 'каде')) return ['Салонот е на ул. Пример 12, Скопје. Работиме пон–саб, 10–20 часот.'];
    const words = text.split(/[^\p{L}\d]+/u).filter(w => w.length > 3 && !skip.has(norm(w)));
    const found = P.map(p => [p, words.filter(w => hit(p, w)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (found.length) return ['Ова го имаме:', found.map(([p]) => [`${p.n}, ${den(p.p)}`, `#p-${p.id}`])];
    return ['За ова најдобро ќе ти одговори продавач. Остави телефонски број или избери прашање подолу.'];
  }

  const log = $('cl');
  function say(text, me, links = []) {
    const p = el('p', { className: me ? 'me' : '', textContent: text });
    links.forEach(([label, href]) => p.append(el('a', { href, textContent: label })));
    log.append(p); log.scrollTop = log.scrollHeight;
  }
  function send(text) {
    text = text.trim(); if (!text) return;
    say(text, true);
    const [reply, links] = answer(text);
    setTimeout(() => say(reply, false, links), 450);
  }
  function chat(show) {
    $('cp').hidden = !show; $('cb').hidden = show; $('cb').setAttribute('aria-expanded', show);
    if (!show) return $('cb').focus();
    const o = openNow();
    $('cs').replaceChildren(el('i', { className: o ? 'on' : '' }), o ? 'Салонот е отворен' : 'Салонот е затворен, пон–саб 10–20');
    if (!log.children.length) say('Здраво! Што бараш за домот?');
    if (matchMedia('(hover:hover)').matches) $('ci').focus(); else $('cx').focus();
  }
  $('cb').onclick = () => chat(true);
  $('cx').onclick = () => chat(false);
  $('cp').addEventListener('keydown', e => { if (e.key === 'Escape') chat(false); });
  $('cf').onsubmit = e => { e.preventDefault(); send($('ci').value); $('ci').value = ''; };
  $('cq').onclick = e => { const b = e.target.closest('button'); if (b) send(b.textContent); };

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#chat"], a[href="#pomerka"], #cl a');
    if (!a) return;
    const h = a.hash;
    if (h === '#chat') { e.preventDefault(); return chat(true); }
    if (innerWidth <= 640 && !$('cp').hidden) chat(false);
    if (h === '#pomerka') {
      e.preventDefault();
      if ($('home').hidden) { location.hash = 'pocetna'; setTimeout(() => shop.scrollTo($('pomerka')), 150); } else shop.scrollTo($('pomerka'));
    }
  });
})();
