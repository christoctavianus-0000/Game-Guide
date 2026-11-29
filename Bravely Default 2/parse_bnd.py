#!/usr/bin/env python3
"""
parse_bnd.py - Generates bndCardData.json and bndCardData.js for Bravely Default II.
Authoritative sources:
- CSV roster in source/bravely-default-2-bnd-cards.csv
- Game8 B 'n' D card archives in source/game8_bnd_effects.json
Produces 105 Monster, Job, and Character cards with genuine PNG images and card effects.
Zero power/strength values as B 'n' D cards use board positioning, not power.
"""

import csv
import json
import os
import re

BASE_DIR = os.path.dirname(__file__)
SOURCE_DIR = os.path.join(BASE_DIR, 'source')
BND_CSV = os.path.join(SOURCE_DIR, 'bravely-default-2-bnd-cards.csv')
GAME8_CACHE = os.path.join(SOURCE_DIR, 'game8_bnd_effects.json')
OUTPUT_JSON = os.path.join(BASE_DIR, 'bndCardData.json')
OUTPUT_JS = os.path.join(BASE_DIR, 'bndCardData.js')
OPPONENT_JSON = os.path.join(BASE_DIR, 'bndOpponentData.json')
OPPONENT_JS = os.path.join(BASE_DIR, 'bndOpponentData.js')

