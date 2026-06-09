/**
 * habits.js — logique pure, sans dépendance externe ni accès au DOM.
 *
 * Structure d'une habitude :
 *   {
 *     id: string,
 *     name: string,
 *     done: boolean,              // fait pour la journée courante
 *     createdAt: number,
 *     streak: number,             // nombre de jours consécutifs complétés
 *     lastCompletedDate: string|null  // 'YYYY-MM-DD' de la dernière complétion
 *   }
 */

/**
 * Crée une nouvelle habitude.
 * @param {string} name
 * @returns {{ id: string, name: string, done: boolean, createdAt: number, streak: number, lastCompletedDate: string|null }}
 * @throws {Error} si le nom est vide ou uniquement composé d'espaces
 */
export function addHabit(name) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) {
    throw new Error('Le nom de l\'habitude ne peut pas être vide.');
  }
  return {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
    name: trimmed,
    done: false,
    createdAt: Date.now(),
    streak: 0,
    lastCompletedDate: null,
  };
}

/**
 * Bascule l'état done/non-done d'une habitude pour une journée donnée.
 *
 * Cocher (non-fait → fait) enregistre une complétion et met à jour la série.
 * Décocher (fait → non-fait) annule la complétion du jour.
 *
 * @param {object[]} habits
 * @param {string} id
 * @param {string} [today] date du jour au format 'YYYY-MM-DD' (défaut : aujourd'hui)
 * @returns {typeof habits}  nouveau tableau (immutable)
 */
export function toggleHabit(habits, id, today = toISODate()) {
  return habits.map((h) => {
    if (h.id !== id) return h;
    return h.done ? undoCompletion(h, today) : recordCompletion(h, today);
  });
}

/**
 * Filtre la liste d'habitudes.
 * @param {{ id: string, name: string, done: boolean, createdAt: number }[]} habits
 * @param {'all'|'active'|'done'} filter
 * @returns {typeof habits}
 */
export function filterHabits(habits, filter) {
  switch (filter) {
    case 'active': return habits.filter((h) => !h.done);
    case 'done':   return habits.filter((h) => h.done);
    default:       return habits; // 'all' ou valeur inconnue → tout retourner
  }
}

/**
 * Calcule un résumé de la liste.
 * @param {{ id: string, name: string, done: boolean, createdAt: number }[]} habits
 * @returns {{ total: number, done: number, active: number }}
 */
export function getSummary(habits) {
  const done   = habits.filter((h) => h.done).length;
  const total  = habits.length;
  return { total, done, active: total - done };
}

// ─── Streak (séries de jours consécutifs) ─────────────────────────────────────

const MS_PER_DAY = 86_400_000;

/**
 * Convertit une date en chaîne calendaire locale 'YYYY-MM-DD'.
 * @param {Date|string|number} [date]
 * @returns {string}
 */
export function toISODate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function isoFromUTC(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Nombre de jours entiers entre deux dates 'YYYY-MM-DD' (toISO - fromISO).
 * @param {string} fromISO
 * @param {string} toISO
 * @returns {number}
 */
export function daysBetween(fromISO, toISO) {
  return Math.round((parseISO(toISO) - parseISO(fromISO)) / MS_PER_DAY);
}

/**
 * Enregistre une complétion pour `today` et met à jour la série.
 * - dernière complétion = hier      → série +1
 * - dernière complétion = aujourd'hui → série inchangée (idempotent)
 * - sinon (première fois ou trou)   → série remise à 1
 *
 * @param {object} habit
 * @param {string} [today] 'YYYY-MM-DD'
 * @returns {object} nouvelle habitude (immutable)
 */
export function recordCompletion(habit, today = toISODate()) {
  const last = habit.lastCompletedDate ?? null;
  const current = habit.streak ?? 0;
  let streak;
  if (last === today) {
    streak = current; // déjà comptée aujourd'hui
  } else if (last !== null && daysBetween(last, today) === 1) {
    streak = current + 1; // jour consécutif
  } else {
    streak = 1; // première complétion ou série rompue
  }
  return { ...habit, done: true, streak, lastCompletedDate: today };
}

/**
 * Annule la complétion de `today` (décoche). Si la dernière complétion n'est pas
 * celle du jour, seul `done` est remis à false.
 *
 * @param {object} habit
 * @param {string} [today] 'YYYY-MM-DD'
 * @returns {object} nouvelle habitude (immutable)
 */
export function undoCompletion(habit, today = toISODate()) {
  if ((habit.lastCompletedDate ?? null) !== today) {
    return { ...habit, done: false };
  }
  const newStreak = Math.max(0, (habit.streak ?? 0) - 1);
  return {
    ...habit,
    done: false,
    streak: newStreak,
    lastCompletedDate: newStreak > 0 ? isoFromUTC(parseISO(today) - MS_PER_DAY) : null,
  };
}

/**
 * Série *effective* à afficher : la série stockée n'est vivante que si la
 * dernière complétion date d'aujourd'hui ou d'hier. Sinon elle est rompue (0).
 *
 * @param {object} habit
 * @param {string} [today] 'YYYY-MM-DD'
 * @returns {number}
 */
export function getStreak(habit, today = toISODate()) {
  const last = habit.lastCompletedDate ?? null;
  const streak = habit.streak ?? 0;
  if (last === null || streak === 0) return 0;
  const diff = daysBetween(last, today);
  return diff === 0 || diff === 1 ? streak : 0;
}

/**
 * Remet `done` à false pour toute habitude complétée un jour antérieur à `today`
 * (nouveau jour). La série est conservée — seul l'état "fait aujourd'hui" change.
 *
 * @param {object[]} habits
 * @param {string} [today] 'YYYY-MM-DD'
 * @returns {typeof habits} nouveau tableau (immutable)
 */
export function applyDailyReset(habits, today = toISODate()) {
  return habits.map((h) =>
    h.done && (h.lastCompletedDate ?? null) !== today ? { ...h, done: false } : h,
  );
}
