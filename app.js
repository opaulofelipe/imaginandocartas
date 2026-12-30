(() => {
  const { CATEGORIES, DIFFICULTIES, ITEMS } = window.IMAGINANDO_DATA;

/**
 * Minimalist geometric suit glyphs (1.5px stroke) for playing-card corner indices.
 */
const CATEGORY_SUITS = {
  filmes:
    '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="7" y1="5" x2="7" y2="19"/><line x1="17" y1="5" x2="17" y2="19"/></svg>',
  famosos:
    '<svg viewBox="0 0 24 24"><polygon points="12 3 14.8 8.8 21 9.6 16.4 14 17.6 20.2 12 17.2 6.4 20.2 7.6 14 3 9.6 9.2 8.8 12 3"/></svg>',
  historia:
    '<svg viewBox="0 0 24 24"><path d="M4 20h16"/><path d="M6 16V8"/><path d="M12 16V8"/><path d="M18 16V8"/><path d="M4 8l8-4 8 4"/></svg>',
  acontecimentos:
    '<svg viewBox="0 0 24 24"><path d="M6 3h12"/><path d="M6 21h12"/><path d="M7 3v4l5 5 5-5V3"/><path d="M7 21v-4l5-5 5 5v4"/></svg>',
  objetos:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><polygon points="12 7 14 12 12 17 10 12 12 7"/></svg>',
  animais:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="4"/><circle cx="7" cy="8.5" r="1.5"/><circle cx="10.5" cy="6.5" r="1.5"/><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17" cy="8.5" r="1.5"/></svg>',
  comidas:
    '<svg viewBox="0 0 24 24"><path d="M5 10h14a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6Z"/><path d="M8 6c0-1.5 1-2 1-3"/><path d="M12 6c0-1.5 1-2 1-3"/><path d="M16 6c0-1.5 1-2 1-3"/><line x1="7" y1="20" x2="17" y2="20"/></svg>',
  lugares:
    '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2"/></svg>',
  personagens:
    '<svg viewBox="0 0 24 24"><path d="M4 17l2-9 6 4 6-4 2 9H4Z"/><line x1="4" y1="20" x2="20" y2="20"/></svg>',
  conceitos:
    '<svg viewBox="0 0 24 24"><path d="M12 3l7 9-7 9-7-9 7-9Z"/><circle cx="12" cy="12" r="2"/></svg>'
};

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

// Application state
const state = {
  selectedCategories: new Set(CATEGORIES.map((c) => c.id)),
  selectedDifficulty: 'all',
  noRepeat: true,
  deck: [],
  drawnCount: 0,
  totalFiltered: ITEMS.length,
  currentItem: null,
  isFlipped: true, // Starts face-down on initial load for dramatic first reveal
  isAnimating: false,
  history: []
};

// DOM references
const dom = {
  card: document.getElementById('playing-card'),
  cardIndexTop: document.getElementById('card-index-top'),
  cardIndexBottom: document.getElementById('card-index-bottom'),
  cardSuitTop: document.getElementById('card-suit-top'),
  cardSuitBottom: document.getElementById('card-suit-bottom'),
  cardCategory: document.getElementById('card-category'),
  cardWord: document.getElementById('card-word'),
  cardDifficulty: document.getElementById('card-difficulty'),
  difficultyPips: document.getElementById('difficulty-pips'),
  difficultyLabel: document.getElementById('difficulty-label'),
  cardBackHint: document.getElementById('card-back-hint'),

  deckCounter: document.getElementById('deck-counter'),
  btnDraw: document.getElementById('btn-draw'),
  btnDrawLabel: document.getElementById('btn-draw-label'),
  btnFlip: document.getElementById('btn-flip'),
  btnFlipLabel: document.getElementById('btn-flip-label'),

  btnFilters: document.getElementById('btn-filters'),
  filterBadge: document.getElementById('filter-badge'),
  drawer: document.getElementById('filter-drawer'),
  drawerBackdrop: document.getElementById('drawer-backdrop'),
  btnDrawerClose: document.getElementById('btn-drawer-close'),
  difficultyFilter: document.getElementById('difficulty-filter'),
  categoryList: document.getElementById('category-list'),
  btnToggleAllCats: document.getElementById('btn-toggle-all-cats'),
  toggleNoRepeat: document.getElementById('toggle-no-repeat'),
  historyList: document.getElementById('history-list'),
  drawerSummary: document.getElementById('drawer-summary'),
  btnReshuffle: document.getElementById('btn-reshuffle'),
  toast: document.getElementById('toast')
};

let toastTimer = null;

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.classList.remove('is-visible');
  }, 2400);
}

