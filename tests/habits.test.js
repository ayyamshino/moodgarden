/**
 * tests/habits.test.js
 * Tests unitaires pour src/habits.js — runner natif Node.js (node --test).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  addHabit,
  toggleHabit,
  filterHabits,
  getSummary,
  recordCompletion,
  undoCompletion,
  getStreak,
  applyDailyReset,
  daysBetween,
  toISODate,
} from '../src/habits.js';

// ─── addHabit ────────────────────────────────────────────────────────────────
describe('addHabit', () => {
  it('crée une habitude avec le nom fourni', () => {
    const h = addHabit('Méditer');
    assert.equal(h.name, 'Méditer');
    assert.equal(h.done, false);
    assert.ok(typeof h.id === 'string' && h.id.length > 0);
    assert.ok(typeof h.createdAt === 'number');
  });

  it('supprime les espaces superflus autour du nom', () => {
    const h = addHabit('  Courir  ');
    assert.equal(h.name, 'Courir');
  });

  it('lève une erreur pour un nom vide', () => {
    assert.throws(() => addHabit(''), /vide/i);
  });

  it('lève une erreur pour un nom composé uniquement d\'espaces', () => {
    assert.throws(() => addHabit('   '), /vide/i);
  });

  it('lève une erreur pour une valeur non-string (null)', () => {
    assert.throws(() => addHabit(null), /vide/i);
  });

  it('génère des identifiants uniques pour deux habitudes', () => {
    const h1 = addHabit('Lire');
    const h2 = addHabit('Lire');
    assert.notEqual(h1.id, h2.id);
  });

  it('initialise la série à 0 sans date de complétion', () => {
    const h = addHabit('Boire de l\'eau');
    assert.equal(h.streak, 0);
    assert.equal(h.lastCompletedDate, null);
  });
});

// ─── toggleHabit ─────────────────────────────────────────────────────────────
describe('toggleHabit', () => {
  it('passe done de false à true', () => {
    const h       = addHabit('Yoga');
    const updated = toggleHabit([h], h.id);
    assert.equal(updated[0].done, true);
  });

  it('passe done de true à false', () => {
    const h       = { ...addHabit('Yoga'), done: true };
    const updated = toggleHabit([h], h.id);
    assert.equal(updated[0].done, false);
  });

  it('ne modifie pas les autres habitudes', () => {
    const h1 = addHabit('Lire');
    const h2 = addHabit('Courir');
    const updated = toggleHabit([h1, h2], h1.id);
    assert.equal(updated[1].done, false);
  });

  it('ne mute pas le tableau original', () => {
    const h      = addHabit('Marcher');
    const before = [h];
    const after  = toggleHabit(before, h.id);
    assert.equal(before[0].done, false, 'le tableau original ne doit pas être muté');
    assert.equal(after[0].done, true);
  });

  it('retourne le tableau inchangé si l\'id est inconnu', () => {
    const h      = addHabit('Nager');
    const result = toggleHabit([h], 'inexistant');
    assert.equal(result[0].done, false);
  });
});

// ─── filterHabits ────────────────────────────────────────────────────────────
describe('filterHabits', () => {
  const h1 = { ...addHabit('A'), done: false };
  const h2 = { ...addHabit('B'), done: true  };
  const h3 = { ...addHabit('C'), done: false };
  const all = [h1, h2, h3];

  it('filtre "all" retourne toutes les habitudes', () => {
    assert.equal(filterHabits(all, 'all').length, 3);
  });

  it('filtre "active" retourne uniquement les non-faites', () => {
    const result = filterHabits(all, 'active');
    assert.equal(result.length, 2);
    assert.ok(result.every((h) => !h.done));
  });

  it('filtre "done" retourne uniquement les faites', () => {
    const result = filterHabits(all, 'done');
    assert.equal(result.length, 1);
    assert.ok(result.every((h) => h.done));
  });

  it('filtre inconnu retourne toutes les habitudes', () => {
    assert.equal(filterHabits(all, 'unknown').length, 3);
  });

  it('filtre sur une liste vide retourne une liste vide', () => {
    assert.deepEqual(filterHabits([], 'done'), []);
  });
});

// ─── getSummary ───────────────────────────────────────────────────────────────
describe('getSummary', () => {
  it('retourne total=0, done=0, active=0 pour une liste vide', () => {
    assert.deepEqual(getSummary([]), { total: 0, done: 0, active: 0 });
  });

  it('calcule correctement total, done et active', () => {
    const h1 = { ...addHabit('A'), done: true  };
    const h2 = { ...addHabit('B'), done: true  };
    const h3 = { ...addHabit('C'), done: false };
    const s  = getSummary([h1, h2, h3]);
    assert.deepEqual(s, { total: 3, done: 2, active: 1 });
  });

  it('total = done + active', () => {
    const h1 = { ...addHabit('X'), done: false };
    const h2 = { ...addHabit('Y'), done: true  };
    const { total, done, active } = getSummary([h1, h2]);
    assert.equal(total, done + active);
  });
});

// ─── Helpers de date ─────────────────────────────────────────────────────────
describe('daysBetween', () => {
  it('retourne 0 pour la même date', () => {
    assert.equal(daysBetween('2026-06-09', '2026-06-09'), 0);
  });

  it('retourne 1 pour deux jours consécutifs', () => {
    assert.equal(daysBetween('2026-06-08', '2026-06-09'), 1);
  });

  it('gère le passage de mois', () => {
    assert.equal(daysBetween('2026-05-31', '2026-06-01'), 1);
  });

  it('gère le passage d\'année', () => {
    assert.equal(daysBetween('2025-12-31', '2026-01-01'), 1);
  });

  it('retourne une valeur négative si toISO précède fromISO', () => {
    assert.equal(daysBetween('2026-06-09', '2026-06-07'), -2);
  });
});

describe('toISODate', () => {
  it('formate une Date au format YYYY-MM-DD', () => {
    assert.equal(toISODate(new Date(2026, 5, 9)), '2026-06-09');
  });

  it('ajoute les zéros de tête (mois/jour < 10)', () => {
    assert.equal(toISODate(new Date(2026, 0, 3)), '2026-01-03');
  });
});

// ─── recordCompletion ────────────────────────────────────────────────────────
describe('recordCompletion', () => {
  it('démarre une série à 1 lors de la première complétion', () => {
    const h = addHabit('Méditer');
    const r = recordCompletion(h, '2026-06-09');
    assert.equal(r.done, true);
    assert.equal(r.streak, 1);
    assert.equal(r.lastCompletedDate, '2026-06-09');
  });

  it('incrémente la série pour un jour consécutif', () => {
    const h = { ...addHabit('Méditer'), streak: 3, lastCompletedDate: '2026-06-08', done: false };
    const r = recordCompletion(h, '2026-06-09');
    assert.equal(r.streak, 4);
    assert.equal(r.lastCompletedDate, '2026-06-09');
  });

  it('est idempotent si déjà complétée le même jour', () => {
    const h = { ...addHabit('Méditer'), streak: 4, lastCompletedDate: '2026-06-09', done: true };
    const r = recordCompletion(h, '2026-06-09');
    assert.equal(r.streak, 4);
    assert.equal(r.lastCompletedDate, '2026-06-09');
  });

  it('remet la série à 1 après un jour manqué (trou)', () => {
    const h = { ...addHabit('Méditer'), streak: 5, lastCompletedDate: '2026-06-06', done: false };
    const r = recordCompletion(h, '2026-06-09');
    assert.equal(r.streak, 1);
    assert.equal(r.lastCompletedDate, '2026-06-09');
  });

  it('ne mute pas l\'habitude d\'origine', () => {
    const h = addHabit('Méditer');
    recordCompletion(h, '2026-06-09');
    assert.equal(h.streak, 0);
    assert.equal(h.lastCompletedDate, null);
    assert.equal(h.done, false);
  });
});

// ─── undoCompletion ──────────────────────────────────────────────────────────
describe('undoCompletion', () => {
  it('décrémente la série en annulant la complétion du jour', () => {
    const h = { ...addHabit('Courir'), streak: 4, lastCompletedDate: '2026-06-09', done: true };
    const r = undoCompletion(h, '2026-06-09');
    assert.equal(r.done, false);
    assert.equal(r.streak, 3);
    assert.equal(r.lastCompletedDate, '2026-06-08');
  });

  it('repasse la série à 0 et la date à null si série = 1', () => {
    const h = { ...addHabit('Courir'), streak: 1, lastCompletedDate: '2026-06-09', done: true };
    const r = undoCompletion(h, '2026-06-09');
    assert.equal(r.streak, 0);
    assert.equal(r.lastCompletedDate, null);
  });

  it('ne touche pas la série si la dernière complétion n\'est pas aujourd\'hui', () => {
    const h = { ...addHabit('Courir'), streak: 3, lastCompletedDate: '2026-06-07', done: true };
    const r = undoCompletion(h, '2026-06-09');
    assert.equal(r.done, false);
    assert.equal(r.streak, 3);
    assert.equal(r.lastCompletedDate, '2026-06-07');
  });

  it('record puis undo le même jour revient à l\'état initial', () => {
    const base = { ...addHabit('Lire'), streak: 2, lastCompletedDate: '2026-06-08', done: false };
    const done = recordCompletion(base, '2026-06-09'); // streak 3
    const back = undoCompletion(done, '2026-06-09');
    assert.equal(back.streak, base.streak);
    assert.equal(back.lastCompletedDate, base.lastCompletedDate);
    assert.equal(back.done, false);
  });
});

// ─── getStreak ───────────────────────────────────────────────────────────────
describe('getStreak', () => {
  it('retourne 0 pour une habitude jamais complétée', () => {
    assert.equal(getStreak(addHabit('Yoga'), '2026-06-09'), 0);
  });

  it('retourne la série si complétée aujourd\'hui', () => {
    const h = { ...addHabit('Yoga'), streak: 5, lastCompletedDate: '2026-06-09' };
    assert.equal(getStreak(h, '2026-06-09'), 5);
  });

  it('retourne la série si complétée hier (encore vivante)', () => {
    const h = { ...addHabit('Yoga'), streak: 5, lastCompletedDate: '2026-06-08' };
    assert.equal(getStreak(h, '2026-06-09'), 5);
  });

  it('retourne 0 si la série est rompue (plus d\'un jour d\'écart)', () => {
    const h = { ...addHabit('Yoga'), streak: 5, lastCompletedDate: '2026-06-06' };
    assert.equal(getStreak(h, '2026-06-09'), 0);
  });
});

// ─── toggleHabit (série jour-consciente) ─────────────────────────────────────
describe('toggleHabit + série', () => {
  it('cocher démarre/continue la série', () => {
    const h = { ...addHabit('Eau'), streak: 1, lastCompletedDate: '2026-06-08', done: false };
    const [r] = toggleHabit([h], h.id, '2026-06-09');
    assert.equal(r.done, true);
    assert.equal(r.streak, 2);
    assert.equal(r.lastCompletedDate, '2026-06-09');
  });

  it('décocher annule la complétion du jour', () => {
    const h = { ...addHabit('Eau'), streak: 2, lastCompletedDate: '2026-06-09', done: true };
    const [r] = toggleHabit([h], h.id, '2026-06-09');
    assert.equal(r.done, false);
    assert.equal(r.streak, 1);
  });
});

// ─── applyDailyReset ─────────────────────────────────────────────────────────
describe('applyDailyReset', () => {
  it('remet done à false pour une complétion d\'un jour antérieur', () => {
    const h = { ...addHabit('Eau'), streak: 3, lastCompletedDate: '2026-06-08', done: true };
    const [r] = applyDailyReset([h], '2026-06-09');
    assert.equal(r.done, false);
    assert.equal(r.streak, 3, 'la série est conservée');
    assert.equal(r.lastCompletedDate, '2026-06-08');
  });

  it('conserve done=true si complétée aujourd\'hui', () => {
    const h = { ...addHabit('Eau'), streak: 3, lastCompletedDate: '2026-06-09', done: true };
    const [r] = applyDailyReset([h], '2026-06-09');
    assert.equal(r.done, true);
  });

  it('ne mute pas le tableau original', () => {
    const h = { ...addHabit('Eau'), streak: 1, lastCompletedDate: '2026-06-08', done: true };
    const before = [h];
    applyDailyReset(before, '2026-06-09');
    assert.equal(before[0].done, true);
  });
});