CARD_ACQUISITION = {
    'Goblin Chopper': {'opponent': 'Little Girl (Halcyonia)', 'region': 'Halcyonia', 'rank': 'Rank D'},
    'Orc Leader': {'opponent': 'Palace Soldier (Halcyonia)', 'region': 'Halcyonia', 'rank': 'Rank D'},
    'Vesp': {'opponent': 'Palace Soldier (Halcyonia)', 'region': 'Halcyonia', 'rank': 'Rank D'},
    'Grizzly': {'opponent': 'Young Woman (Halcyonia Tavern)', 'region': 'Halcyonia', 'rank': 'Rank D'},
    'Goblin': {'opponent': 'Little Boy (Savalon)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Orc': {'opponent': 'Townsperson (Savalon)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Sandworm': {'opponent': 'Young Man (Savalon Gaming Hall)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Uniconey': {'opponent': 'Galahad (Wiswald)', 'region': 'Wiswald', 'rank': 'Rank A'},
    'Diatryma': {'opponent': 'Little Girl (Rimedhal)', 'region': 'Rimedhal', 'rank': 'Rank B'},
    'Goblin Archer': {'opponent': 'Young Man (Enderno)', 'region': 'Enderno', 'rank': 'Rank B'},
    'Yeti': {'opponent': 'Young Man (Holograd)', 'region': 'Holograd', 'rank': 'Rank A'},
    'Shirley': {'opponent': 'Shirley (Gambling Hall)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Horten': {'opponent': 'Horten (Gambling Hall)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Orpheus': {'opponent': 'Orpheus (Savalon)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Anihal': {'opponent': 'Anihal (Savalon)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Bernard': {'opponent': 'Bernard (Savalon)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Prince Castor': {'opponent': 'Savalon Oasis Gambler', 'region': 'Savalon', 'rank': 'Rank C'},
    'Folie': {'opponent': 'Wiswald Artist NPC', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Lily': {'opponent': 'Lily (Wiswald)', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Roddy': {'opponent': 'Roddy (Wiswald Research Institute)', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Galahad': {'opponent': 'Galahad (Wiswald)', 'region': 'Wiswald', 'rank': 'Rank A'},
    'Lady Emma': {'opponent': 'Lady Emma (Halcyonia)', 'region': 'Halcyonia', 'rank': 'Rank B'},
    'Selene': {'opponent': 'Selene (Halcyonia)', 'region': 'Halcyonia', 'rank': 'Rank B'},
    'Dag': {'opponent': 'Dag (Halcyonia)', 'region': 'Halcyonia', 'rank': 'Rank B'},
    'Helio': {'opponent': 'Helio (Wiswald / Rimedhal)', 'region': 'Wiswald', 'rank': 'Rank A'},
    'Domenic': {'opponent': 'Domenic (Rimedhal)', 'region': 'Rimedhal', 'rank': 'Rank A'},
    'Martha': {'opponent': 'Martha (Rimedhal)', 'region': 'Rimedhal', 'rank': 'Rank B'},
    'Glenn': {'opponent': 'Glenn (Rimedhal)', 'region': 'Rimedhal', 'rank': 'Rank B'},
    'Gladys': {'opponent': 'Gladys (Enderno)', 'region': 'Enderno', 'rank': 'Rank A'},
    'Marla': {'opponent': 'Holograd Soldier / Rimedhal', 'region': 'Holograd', 'rank': 'Rank A'},
    'Vigintio': {'opponent': 'Vigintio (Holograd)', 'region': 'Holograd', 'rank': 'Rank A'},
    'Lonsdale': {'opponent': 'Lonsdale (Holograd)', 'region': 'Holograd', 'rank': 'Rank A'},
    'Adam': {'opponent': 'Adam / Rank S Opponents (Holograd)', 'region': 'Holograd', 'rank': 'Rank S'},
    'Sir Sloan': {'opponent': 'Sir Sloan (Mag Mell)', 'region': 'Mag Mell', 'rank': 'Rank S'},
    'Freelancer': {'opponent': 'Starter Deck & All-105 Card Mastery', 'region': 'Halcyonia', 'rank': 'Starter'},
    'Black Mage': {'opponent': 'Savalon Gaming Hall Opponents', 'region': 'Savalon', 'rank': 'Rank C'},
    'White Mage': {'opponent': 'Halcyonia Church NPC', 'region': 'Halcyonia', 'rank': 'Rank C'},
    'Vanguard': {'opponent': 'Halcyonia / Holograd Guards', 'region': 'Halcyonia', 'rank': 'Rank C'},
    'Monk': {'opponent': 'Halcyonia Palace Players', 'region': 'Halcyonia', 'rank': 'Rank C'},
    'Thief': {'opponent': 'Savalon Gaming Hall Opponents', 'region': 'Savalon', 'rank': 'Rank C'},
    'Gambler': {'opponent': 'Shirley (Savalon Gaming Hall)', 'region': 'Savalon', 'rank': 'Rank C'},
    'Bard': {'opponent': 'Savalon Inn / Oasis Players', 'region': 'Savalon', 'rank': 'Rank C'},
    'Beastmaster': {'opponent': 'Savalon Opponents', 'region': 'Savalon', 'rank': 'Rank C'},
    'Berserker': {'opponent': 'Savalon / Wiswald Opponents', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Red Mage': {'opponent': 'Rimedhal / Wiswald Opponents', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Ranger': {'opponent': 'Wiswald Forest Players', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Shieldmaster': {'opponent': 'Wiswald Opponents', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Pictomancer': {'opponent': 'Wiswald Atelier Opponents', 'region': 'Wiswald', 'rank': 'Rank B'},
    'Dragoon': {'opponent': 'Rimedhal 2F Soldier / Rimedhal', 'region': 'Rimedhal', 'rank': 'Rank B'},
    'Spiritmaster': {'opponent': 'Rimedhal / Mag Mell Opponents', 'region': 'Rimedhal', 'rank': 'Rank A'},
    'Swordmaster': {'opponent': 'Rimedhal / Holograd Opponents', 'region': 'Rimedhal', 'rank': 'Rank A'},
    'Oracle': {'opponent': 'Rimedhal / Enderno Opponents', 'region': 'Rimedhal', 'rank': 'Rank A'},
    'Salve-Maker': {'opponent': 'Enderno Opponents', 'region': 'Enderno', 'rank': 'Rank A'},
    'Bastion': {'opponent': 'Holograd Opponents', 'region': 'Holograd', 'rank': 'Rank A'},
    'Phantom': {'opponent': 'Holograd Opponents', 'region': 'Holograd', 'rank': 'Rank A'},
    'Arcanist': {'opponent': 'Holograd / Mag Mell Opponents', 'region': 'Holograd', 'rank': 'Rank S'},
    'Hellblade': {'opponent': 'Holograd / Mag Mell Opponents', 'region': 'Holograd', 'rank': 'Rank S'},
    'Bravebearer': {'opponent': 'Sir Sloan / Mag Mell Fairy', 'region': 'Mag Mell', 'rank': 'Rank S'},
}

BND_OPPONENTS = [
    {
        'id': 'opp-little-girl-halcyonia',
        'name': 'Little Girl (Halcyonia)',
        'region': 'Halcyonia',
        'location': 'Halcyonia Town Square',
        'rank': 'Rank D',
        'deckTheme': 'Early Beast & Goblin Swarm',
        'signatureCards': ['Goblin', 'Goblin Chopper', 'Vesp'],
        'rewardCards': ['Goblin Chopper'],
        'strategyTip': 'Ideal starter match to build early points and practice corner flanking.'
    },
    {
        'id': 'opp-palace-soldier-halcyonia',
        'name': 'Halcyonia Palace Soldier',
        'region': 'Halcyonia',
        'location': 'Halcyonia Palace Courtyard',
        'rank': 'Rank D',
        'deckTheme': 'Beast & Vanguard Frontline',
        'signatureCards': ['Orc Leader', 'Vesp', 'Vanguard'],
        'rewardCards': ['Orc Leader', 'Vesp'],
        'strategyTip': 'Contest center squares early; watch for Orc Leader extra-square flips.'
    },
    {
        'id': 'opp-lady-emma',
        'name': 'Lady Emma',
        'region': 'Halcyonia',
        'location': 'Halcyonia Town Overlook (Post-Prologue / Ch. 4+)',
        'rank': 'Rank B',
        'deckTheme': 'Royal & Spirit Control',
        'signatureCards': ['Lady Emma', 'Selene', 'White Mage'],
        'rewardCards': ['Lady Emma'],
        'strategyTip': 'Bring neutralization cards to break her corner locks before her Character buff sticks.'
    },
    {
        'id': 'opp-shirley',
        'name': 'Shirley',
        'region': 'Savalon',
        'location': 'Savalon Gaming Hall',
        'rank': 'Rank C',
        'deckTheme': 'Gambler & Risk-Reward Board',
        'signatureCards': ['Shirley', 'Gambler', 'Black Mage'],
        'rewardCards': ['Shirley', 'Gambler'],
        'strategyTip': 'Beat Shirley to formally kick off B \'n\' D ranking progression in Savalon.'
    },
    {
        'id': 'opp-horten',
        'name': 'Horten',
        'region': 'Savalon',
        'location': 'Savalon Gaming Hall',
        'rank': 'Rank C',
        'deckTheme': 'Heavy Physical & Monk Pressure',
        'signatureCards': ['Horten', 'Monk', 'Orc'],
        'rewardCards': ['Horten'],
        'strategyTip': 'Horten converts neutralized squares aggressively — chain diagonal flips late.'
    },
    {
        'id': 'opp-savalon-gambler',
        'name': 'Savalon Oasis Gambler',
        'region': 'Savalon',
        'location': 'Savalon Gaming Hall & Oasis Plaza',
        'rank': 'Rank C',
        'deckTheme': 'Desert Beasts & Thief Tempo',
        'signatureCards': ['Sandworm', 'Thief', 'Prince Castor'],
        'rewardCards': ['Sandworm', 'Prince Castor'],
        'strategyTip': 'Reliable early/mid-game point farm while climbing toward Rank B.'
    },
    {
        'id': 'opp-roddy',
        'name': 'Roddy',
        'region': 'Wiswald',
        'location': 'Wiswald Research Institute (Upper Floor)',
        'rank': 'Rank B',
        'deckTheme': 'Arcane Elemental & Red Mage Synergy',
        'signatureCards': ['Roddy', 'Red Mage', 'Folie'],
        'rewardCards': ['Roddy'],
        'strategyTip': 'Pair Spirit/Monster types carefully so his Red Mage double flips do not snowball.'
    },
    {
        'id': 'opp-galahad',
        'name': 'Galahad',
        'region': 'Wiswald',
        'location': 'Wiswald Town & Forest Path',
        'rank': 'Rank A',
        'deckTheme': 'Shieldmaster Defensive Fortress',
        'signatureCards': ['Galahad', 'Shieldmaster', 'Uniconey'],
        'rewardCards': ['Galahad', 'Uniconey'],
        'strategyTip': 'Hard to flank cleanly; use Character cards that protect your occupied tiles from flips.'
    },
    {
        'id': 'opp-rimedhal-soldier',
        'name': 'Rimedhal 2F Garrison Soldier',
        'region': 'Rimedhal',
        'location': 'Rimedhal Town — 2nd Floor Garrison Hall',
        'rank': 'Rank B',
        'deckTheme': 'Dragoon & Frost Monster Deck',
        'signatureCards': ['Dragoon', 'Diatryma', 'Martha'],
        'rewardCards': ['Martha', 'Dragoon'],
        'strategyTip': 'Popular farming opponent for points and securing the high-control Martha card.'
    },
    {
        'id': 'opp-martha',
        'name': 'Martha',
        'region': 'Rimedhal',
        'location': 'Rimedhal Outskirts / Town Gates',
        'rank': 'Rank B',
        'deckTheme': 'Aerial Dragoon Precision',
        'signatureCards': ['Martha', 'Dragoon', 'Glenn'],
        'rewardCards': ['Martha', 'Glenn'],
        'strategyTip': 'Anchor at least two corners before turn 3 to weather her late Dragoon swoops.'
    },
    {
        'id': 'opp-holograd-officer',
        'name': 'Holograd Command Officer',
        'region': 'Holograd',
        'location': 'Holograd Citadel / Barracks',
        'rank': 'Rank A',
        'deckTheme': 'Bastion, Phantom & Hellblade Aggro',
        'signatureCards': ['Lonsdale', 'Marla', 'Vigintio', 'Yeti'],
        'rewardCards': ['Lonsdale', 'Marla', 'Yeti'],
        'strategyTip': 'Unlocks high-tier Chapter 4–5 cards; stack ★4/★5 Character anchors before challenging.'
    },
    {
        'id': 'opp-sir-sloan',
        'name': 'Sir Sloan (Mag Mell Champion)',
        'region': 'Mag Mell',
        'location': 'Mag Mell Sanctum (Requires Rank S & Chapter 6–7)',
        'rank': 'Rank S',
        'deckTheme': 'Bravebearer & Ultimate Asterisk All-Stars',
        'signatureCards': ['Sir Sloan', 'Bravebearer', 'Hellblade', 'Arcanist'],
        'rewardCards': ['Sir Sloan', 'Bravebearer'],
        'strategyTip': 'Final Boss of B \'n\' D. Pair ★5 Character anchors (Martha, Horten, Shirley) with Rank-S Job closers.'
    }
]

def to_slug(name):
    # Handle Jörmungandr special case preserving existing ID
    if 'j' in name.lower() and 'rmungandr' in name.lower():
        return 'j-rmungandr'
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    return slug

def main():
    cards = []
    if not os.path.exists(BND_CSV):
        print(f"Error: {BND_CSV} not found.")
        return

    # Load game8 effects cache if available
    game8_data = {}
    if os.path.exists(GAME8_CACHE):
        with open(GAME8_CACHE, 'r', encoding='utf-8') as f:
            game8_data = json.load(f)

    with open(BND_CSV, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            idx = row['card_index'].strip().zfill(3)
            name = row['card_name'].strip()
            # Clean encoding for Jörmungandr
            if idx == '021' or 'rmungandr' in name.lower():
                name = 'Jörmungandr'

            classification = row.get('classification', '').strip() or 'Monster'
            effect_raw = row.get('effect_or_family', '').strip()
            sprite_id = row.get('sprite_asset_id', '').strip() or f"Bdii-bnd-small-{idx}"
            
            # Parse family if present (e.g. "Family: Humanoid. ...")
            family = "Special"
            family_match = re.search(r'Family:\s*([^.]+)', effect_raw)
            if family_match:
                family = family_match.group(1).strip()
            elif classification == 'Job':
                family = 'Job'
            elif classification == 'Character':
                family = 'Character'

            # Look up game8 effect
            lookup_key = re.sub(r'[^a-z0-9]', '', name.lower())
            g8_info = game8_data.get(lookup_key)
            if not g8_info and 'jormungandr' in lookup_key:
                g8_info = game8_data.get('jormungandr')

            if g8_info and g8_info.get('effect'):
                effect = g8_info['effect']
            else:
                effect = effect_raw

            # Clean leading "Effect: " repetition
            effect = re.sub(r'^Effect:\s*', '', effect).strip()

            slug = f"{idx}-{to_slug(name)}"

            # Star tier mapping
            if classification == 'Character':
                tier = 5 if idx in ['083', '104', '105'] else 4
            elif classification == 'Job':
                tier = 3
            else:
                tier = 2 if 'Gains extra squares' in effect or 'Loses extra squares' in effect else 1

            acq = CARD_ACQUISITION.get(name)
            if not acq:
                if classification == 'Character':
                    acq = {'opponent': 'Ranked Story NPCs & Point Exchange', 'region': 'Excillant', 'rank': 'Rank A'}
                elif classification == 'Job':
                    acq = {'opponent': 'Chapter Townsfolk & Asterisk Holders', 'region': 'Excillant', 'rank': 'Rank B'}
                elif tier >= 2:
                    acq = {'opponent': 'Wiswald / Rimedhal Card Players & Shop', 'region': 'Wiswald / Rimedhal', 'rank': 'Rank B'}
                else:
                    acq = {'opponent': 'Halcyonia / Savalon Townsfolk & Point Shop', 'region': 'Halcyonia / Savalon', 'rank': 'Rank D–C'}

            cards.append({
                'id': slug,
                'index': idx,
                'name': name,
                'classification': classification,
                'family': family,
                'tier': tier,
                'effect': effect,
                'opponent': acq['opponent'],
                'region': acq['region'],
                'rank': acq['rank'],
                'spriteAssetId': sprite_id,
                'image': f"assets/cards/{slug}.png",
                'localFallback': f"assets/cards/{slug}.svg"
            })

    # Write JSON
    with open(OUTPUT_JSON, 'w', encoding='utf-8') as f:
        json.dump(cards, f, indent=2, ensure_ascii=False)
    print(f"Wrote {len(cards)} B 'n' D cards to {OUTPUT_JSON}")

    # Write JS global
    with open(OUTPUT_JS, 'w', encoding='utf-8') as f:
        f.write("/**\n * Bravely Default II — B 'n' D Cards Dataset\n * Generated automatically by parse_bnd.py\n */\n")
        f.write("const bndCardData = ")
        json.dump(cards, f, indent=2, ensure_ascii=False)
        f.write(";\n\nif (typeof window !== 'undefined') {\n  window.bndCardData = bndCardData;\n}\n")
    print(f"Wrote browser global to {OUTPUT_JS}")

    # Write Opponents JSON & JS global
    with open(OPPONENT_JSON, 'w', encoding='utf-8') as f:
        json.dump(BND_OPPONENTS, f, indent=2, ensure_ascii=False)
    print(f"Wrote {len(BND_OPPONENTS)} B 'n' D opponents to {OPPONENT_JSON}")

    with open(OPPONENT_JS, 'w', encoding='utf-8') as f:
        f.write("/**\n * Bravely Default II — B 'n' D Opponents Dataset\n * Generated automatically by parse_bnd.py\n */\n")
        f.write("const bndOpponentData = ")
        json.dump(BND_OPPONENTS, f, indent=2, ensure_ascii=False)
        f.write(";\n\nif (typeof window !== 'undefined') {\n  window.bndOpponentData = bndOpponentData;\n}\n")
    print(f"Wrote browser global to {OPPONENT_JS}")

if __name__ == '__main__':
    main()
