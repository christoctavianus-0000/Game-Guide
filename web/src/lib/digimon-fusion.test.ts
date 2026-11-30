import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
  findCombinations,
  getAllSpecialFusions,
  normalizeDigimonCard,
  resolveCardByName,
  resolveForwardFusion,
  resolveStandardFusion,
  type DigimonFusionData,
} from './digimon-fusion';

const DIGIMON_DIR = path.resolve(process.cwd(), '..', 'Digimon Card Battle');
const rawCards = JSON.parse(fs.readFileSync(path.join(DIGIMON_DIR, 'allCards.json'), 'utf8')) as Record<
  string,
  unknown
>[];
const cards = rawCards.map(normalizeDigimonCard);
const fusionData = JSON.parse(
  fs.readFileSync(path.join(DIGIMON_DIR, 'fusion_data.json'), 'utf8')
) as DigimonFusionData;

describe('Digimon TS Fusion Engine (PS1 Rules Parity)', () => {
  test('Loads all 301 cards and resolves all 19 special fusions in both orders', () => {
    assert.equal(cards.length, 301);
    const specials = getAllSpecialFusions(cards, fusionData);
    assert.equal(specials.length, 19);

    for (const sf of specials) {
      const fwd1 = resolveForwardFusion(sf.card1, sf.card2, cards, fusionData);
      const fwd2 = resolveForwardFusion(sf.card2, sf.card1, cards, fusionData);
      assert.equal(fwd1.type, 'special');
      assert.equal(fwd2.type, 'special');
      assert.equal(fwd1.results[0]?.name, sf.result.name);
      assert.equal(fwd2.results[0]?.name, sf.result.name);
    }
  });

  test('Never a Material rule: Leomon + Mutant Digivolve produces Togemon', () => {
    const leomon = resolveCardByName(cards, 'Leomon');
    const mutant = resolveCardByName(cards, 'Mutant Digivolve');
    assert.ok(leomon && mutant);
    const results = resolveStandardFusion(leomon, mutant, cards, fusionData);
    assert.ok(results.some((r) => r.name === 'Togemon'));
    assert.ok(!results.some((r) => r.name === 'Leomon' || r.name === 'Mutant Digivolve'));
  });

  test('Missing result value fallback: Andromon + Andromon (sum 26) -> Net Worm (25)', () => {
    const andromon = resolveCardByName(cards, 'Andromon');
    assert.ok(andromon);
    const fwd = resolveForwardFusion(andromon, andromon, cards, fusionData);
    assert.equal(fwd.type, 'standard');
    assert.ok(fwd.results.some((r) => r.name === 'Net Worm'));
  });

  test('Missing result value fallback above max: 2x WaruMonzaemon (sum 38) -> Golden Banana (35)', () => {
    const waru = resolveCardByName(cards, 'WaruMonzaemon');
    assert.ok(waru);
    const fwd = resolveForwardFusion(waru, waru, cards, fusionData);
    assert.equal(fwd.type, 'standard');
    assert.ok(fwd.results.some((r) => r.name === 'Golden Banana'));
  });

  test('Reverse lookup: Phoenixmon yields valid Red combinations (34 or bumped from 33)', () => {
    const phoenix = resolveCardByName(cards, 'Phoenixmon');
    assert.ok(phoenix);
    const combos = findCombinations(phoenix, cards, fusionData);
    assert.ok(combos.length > 0);
    assert.ok(combos.some((c) => c.type === 'standard' && c.sum === 34));
    assert.ok(combos.every((c) => c.type === 'standard' && (c.sum ?? 0) >= 30 && (c.sum ?? 0) <= 34));
  });

  test('Search aliases resolve common spelling variants cleanly', () => {
    assert.equal(resolveCardByName(cards, 'omnimon 1')?.name, 'Omnimon I');
    assert.equal(resolveCardByName(cards, 'net scape')?.name, 'Net Worm');
    assert.equal(resolveCardByName(cards, 'h-kabuterimon')?.name, 'HerculesKabuterimon');
  });

  test('Non-fusable cards with materialValue "?" produce empty standard fusions', () => {
    const imperialdramon = resolveCardByName(cards, 'Imperialdramon');
    const agumon = resolveCardByName(cards, 'Agumon');
    assert.ok(imperialdramon && agumon);
    assert.deepEqual(resolveStandardFusion(imperialdramon, agumon, cards, fusionData), []);
  });
});
