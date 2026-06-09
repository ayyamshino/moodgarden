/**
 * habits.js — logique pure, sans dépendance externe ni accès au DOM.
 *
 * Structure d'une habitude :
 *   { id: string, name: string, done: boolean, createdAt: number }
 */

/**
 * Crée une nouvelle habitude.
 * @param {string} name
 * @returns {{ id: string, name: string, done: boolean, createdAt: number }}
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
  };
}

/**
 * Bascule l'état done/non-done d'une habitude.
 * @param {{ id: string, name: string, done: boolean, createdAt: number }[]} habits
 * @param {string} id
 * @returns {typeof habits}  nouveau tableau (immutable)
 */
export function toggleHabit(habits, id) {
  return habits.map((h) => (h.id === id ? { ...h, done: !h.done } : h));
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
