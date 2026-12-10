/* =========================================================
   Frasi — Italian phrase book PWA
   ========================================================= */
(() => {
  'use strict';

  const DATA_URL = 'phrases.json';
  const LS = {
    fav:   'frasi.favourites',
    theme: 'frasi.theme',
    pos:   'frasi.position',
    cat:   'frasi.category',
    reveal: 'frasi.revealMode',
    data:  'frasi.lastGoodData',
  };

  const state = {
    all: [],
    view: [],
    pos: 0,
    revealed: false, // global mode: true = English shown on every phrase
    favourites: new Set(),
    category: 'All',
    favOnly: false,
    query: '',
    listView: false,
  };

  /* ---------- tiny DOM helpers ---------- */
  const $ = (id) => document.getElementById(id);
    const el = {
    count: $('count'), chips: $('chips'), search: $('search'), searchbar: $('searchbar'),
    card: $('card'), list: $('list'), empty: $('empty'),
    stage: $('stage'), controls: document.querySelector('.controls'),   // ← new
    chipCategory: $('chipCategory'), italian: $('italian'), english: $('english'),
    notes: $('notes'), reveal: $('reveal'),
    btnReveal: $('btnReveal'), btnPrev: $('btnPrev'), btnNext: $('btnNext'),
    btnFav: $('btnFav'), btnFavFilter: $('btnFavFilter'), btnShuffle: $('btnShuffle'),
    btnView: $('btnView'), btnSearch: $('btnSearch'),
    btnSpeakIt: $('btnSpeakIt'), btnSpeakEn: $('btnSpeakEn'),
    toast: $('toast'),
  };


  /* ---------- persistence ---------- */
  const load = (key, fallback) => {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

  /* ---------- data loading ---------- */
  async function loadPhrases() {
    // 1. network (authoritative — this is the file you edit)
    try {
      const res = await fetch(`${DATA_URL}?v=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const phrases = normalise(json);
        if (phrases.length) {
          state.all = phrases;
          save(LS.data, json);          // offline safety copy
          return;
        }
      }
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      // 2. cached copy kept in localStorage from a previous successful load
      const cached = load(LS.data, null);
      if (cached) {
        state.all = normalise(cached);
        toast('Offline — showing last saved phrases.');
        return;
      }
      toast(`Could not load ${DATA_URL}. Check the file is valid JSON.`);
      state.all = [];
    }
  }

  function normalise(json) {
    const raw = Array.isArray(json) ? json : (json.phrases || []);
    return raw
      .filter(p => p && (p.italian || p.english))
      .map((p, i) => ({
        id:       String(p.id ?? `p${i}-${slug(p.italian || p.english)}`),
        category: String(p.category || 'Uncategorised'),
        italian:  String(p.italian ?? ''),
        english:  String(p.english ?? ''),
        notes:    String(p.notes ?? ''),
        tags:     Array.isArray(p.tags) ? p.tags.map(String) : [],
      }));
  }

  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24);

  /* ---------- filtering ---------- */
  function categories() {
    const set = new Set(state.all.map(p => p.category));
    return ['All', ...[...set].sort((a, b) => a.localeCompare(b))];
  }

  function rebuildView() {
    const q = state.query.trim().toLowerCase();
    state.view = state.all.filter(p => {
      if (state.favOnly && !state.favourites.has(p.id)) return false;
      if (state.category !== 'All' && p.category !== state.category) return false;
      if (q) {
        const hay = `${p.italian} ${p.english} ${p.notes} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    state.pos = Math.min(Math.max(0, state.pos), Math.max(0, state.view.length - 1));
    render();
  }

  /* ---------- rendering ---------- */
  function render() {
    const n = state.view.length;
    const showList = state.listView && n > 0;

    el.count.textContent = n ? `${state.pos + 1} / ${n}` : '0';
    el.empty.hidden = n > 0;

    el.card.hidden = showList || n === 0;
    el.list.hidden = !showList;
    el.controls.hidden = showList;          // ‹ › and the reveal button don't apply here

    el.btnView.setAttribute('aria-pressed', String(showList));
    el.btnView.disabled = n === 0;

    renderChips();
    el.btnFavFilter.setAttribute('aria-pressed', String(state.favOnly));

    if (showList) renderList();
    else renderCard();
  }


  function renderChips() {
    el.chips.textContent = '';
    categories().forEach(cat => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = cat;
      b.setAttribute('aria-pressed', String(cat === state.category));
      b.addEventListener('click', () => {
        state.category = cat;
        state.pos = 0;
        save(LS.cat, cat);
        rebuildView();
      });
      el.chips.appendChild(b);
    });
  }

  function renderCard() {
    const p = state.view[state.pos];
    if (!p) return;

    el.chipCategory.textContent = p.category;
    el.italian.textContent = p.italian;
    el.english.textContent = p.english;
    el.notes.textContent = p.notes;
    el.notes.hidden = !p.notes;

    el.reveal.hidden = !state.revealed;
    el.btnSpeakEn.hidden = !state.revealed;
    el.btnReveal.textContent = state.revealed ? 'Hide translation' : 'Show translation';

    const isFav = state.favourites.has(p.id);
    el.btnFav.textContent = isFav ? '★' : '☆';
    el.btnFav.setAttribute('aria-pressed', String(isFav));

    document.documentElement.lang = 'it';
    save(LS.pos, state.pos);
  }

  function renderList() {
    el.list.textContent = '';
    state.view.forEach((p, i) => {
      const row = document.createElement('button');
      row.className = 'list-item';

      const text = document.createElement('div');
      const it = document.createElement('div');
      it.className = 'li-it'; it.lang = 'it'; it.textContent = p.italian;
      const en = document.createElement('div');
      en.className = 'li-en'; en.lang = 'en'; en.textContent = p.english;
      text.append(it, en);

      const star = document.createElement('span');
      star.className = 'li-star' + (state.favourites.has(p.id) ? ' on' : '');
      star.textContent = state.favourites.has(p.id) ? '★' : '☆';
      star.setAttribute('role', 'button');
      star.setAttribute('tabindex', '0');
      star.setAttribute('aria-pressed', String(state.favourites.has(p.id)));
      star.setAttribute('aria-label', 'Toggle favourite');
      const syncStar = () => {
        const on = state.favourites.has(p.id);
        star.classList.toggle('on', on);
        star.textContent = on ? '★' : '☆';
        star.setAttribute('aria-pressed', String(on));
      };
      const starActivate = (e) => {
        e.stopPropagation();
        toggleFavFor(p);
        syncStar();
        if (state.favOnly) rebuildView();
      };
      star.addEventListener('click', starActivate);
      star.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); starActivate(e); }
      });

      row.append(text, star);
      row.addEventListener('click', () => {
        state.pos = i;
        state.listView = false;
        render();
      });
      el.list.appendChild(row);
    });
  }

  /* ---------- actions ---------- */
  const toggleReveal = () => {
    state.revealed = !state.revealed;
    save(LS.reveal, state.revealed);
    renderCard();
  };

  const go = (delta) => {
    if (!state.view.length) return;
    state.pos = (state.pos + delta + state.view.length) % state.view.length;
    render();   // state.revealed is deliberately left untouched
  };


  let shuffleFlashTimer;
  function shuffle() {
    for (let i = state.view.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [state.view[i], state.view[j]] = [state.view[j], state.view[i]];
    }
    state.pos = 0;
    render();
    // brief green flash on the shuffle icon as feedback (matches the other topbar icons)
    el.btnShuffle.classList.add('flash-accent');
    clearTimeout(shuffleFlashTimer);
    shuffleFlashTimer = setTimeout(() => el.btnShuffle.classList.remove('flash-accent'), 500);
  }


  function toggleFavFor(p) {
    state.favourites.has(p.id) ? state.favourites.delete(p.id) : state.favourites.add(p.id);
    save(LS.fav, [...state.favourites]);
  }

  function toggleFavourite() {
    const p = state.view[state.pos];
    if (!p) return;
    toggleFavFor(p);
    if (state.favOnly) rebuildView(); else renderCard();
  }

  function speak(text, lang) {
    if (!text || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.9;
    const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }

  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2600);
  }

  /* ---------- events ---------- */
  el.btnReveal.addEventListener('click', toggleReveal);
  el.btnPrev.addEventListener('click', () => go(-1));
  el.btnNext.addEventListener('click', () => go(1));
  el.btnFav.addEventListener('click', toggleFavourite);
  el.btnSpeakIt.addEventListener('click', () => speak(state.view[state.pos]?.italian, 'it-IT'));
  el.btnSpeakEn.addEventListener('click', () => speak(state.view[state.pos]?.english, 'en-GB'));

  el.btnFavFilter.addEventListener('click', () => {
    state.favOnly = !state.favOnly;
    state.pos = 0;
    rebuildView();
  });

  el.btnShuffle.addEventListener('click', shuffle);

  el.btnView.addEventListener('click', () => {
    state.listView = !state.listView;
    render();
    el.stage.scrollTop = 0;
  });


  let searchPrev = null;
  el.btnSearch.addEventListener('click', () => {
    el.searchbar.hidden = !el.searchbar.hidden;
    el.btnSearch.setAttribute('aria-pressed', String(!el.searchbar.hidden));
    if (!el.searchbar.hidden) {
      // remember where we were so closing the search restores it
      searchPrev = { category: state.category, listView: state.listView };
      // searching always spans the full phrase book, not just one category
      state.category = 'All';
      save(LS.cat, 'All');
      // show the filtered word list as you type
      state.listView = true;
      state.pos = 0;
      rebuildView();
      el.stage.scrollTop = 0;
      el.search.focus();
    } else {
      el.search.value = '';
      state.query = '';
      state.pos = 0;
      // restore the category and view mode from before the search
      if (searchPrev) {
        state.category = searchPrev.category;
        state.listView = searchPrev.listView;
        save(LS.cat, state.category);
        searchPrev = null;
      }
      rebuildView();
    }
  });

  let searchTimer;
  el.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = el.search.value;
      state.pos = 0;
      rebuildView();
    }, 140);
  });

  // tap the card body to reveal
  el.card.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    toggleReveal();
  });

  // swipe left / right
  let tx = 0, ty = 0;
  el.card.addEventListener('touchstart', (e) => {
    tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY;
  }, { passive: true });
  el.card.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  // hardware keyboard / bluetooth remote
  document.addEventListener('keydown', (e) => {
    if (e.target === el.search && e.key !== 'Escape') return;
    switch (e.key) {
      case ' ': case 'Enter': e.preventDefault(); toggleReveal(); break;
      case 'ArrowRight': case 'PageDown': go(1); break;
      case 'ArrowLeft':  case 'PageUp':   go(-1); break;
      case 'f': toggleFavourite(); break;
      case 's': shuffle(); break;
      case 'Escape': el.search.value = ''; state.query = ''; rebuildView(); break;
    }
  });

  /* ---------- boot ---------- */
  (async function init() {
    // theme
    const theme = load(LS.theme, 'dark');
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')
            .setAttribute('content', theme === 'dark' ? '#0e1116' : '#f4f5f7');

    state.favourites = new Set(load(LS.fav, []));
    state.category   = load(LS.cat, 'All');
    state.revealed   = load(LS.reveal, false) === true;

    await loadPhrases();

    // if the saved category no longer exists in the data (e.g. categories were
    // renamed or merged), fall back to 'All' instead of showing an empty view
    if (state.category !== 'All' && !state.all.some(p => p.category === state.category)) {
      state.category = 'All';
      save(LS.cat, 'All');
    }

    // restore last position only if it still exists in the current data
    const savedPos = load(LS.pos, 0);
    state.pos = Number.isInteger(savedPos) ? savedPos : 0;

    rebuildView();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  })();
})();
