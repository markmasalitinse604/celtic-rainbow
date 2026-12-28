// Новогодняя открытка заказчика при входе на сайт (экран выбора или главная — что откроется первым).
// Один раз за визит (sessionStorage.cardSeen), только до UNTIL. Ролики 480×640, 5,8 с, без звука:
// src/assets/cards/<en|pl|pt|ru>.mp4 и последний кадр <язык>.webp; испанской нет — английская.
// Вступление (искры, надпись) играет один раз, дальше фура с поздравлением едет по кругу (LOOP_AT — начало петли;
// в файлах ролика конец петли плавно сведён с её началом, на LOOP_AT опорный кадр — переход без рывка и без задержки).
// Открытка висит, пока её не закроют: крестик, клик мимо, Esc.
// prefers-reduced-motion и Save-Data — без ролика: последний кадр (поздравление), тоже до закрытия.
// Не загрузилась за 2,5 с или ошибка — не показываем вовсе (вход на сайт важнее открытки).
(() => {
  const UNTIL = new Date('2027-01-16T00:00:00'); // после праздников открытка сама перестаёт показываться
  const LOOP_AT = 3.5; // с. Петля: 3,5 с — конец; режет assets-src/cards/make-loop.py
  if (new Date() >= UNTIL) return;
  try { if (sessionStorage.getItem('cardSeen')) return; } catch (e) { /* без хранилища — покажем */ }

  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  const file = ['en', 'pl', 'pt', 'ru'].includes(lang) ? lang : 'en';
  const CLOSE = { en: 'Close', pl: 'Zamknij', pt: 'Fechar', es: 'Cerrar', ru: 'Закрыть' }[lang] || 'Close';
  const LABEL = { en: 'Christmas and New Year card', pl: 'Kartka świąteczna', pt: 'Cartão de Natal e Ano-Novo',
    es: 'Tarjeta de Navidad y Año Nuevo', ru: 'Новогодняя открытка' }[lang] || 'Christmas and New Year card';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    || (navigator.connection && navigator.connection.saveData);

  const box = document.createElement('div');
  box.className = 'card-intro';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', LABEL);
  box.innerHTML = '<div class="card-intro__card">'
    + (calm
      ? `<img src="/assets/cards/${file}.webp" alt="" width="480" height="640">`
      : `<video muted playsinline preload="auto" width="480" height="640" src="/assets/cards/${file}.mp4"></video>`)
    + `<button type="button" class="card-intro__close" aria-label="${CLOSE}">`
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';

  let shown = false, closed = false, timer = 0;
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    const v = box.querySelector('video'); if (v) v.pause();
    document.removeEventListener('keydown', onKey);
    box.classList.remove('is-on');
    setTimeout(() => box.remove(), 450);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const show = () => {
    if (shown || closed) return;
    shown = true;
    try { sessionStorage.setItem('cardSeen', '1'); } catch (e) { /* ничего */ }
    requestAnimationFrame(() => box.classList.add('is-on'));
    document.addEventListener('keydown', onKey);
  };
  box.addEventListener('click', (e) => { if (!e.target.closest('video, img') || e.target.closest('.card-intro__close')) close(); });

  const start = () => {
    document.body.appendChild(box);
    if (calm) {
      const img = box.querySelector('img');
      img.onload = show;
      img.onerror = () => box.remove();
      return;
    }
    const v = box.querySelector('video');
    const giveUp = setTimeout(() => { if (!shown) { closed = true; box.remove(); } }, 2500);
    v.addEventListener('canplay', () => {
      if (closed || shown) return;
      clearTimeout(giveUp);
      const p = v.play();
      show();
      if (p) p.catch(() => {}); // автозапуск запрещён — останется первый кадр, закроют сами
    }, { once: true });
    // петля: за кадр до конца прыгаем на LOOP_AT, не дожидаясь остановки; 'ended' — запасной путь
    const back = () => { v.currentTime = LOOP_AT; const p = v.play(); if (p) p.catch(() => {}); };
    if (v.requestVideoFrameCallback) {
      const tick = (now, meta) => {
        if (closed) return;
        if (v.duration && meta.mediaTime >= v.duration - 0.05) back();
        v.requestVideoFrameCallback(tick);
      };
      v.requestVideoFrameCallback(tick);
    }
    v.addEventListener('ended', back);
    v.addEventListener('error', () => { clearTimeout(giveUp); if (!shown) { closed = true; box.remove(); } });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
