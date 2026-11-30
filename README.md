# Flashcards Study App

A responsive, accessible, zero-build single-page Flashcards Study App built with vanilla HTML, CSS, and JavaScript using `localStorage` persistence.

## Features
- Create, rename, switch, and delete multiple study decks
- Add, edit, and delete flashcards (front/back text) with a 3D CSS flip animation
- Study mode with Previous, Next, Shuffle, `Card X of Y` counter, and keyboard shortcuts (`Space`, `ArrowLeft`, `ArrowRight`, `Escape`)
- Live keyword search within the active deck without mutating stored deck data
- Automatic `localStorage` persistence and dark mode (`prefers-color-scheme`) support

## AI Development Reflection
- What AI produced quickly: GitHub Copilot scaffolded the semantic HTML shell, responsive CSS grid layout with dark-mode variables, 3D `rotateY` card flip transitions, and `localStorage` serialization rapidly so I could focus on reviewing edge cases.
- Duplicate HTML tags caught and cleaned: During initial layout updates, Copilot left stray unstyled `<header>`, `<aside>`, and `<main>` wrapper tags in `index.html` and initially claimed the file was already clean; I reviewed the diff side-by-side and cleaned up the duplicate markup.
-Shared modal trigger bug fixed: Copilot initially wired both `+ New Deck` and `+ New Card` to the same `"Create New Deck"` modal (`data-modal-open="create-modal"`); I prompted it to separate Deck and Card forms with distinct modal IDs.
- Selector mismatches & UX visibility fixed: When implementing Card CRUD and study navigation, mismatched modal submit IDs (`#card-modal-submit`) broke card actions until audited; adding a `Card X of Y` counter also made single-card wrapping, shuffling, and live search filtering immediately clear to users.
- Key insight on AI-assisted coding: AI accelerates boilerplate and UI scaffolding, but every generated feature requires hands-on browser testing, DOM selector verification, and accessibility checks (such as modal focus trapping and `Escape` handling) to ensure reliable behavior.
