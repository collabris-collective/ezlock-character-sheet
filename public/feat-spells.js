const featSpellAbilities = {bard:'CHA', cleric:'WIS', druid:'WIS', sorcerer:'CHA', warlock:'CHA', wizard:'INT', artificer:'INT'};
const artificerFeatSpells = new Set([
  'Alarm', 'Cure Wounds', 'Detect Magic', 'Disguise Self',
  'Expeditious Retreat', 'False Life', 'Feather Fall', 'Grease', 'Identify', 'Jump',
  'Longstrider', 'Sanctuary'
]);
const firstLevelRituals = new Set([
  'Alarm', 'Ceremony', 'Comprehend Languages', 'Detect Magic', 'Detect Poison and Disease',
  'Find Familiar', 'Floating Disk', 'Tenser’s Floating Disk', 'Identify', 'Illusory Script',
  'Purify Food and Drink', 'Speak with Animals', 'Unseen Servant'
]);
const featRunes = {
  Cloud:'Fog Cloud', Death:'Inflict Wounds', Dragon:'Chromatic Orb', Enemy:'Disguise Self',
  Fire:'Burning Hands', Friend:'Speak with Animals', Frost:'Armor of Agathys', Hill:'Goodberry',
  Journey:'Longstrider', King:'Command', Mountain:'Entangle', Stone:'Sanctuary', Storm:'Thunderwave'
};
const featSpellSupplement = [{
  name: 'Chromatic Orb', source: "Player's Handbook", level: '1', school: 'Evocation', classes: ['sorcerer', 'wizard'],
  castingTime: '1 action', range: '90 feet', components: 'V, S, M', material: 'A diamond worth at least 50 gp',
  duration: 'Instantaneous', requiresConcentration: false,
  notes: 'Choose acid, cold, fire, lightning, poison, or thunder. Make a ranged spell attack. On a hit, deal 3d8 damage of the chosen type. Add 1d8 for each slot level above 1st.'
}];
const featSpellCatalog = [...spellCatalog, ...featSpellSupplement.filter(extra =>
  !spellCatalog.some(spell => spell.name === extra.name))];

function featSpellOptions(feat, label, choices, fields) {
  const selectedClass = choices['Spellcasting class'] ?? choices['Ritual spellcasting class'] ?? choices['Cantrip source class'];
  const key = selectedClass?.toLowerCase();
  let filter;
  if (feat === 'Aberrant Dragonmark' || feat === 'Artificer Initiate') {
    const level = label.includes('cantrip') ? '0' : '1';
    if (/cantrip|spell/i.test(label)) filter = spell => spell.level === level &&
      (feat === 'Artificer Initiate' ? (spell.classes.includes('artificer') || artificerFeatSpells.has(spell.name)) : spell.classes.includes('sorcerer'));
  } else if (feat === 'Magic Initiate' && /cantrip|^1st-level spell/.test(label)) {
    filter = spell => spell.classes.includes(key) && spell.level === (label.includes('cantrip') ? '0' : '1');
  } else if (feat === 'Ritual Caster' && label.endsWith('ritual')) {
    filter = spell => spell.classes.includes(key) && spell.level === '1' && firstLevelRituals.has(spell.name);
  } else if (feat === 'Spell Sniper' && label.startsWith('Cantrip requiring')) {
    filter = spell => spell.classes.includes(key) && spell.level === '0' && isSpellAttack(spell);
  } else if (['Fey Touched', 'Shadow Touched'].includes(feat) && label.startsWith('1st-level')) {
    const schools = feat === 'Fey Touched' ? ['Divination', 'Enchantment'] : ['Illusion', 'Necromancy'];
    filter = spell => spell.level === '1' && schools.includes(spell.school);
  } else if (feat === 'Cartomancer' && label === 'Imbued spell') {
    const {regular, pact} = spellSlotMaximums(fields);
    const maximum = Math.max(pact.level || 0, regular.findLastIndex(Boolean) + 1);
    const casters = characterCastingClasses(fields);
    filter = spell => Number(spell.level) > 0 && Number(spell.level) <= maximum &&
      /^1 action$/i.test(spell.castingTime) && casters.some(caster => spell.classes.includes(caster.key) ||
        caster.key === 'artificer' && artificerFeatSpells.has(spell.name));
  }
  return filter ? featSpellCatalog.filter(filter).map(spell => spell.name).sort((a, b) => a.localeCompare(b)) : undefined;
}

function buildFeatSpells(fields, milestone, feat, choices) {
  const fixed = {
    'Fey Touched': ['Misty Step'], 'Shadow Touched': ['Invisibility'],
    'Gift of the Metallic Dragon': ['Cure Wounds'], Telekinetic: ['Mage Hand'],
    Telepathic: ['Detect Thoughts'], 'Rune Shaper': ['Comprehend Languages'], Cartomancer: ['Prestidigitation']
  };
  const picked = Object.entries(choices).filter(([label, value]) =>
    featSpellOptions(feat, label, choices, fields)?.includes(value)).map(([, name]) => name);
  const runes = Object.entries(choices).filter(([label]) => /^Rune \d+$/.test(label))
    .map(([, rune]) => featRunes[rune]).filter(Boolean);
  const names = [...new Set([...(fixed[feat] ?? []), ...picked, ...runes])];
  return names.flatMap(name => {
    const data = featSpellCatalog.find(spell => spell.name === name);
    if (!data) return [];
    const {classes, ...spell} = data;
    const special = ({
      'Aberrant Dragonmark': 'CON', 'Artificer Initiate': 'INT',
      'Gift of the Metallic Dragon': choices['Cure Wounds spellcasting ability'],
      Cartomancer: characterCastingClasses(fields).find(caster => classes.includes(caster.key))?.ability
    })[feat];
    const selectedClass = choices['Spellcasting class'] ?? choices['Ritual spellcasting class'] ?? choices['Cantrip source class'];
    const ability = special ?? choices['Ability increase and spellcasting'] ?? choices['Spellcasting ability'] ??
      featSpellAbilities[selectedClass?.toLowerCase()];
    const ritual = feat === 'Ritual Caster';
    const rune = runes.includes(name);
    const imbued = feat === 'Cartomancer' && name !== 'Prestidigitation';
    const leveled = spell.level !== '0';
    const recharge = leveled && !ritual ? feat === 'Aberrant Dragonmark' ? 'short' : 'long' : '';
    const slotAllowed = !ritual && !imbued && feat !== 'Aberrant Dragonmark' && (feat !== 'Magic Initiate' ||
      characterCastingClasses(fields).some(caster => caster.key === selectedClass?.toLowerCase()));
    const notes = [ritual && 'Ritual only. Add 10 minutes to the normal casting time.',
      rune && 'Requires wearing or carrying the matching inscribed item. Rune spells share one free cast per long rest.',
      imbued && 'Cast as a bonus action within 8 hours of imbuing the card.',
      feat === 'Telepathic' && 'The free casting requires no components.',
      feat === 'Telekinetic' && 'The hand is invisible and this casting requires no verbal or somatic components.'].filter(Boolean).join(' ');
    return [{...spell, id: 'feat:' + milestone + ':' + name, learnedFrom: 'Feat · ' + feat,
      castingAbilityOverride: ability, featMilestone: milestone, featRecharge: recharge,
      featUseKey: milestone + ':' + feat + ':' + (rune ? 'runes' : name), featSlotAllowed: slotAllowed,
      featRitual: ritual, featRestriction: notes,
      ...(imbued ? {castingTime: '1 bonus action'} : {}),
      ...(feat === 'Telekinetic' ? {components: 'None'} : {})}];
  });
}
