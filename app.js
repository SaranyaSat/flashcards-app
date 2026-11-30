const STORAGE_KEY = 'flashcards-app-state-v1';

const createDefaultDecks = () => [
  {
    id: crypto.randomUUID(),
    name: 'Spanish Basics',
    cards: [{ front: 'Hola', back: 'Hello' }]
  },
  {
    id: crypto.randomUUID(),
    name: 'World Capitals',
    cards: [{ front: 'Paris', back: 'France' }]
  },
  {
    id: crypto.randomUUID(),
    name: 'JavaScript Concepts',
    cards: [{ front: 'Closure', back: 'A function with access to its lexical scope' }]
  }
];

const restoreState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !Array.isArray(saved.decks)) throw new Error('Invalid saved state');

    const isValidDeck = (deck) => typeof deck.id === 'string'
      && typeof deck.name === 'string'
      && Array.isArray(deck.cards)
      && deck.cards.every((card) => typeof card.front === 'string' && typeof card.back === 'string');

    if (!saved.decks.every(isValidDeck)) throw new Error('Invalid deck data');

    const decks = saved.decks;
    const activeDeckId = decks.some((deck) => deck.id === saved.activeDeckId)
      ? saved.activeDeckId
      : decks[0]?.id ?? null;

    return { decks, activeDeckId };
  } catch (error) {
    const decks = createDefaultDecks();
    return { decks, activeDeckId: decks[0].id };
  }
};

const restoredState = restoreState();
let decks = restoredState.decks;
let activeDeckId = restoredState.activeDeckId;
let cardIndex = 0;
let modalOpener = null;
let editingDeckId = null;
let editingCardIndex = null;
let visibleCardIndexes = [];

const deckList = document.querySelector('#deck-list');
const deckTitle = document.querySelector('#deck-title');
const cardFront = document.querySelector('#card-front');
const cardBack = document.querySelector('#card-back');
const deckModal = document.querySelector('#deck-modal');
const cardModal = document.querySelector('#card-modal');
const deckForm = document.querySelector('#deck-form');
const cardForm = document.querySelector('#card-form');
const cardElement = document.querySelector('#flashcard');
const cardActions = document.querySelector('#card-actions');
const searchInput = document.querySelector('#card-search');
const cardCounter = document.querySelector('#card-counter');
const emptyState = document.querySelector('#empty-state');
const emptyStateMessage = document.querySelector('#empty-state-message');
const emptyStateAction = document.querySelector('#empty-state-action');
const flashcardSection = document.querySelector('#flashcard-section');
const studyControls = document.querySelector('#study-controls');

const saveState = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ decks, activeDeckId }));
  } catch (error) {
    // Keep the app usable if storage is blocked or unavailable.
  }
};

const getActiveDeck = () => decks.find((deck) => deck.id === activeDeckId);

const renderDecks = () => {
  deckList.replaceChildren();

  decks.forEach((deck) => {
    const item = document.createElement('li');
    item.className = 'deck-item';

    const switchButton = document.createElement('button');
    switchButton.type = 'button';
    switchButton.className = `deck-button${deck.id === activeDeckId ? ' active' : ''}`;
    if (deck.id === activeDeckId) switchButton.setAttribute('aria-current', 'page');
    switchButton.textContent = deck.name;
    switchButton.addEventListener('click', () => {
      activeDeckId = deck.id;
      cardIndex = 0;
      resetCardFlip();
      searchInput.value = '';
      saveState();
      render();
    });

    const actions = document.createElement('div');
    actions.className = 'deck-actions';

    const renameButton = document.createElement('button');
    renameButton.type = 'button';
    renameButton.className = 'deck-action';
    renameButton.textContent = 'Rename';
    renameButton.setAttribute('aria-label', `Rename ${deck.name}`);
    renameButton.addEventListener('click', () => openModal(deckModal, renameButton, deck.id));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'deck-action deck-action-delete';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', `Delete ${deck.name}`);
    deleteButton.addEventListener('click', () => deleteDeck(deck.id));

    actions.append(renameButton, deleteButton);
    item.append(switchButton, actions);
    deckList.append(item);
  });
};

const getFilteredCardIndexes = () => {
  const deck = getActiveDeck();
  if (!deck) return [];

  const keyword = searchInput.value.trim().toLowerCase();
  if (!keyword) return deck.cards.map((_, index) => index);

  return deck.cards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => `${card.front} ${card.back}`.toLowerCase().includes(keyword))
    .map(({ index }) => index);
};

const resetCardFlip = () => cardElement.classList.remove('is-flipped');

const flipCard = () => cardElement.classList.toggle('is-flipped');

