const armorRules = new Map([
  ['padded armor', [11, Infinity]], ['leather armor', [11, Infinity]],
  ['studded leather armor', [12, Infinity]], ['hide armor', [12, 2]], ['chain shirt', [13, 2]],
  ['scale mail', [14, 2]], ['breastplate', [14, 2]], ['half plate', [15, 2]],
  ['ring mail', [14, null]], ['chain mail', [16, null]], ['splint armor', [17, null]], ['plate armor', [18, null]]
]);

const weaponGroups = {
  'Simple melee': {
    Club: ['1d4 bludgeoning'], Dagger: ['1d4 piercing', 'finesse'], Greatclub: ['1d8 bludgeoning'],
    Handaxe: ['1d6 slashing'], Javelin: ['1d6 piercing'], 'Light Hammer': ['1d4 bludgeoning'],
    Mace: ['1d6 bludgeoning'], Quarterstaff: ['1d6 bludgeoning (1d8 two-handed)'],
    Sickle: ['1d4 slashing'], Spear: ['1d6 piercing (1d8 two-handed)']
  },
  'Simple ranged': {
    'Light Crossbow': ['1d8 piercing'], Dart: ['1d4 piercing', 'finesse'],
    Shortbow: ['1d6 piercing'], Sling: ['1d4 bludgeoning']
  },
  'Martial melee': {
    Battleaxe: ['1d8 slashing (1d10 two-handed)'], Flail: ['1d8 bludgeoning'], Glaive: ['1d10 slashing'],
    Greataxe: ['1d12 slashing'], Greatsword: ['2d6 slashing'], Halberd: ['1d10 slashing'],
    Lance: ['1d12 piercing'], Longsword: ['1d8 slashing (1d10 two-handed)'], Maul: ['2d6 bludgeoning'],
    Morningstar: ['1d8 piercing'], Pike: ['1d10 piercing'], Rapier: ['1d8 piercing', 'finesse'],
    Scimitar: ['1d6 slashing', 'finesse'], Shortsword: ['1d6 piercing', 'finesse'],
    Trident: ['1d6 piercing (1d8 two-handed)'], 'War Pick': ['1d8 piercing'],
    Warhammer: ['1d8 bludgeoning (1d10 two-handed)'], Whip: ['1d4 slashing', 'finesse']
  },
  'Martial ranged': {
    Blowgun: ['1 piercing'], 'Hand Crossbow': ['1d6 piercing'], 'Heavy Crossbow': ['1d10 piercing'],
    Longbow: ['1d8 piercing'], Net: ['No damage']
  }
};
const weaponStats = new Map();
for (const [group, weapons] of Object.entries(weaponGroups)) {
  for (const [name, [damage, ability = group.endsWith('ranged') ? 'DEX' : 'STR']] of Object.entries(weapons)) {
    weaponStats.set(name, {damage, ability});
  }
}

const wondrousCategory = 'Wondrous Items';
const equipmentGroups = {
  Weapons: {
    Battleaxe: 4, Blowgun: 1, Club: 2, Dagger: 1, Dart: 0.25, Flail: 2, Glaive: 6,
    Greataxe: 7, Greatclub: 10, Greatsword: 6, Halberd: 6, 'Hand Crossbow': 3,
    Handaxe: 2, 'Heavy Crossbow': 18, Javelin: 2, Lance: 6, 'Light Crossbow': 5,
    'Light Hammer': 2, Longbow: 2, Longsword: 3, Mace: 4, Maul: 10, Morningstar: 4,
    Net: 3, Pike: 18, Quarterstaff: 4, Rapier: 2, Scimitar: 3, Shortbow: 2,
    Shortsword: 2, Sickle: 2, Sling: 0, Spear: 3, Trident: 4, 'War Pick': 2,
    Warhammer: 2, Whip: 3
  },
  'Armor and shields': {
    'Padded Armor': 8, 'Leather Armor': 10, 'Studded Leather Armor': 13, 'Hide Armor': 12,
    'Chain Shirt': 20, 'Scale Mail': 45, Breastplate: 20, 'Half Plate': 40,
    'Ring Mail': 40, 'Chain Mail': 55, 'Splint Armor': 60, 'Plate Armor': 65, Shield: 6
  },
  'Adventuring gear': {
    Arrows: 1, Backpack: 5, Bedroll: 7, 'Climbing Kit': 12, 'Crossbow Bolts': 1.5,
    'Component Pouch': 2, Crowbar: 5, 'Grappling Hook': 4, 'Healer’s Kit': 3,
    'Holy Symbol': 1, Lantern: 2, 'Potion of Healing': 0.5, Quiver: 1, Rations: 2,
    Rope: 10, Spellbook: 3, Tent: 20, 'Thieves’ Tools': 1, Tinderbox: 1, Torch: 1, Waterskin: 5
  },
  [wondrousCategory]: Object.fromEntries(Object.entries(wondrousItems).map(([name, item]) => [name, item.weight]))
};
const equipmentWeights = new Map(Object.values(equipmentGroups).flatMap(group => Object.entries(group)));

