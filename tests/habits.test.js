/**
 * tests/habits.test.js
 * Tests unitaires pour src/habits.js — runner natif Node.js (node --test).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { addHabit, toggleHabit, filterHabits, getSummary } from '../src/habits.js';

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
