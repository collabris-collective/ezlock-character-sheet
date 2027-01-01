const supplementalGrantSpells = {
  'Armor of Agathys': [1, 'Gain 5 temporary hit points for 1 hour. A creature that hits you with a melee attack while you have these hit points takes 5 cold damage. Both values increase by 5 per slot level above 1st.'],
  'Arms of Hadar': [1, 'Creatures within 10 feet make a Strength saving throw. On a failure, a creature takes 2d6 necrotic damage and cannot take reactions until its next turn. On a success it takes half damage. The damage increases by 1d6 for each slot level above 1st.'],
  'Aura of Life': [4, 'For up to 10 minutes with concentration, friendly creatures in your moving 30-foot aura resist necrotic damage and their hit point maximum cannot be reduced. A living ally in the aura regains 1 hit point when it starts its turn at 0 hit points.'],
  'Aura of Purity': [4, 'For up to 10 minutes with concentration, friendly creatures in your moving 30-foot aura resist poison damage, cannot become diseased, and have advantage on saves against several debilitating conditions.'],
  'Aura of Vitality': [3, 'For up to 1 minute with concentration, you can use a bonus action to restore 2d6 hit points to one creature in your moving 30-foot aura.'],
  'Banishing Smite': [5, 'The next weapon hit before this spell ends deals an extra 5d10 force damage. If it leaves the target with 50 hit points or fewer, the target is banished.'],
  'Beast Sense': [2, 'Touch a willing beast to perceive through its senses. Use an action to switch between the beast’s senses and your own. Requires concentration for up to 1 hour.'],
  'Blade Ward': [0, 'Until the end of your next turn, you have resistance to bludgeoning, piercing, and slashing damage dealt by weapon attacks.'],
  'Circle of Power': [5, 'For up to 10 minutes with concentration, friendly creatures in your moving 30-foot aura have advantage on saves against spells and other magical effects. A successful save that would normally halve damage instead prevents it.'],
  'Compelled Duel': [1, 'The target makes a Wisdom saving throw. On a failure, it has disadvantage on attacks against others and must save to move more than 30 feet away. The spell ends if you or your allies break the duel’s terms.'],
  'Conjure Barrage': [3, 'Each creature in a 60-foot cone makes a Dexterity saving throw, taking 3d8 damage on a failure or half as much on a success. The damage type matches the weapon or ammunition used.'],
  'Crown of Madness': [2, 'A humanoid that fails a Wisdom saving throw is charmed and must use its action before moving to make a melee attack against a target you choose. Spend your action on later turns to maintain control.'],
  "Crusader's Mantle": [3, 'For up to 1 minute with concentration, nonhostile creatures in your moving 30-foot aura deal an extra 1d4 radiant damage when they hit with a weapon attack.'],
  'Destructive Wave': [5, 'Creatures you choose within 30 feet make a Constitution saving throw. On a failure, each takes 5d6 thunder damage and 5d6 radiant or necrotic damage and falls prone. On a success, it takes half damage.'],
  'Dissonant Whispers': [1, 'A creature that can hear you makes a Wisdom saving throw. On a failure it takes 3d6 psychic damage and uses its reaction, if available, to move away. On a success it takes half damage. The damage increases by 1d6 for each slot level above 1st.'],
  'Ensnaring Strike': [1, 'Your next weapon hit can restrain the target on a failed Strength saving throw. The restrained target takes 1d6 piercing damage at the start of its turns. The damage increases by 1d6 for each slot level above 1st.'],
  'Grasping Vine': [4, 'Conjure a vine that can pull a creature up to 20 feet toward it on a failed Dexterity saving throw. You can direct the vine again as a bonus action while concentrating.'],
  'Hex': [1, 'Curse a target. You deal an extra 1d6 necrotic damage when you hit it with an attack, and it has disadvantage on checks using an ability you choose. Requires concentration.'],
  'Hunger of Hadar': [3, 'Open a 20-foot-radius sphere of darkness and difficult terrain. Creatures starting their turns inside take 2d6 cold damage. A creature ending its turn inside makes a Dexterity saving throw or takes 2d6 acid damage.'],
  'Mind Sliver': [0, 'A creature that fails an Intelligence saving throw takes 1d6 psychic damage and subtracts 1d4 from its next saving throw before the end of your next turn. Damage increases by 1d6 at character levels 5, 11, and 17.'],
  'Summon Aberration': [4, 'Summon an allied aberrant spirit. It acts immediately after your turn and follows your verbal commands. Requires concentration for up to 1 hour.'],
  'Summon Fey': [3, 'Summon an allied fey spirit. It acts immediately after your turn and follows your verbal commands. Requires concentration for up to 1 hour unless modified by your feature.'],
  'Summon Construct': [4, 'Summon an allied construct spirit. It acts immediately after your turn and follows your verbal commands. Requires concentration for up to 1 hour.']
};
const innateSpellGrants = {
  'Elf (Drow)': ['CHA', 'Dancing Lights', '3:Faerie Fire', '5:Darkness'],
  'Gnome (Forest)': ['INT', 'Minor Illusion'],
  Tiefling: ['CHA', 'Thaumaturgy', '3:Hellish Rebuke:2', '5:Darkness'],
  Aasimar: ['CHA', 'Light'],
  'Aasimar (Protector)': ['CHA', 'Light'],
  'Aasimar (Scourge)': ['CHA', 'Light'],
  'Aasimar (Fallen)': ['CHA', 'Light'],
  Aarakocra: ['mental', '3:Gust of Wind'],
  'Deep Gnome': ['mental', '3:Disguise Self', '5:Nondetection'],
  Duergar: ['mental', '3:Enlarge/Reduce', '5:Invisibility'],
  Fairy: ['mental', 'Druidcraft', '3:Faerie Fire', '5:Enlarge/Reduce'],
  Firbolg: ['mental', '1:Detect Magic', '1:Disguise Self'],
  'Genasi (Air)': ['mental', 'Shocking Grasp', '3:Feather Fall', '5:Levitate'],
  'Genasi (Earth)': ['mental', 'Blade Ward', '5:Pass without Trace'],
  'Genasi (Fire)': ['mental', 'Produce Flame', '3:Burning Hands', '5:Flame Blade'],
  'Genasi (Water)': ['mental', 'Acid Splash', '3:Create or Destroy Water', '5:Water Walk'],
  Githyanki: ['mental', 'Mage Hand', '3:Jump', '5:Misty Step'],
  Githzerai: ['mental', 'Mage Hand', '3:Shield', '5:Detect Thoughts'],
  Triton: ['mental', '1:Fog Cloud', '3:Gust of Wind', '5:Water Walk'],
  'Yuan-ti': ['mental', 'Poison Spray', '1:Animal Friendship', '3:Suggestion'],
  Hexblood: ['class', '1:Disguise Self', '1:Hex']
};
const legacyInnateGrants = new Set(['Elf (Drow)', 'Tiefling']);
const grantedSpellAliases = {
  'melf\'s acid arrow': 'acid arrow', "nystul's magic aura": "arcanist's magic aura",
  "leomund's secret chest": 'secret chest', "leomund's tiny hut": 'tiny hut',
  "otiluke's resilient sphere": 'resilient sphere', "rary's telepathic bond": 'telepathic bond',
  "evard's black tentacles": 'black tentacles', "tasha's hideous laughter": 'hideous laughter',
  "tasha's mind whip": 'mind whip', "tasha's caustic brew": 'caustic brew'
};
function grantSpellKey(name) {
  return name.trim().toLowerCase().replaceAll('’', "'");
}
const grantSpellCatalog = new Map(spellCatalog.map(record => [grantSpellKey(record.name), record]));
for (const [name, [level, notes]] of Object.entries(supplementalGrantSpells)) {
  const key = grantSpellKey(name);
  if (!grantSpellCatalog.has(key)) grantSpellCatalog.set(key, {name, level, notes});
}