// Original summaries of the mundane equipment in the 2014 catalog.
const mundaneDescriptions = new Map(Object.entries({
  battleaxe: 'A broad-bladed axe that can be swung one-handed or with both hands.',
  blowgun: 'A narrow tube that shoots needles with a puff of breath. Range 25/100 ft.',
  club: 'A short, light bludgeon suitable for one-handed use.',
  dagger: 'A light, finesse blade that can also be thrown. Range 20/60 ft.',
  dart: 'A small, weighted finesse projectile thrown by hand. Range 20/60 ft.',
  flail: 'A one-handed weapon with a striking head attached to its handle by a chain.',
  glaive: 'A heavy, two-handed polearm with a cutting blade and extended reach.',
  greataxe: 'A heavy axe built for powerful two-handed swings.',
  greatclub: 'A large wooden bludgeon wielded with both hands.',
  greatsword: 'A heavy sword designed for broad, two-handed cuts.',
  halberd: 'A heavy, two-handed polearm with an axe blade and extended reach.',
  'hand crossbow': 'A light, one-handed crossbow that fires bolts. Range 30/120 ft.',
  handaxe: 'A light chopping axe that can also be thrown. Range 20/60 ft.',
  'heavy crossbow': 'A heavy, two-handed crossbow that fires bolts. Range 100/400 ft.',
  javelin: 'A light spear balanced for throwing. Range 30/120 ft.',
  lance: 'A mounted reach weapon. It takes two hands to wield on foot and has disadvantage against targets within 5 ft.',
  'light crossbow': 'A two-handed crossbow that fires bolts. Range 80/320 ft.',
  'light hammer': 'A compact hammer light enough to throw. Range 20/60 ft.',
  longbow: 'A heavy, two-handed bow that fires arrows. Range 150/600 ft.',
  longsword: 'A straight sword suited to a one-handed grip or a stronger two-handed cut.',
  mace: 'A one-handed weapon with a heavy head for crushing blows.',
  maul: 'A heavy, two-handed hammer used for crushing strikes.',
  morningstar: 'A one-handed weapon with a spiked head for piercing strikes.',
  net: 'A weighted net thrown to restrain a Large or smaller creature with a form. Range 5/15 ft.',
  pike: 'A heavy, two-handed thrusting weapon with an exceptionally long shaft and extended reach.',
  quarterstaff: 'A sturdy fighting staff that can be swung with one or both hands.',
  rapier: 'A slender finesse sword designed for precise thrusts.',
  scimitar: 'A light, curved finesse sword designed for quick cuts.',
  shortbow: 'A compact two-handed bow that fires arrows. Range 80/320 ft.',
  shortsword: 'A light, compact finesse blade for quick thrusts.',
  sickle: 'A light hooked blade adapted for one-handed slashing.',
  sling: 'A cord and pouch used to hurl sling bullets. Range 30/120 ft.',
  spear: 'A pointed shaft for one- or two-handed thrusts. It can also be thrown, with a range of 20/60 ft.',
  trident: 'A three-pronged weapon for one- or two-handed thrusts. It can also be thrown, with a range of 20/60 ft.',
  'war pick': 'A one-handed weapon with a narrow spike designed to concentrate the force of a blow.',
  warhammer: 'A striking hammer that can be swung one-handed or with both hands.',
  whip: 'A flexible finesse weapon that can strike at extended reach.',
  'padded armor': 'Quilted cloth armor. Imposes disadvantage on Stealth checks.',
  'leather armor': 'A hardened leather torso with flexible leather protecting the limbs.',
  'studded leather armor': 'Flexible leather armor reinforced with closely spaced rivets.',
  'hide armor': 'Medium armor made from thick hides and furs.',
  'chain shirt': 'A shirt of interlocking rings worn between layers of clothing.',
  'scale mail': 'Overlapping metal scales attached to a flexible backing. Imposes disadvantage on Stealth checks.',
  breastplate: 'A shaped metal chest piece worn over flexible armor.',
  'half plate': 'Shaped metal plates cover most of the body. Imposes disadvantage on Stealth checks.',
  'ring mail': 'Leather armor reinforced with metal rings. Imposes disadvantage on Stealth checks.',
  'chain mail': 'A suit of interlocking metal rings worn over padding. Strength 13 to avoid a speed penalty. Imposes disadvantage on Stealth checks.',
  'splint armor': 'Metal strips riveted to a backing and worn over padding. Strength 15 to avoid a speed penalty. Imposes disadvantage on Stealth checks.',
  'plate armor': 'A fitted suit of interlocking steel plates. Strength 15 to avoid a speed penalty. Imposes disadvantage on Stealth checks.',
  shield: 'A handheld wood or metal barrier that grants +2 AC while wielded.',
  arrows: 'A bundle of 20 arrows for a shortbow or longbow.',
  backpack: 'A pack for carrying supplies. Holds up to 30 lb. or 1 cubic foot of gear.',
  bedroll: 'Portable bedding that rolls up for travel.',
  'climbing kit': 'Pitons, boot tips, gloves, and a harness. Use an action to anchor yourself while climbing.',
  'crossbow bolts': 'A bundle of 20 bolts for crossbows.',
  'component pouch': 'Holds ordinary spell materials. Components with a listed price must be supplied separately.',
  crowbar: 'A metal pry bar that grants advantage on Strength checks where leverage helps.',
  'grappling hook': 'A multi-pronged hook that can be tied to a rope to catch a ledge or anchor point.',
  "healer's kit": 'Ten uses of medical supplies. Spend one use as an action to stabilize a creature at 0 HP without a Medicine check.',
  'holy symbol': 'A sacred emblem, amulet, or reliquary that can serve as a cleric or paladin spellcasting focus.',
  lantern: 'An oil-burning lamp for directed or surrounding light, depending on its design.',
  'potion of healing': 'A red healing draught that restores 2d4 + 2 HP when drunk. Drinking or administering it takes an action.',
  quiver: 'A wearable case that holds up to 20 arrows.',
  rations: 'One day of travel food, typically dried or otherwise preserved.',
  rope: 'A 50-foot length of hemp rope for climbing, hauling, or tying gear.',
  spellbook: 'A bound book with 100 blank parchment pages for recording a wizard’s spells.',
  tent: 'A portable canvas shelter that sleeps two.',
  "thieves' tools": 'Lockpicks, small files, and other implements for opening locks and disarming traps.',
  tinderbox: 'Flint, steel, and tinder for starting fires. Lighting a torch takes an action.',
  torch: 'Burns for 1 hour, casting bright light for 20 ft. and dim light for another 20 ft.',
  waterskin: 'A flexible container for drinking water. Holds 4 pints and weighs 5 lb. when full.'
}));

function equipmentDescription(entry) {
  const wondrous = wondrousItem(entry);
  if (wondrous) return wondrous.description;
  const name = (entry.catalogItem ?? entry.title ?? '').trim();
  const key = name.toLowerCase().replaceAll('’', "'");
  const description = mundaneDescriptions.get(key);
  if (!description) return '';
  const weapon = weaponStats.get(name) ??
    [...weaponStats].find(([weaponName]) => weaponName.toLowerCase() === key)?.[1];
  if (weapon) return description + ' Damage: ' + weapon.damage + '.';
  const armor = armorRules.get(key);
  if (!armor) return description;
  const [base, cap] = armor;
  const dexterity = cap === null ? '' : ' + Dexterity modifier' + (cap === Infinity ? '' : ' (max +2)');
  return description + ' AC: ' + base + dexterity + '.';
}

function equipmentWeight(entry) {
  return entry.weight ?? equipmentWeights.get(entry.catalogItem ?? entry.title?.trim());
}