/**
 * Cryptographically strong unbiased Fisher-Yates shuffle.
 */
function shuffleArray(list) {
  const arr = [...list];
  const randBuffer = new Uint32Array(1);
  for (let i = arr.length - 1; i > 0; i--) {
    let j;
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(randBuffer);
      j = randBuffer[0] % (i + 1);
    } else {
      j = Math.floor(Math.random() * (i + 1));
    }
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getFilteredPool() {
  return ITEMS.filter((item) => {
    const matchesCat = state.selectedCategories.has(item.category);
    const matchesDiff =
      state.selectedDifficulty === 'all' || item.difficulty === state.selectedDifficulty;
    return matchesCat && matchesDiff;
  });
}

function rebuildDeck({ silent = false } = {}) {
  const pool = getFilteredPool();
  state.totalFiltered = pool.length;
  state.deck = shuffleArray(pool);
  state.drawnCount = 0;

  // Avoid immediately re-drawing the currently displayed card after a reshuffle
  if (state.currentItem && state.deck.length > 1 && state.deck[state.deck.length - 1].id === state.currentItem.id) {
    const swapIdx = Math.floor(Math.random() * (state.deck.length - 1));
    [state.deck[state.deck.length - 1], state.deck[swapIdx]] = [
      state.deck[swapIdx],
      state.deck[state.deck.length - 1]
    ];
  }

  updateDeckIndicators();
  if (!silent) {
    showToast(`Baralho embaralhado · ${pool.length} cartas`);
  }
}

function getWordSizeClass(title) {
  const len = title.length;
  if (len <= 11) return 'card-word--xl';
  if (len <= 20) return 'card-word--lg';
  if (len <= 32) return 'card-word--md';
  return 'card-word--sm';
}

function renderCardContent(item) {
  const paddedId = String(item.id).padStart(3, '0');
  const suitSvg = CATEGORY_SUITS[item.category] || CATEGORY_SUITS.conceitos;
  const diffMeta = DIFFICULTIES[item.difficulty] || DIFFICULTIES.facil;

  dom.cardIndexTop.textContent = paddedId;
  dom.cardIndexBottom.textContent = paddedId;
  dom.cardSuitTop.innerHTML = suitSvg;
  dom.cardSuitBottom.innerHTML = suitSvg;

  dom.cardCategory.textContent = CATEGORY_MAP[item.category] || item.category;

  dom.cardWord.textContent = item.title;
  dom.cardWord.className = `card-word ${getWordSizeClass(item.title)}`;

  dom.cardDifficulty.dataset.difficulty = diffMeta.id;
  dom.difficultyLabel.textContent = diffMeta.label;
  dom.difficultyPips.innerHTML = [1, 2, 3]
    .map((lvl) => `<span class="difficulty-pip${lvl <= diffMeta.level ? ' is-filled' : ''}"></span>`)
    .join('');

  dom.card.setAttribute(
    'aria-label',
    `Carta número ${item.id}: ${item.title}. Categoria ${CATEGORY_MAP[item.category]}, dificuldade ${diffMeta.label}.`
  );
}

function updateFlipButton() {
  if (!state.currentItem) {
    dom.btnFlip.disabled = true;
    dom.btnFlipLabel.textContent = 'Ocultar';
    dom.cardBackHint.textContent = 'Toque para sortear';
    return;
  }

  dom.btnFlip.disabled = false;
  if (state.isFlipped) {
    dom.btnFlipLabel.textContent = 'Revelar';
    dom.cardBackHint.textContent = 'Carta oculta · toque para revelar';
  } else {
    dom.btnFlipLabel.textContent = 'Ocultar';
    dom.cardBackHint.textContent = 'Carta oculta · toque para revelar';
  }
}

function updateDeckIndicators() {
  const total = state.totalFiltered;
  if (state.drawnCount === 0) {
    dom.deckCounter.textContent = `Baralho · ${total}`;
  } else if (state.noRepeat) {
    dom.deckCounter.textContent = `${state.drawnCount} / ${total}`;
  } else {
    dom.deckCounter.textContent = `Sorteio #${state.drawnCount} · ${total}`;
  }

  dom.drawerSummary.textContent =
    total === 1 ? '1 carta disponível' : `${total} cartas disponíveis`;

  // Active filter count badge
  let activeFilters = 0;
  if (state.selectedDifficulty !== 'all') activeFilters += 1;
  if (state.selectedCategories.size < CATEGORIES.length) {
    activeFilters += CATEGORIES.length - state.selectedCategories.size;
  }

  if (activeFilters > 0) {
    dom.filterBadge.textContent = String(activeFilters);
    dom.filterBadge.hidden = false;
  } else {
    dom.filterBadge.hidden = true;
  }

  dom.btnToggleAllCats.textContent =
    state.selectedCategories.size === CATEGORIES.length ? 'Desmarcar todas' : 'Selecionar todas';
}

function renderHistory() {
  if (state.history.length === 0) {
    dom.historyList.innerHTML = '<li class="history-empty">Nenhuma carta sorteada ainda.</li>';
    return;
  }

  dom.historyList.innerHTML = '';
  for (const item of state.history) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item-btn';
    btn.innerHTML = `
      <span class="history-item-title">${item.title}</span>
      <span class="history-item-meta">${DIFFICULTIES[item.difficulty].label}</span>
    `;
    btn.addEventListener('click', () => {
      state.currentItem = item;
      renderCardContent(item);
      setCardFlipped(false);
      closeDrawer();
    });
    li.appendChild(btn);
    dom.historyList.appendChild(li);
  }
}