const subclassSpellSwapRules = new Map([
  ['Aberrant Mind', {schools: ['Divination', 'Enchantment'], label: 'Psionic Spells'}],
  ['Clockwork Soul', {schools: ['Abjuration', 'Transmutation'], label: 'Clockwork Magic'}],
  ['Runechild (HB)', {schools: ['Abjuration', 'Transmutation'], label: 'Runic Magic'}],
  ['Divine Soul', {label: 'Divine Magic'}]
]);

function subclassSpellSwapOptions(spell, spells, rule, classLevel) {
  const known = new Set(spells.map(entry => grantSpellKey(entry.name)));
  return spellCatalog.filter(record => {
    if (known.has(grantSpellKey(record.name))) return false;
    if (rule.schools) return Number(record.level) === Number(spell.level)
      && rule.schools.includes(record.school)
      && record.classes?.some(name => ['sorcerer', 'warlock', 'wizard'].includes(name));
    return Number(record.level) >= 1 && Number(record.level) <= Math.min(9, Math.ceil(classLevel / 2))
      && record.classes?.includes('cleric');
  }).sort((left, right) => left.name.localeCompare(right.name));
}

function characterSpellGrants(fields) {
  const spells = [];
  const choices = [];
  const classes = characterClasses(fields);
  const total = classes.reduce((sum, entry) => sum + (Number(entry.level) || 0), 0) || Number(fields.level) || 1;
  const selections = fields.spellGrantChoices ?? {};
  function select(source, title, options, id = title) {
    const key = source + ':' + id;
    const value = options.some(option => option.value === selections[key]) ? selections[key] : '';
    choices.push({key, title: source + ' · ' + title, options, value});
    return value;
  }
  function pick(source, title, options) {
    return select(source, title, options.map(value => ({value, label: value})));
  }
  function add(source, name, ability, details = {}) {
    const key = grantSpellKey(name);
    const record = grantSpellCatalog.get(key) ?? grantSpellCatalog.get(grantedSpellAliases[key]);
    const level = record?.level ?? details.level;
    if (level == null) return;
    const id = 'grant:' + source + ':' + key;
    const existing = spells.find(spell => spell.id === id);
    if (existing) {
      Object.assign(existing, details, {level: String(level)});
      return;
    }
    spells.push({...record, ...details, name, level: String(level), id, learnedFrom: source,
      featureGrant: true, castingAbilityOverride: ability, featUseKey: details.featUseKey ?? id});
  }
  function chooseSpells(source, title, count, test, ability, details) {
    const used = new Set();
    for (let index = 0; index < count; index++) {
      const options = spellCatalog.filter(record => test(record) && !used.has(record.name))
        .sort((left, right) => left.name.localeCompare(right.name))
        .map(record => ({value: record.name, label: record.name}));
      const name = select(source, title + (count > 1 ? ' ' + (index + 1) : ''), options);
      if (name) {
        used.add(name);
        add(source, name, ability, details);
      }
    }
  }
  const isCantrip = (record, list) => Number(record.level) === 0 && record.classes?.includes(list);
  const background = fields.background?.trim().toLowerCase();
  if (background === 'astral drifter') {
    const source = 'Astral Drifter · Divine Contact';
    chooseSpells(source, 'Cleric cantrip', 2, record => isCantrip(record, 'cleric'), 'WIS');
    chooseSpells(source, '1st-level cleric spell', 1,
      record => Number(record.level) === 1 && record.classes?.includes('cleric'), 'WIS', {featRecharge: 'long'});
  }
  const ancestry = Object.keys(innateSpellGrants).find(name => grantSpellKey(name) === grantSpellKey(fields.ancestry ?? ''))
    ?? (grantSpellKey(fields.ancestry ?? '') === 'elf (high)' ? 'Elf (High)' : fields.ancestry);
  const innate = innateSpellGrants[ancestry];
  if (innate) {
    const [defaultAbility, ...entries] = innate;
    const ability = defaultAbility === 'class' ? spellCastingAbility(fields) :
      defaultAbility === 'mental' ? pick(ancestry, 'Spellcasting ability', ['INT', 'WIS', 'CHA']) :
      defaultAbility;
    for (const entry of entries) {
      const [unlock, name, freeLevel] = entry.includes(':') ? entry.split(':') : [1, entry];
      if (total < Number(unlock)) continue;
      const unlimited = ancestry === 'Yuan-ti' && name === 'Animal Friendship';
      const limited = entry.includes(':') && !unlimited;
      const slotAllowed = !legacyInnateGrants.has(ancestry) && !unlimited;
      const selfOnly = (ancestry === 'Duergar') || (ancestry === 'Deep Gnome' && name === 'Nondetection');
      add(ancestry, name, ability || 'NONE', {
        ...(limited ? {featRecharge: 'long', featSlotAllowed: slotAllowed} : {}),
        ...(freeLevel ? {featureCastLevel: Number(freeLevel)} : {}),
        ...(unlimited ? {castingMethod: 'feature'} : {}),
        featRestriction: [selfOnly && 'Self only for the ancestry casting', unlimited && 'Snakes only',
          ancestry === 'Duergar' && name === 'Enlarge/Reduce' && 'Enlarge only',
          ancestry === 'Aarakocra' && name === 'Gust of Wind' && 'No material component required',
          ancestry === 'Genasi (Earth)' && name === 'Blade Ward' && 'May also cast as a bonus action a proficiency bonus number of times per long rest',
          !ability && defaultAbility === 'mental' && 'Choose the ancestry’s spellcasting ability above'].filter(Boolean).join('. ')
      });
    }
  }
  if (ancestry === 'Elf (High)') chooseSpells(ancestry, 'Wizard cantrip', 1,
    record => isCantrip(record, 'wizard'), 'INT');

  for (const {name, level, subclass} of classes) {
    const key = name.trim().toLowerCase();
    const ability = {artificer: 'INT', bard: 'CHA', cleric: 'WIS', druid: 'WIS', fighter: 'INT',
      monk: 'WIS', paladin: 'CHA', ranger: 'WIS', rogue: 'INT', sorcerer: 'CHA', warlock: 'CHA', wizard: 'INT'}[key];
    if (key === 'bard') {
      for (const rank of [10, 14, 18].filter(rank => level >= rank)) {
        chooseSpells(name + ' · Magical Secrets', 'Bard level ' + rank + ' spell', 2,
          record => Number(record.level) <= Math.min(9, Math.ceil(rank / 2)), 'CHA');
      }
    }
    const minimum = subclassChoices.get(key)?.[0];
    if (!subclass || !minimum || level < minimum) continue;
    const table = key !== 'warlock' && subclassReferenceTable(subclass, key, spell => 
      grantSpellCatalog.get(spell)?.name ??
      spell.replace(/\b\w/g, letter => letter.toUpperCase()));
    const prepared = ['artificer', 'cleric', 'druid', 'paladin'].includes(key);
    function addTable(rows, firstRank = 1) {
      for (const [index, [unlock, ...groups]] of rows.entries()) {
        if (level < unlock) continue;
        for (const spell of groups.flatMap(group => group.split(', '))) {
          add(subclass, spell, ability, {level: firstRank + index, alwaysPrepared: prepared});
        }
      }
    }
    if (table && (table.heads[1] === 'Spells' || subclass === 'Lunar Sorcery')) addTable(table.rows);
    if (subclass === 'Swarmkeeper') add(subclass, 'Mage Hand', ability);
    if (subclass === 'Circle of the Land' && level >= 3) {
      const terrain = pick(subclass, 'Terrain', landCircleSpells.map(([option]) => option));
      const row = landCircleSpells.find(([option]) => option === terrain);
      if (row) addTable(row.slice(1).map((group, index) => [3 + index * 2, group]), 2);
    }
    if (subclass === 'Runechild (HB)') addTable([
      [1, 'Longstrider, Protection from Evil and Good'], [3, 'Lesser Restoration, Protection from Poison'],
      [5, 'Glyph of Warding, Magic Circle'], [7, 'Death Ward, Freedom of Movement'],
      [9, 'Greater Restoration, Telekinesis']
    ]);
    if (subclass === 'Arcane Trickster') add(subclass, 'Mage Hand', ability);
    if (subclass === 'College of Lore' && level >= 6) {
      chooseSpells(subclass, 'Additional Magical Secrets', 2, record => Number(record.level) <= 3, ability);
    }
    if (subclass === 'Arcane Archer') chooseSpells(subclass, 'Arcane Archer Lore cantrip', 1,
      record => ['Druidcraft', 'Prestidigitation'].includes(record.name), 'INT');
    if (subclass === 'Way of Shadow') {
      add(subclass, 'Minor Illusion', ability);
      for (const spell of ['Darkness', 'Darkvision', 'Pass without Trace', 'Silence']) {
        add(subclass, spell, ability, {featureKiCost: 2, castingMethod: 'feature', featRestriction: 'Costs 2 ki points'});
      }
    }
    if (subclass === 'College of Glamour' && level >= 6) add(subclass, 'Command', ability,
      {castingMethod: 'feature', featRestriction: 'Mantle of Majesty must be available or active. While active, cast as a bonus action.'});
    if (subclass === 'Fey Wanderer' && level >= 11) add(subclass, 'Summon Fey', ability, {
      level: 3, featRecharge: 'long', featSlotAllowed: true, featRestriction: 'You can waive concentration, reducing the duration to 1 minute'});
    if (subclass === 'Fey Wanderer' && level >= 15) add(subclass, 'Misty Step', ability, {
      featRecharge: 'long', featSlotAllowed: true, featureCastMaximum: Math.max(1, adjustedAbilityModifier(fields, 'WIS')),
      featRestriction: 'You may bring one willing creature within 5 feet of you'});
    if (subclass === 'Drakewarden') add(subclass, 'Thaumaturgy', ability);
    if (subclass === 'College of Spirits') add(subclass, 'Guidance', ability, {range: '60 feet'});
    if (subclass === 'The Celestial') {
      add(subclass, 'Light', ability);
      add(subclass, 'Sacred Flame', ability);
    }
    if (subclass === 'Lunar Sorcery') add(subclass, 'Sacred Flame', ability);
    if (subclass === 'Circle of the Stars') {
      add(subclass, 'Guidance', ability, {featRestriction: 'Requires your Star Map'});
      add(subclass, 'Guiding Bolt', ability, {alwaysPrepared: true, featRecharge: 'long',
        featSlotAllowed: true, featureCastMaximum: proficiencyBonus(total), featRestriction: 'Requires your Star Map'});
    }
    if (subclass === 'Shadow Magic' && level >= 3) add(subclass, 'Darkness', ability,
      {featureSorceryCost: 2, featRestriction: 'You can also cast it for 2 sorcery points through Eyes of the Dark'});
    if (subclass === 'Arcana Domain') {
      chooseSpells(subclass, 'Wizard cantrip', 2, record => isCantrip(record, 'wizard'), ability);
      if (level >= 17) for (const rank of [6, 7, 8, 9]) {
        chooseSpells(subclass, 'Arcane Mastery · Level ' + rank, 1,
          record => Number(record.level) === rank && record.classes?.includes('wizard'), ability, {alwaysPrepared: true});
      }
    }
    if (subclass === 'Nature Domain') chooseSpells(subclass, 'Druid cantrip', 1,
      record => isCantrip(record, 'druid'), ability);
    if (subclass === 'Divine Soul') {
      const affinity = pick(subclass, 'Divine Magic affinity', ['Good', 'Evil', 'Law', 'Chaos', 'Neutrality']);
      const spell = {Good: 'Cure Wounds', Evil: 'Inflict Wounds', Law: 'Bless', Chaos: 'Bane', Neutrality: 'Protection from Evil and Good'}[affinity];
      if (spell) add(subclass, spell, ability);
    }
    if (subclass === 'Path of the Totem Warrior') {
      for (const spell of ['Beast Sense', 'Speak with Animals', ...(level >= 10 ? ['Commune with Nature'] : [])]) {
        add(subclass, spell, 'WIS', {featRitual: true, featRestriction: 'Ritual only', level: spell === 'Beast Sense' ? 2 : undefined});
      }
    }
    if (subclass === 'Path of the Giant') chooseSpells(subclass, 'Giant’s Power cantrip', 1,
      record => ['Druidcraft', 'Thaumaturgy'].includes(record.name), 'WIS');
    if (subclass === 'Path of the Ancestral Guardian' && level >= 10) {
      for (const spell of ['Augury', 'Clairvoyance']) add(subclass, spell, 'WIS', {
        featRecharge: 'short', featUseKey: 'grant:' + subclass + ':consult-the-spirits',
        featRestriction: 'Consult the Spirits shares one cast between both spells. No material components.'
      });
    }
    if (subclass === 'Alchemist' && level >= 9) {
      add(subclass, 'Lesser Restoration', ability, {featRecharge: 'long',
        featureCastMaximum: Math.max(1, adjustedAbilityModifier({...fields, activeWildShape: null}, 'INT')),
        featSlotAllowed: true, featRestriction: 'Free casts require alchemist’s supplies'});
      if (level >= 15) for (const spell of ['Greater Restoration', 'Heal']) {
        add(subclass, spell, ability, {featRecharge: 'long', featSlotAllowed: true,
          featRestriction: 'Free cast requires alchemist’s supplies and waives the material component'});
      }
    }
  }
  const sorcerer = classes.find(row => row.name.trim().toLowerCase() === 'sorcerer');
  const rule = subclassSpellSwapRules.get(sorcerer?.subclass);
  if (rule) {
    const level = Number(sorcerer.level);
    const source = sorcerer.subclass;
    const granted = spells.filter(spell => spell.learnedFrom === source);
    const usedKey = source + ':spell-swap-level:' + level;
    const currentNames = new Set(granted.map(spell => grantSpellKey(spell.name)));
    for (const spell of granted) {
      const slot = source === 'Divine Soul' ? 'affinity' : grantSpellKey(spell.name);
      const key = source + ':spell-swap:' + slot;
      const stored = selections[key];
      if (typeof stored !== 'string') continue;
      const replacement = grantSpellCatalog.get(grantSpellKey(stored));
      if (!replacement || currentNames.has(grantSpellKey(replacement.name))) continue;
      currentNames.delete(grantSpellKey(spell.name));
      currentNames.add(grantSpellKey(replacement.name));
      const index = spells.indexOf(spell);
      const replacementSpell = {...replacement, id: spell.id, level: String(replacement.level),
        learnedFrom: source, featureGrant: true, alwaysPrepared: spell.alwaysPrepared,
        castingAbilityOverride: spell.castingAbilityOverride, featUseKey: spell.featUseKey};
      replacementSpell.swapOriginal = spell.name;
      replacementSpell.swapFeature = rule.label;
      spells[index] = replacementSpell;
      spell.replacementSpell = replacementSpell;
    }
    const current = granted.map(spell => spell.replacementSpell ?? spell);
    for (const original of granted) {
      const spell = original.replacementSpell ?? original;
      if (level < 2 || selections[usedKey]) continue;
      const slot = source === 'Divine Soul' ? 'affinity' : grantSpellKey(original.name);
      const reserved = [...current, ...granted.filter(entry => entry !== original)];
      const options = subclassSpellSwapOptions(spell, reserved, rule, level);
      if (options.length) spell.swap = {key: source + ':spell-swap:' + slot, usedKey, label: rule.label, options};
    }
  }
  return {spells, choices};
}

function characterSpellbook() {
  const saved = (sheet.spellbook ?? []).filter(spell => activeFeatSpell(sheet.fields, spell));
  const grants = characterSpellGrants(sheet.fields).spells;
  return [...saved, ...grants];
}

function featureSpellUsesRemaining(fields, spell) {
  if (!spell.featRecharge) return 0;
  const use = fields.featSpellUses?.[spell.featUseKey];
  const spent = typeof use === 'string' ? 1 : use?.spent ?? 0;
  return Math.max(0, (spell.featureCastMaximum ?? 1) - spent);
}