const navigateCards = (direction) => {
  visibleCardIndexes = getFilteredCardIndexes();
  if (visibleCardIndexes.length === 0) return;

  const currentPosition = visibleCardIndexes.indexOf(cardIndex);
  if (currentPosition === -1) {
    cardIndex = visibleCardIndexes[direction > 0 ? 0 : visibleCardIndexes.length - 1];
  } else {
    cardIndex = visibleCardIndexes[(currentPosition + direction + visibleCardIndexes.length) % visibleCardIndexes.length];
  }

  resetCardFlip();
  renderCards();
};

const renderCards = () => {
  const deck = getActiveDeck();
  visibleCardIndexes = getFilteredCardIndexes();

  if (!deck) {
    deckTitle.textContent = 'No decks available';
    cardCounter.textContent = 'Card 0 of 0';
    flashcardSection.hidden = true;
    cardActions.hidden = true;
    emptyState.hidden = false;
    emptyStateMessage.textContent = 'No decks yet. Create a deck to get started.';
    emptyStateAction.textContent = '+ New Deck';
    emptyStateAction.onclick = () => openModal(deckModal, emptyStateAction);
    return;
  }

  deckTitle.textContent = deck.name;

  if (visibleCardIndexes.length === 0) {
    flashcardSection.hidden = true;
    cardActions.hidden = true;
    studyControls.hidden = true;
    emptyState.hidden = false;

    if (deck.cards.length === 0) {
      cardCounter.textContent = 'Card 0 of 0';
      emptyStateMessage.textContent = 'This deck has no cards. Add one to start studying.';
      emptyStateAction.textContent = '+ New Card';
      emptyStateAction.onclick = (event) => openCardModal(event.currentTarget);
    } else {
      cardCounter.textContent = 'Card 0 of 0';
      emptyStateMessage.textContent = 'No cards match your search.';
      emptyStateAction.textContent = 'Clear Search';
      emptyStateAction.onclick = () => {
        searchInput.value = '';
        cardIndex = 0;
        resetCardFlip();
        renderCards();
      };
    }
    resetCardFlip();
    return;
  }

  if (!visibleCardIndexes.includes(cardIndex)) cardIndex = visibleCardIndexes[0];
  const matchPosition = visibleCardIndexes.indexOf(cardIndex) + 1;
  cardCounter.textContent = `Card ${matchPosition} of ${visibleCardIndexes.length}`;
  cardFront.textContent = deck.cards[cardIndex].front;
  cardBack.textContent = deck.cards[cardIndex].back;
  flashcardSection.hidden = false;
  emptyState.hidden = true;
  cardActions.hidden = false;
  studyControls.hidden = false;
};

const render = () => {
  renderDecks();
  renderCards();
};

const deleteDeck = (deckId) => {
  const deck = decks.find((item) => item.id === deckId);
  if (!deck || !window.confirm(`Delete “${deck.name}”?`)) return;

  const deckIndex = decks.findIndex((item) => item.id === deckId);
  decks.splice(deckIndex, 1);

  if (activeDeckId === deckId) {
    activeDeckId = decks[0]?.id ?? null;
    cardIndex = 0;
  }

  saveState();
  render();
};

const getFocusableElements = (modal) => [...modal.querySelectorAll(
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])' 
)].filter((element) => !element.hidden);

const setPageInert = (isInert) => {
  [...document.body.children].forEach((element) => {
    if (!element.classList.contains('modal')) {
      element.toggleAttribute('inert', isInert);
    }
  });
};

const openModal = (modal, openerButton, deckId = null) => {
  modalOpener = openerButton;
  modal.hidden = false;
  document.body.classList.add('modal-open');
  setPageInert(true);

  if (modal === deckModal) {
    editingDeckId = deckId;
    const deck = deckId ? decks.find((item) => item.id === deckId) : null;
    document.querySelector('#deck-modal-title').textContent = deck ? 'Rename Deck' : 'Create Deck';
    document.querySelector('#deck-modal-description').textContent = deck
      ? 'Update the name for this deck.'
      : 'Enter a name for your new flashcard deck.';
    document.querySelector('#deck-submit').textContent = deck ? 'Rename' : 'Create';
    document.querySelector('#deck-name').value = deck?.name ?? '';
  }

  if (modal === cardModal) {
    // Card fields are populated by openCardModal or left empty for create mode.
  }

  getFocusableElements(modal)[0]?.focus();
};

const closeModal = (modal) => {
  if (!modal || modal.hidden) return;

  modal.hidden = true;
  document.body.classList.remove('modal-open');
  setPageInert(false);

  if (modalOpener?.isConnected) modalOpener.focus();
  modalOpener = null;
  editingDeckId = null;
  if (modal === cardModal) editingCardIndex = null;
};