function setCardFlipped(flipped) {
  state.isFlipped = flipped;
  dom.card.classList.toggle('is-flipped', flipped);
  updateFlipButton();
}

function pickNextItem() {
  const pool = getFilteredPool();
  if (pool.length === 0) {
    showToast('Selecione ao menos uma categoria nos filtros.');
    return null;
  }

  if (!state.noRepeat) {
    let candidate = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && state.currentItem && candidate.id === state.currentItem.id) {
      candidate = pool[(pool.indexOf(candidate) + 1) % pool.length];
    }
    state.drawnCount += 1;
    return candidate;
  }

  if (state.deck.length === 0) {
    rebuildDeck({ silent: true });
    showToast('Todas as cartas foram sorteadas · baralho reembaralhado');
  }

  const next = state.deck.pop();
  state.drawnCount += 1;
  return next;
}

function drawCard() {
  if (state.isAnimating) return;

  const nextItem = pickNextItem();
  if (!nextItem) return;

  const isFirstDraw = state.currentItem === null;
  state.currentItem = nextItem;
  state.history = [nextItem, ...state.history.filter((h) => h.id !== nextItem.id)].slice(0, 8);

  updateDeckIndicators();
  renderHistory();

  // First draw or currently face-down: populate front and smoothly flip open
  if (isFirstDraw || state.isFlipped) {
    state.isAnimating = true;
    renderCardContent(nextItem);
    requestAnimationFrame(() => {
      setCardFlipped(false);
      dom.btnDrawLabel.textContent = 'Nova Carta';
      setTimeout(() => {
        state.isAnimating = false;
      }, 420);
    });
    return;
  }

  // Subsequent draw while face-up: crisp physical card deal-out -> deal-in
  state.isAnimating = true;
  dom.card.classList.add('is-dealing', 'is-dealing-out');

  setTimeout(() => {
    renderCardContent(nextItem);
    dom.card.classList.remove('is-dealing-out');
    dom.card.classList.add('is-dealing-in');

    // Force reflow so entry transition runs cleanly
    void dom.card.offsetWidth;

    dom.card.classList.remove('is-dealing-in');

    setTimeout(() => {
      dom.card.classList.remove('is-dealing');
      state.isAnimating = false;
    }, 340);
  }, 210);
}

function toggleFlip() {
  if (state.isAnimating) return;
  if (!state.currentItem) {
    drawCard();
    return;
  }
  setCardFlipped(!state.isFlipped);
}

/* ==========================================================================
   Filter Drawer Rendering & Interactions
   ========================================================================== */

function getCategoryCount(categoryId) {
  return ITEMS.filter(
    (item) =>
      item.category === categoryId &&
      (state.selectedDifficulty === 'all' || item.difficulty === state.selectedDifficulty)
  ).length;
}

