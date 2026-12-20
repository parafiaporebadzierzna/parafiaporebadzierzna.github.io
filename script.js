'use strict';
let D = {};
const page = document.body.dataset.page;
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const add = (p, ...kids) => { kids.forEach(k => k && p.append(k)); return p; };
const link = (href, txt, cls) => { const a = mk('a', cls, txt); a.href = href; return a; };
const fdate = s => s ? new Date(s).toLocaleDateString('pl-PL', { dateStyle: 'long' }) : '';
const foto = f => { f = String(f || ''); if (/^https?:\/\//i.test(f)) return f; f = f.replace(/^\/+/, ''); return f.includes('/') ? f : 'media/' + f; };
const newest = list => [...(list || [])].sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
const soon = () => mk('p', 'muted', 'Wkrótce.');

// Bezpieczne renderowanie sformatowanego tekstu (HTML z Pages CMS lub zwykłego tekstu ze starszych wpisów)
function rich(content, cls = 'richtext') {
  const box = mk('div', cls);
  const s = String(content || '').trim();
  if (!s) return null;
  if (/<[a-z][\s\S]*>/i.test(s)) {
    const doc = new DOMParser().parseFromString(s, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,form,input,button').forEach(el => el.remove());
    doc.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(attr => {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || ((name === 'href' || name === 'src') && val.startsWith('javascript:'))) {
          el.removeAttribute(attr.name);
        }
      });
    });
    box.innerHTML = doc.body.innerHTML;
  } else {
    const p = mk('p', 'plain', s);
    box.append(p);
  }
  return box;
}

// Szkielet strony: nagłówek, treść, stopka
const NAV = [['index.html', 'start', 'Start'], ['intencje.html', 'intencje', 'Intencje mszalne'], ['ogloszenia.html', 'ogloszenia', 'Ogłoszenia'], ['o-parafii.html', 'o-parafii', 'O parafii']];
const header = mk('header'), bar = mk('div', 'wrap bar'), nav = mk('nav'), main = mk('main'), footer = mk('footer');
NAV.forEach(([h, k, t]) => nav.append(link(h, t, k === page ? 'on' : '')));
add(bar, link('index.html', '✠ Parafia św. Marcina', 'brand'), nav); header.append(bar);
footer.textContent = 'Parafia pw. św. Marcina, Poręba Dzierżna, Diecezja Sosnowiecka';
document.body.append(header, main, footer);

// Podgląd zdjęć na pełnym ekranie (lightbox)
const lb = mk('div', 'lightbox');
lb.setAttribute('role', 'dialog');
lb.setAttribute('aria-modal', 'true');
lb.setAttribute('aria-label', 'Podgląd zdjęcia');
const lbClose = mk('button', 'lightbox-close', '×');
lbClose.type = 'button';
lbClose.setAttribute('aria-label', 'Zamknij podgląd');
const lbInner = mk('div', 'lightbox-inner');
const lbImg = mk('img');
const lbCap = mk('p', 'lightbox-cap');
add(lbInner, lbImg, lbCap);
add(lb, lbClose, lbInner);
document.body.append(lb);

function openLightbox(src, caption) {
  lbImg.src = src;
  lbImg.alt = caption || '';
  lbCap.textContent = caption || '';
  lbCap.style.display = caption ? 'block' : 'none';
  lb.classList.add('open');
  document.body.classList.add('modal-open');
}
function closeLightbox() {
  lb.classList.remove('open');
  document.body.classList.remove('modal-open');
  lbImg.src = '';
}
lbClose.onclick = closeLightbox;
lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && lb.classList.contains('open')) closeLightbox(); });

const EXPAND_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';