[deckModal, cardModal].forEach((modal) => {
  modal.querySelectorAll('[data-modal-close]').forEach((element) => {
    element.addEventListener('click', () => closeModal(modal));
  });

  modal.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal(modal);
      return;
    }

    if (event.key !== 'Tab') return;

    const focusableElements = getFocusableElements(modal);
    if (!focusableElements.length) {
      event.preventDefault();
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
});

document.querySelectorAll('[data-modal-open]').forEach((button) => {
  button.addEventListener('click', () => {
    const modal = document.querySelector(`#${button.dataset.modalOpen}`);
    openModal(modal, button);
  });
});

deckForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = deckForm.elements['deck-name'].value.trim();
  if (!name) return;

  if (editingDeckId) {
    const deck = decks.find((item) => item.id === editingDeckId);
    if (deck) {
      deck.name = name;
    }
  } else {
    const newDeck = {
      id: crypto.randomUUID(),
      name,
      cards: []
    };
    decks.push(newDeck);
    activeDeckId = newDeck.id;
  }

  saveState();
  render();
  closeModal(deckModal);
});

cardForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const front = cardForm.elements.front.value.trim();
  const back = cardForm.elements.back.value.trim();
  if (!front || !back) return;

  const deck = getActiveDeck();
  if (!deck) return;

  if (editingCardIndex === null) {
    deck.cards.push({ front, back });
    cardIndex = deck.cards.length - 1;
  } else {
    deck.cards[editingCardIndex] = { front, back };
    cardIndex = editingCardIndex;
  }

  editingCardIndex = null;
  resetCardFlip();
  saveState();
  closeModal(cardModal);
  render();
});

cardActions.addEventListener('click', (event) => {
  const button = event.target.closest('[data-card-action]');
  if (!button) return;

  if (button.dataset.cardAction === 'edit') {
    openCardModal(button, cardIndex);
  }

  if (button.dataset.cardAction === 'delete') {
    const deck = getActiveDeck();
    const card = deck?.cards[cardIndex];
    if (!deck || !card || !window.confirm(`Delete “${card.front}” card?`)) return;

    deck.cards.splice(cardIndex, 1);
    cardIndex = 0;
    resetCardFlip();
    saveState();
    renderCards();
  }
});

document.querySelector('#previous-card').addEventListener('click', () => navigateCards(-1));
document.querySelector('#next-card').addEventListener('click', () => navigateCards(1));
document.querySelector('#flip-card').addEventListener('click', flipCard);
cardElement.addEventListener('click', flipCard);

searchInput.addEventListener('input', () => {
  cardIndex = getFilteredCardIndexes()[0] ?? 0;
  resetCardFlip();
  renderCards();
});

document.addEventListener('keydown', (event) => {
  const target = event.target;
  const isTyping = target instanceof Element
    && target.matches('input, textarea, select, [contenteditable="true"]');
  const isModalOpen = [...document.querySelectorAll('.modal')]
    .some((modal) => !modal.hidden);

  if (isTyping || isModalOpen) return;

  if (event.code === 'Space') {
    event.preventDefault();
    flipCard();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    navigateCards(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    navigateCards(1);
  }
});

document.querySelector('#new-card-button').addEventListener('click', (event) => {
  openCardModal(event.currentTarget);
});

const openCardModal = (openerButton, cardIndexToEdit = null) => {
  editingCardIndex = cardIndexToEdit;
  const deck = getActiveDeck();
  const card = cardIndexToEdit === null ? null : deck?.cards[cardIndexToEdit];

  document.querySelector('#card-modal-title').textContent = card ? 'Edit Flashcard' : 'Create Flashcard';
  document.querySelector('#card-modal-description').textContent = card
    ? 'Update the front and back of your flashcard.'
    : 'Add the front and back of your flashcard.';
  document.querySelector('#card-modal-submit').textContent = card ? 'Save Changes' : 'Create Card';
  document.querySelector('#card-front-input').value = card?.front ?? '';
  document.querySelector('#card-back-input').value = card?.back ?? '';

  openModal(cardModal, openerButton);
};

document.querySelector('#shuffle-button').addEventListener('click', () => {
  const deck = getActiveDeck();
  if (!deck || deck.cards.length < 2) return;

  for (let index = deck.cards.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [deck.cards[index], deck.cards[randomIndex]] = [deck.cards[randomIndex], deck.cards[index]];
  }

  cardIndex = getFilteredCardIndexes()[0] ?? 0;
  resetCardFlip();
  saveState();
  renderCards();
});

render();
