/**
 * app.js — contrôleur UI + persistance localStorage.
 * Dépend uniquement de src/habits.js (logique pure).
 */

import { addHabit, toggleHabit, filterHabits, getSummary } from './habits.js';

// ─── Constantes ──────────────────────────────────────────────────────────────
const STORAGE_KEY = 'moodgarden_habits';

// ─── État en mémoire ─────────────────────────────────────────────────────────
let habits      = load();
let activeFilter = 'all';

// ─── Sélecteurs DOM ──────────────────────────────────────────────────────────
const form       = document.getElementById('add-form');
const input      = document.getElementById('habit-input');
const errorMsg   = document.getElementById('error-msg');
const habitList  = document.getElementById('habit-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const sumTotal   = document.getElementById('sum-total');
const sumDone    = document.getElementById('sum-done');
const sumActive  = document.getElementById('sum-active');

// ─── Persistance ─────────────────────────────────────────────────────────────
function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (h) =>
        h !== null &&
        typeof h === 'object' &&
        typeof h.id === 'string' &&
        typeof h.name === 'string' &&
        typeof h.done === 'boolean' &&
        typeof h.createdAt === 'number',
    );
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch (err) {
    console.warn('[MoodGarden] Impossible de sauvegarder dans localStorage :', err);
  }
}

// ─── Rendu ────────────────────────────────────────────────────────────────────
function render() {
  // Résumé (toujours sur la liste complète)
  const { total, done, active } = getSummary(habits);
  sumTotal.textContent  = total;
  sumDone.textContent   = done;
  sumActive.textContent = active;

  // Liste filtrée
  const visible = filterHabits(habits, activeFilter);

  habitList.innerHTML = '';

  if (visible.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Aucune habitude ici. 🌿';
    habitList.appendChild(empty);
    return;
  }

  visible.forEach((habit) => {
    const li       = document.createElement('li');
    li.className   = `habit-item${habit.done ? ' done' : ''}`;
    li.dataset.id  = habit.id;

    const checkbox        = document.createElement('input');
    checkbox.type         = 'checkbox';
    checkbox.checked      = habit.done;
    checkbox.setAttribute('aria-label', `Marquer "${habit.name}" comme ${habit.done ? 'non faite' : 'faite'}`);

    checkbox.addEventListener('change', () => {
      habits = toggleHabit(habits, habit.id);
      save();
      render();
    });

    const span       = document.createElement('span');
    span.className   = 'habit-name';
    span.textContent = habit.name;

    li.appendChild(checkbox);
    li.appendChild(span);
    habitList.appendChild(li);
  });
}

// ─── Événements ──────────────────────────────────────────────────────────────
form.addEventListener('submit', (e) => {
  e.preventDefault();
  errorMsg.textContent = '';
  try {
    const habit = addHabit(input.value);
    habits = [...habits, habit];
    save();
    render();
    input.value = '';
    input.focus();
  } catch (err) {
    errorMsg.textContent = err.message;
  }
});

filterBtns.forEach((btn) => {
  const applyFilter = () => {
    activeFilter = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
    render();
  };

  btn.addEventListener('click', applyFilter);
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      applyFilter();
    }
  });
});

// ─── Init ─────────────────────────────────────────────────────────────────────
render();
