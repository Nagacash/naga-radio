import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesSearch } from './search';

const mix = 'NR-089 Brazil Meets Cuba in Sea Lounge Melohman AMBIENT / DUB Zouk Conexão Rap Français';

test('search forgives spelling variants, accents, case and word order', () => {
  for (const query of ['brasil', 'BRASIL', 'brazil', 'cuba brasil', 'conexao', 'francais', 'dub', '  ']) {
    assert.ok(matchesSearch(mix, query), query);
  }
});

test('search still excludes mixes missing any word', () => {
  assert.ok(!matchesSearch(mix, 'amapiano'));
  assert.ok(!matchesSearch(mix, 'brasil amapiano'));
});