function section(title, cls, id) {
  const s = mk('section', cls), w = mk('div', 'wrap'); if (id) s.id = id;
  if (title) w.append(mk('h2', '', title));
  s.append(w); main.append(s); return w;
}
function head(title, sub) { const s = mk('section', 'pagehead'); add(s, mk('h1', '', title), sub && mk('p', '', sub)); main.append(s); }
function rows(pairs) {
  const box = mk('div', 'card rows');
  pairs.forEach(([l, v, cls]) => {
    if (!v) return;
    const row = mk('div', 'row ' + (cls || ''));
    add(row, mk('b', '', l));
    if (cls === 'day') {
      const r = rich(v, 'richtext day-body');
      if (r) add(row, r);
    } else {
      add(row, mk('span', '', v));
    }
    add(box, row);
  });
  return box.children.length ? box : soon();
}
function gallery(list) {
  if (!list || !list.length) return null;
  const g = mk('div', 'gallery');
  list.forEach(p => {
    const src = foto(p.plik);
    const f = mk('figure');
    const btn = mk('button', 'thumb');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Powiększ zdjęcie' + (p.podpis ? ': ' + p.podpis : ''));
    const i = mk('img'); i.src = src; i.alt = p.podpis || ''; i.loading = 'lazy';
    const icon = mk('span', 'zoom-icon');
    icon.innerHTML = EXPAND_SVG;
    btn.onclick = () => openLightbox(src, p.podpis || '');
    add(btn, i, icon);
    add(f, btn, p.podpis && mk('figcaption', '', p.podpis));
    g.append(f);
  });
  return g;
}
async function copy(txt, btn) {
  try { await navigator.clipboard.writeText(txt); }
  catch (e) { const t = mk('textarea'); t.value = txt; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  btn.textContent = 'Skopiowano ✓'; setTimeout(() => btn.textContent = 'Kopiuj numer', 2000);
}

const PAGES = {
  start() {
    const hero = mk('section', 'hero'), w = mk('div', 'wrap');
    const h1 = add(mk('h1'),
      mk('span', 'line', 'Parafia pod wezwaniem'),
      mk('span', 'line', 'świętego Marcina'),
      mk('span', 'line', 'w Porębie Dzierżnej'));
    add(w, h1, mk('p', '', 'Diecezja Sosnowiecka'),
      add(mk('div', 'btns'), link('intencje.html', 'Intencje mszalne', 'btn'), link('ogloszenia.html', 'Ogłoszenia', 'btn')));
    hero.append(w); main.append(hero);

    section('Porządek nabożeństw', '', 'nabozenstwa').append(rows((D.nabozenstwa || []).map(n => [n.nazwa, n.godziny])));

    const c = section('Dane adresowe i kontakt', 'alt', 'kontakt'), k = D.kontakt || {}, kn = D.konto || {};
    c.append(rows([['Adres', k.adres], ['Telefon', k.telefon], ['E-mail', k.email], ['Kancelaria', k.kancelaria]]));
    if (kn.numer) {
      const b = mk('button', 'btn', 'Kopiuj numer'); b.type = 'button';
      b.onclick = () => copy(kn.numer.replace(/\s/g, ''), b);
      c.append(add(mk('div', 'card acc'), mk('h3', '', 'Numer konta do wpłat i darowizn'), kn.odbiorca && mk('p', '', kn.odbiorca), mk('code', '', kn.numer), b));
    }
    const m = mk('iframe', 'map'); m.title = 'Mapa'; m.loading = 'lazy';
    m.src = 'https://www.google.com/maps?q=Parafia+%C5%9Bw.+Marcina+Por%C4%99ba+Dzier%C5%BCna&output=embed'; c.append(m);
  },

  intencje() {
    const list = (D.intencje || []).slice(0, 2);
    const first = list[0];
    head('Intencje mszalne', first && first.tydzien ? 'Tydzień: ' + first.tydzien : '');
    if (!list.length) { section().append(soon()); return; }

    list.forEach((week, idx) => {
      const isPrev = idx > 0;
      const c = section(isPrev ? 'Poprzedni tydzień' : '', isPrev ? 'alt' : '');
      if (isPrev && week.tydzien) {
        c.append(mk('p', 'week-sub', week.tydzien));
      }
      c.append(rows(week.dni.map(d => [d.label, d.tresc, 'day'])));
    });
  },

  ogloszenia() {
    head('Ogłoszenia parafialne', 'Najnowsze na górze, starsze zostają w archiwum');
    const c = section(), list = newest(D.ogloszenia);
    list.forEach((o, i) => {
      const d = mk('details', 'card'), s = mk('summary'); d.open = i === 0;
      add(s, mk('b', '', o.tytul), mk('small', '', fdate(o.data)));
      add(d, s, rich(o.tresc), gallery(o.zdjecia), o.pdf && link(foto(o.pdf), 'Pobierz PDF', 'btn')); c.append(d);
    });
    if (!list.length) c.append(soon());
  },

  'o-parafii'() {
    const O = D.o_parafii || {};
    head('O parafii');
    const histBody = rich(O.wstep) || mk('p', '', 'Wkrótce.');
    section('Historia parafii').append(add(mk('div', 'card'), histBody));
    const c = section('Wydarzenia i wspomnienia', 'alt'), list = newest(O.wpisy);
    list.forEach(w => c.append(add(mk('article', 'card post'), mk('h3', '', w.tytul), mk('time', '', fdate(w.data)), rich(w.tresc), gallery(w.zdjecia))));
    if (!list.length) c.append(soon());
  }
};

// Dane są w plikach data/*.json (edytowanych w panelu Pages CMS)
const load = n => fetch('data/' + n + '.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject()).catch(() => null);
const DNI = [['poniedzialek', 'Poniedziałek'], ['wtorek', 'Wtorek'], ['sroda', 'Środa'], ['czwartek', 'Czwartek'], ['piatek', 'Piątek'], ['sobota', 'Sobota'], ['niedziela', 'Niedziela']];
function parseIntencje(I) {
  const rawList = Array.isArray(I.wpisy) ? newest(I.wpisy) : (I.tydzien || DNI.some(([k]) => I[k]) ? [I] : []);
  return rawList.map(w => ({
    tydzien: w.tydzien || '',
    data: w.data || '',
    dni: DNI.map(([k, name]) => {
      const val = w[k];
      if (val && typeof val === 'object') {
        const extra = String(val.naglowek || '').trim();
        return { label: extra ? name + ' ' + extra : name, tresc: val.tresc || '' };
      }
      return { label: name, tresc: val || '' };
    }).filter(d => String(d.tresc || '').trim())
  }));
}

Promise.all(['ustawienia', 'intencje', 'ogloszenia', 'o_parafii'].map(load)).then(([U, I, A, O]) => {
  if (!U && !I && !A && !O) main.before(mk('p', 'notice', 'Nie udało się wczytać danych. Jeśli otwierasz stronę dwuklikiem na pliku, uruchom lokalny serwer (patrz instrukcja).'));
  U = U || {}; I = I || {}; A = A || {}; O = O || {};
  D = {
    nabozenstwa: U.nabozenstwa, kontakt: U.kontakt, konto: U.konto,
    intencje: parseIntencje(I),
    ogloszenia: A.wpisy, o_parafii: { wstep: O.wstep, wpisy: O.wpisy }
  };
  (PAGES[page] || PAGES.start)();
});