function renderCategoryChips() {
  dom.categoryList.innerHTML = '';
  for (const cat of CATEGORIES) {
    const count = getCategoryCount(cat.id);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `cat-chip${state.selectedCategories.has(cat.id) ? ' is-active' : ''}`;
    chip.dataset.cat = cat.id;
    chip.innerHTML = `<span>${cat.label}</span><span class="cat-chip-count">${count}</span>`;

    chip.addEventListener('click', () => {
      if (state.selectedCategories.has(cat.id)) {
        if (state.selectedCategories.size === 1) {
          showToast('Mantenha pelo menos uma categoria ativa');
          return;
        }
        state.selectedCategories.delete(cat.id);
      } else {
        state.selectedCategories.add(cat.id);
      }
      renderCategoryChips();
      rebuildDeck({ silent: true });
    });

    dom.categoryList.appendChild(chip);
  }
}

function openDrawer() {
  dom.drawer.classList.add('is-open');
  dom.drawerBackdrop.classList.add('is-open');
  dom.drawer.setAttribute('aria-hidden', 'false');
  dom.btnFilters.setAttribute('aria-expanded', 'true');
  dom.btnDrawerClose.focus();
}

function closeDrawer() {
  dom.drawer.classList.remove('is-open');
  dom.drawerBackdrop.classList.remove('is-open');
  dom.drawer.setAttribute('aria-hidden', 'true');
  dom.btnFilters.setAttribute('aria-expanded', 'false');
}

/* ==========================================================================
   Event Bindings (Click, Touch Swipe & Keyboard Shortcuts)
   ========================================================================== */

function bindEvents() {
  dom.btnDraw.addEventListener('click', drawCard);
  dom.btnFlip.addEventListener('click', toggleFlip);

  // Clicking the card itself: draws if untouched, flips/reveals if already drawn
  dom.card.addEventListener('click', () => {
    if (!state.currentItem) {
      drawCard();
    } else {
      toggleFlip();
    }
  });

  // Touch swipe on the card to draw a new card effortlessly on mobile
  let touchStartX = 0;
  let touchStartY = 0;
  dom.card.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    },
    { passive: true }
  );

  dom.card.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        drawCard();
      }
    },
    { passive: true }
  );

  // Drawer open/close
  dom.btnFilters.addEventListener('click', openDrawer);
  dom.btnDrawerClose.addEventListener('click', closeDrawer);
  dom.drawerBackdrop.addEventListener('click', closeDrawer);

  // Difficulty segmented filter
  dom.difficultyFilter.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.selectedDifficulty = btn.dataset.diff;
    dom.difficultyFilter.querySelectorAll('.seg-btn').forEach((el) => {
      el.classList.toggle('is-active', el === btn);
    });
    renderCategoryChips();
    rebuildDeck({ silent: true });
  });

  // Select / deselect all categories
  dom.btnToggleAllCats.addEventListener('click', () => {
    if (state.selectedCategories.size === CATEGORIES.length) {
      // Keep first category so pool is never empty
      state.selectedCategories = new Set([CATEGORIES[0].id]);
    } else {
      state.selectedCategories = new Set(CATEGORIES.map((c) => c.id));
    }
    renderCategoryChips();
    rebuildDeck({ silent: true });
  });

  // No-repeat deck toggle
  dom.toggleNoRepeat.addEventListener('change', (e) => {
    state.noRepeat = e.target.checked;
    rebuildDeck({ silent: true });
  });

  // Manual reshuffle
  dom.btnReshuffle.addEventListener('click', () => {
    rebuildDeck({ silent: false });
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const drawerOpen = dom.drawer.classList.contains('is-open');

    if (e.key === 'Escape' && drawerOpen) {
      closeDrawer();
      return;
    }

    if (drawerOpen) return;

    if (e.code === 'Space' || e.key === 'Enter') {
      // Avoid double-triggering if focus is already on a button other than card
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault();
      drawCard();
    } else if (e.key === 'v' || e.key === 'V' || e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      toggleFlip();
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      openDrawer();
    }
  });
}

// Initialize app
function init() {
  rebuildDeck({ silent: true });
  renderCategoryChips();
  renderHistory();
  updateFlipButton();
  bindEvents();
}

  init();
})();
