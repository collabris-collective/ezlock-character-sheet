const advancementAbilities = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

function featAbilityBonusLabel(name, choices = {}) {
  const [description, ...prompts] = featDetails[name] ?? [];
  const abilityPrompt = prompts.find(prompt => prompt.startsWith('Ability increase|') ||
    prompt.startsWith('Ability increase and '));
  if (abilityPrompt) {
    const [label, ...abilities] = abilityPrompt.split('|');
    const selected = choices[label];
    return '+1 ' + (abilities.includes(selected) ? selected : abilities.join(' / ') + ' (choose one)');
  }
  const fixed = description?.match(/\bGain \+1 (STR|DEX|CON|INT|WIS|CHA)\b/);
  return fixed ? '+1 ' + fixed[1] : '';
}

function showAdvancementFeat(name, trigger, choices) {
  const [rules] = featDetails[name];
  const dialog = document.createElement('dialog');
  dialog.className = 'panel feat-feature-dialog';
  const heading = document.createElement('h2');
  heading.id = 'advancement-feat-heading';
  heading.textContent = name;
  dialog.setAttribute('aria-labelledby', heading.id);
  const bonus = featAbilityBonusLabel(name, choices);
  if (bonus) {
    const line = document.createElement('p');
    line.textContent = bonus;
    dialog.append(heading, line);
  } else dialog.append(heading);
  if (featPrerequisites[name]) {
    const prerequisites = document.createElement('p');
    prerequisites.textContent = 'Prerequisite · ' + featPrerequisites[name];
    dialog.append(prerequisites);
  }
  const description = document.createElement('p');
  description.textContent = rules;
  const form = document.createElement('form');
  form.method = 'dialog';
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.autofocus = true;
  form.append(close);
  dialog.append(description, form);
  dialog.addEventListener('close', () => {
    dialog.remove();
    trigger.focus();
  }, {once: true});
  document.body.append(dialog);
  dialog.showModal();
}

function eligibleAdvancementFeats(fields, milestone, spells, attacks) {
  const classes = characterClasses(fields).filter(row => Number(row.level) > 0);
  const classNames = classes.map(row => row.name.trim().toLowerCase());
  const level = classes.reduce((sum, row) => sum + Number(row.level), 0);
  const priorChoices = Object.entries(fields.advancementChoices ?? {}).filter(([key]) => {
    const [name, rank] = key.split(':');
    return key !== milestone && (key === startingFeatMilestone || classes.some(row =>
      row.name.trim().toLowerCase() === name && Number(row.level) >= Number(rank)));
  });
  const feats = priorChoices.map(([, choice]) => choice).filter(choice => choice.feat);
  const ancestry = fields.ancestry?.trim().toLowerCase() ?? '';
  const background = fields.background?.trim().toLowerCase();
  const hasSubclass = (className, subclass, minimum) => classes.some((row, index) =>
    classNames[index] === className && row.subclass === subclass && Number(row.level) >= minimum);
  const armor = new Set();
  if (classNames.some(name => ['artificer', 'barbarian', 'cleric', 'druid', 'fighter', 'paladin', 'ranger', 'blood hunter'].includes(name)) ||
      ancestry === 'dwarf (mountain)' ||
      hasSubclass('bard', 'College of Valor', 3) || hasSubclass('bard', 'College of Swords', 3) ||
      feats.some(({feat}) => ['Moderately Armored', 'Heavily Armored'].includes(feat))) armor.add('medium');
  if (armor.has('medium') || classNames.some(name => ['bard', 'rogue', 'warlock'].includes(name)) ||
      hasSubclass('wizard', 'Bladesinging', 2) || feats.some(({feat}) => feat === 'Lightly Armored')) armor.add('light');
  if (['fighter', 'paladin'].includes(classNames[0]) || hasSubclass('artificer', 'Armorer', 3) ||
      ['Forge Domain', 'Life Domain', 'Nature Domain', 'Order Domain', 'Tempest Domain', 'Twilight Domain', 'War Domain']
        .some(domain => hasSubclass('cleric', domain, 1)) ||
      feats.some(({feat}) => feat === 'Heavily Armored')) armor.add('heavy');

  const martialWeapons = new Set(
    ['Martial melee', 'Martial ranged'].flatMap(group => Object.keys(weaponGroups[group])).map(name => name.toLowerCase())
  );
  const isMartial = name => martialWeapons.has(name?.trim().toLowerCase());
  const martial = classNames.some(name => ['barbarian', 'bard', 'fighter', 'paladin', 'ranger', 'rogue', 'monk', 'blood hunter'].includes(name)) ||
    hasSubclass('artificer', 'Battle Smith', 3) || hasSubclass('warlock', 'The Hexblade', 1) ||
    ['Death Domain', 'Tempest Domain', 'Twilight Domain', 'War Domain'].some(domain => hasSubclass('cleric', domain, 1)) ||
    ['dwarf (hill)', 'dwarf (mountain)', 'elf (high)', 'elf (wood)', 'elf (drow)'].includes(ancestry) ||
    attacks.some(attack => attack.proficient && isMartial(attack.title)) ||
    feats.some(({feat, featChoices}) => feat === 'Weapon Master' && Object.values(featChoices ?? {}).some(isMartial));

  const spellcasting = characterCastingClasses(fields).some(row => row.key !== 'warlock');
  const pactMagic = classNames.includes('warlock') || hasSubclass('blood hunter', 'Order of the Profane Soul', 3);
  const innateCasting = ['elf (high)', 'elf (drow)', 'gnome (forest)', 'tiefling', 'aasimar', 'aasimar (protector)', 'aasimar (scourge)', 'aasimar (fallen)', 'fairy', 'firbolg',
    'genasi (air)', 'genasi (earth)', 'genasi (fire)', 'genasi (water)', 'githyanki', 'githzerai',
    'triton', 'yuan-ti', 'hexblood'].includes(ancestry) ||
    (level >= 3 && ['aarakocra', 'deep gnome', 'duergar'].includes(ancestry));
  const canCast = spellcasting || pactMagic || innateCasting ||
    spells.some(spell => !spell.featMilestone || priorChoices.some(([key]) => key === spell.featMilestone)) ||
    feats.some(({feat}) => ['Aberrant Dragonmark', 'Artificer Initiate', 'Fey Touched', 'Shadow Touched',
      'Gift of the Metallic Dragon', 'Magic Initiate', 'Ritual Caster', 'Rune Shaper', 'Telekinetic', 'Telepathic'].includes(feat));
  const score = ability => Number(baseAbilityScore(fields, ability)) -
    (fields.advancementChoices?.[milestone]?.increases?.[ability] ?? 0);
  const giantStrike = feats.find(({feat}) => feat === 'Strike of the Giants')?.featChoices?.['Giant strike'];
  const requirements = {
    'Aberrant Dragonmark': !/\bmark of\b|dragonmark/.test(ancestry) && !feats.some(({feat}) => feat === 'Aberrant Dragonmark'),
    Cartomancer: level >= 4 && spellcasting,
    'Defensive Duelist': score('DEX') >= 13,
    'Eldritch Adept': spellcasting || pactMagic,
    'Elemental Adept': canCast,
    'Ember of the Fire Giant': level >= 4 && giantStrike === 'Fire Strike',
    'Fighting Initiate': martial,
    'Fury of the Frost Giant': level >= 4 && giantStrike === 'Frost Strike',
    Grappler: score('STR') >= 13,
    'Guile of the Cloud Giant': level >= 4 && giantStrike === 'Cloud Strike',
    'Heavily Armored': armor.has('medium'),
    'Heavy Armor Master': armor.has('heavy'),
    'Inspiring Leader': score('CHA') >= 13,
    'Keenness of the Stone Giant': level >= 4 && giantStrike === 'Stone Strike',
    'Medium Armor Master': armor.has('medium'),
    'Metamagic Adept': spellcasting || pactMagic,
    'Moderately Armored': armor.has('light'),
    'Ritual Caster': score('INT') >= 13 || score('WIS') >= 13,
    'Rune Shaper': spellcasting || background === 'rune carver',
    Skulker: score('DEX') >= 13,
    'Soul of the Storm Giant': level >= 4 && giantStrike === 'Storm Strike',
    'Spell Sniper': canCast,
    'Strike of the Giants': martial || background === 'giant foundling',
    'Vigor of the Hill Giant': level >= 4 && giantStrike === 'Hill Strike',
    'War Caster': canCast
  };
  return Object.keys(featDetails).filter(name => !Object.hasOwn(featPrerequisites, name) || requirements[name] === true);
}

const featFightingStyles = ['Archery', 'Blind Fighting', 'Defense', 'Dueling', 'Great Weapon Fighting',
  'Interception', 'Protection', 'Superior Technique', 'Thrown Weapon Fighting', 'Two-Weapon Fighting', 'Unarmed Fighting'];
const featManeuvers = ['Ambush', 'Bait and Switch', 'Brace', 'Commander’s Strike', 'Commanding Presence',
  'Disarming Attack', 'Distracting Strike', 'Evasive Footwork', 'Feinting Attack', 'Goading Attack',
  'Grappling Strike', 'Lunging Attack', 'Maneuvering Attack', 'Menacing Attack', 'Parry', 'Precision Attack',
  'Pushing Attack', 'Quick Toss', 'Rally', 'Riposte', 'Sweeping Attack', 'Tactical Assessment', 'Trip Attack'];
const featMetamagicOptions = ['Careful Spell', 'Distant Spell', 'Empowered Spell', 'Extended Spell',
  'Heightened Spell', 'Quickened Spell', 'Seeking Spell', 'Subtle Spell', 'Transmuted Spell', 'Twinned Spell'];
const featLanguages = ['Abyssal', 'Celestial', 'Common', 'Deep Speech', 'Draconic', 'Dwarvish', 'Elvish',
  'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Infernal', 'Orc', 'Primordial', 'Sylvan', 'Undercommon'];
const featArtisanTools = ['Alchemist’s supplies', 'Brewer’s supplies', 'Calligrapher’s supplies',
  'Carpenter’s tools', 'Cartographer’s tools', 'Cobbler’s tools', 'Cook’s utensils', 'Glassblower’s tools',
  'Jeweler’s tools', 'Leatherworker’s tools', 'Mason’s tools', 'Painter’s supplies', 'Potter’s tools',
  'Smith’s tools', 'Tinker’s tools', 'Weaver’s tools', 'Woodcarver’s tools'];

function invocationChoices() {
  const template = byId('warlock-invocations');
  const warlock = characterClasses(sheet.fields).find(row => row.name.trim().toLowerCase() === 'warlock');
  const spells = characterSpellbook().map(spell => spell.name?.trim().toLowerCase());
  const pact = warlock?.pactBoon ?? sheet.fields.pactBoon;
  return [...(template?.content.querySelectorAll('details > summary') ?? [])].flatMap(heading => {
    const label = heading.querySelector('small');
    const name = heading.firstChild.textContent.trim();
    if (!label) return [name];
    if (!warlock?.level) return [];
    const requirement = label.textContent.split('Prerequisite: ')[1] ?? '';
    const eligible = requirement.split(' and ').every(part => {
      if (/^Warlock level \d+$/.test(part)) return Number(warlock.level) >= Number(part.split(' ').at(-1));
      if (part === 'Eldritch Blast cantrip') return spells.includes('eldritch blast');
      if (part === 'Hex or a warlock curse feature') {
        return spells.includes('hex') || warlock.subclass === 'The Hexblade';
      }
      if (part.startsWith('Pact of the ')) return Number(warlock.level) >= 3 && pact === part;
      return false;
    });
    return eligible ? [name] : [];
  });
}

function namedFeatOptions(feat, label) {
  switch (feat) {
    case 'Eldritch Adept': return invocationChoices();
    case 'Fighting Initiate': return featFightingStyles;
    case 'Martial Adept': return featManeuvers;
    case 'Metamagic Adept': return featMetamagicOptions;
    case 'Linguist': return featLanguages;
    case 'Skilled': return [...allFeatureSkills, ...featArtisanTools, 'Disguise kit', 'Forgery kit',
      'Herbalism kit', 'Navigator’s tools', 'Poisoner’s kit', 'Thieves’ tools', 'Dice set', 'Dragonchess set',
      'Playing card set', 'Three-Dragon Ante set', 'Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre',
      'Horn', 'Pan flute', 'Shawm', 'Viol'].sort((a, b) => a.localeCompare(b));
    case 'Weapon Master': return [...weaponStats.keys()].sort((a, b) => a.localeCompare(b));
    case 'Skill Expert': return label.startsWith('Skill ') ? allFeatureSkills : null;
    case 'Artificer Initiate': return label === 'Artisan’s tool' ? featArtisanTools : null;
    default: return null;
  }
}

const featOptionRules = {
  'Archery': '+2 to attack rolls with ranged weapons.',
  'Blind Fighting': 'Gain blindsight out to 10 feet.',
  'Defense': '+1 to AC while wearing armor.',
  'Dueling': '+2 to damage rolls with a melee weapon wielded in one hand while you wield no other weapons.',
  'Great Weapon Fighting': 'When attacking with a two-handed or versatile melee weapon wielded in two hands, reroll weapon damage dice showing 1 or 2 and use the new rolls.',
  'Interception': 'When a creature you can see hits a target other than you within 5 feet of you, use your reaction to reduce damage by 1d10 + your proficiency bonus. You must wield a shield or a simple or martial weapon.',
  'Protection': 'While wielding a shield, use your reaction to impose disadvantage when a creature you can see attacks someone else within 5 feet of you.',
  'Superior Technique': 'Learn one Battle Master maneuver and gain a d6 superiority die. You regain it after a short or long rest.',
  'Thrown Weapon Fighting': 'Draw a thrown weapon as part of the attack you make with it. A ranged hit with a thrown weapon deals 2 extra damage.',
  'Two-Weapon Fighting': 'Add your ability modifier to the damage of your bonus-action two-weapon attack.',
  'Unarmed Fighting': 'Your unarmed strikes deal 1d6 + Strength modifier bludgeoning damage, or 1d8 + Strength modifier if you wield neither a weapon nor a shield. At the start of your turn, you can deal 1d4 bludgeoning damage to one creature you grapple.',
  'Careful Spell': 'Spend 1 sorcery point to let up to your Charisma modifier in chosen creatures automatically succeed on their saves against the spell (minimum one creature).',
  'Distant Spell': 'Spend 1 sorcery point to double a spell’s range of at least 5 feet or extend a touch spell to 30 feet.',
  'Empowered Spell': 'Spend 1 sorcery point to reroll up to your Charisma modifier in damage dice (minimum one). Use the new rolls. You can combine this with other Metamagic.',
  'Extended Spell': 'Spend 1 sorcery point to double the duration of a spell that lasts at least 1 minute, to a maximum of 24 hours.',
  'Heightened Spell': 'Spend 3 sorcery points to give one target disadvantage on its first saving throw against the spell.',
  'Quickened Spell': 'Spend 2 sorcery points to cast a spell with a casting time of 1 action as a bonus action.',
  'Seeking Spell': 'After missing with a spell attack, spend 2 sorcery points to reroll the d20 and use the new result. You can combine this with other Metamagic.',
  'Subtle Spell': 'Spend 1 sorcery point to cast a spell without somatic or verbal components.',
  'Transmuted Spell': 'Spend 1 sorcery point to change acid, cold, fire, lightning, poison, or thunder damage from the spell to another type in that list.',
  'Twinned Spell': 'Spend sorcery points equal to the spell’s level (1 for a cantrip) to target a second creature in range with an eligible spell that targets only one creature and has a range other than self.',
  'Ambush': 'Expend a superiority die and add it to a Stealth or initiative roll while you are able to act.',
  'Bait and Switch': 'Spend at least 5 feet of movement and a superiority die to swap places with a willing creature within 5 feet without provoking opportunity attacks. Add the die to your AC or theirs until your next turn starts.',
  'Brace': 'When a creature you can see enters the reach of your melee weapon, use your reaction and a superiority die to attack it. Add the die to damage on a hit.',
  'Commander’s Strike': 'Forgo one attack and use a bonus action and a superiority die to let an ally who can see or hear you use its reaction to make a weapon attack. Add the die to its damage on a hit.',
  'Commanding Presence': 'Add a superiority die to a Charisma (Intimidation), Charisma (Performance), or Charisma (Persuasion) check.',
  'Disarming Attack': 'On a weapon hit, add a superiority die to damage. The target makes a Strength save or drops an item you choose.',
  'Distracting Strike': 'On a weapon hit, add a superiority die to damage. The next attack by someone else against that target before your next turn has advantage.',
  'Evasive Footwork': 'When you move, add a superiority die to AC until you stop moving.',
  'Feinting Attack': 'Use a bonus action and superiority die to gain advantage on your next attack against a chosen creature within 5 feet this turn. Add the die to damage on a hit.',
  'Goading Attack': 'On a weapon hit, add a superiority die to damage. On a failed Wisdom save, the target has disadvantage on attacks against others until the end of your next turn.',
  'Grappling Strike': 'After a melee hit on your turn, expend a superiority die to attempt a grapple as a bonus action. Add the die to your Athletics check.',
  'Lunging Attack': 'Expend a superiority die to increase your reach by 5 feet for a melee weapon attack on your turn. Add the die to damage on a hit.',
  'Maneuvering Attack': 'On a weapon hit, add a superiority die to damage. An ally who sees or hears you can react to move up to half speed without provoking an opportunity attack from the target.',
  'Menacing Attack': 'On a weapon hit, add a superiority die to damage. On a failed Wisdom save, the target is frightened of you until the end of your next turn.',
  'Parry': 'When a creature damages you with a melee attack, use your reaction and a superiority die to reduce the damage by the die plus your Dexterity modifier.',
  'Precision Attack': 'Add a superiority die to a weapon attack roll before its effects are applied.',
  'Pushing Attack': 'On a weapon hit, add a superiority die to damage. A Large or smaller target makes a Strength save or is pushed up to 15 feet away.',
  'Quick Toss': 'Expend a superiority die to draw and make a ranged attack with a thrown weapon as a bonus action. Add the die to damage on a hit.',
  'Rally': 'Use a bonus action and a superiority die to give an ally who can see or hear you temporary HP equal to the roll plus your Charisma modifier.',
  'Riposte': 'When a creature misses you with a melee attack, use your reaction and a superiority die to make a melee weapon attack against it. Add the die to damage on a hit.',
  'Sweeping Attack': 'On a melee weapon hit, expend a superiority die to deal damage equal to the roll to a second creature within 5 feet of the first and within your reach if your original attack roll would hit it.',
  'Tactical Assessment': 'Add a superiority die to an Intelligence (Investigation), Intelligence (History), or Wisdom (Insight) check.',
  'Trip Attack': 'On a weapon hit, add a superiority die to damage. A Large or smaller target makes a Strength save or falls prone.'
};

function featOptionReference(feat, label, value) {
  if (label === 'Eldritch invocation') {
    const heading = [...(byId('warlock-invocations')?.content.querySelectorAll('details > summary') ?? [])]
      .find(item => spellNameKey(item.firstChild.textContent.trim()) === spellNameKey(value));
    if (heading) return {
      subtitle: heading.querySelector('small')?.textContent.replace(/^\s*·\s*/, '') || 'Eldritch invocation',
      text: [...heading.parentElement.children].filter(node => node !== heading)
        .map(node => node.textContent.trim()).join('\n\n')
    };
  }
  const spell = spellReferenceEntry(label.startsWith('Rune ') ? featRunes[value] ?? value : value);
  if (spell) return spell;
  if (Object.hasOwn(featOptionRules, value)) return {subtitle: label, text: featOptionRules[value]};
  const weapon = weaponStats.get(value);
  if (feat === 'Weapon Master' && weapon) return {subtitle: 'Weapon proficiency', text: 'Damage · ' + weapon.damage};
  return {subtitle: label, text: featDetails[feat]?.[0] ?? ''};
}

function featOptionButton(feat, label, value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'feat-feature-link';
  button.textContent = value;
  button.title = 'View choice details';
  button.hidden = !value;
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () =>
    openSpellPopover(featOptionReference(feat, label, button.textContent), button));
  return button;
}

function addAdvancementHoverPreview(button, reference) {
  const wrapper = document.createElement('span');
  wrapper.className = 'advancement-hover-reference';
  wrapper.append(button);
  const preview = document.createElement('span');
  if (!preview.showPopover || !reference.text) return wrapper;

  preview.className = 'advancement-hover-preview';
  preview.setAttribute('popover', 'auto');
  preview.setAttribute('role', 'tooltip');
  const title = document.createElement('strong');
  title.textContent = button.textContent;
  preview.append(title);
  for (const text of [reference.subtitle, reference.text].filter(Boolean)) {
    const line = document.createElement('span');
    line.textContent = text;
    preview.append(line);
  }
  wrapper.append(preview);

  let closeTimer;
  function closePreview() {
    clearTimeout(closeTimer);
    if (preview.matches(':popover-open')) preview.hidePopover();
  }
  wrapper.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(closeTimer);
    if (preview.matches(':popover-open')) return;
    preview.showPopover();
    const anchor = button.getBoundingClientRect();
    const {clientWidth, clientHeight} = document.documentElement;
    const {width, height} = preview.getBoundingClientRect();
    const left = Math.max(8, Math.min(anchor.left, clientWidth - width - 8));
    const below = anchor.bottom + 4;
    const above = anchor.top - height - 4;
    const top = below + height <= clientHeight - 8 ? below :
      Math.max(8, Math.min(above, clientHeight - height - 8));
    preview.style.left = left + 'px';
    preview.style.top = top + 'px';
  });
  wrapper.addEventListener('pointerleave', () => {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(closePreview, 140);
  });
  button.addEventListener('click', closePreview, {capture: true});
  return wrapper;
}

function mountAdvancement(entry, heading, key) {
  const choices = sheet.fields.advancementChoices ?? {};
  const saved = choices[key];
  const form = document.createElement('form');
  form.className = 'advancement-form';
  const startingFeat = key === startingFeatMilestone;
  if (saved && (!startingFeat || saved.featChoices)) form.classList.add('feature-edit-controls');
  function select(label, options) {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const input = document.createElement('select');
    for (const [value, text] of options) input.add(new Option(text, value));
    wrapper.append(input);
    form.append(wrapper);
    return input;
  }
  const increases = saved?.increases ?? {};
  const abilities = Object.keys(increases);
  const method = select('Advancement choice', [
    ['', 'Choose an advancement'], ['single', '+2 to one ability'],
    ['split', '+1 to two abilities'], ['feat', 'Take a feat']
  ]);
  const abilityOptions = [['', 'Choose an ability'], ...advancementAbilities.map(name => [name, name])];
  const first = select('Ability score', abilityOptions);
  const second = select('Second ability score', abilityOptions);
  const featLabel = (name, choices) => [name, featAbilityBonusLabel(name, choices)].filter(Boolean).join(' · ');
  const eligibleFeats = eligibleAdvancementFeats(sheet.fields, key, sheet.spellbook ?? [], sheet.attackReferences ?? []);
  const availableFeats = saved?.feat && !eligibleFeats.includes(saved.feat)
    ? [...eligibleFeats, saved.feat] : eligibleFeats;
  const feat = select('Feat', [['', 'Choose a feat'], ...availableFeats.map(name => [name, featLabel(name)])]);
  const viewFeat = document.createElement('button');
  viewFeat.type = 'button';
  viewFeat.className = 'quiet';
  viewFeat.textContent = 'View feat details';
  viewFeat.setAttribute('aria-haspopup', 'dialog');
  form.append(viewFeat);
  method.value = saved?.feat ? 'feat' : abilities.length === 2 ? 'split' : abilities.length ? 'single' : '';
  if (startingFeat) method.parentElement.hidden = true;
  first.value = abilities[0] ?? '';
  second.value = abilities[1] ?? '';
  feat.value = saved?.feat ?? '';
  const details = document.createElement('div');
  form.append(details);
  let displayedFeat;
  let featControls = [];

  function renderFeatDetails(name) {
    if (displayedFeat === name) return;
    displayedFeat = name;
    details.replaceChildren();
    featControls = [];
    if (!Object.hasOwn(featDetails, name)) return;
    const [description, ...prompts] = featDetails[name];
    const paragraph = document.createElement('p');
    paragraph.textContent = description;
    details.append(paragraph);
    if (name === 'Rune Shaper') {
      const count = Math.floor((proficiencyBonus(sheet.fields.level ?? 1) ?? 2) / 2);
      for (let index = 1; index <= count; index++) {
        prompts.push('Rune ' + index + '|' + Object.keys(featRunes).join('|'));
      }
    }
    featControls = prompts.map(prompt => {
      const [label, ...inlineOptions] = prompt.split('|');
      const namedOptions = namedFeatOptions(name, label);
      const options = namedOptions ?? inlineOptions;
      const wrapper = document.createElement('label');
      wrapper.textContent = label;
      const spells = featSpellOptions(name, label, {}, sheet.fields);
      const control = document.createElement(namedOptions || options.length || spells ? 'select' : 'input');
      if (spells) {
        control.dataset.featSpell = '';
        control.add(new Option('Choose a spell', ''));
      }
      if (namedOptions || options.length) {
        if (namedOptions) control.dataset.featNamed = '';
        control.add(new Option(options.length ? 'Choose an option' : 'No eligible options', ''));
        for (const option of options) control.add(new Option(option, option));
      } else if (!spells) {
        control.maxLength = 200;
      }
      if (saved?.feat === name) {
        const value = saved.featChoices?.[label] ?? '';
        if (value && (spells || (namedOptions && !options.includes(value)))) control.add(new Option(value, value));
        control.value = value;
      }
      if (options.some(option => allFeatureSkills.includes(option))) labelSkillOptions(control);
      wrapper.append(control);
      details.append(wrapper);
      const preview = control.tagName === 'SELECT' ? featOptionButton(name, label, control.value) : null;
      if (preview) details.append(preview);
      return [label, control, preview];
    });
  }

  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const submit = document.createElement('button');
  submit.textContent = startingFeat ? 'Save feat choices' : 'Save advancement';
  form.append(status, submit);
  entry.append(form);
  const selected = saved?.feat || abilities.map(name => name + ' +' + increases[name]).join(', ');
  heading.textContent += selected ? ' · ' + selected : ' · Choice available';
  if (saved) {
    const readout = document.createElement('div');
    readout.className = 'advancement-readout';
    const outcome = document.createElement('p');
    if (Object.hasOwn(featDetails, saved.feat)) {
      const featLink = document.createElement('button');
      featLink.type = 'button';
      featLink.className = 'feat-feature-link';
      featLink.textContent = saved.feat;
      featLink.setAttribute('aria-haspopup', 'dialog');
      featLink.addEventListener('click', () => showAdvancementFeat(saved.feat, featLink, saved.featChoices));
      outcome.append('Feat · ', addAdvancementHoverPreview(featLink, {
        subtitle: featPrerequisites[saved.feat],
        text: featDetails[saved.feat][0]
      }));
    } else {
      outcome.textContent = saved.feat ? 'Feat · ' + saved.feat : 'Ability score increases · ' + selected;
    }
    readout.append(outcome);
    const savedOptions = Object.entries(saved.featChoices ?? {}).filter(([, value]) => value);
    if (savedOptions.length) {
      const recorded = document.createElement('ul');
      for (const [label, value] of savedOptions) {
        const item = document.createElement('li');
        const link = featOptionButton(saved.feat, label, value);
        item.append(label + ' · ', addAdvancementHoverPreview(link, featOptionReference(saved.feat, label, value)));
        recorded.append(item);
      }
      readout.append(recorded);
    }
    entry.insertBefore(readout, form);
  }

  function update() {
    const isFeat = method.value === 'feat';
    const split = method.value === 'split';
    first.disabled = !split && method.value !== 'single';
    second.disabled = !split;
    feat.disabled = !isFeat;
    first.parentElement.hidden = first.disabled;
    second.parentElement.hidden = second.disabled;
    feat.parentElement.hidden = feat.disabled;
    details.hidden = !isFeat;
    viewFeat.hidden = !isFeat || !feat.value;
    submit.hidden = !method.value;
    renderFeatDetails(feat.value);
    const selections = Object.fromEntries(featControls.map(([label, control]) => [label, control.value]));
    for (const [label, control] of featControls) {
      if (!Object.hasOwn(control.dataset, 'featSpell')) continue;
      const selected = control.value;
      const options = featSpellOptions(feat.value, label, selections, sheet.fields);
      if (control.options.length === options.length + 1 &&
          options.every((name, index) => control.options[index + 1].value === name) &&
          (options.length || control.options[0].textContent === 'No eligible catalog spells')) continue;
      control.replaceChildren(new Option(options.length ? 'Choose a spell' : 'No eligible catalog spells', ''));
      for (const name of options) control.add(new Option(name, name));
      control.value = options.includes(selected) ? selected : '';
    }
    for (const [, control, preview] of featControls) {
      if (!preview) continue;
      preview.textContent = control.value;
      preview.hidden = !control.value;
    }
    const featChoices = Object.fromEntries(featControls.map(([label, control]) => [label, control.value.trim()]));
    for (const option of feat.options) {
      if (option.value) option.textContent = featLabel(option.value, option.selected ? featChoices : undefined);
    }
    const bonuses = {};
    if (first.value) bonuses[first.value] = split ? 1 : 2;
    if (split && second.value) bonuses[second.value] = 1;
    const scoreTooHigh = Object.entries(bonuses).some(([name, bonus]) =>
      Number(baseAbilityScore(sheet.fields, name)) - (increases[name] ?? 0) + bonus > 20);
    status.textContent = !isFeat && !first.parentElement.hidden && scoreTooHigh
      ? 'Ability score improvements cannot raise a score above 20.' : '';
    const validIncrease = first.value && (!split || second.value && second.value !== first.value) && !scoreTooHigh;
    const distinctChoices = featControls.filter(([label, control]) => control.value &&
      (label.startsWith('Rune ') || Object.hasOwn(control.dataset, 'featSpell') || (feat.value !== 'Skill Expert' && Object.hasOwn(control.dataset, 'featNamed'))))
      .map(([, control]) => control.value);
    const repeated = new Set(distinctChoices).size !== distinctChoices.length;
    if (isFeat && repeated) status.textContent = 'Choose a different option for each selection.';
    const complete = Object.entries(featChoices).every(([label, value]) => value || label === 'Imbued spell');
    submit.disabled = !(isFeat ? feat.value && complete && !repeated : method.value && validIncrease);
    return isFeat ? {feat: feat.value, featChoices} : {increases: bonuses};
  }

  function openFeat(trigger) {
    if (!Object.hasOwn(featDetails, feat.value)) return;
    showAdvancementFeat(feat.value, trigger,
      Object.fromEntries(featControls.map(([label, control]) => [label, control.value])));
  }

  viewFeat.onclick = () => openFeat(viewFeat);
  form.addEventListener('change', event => {
    update();
    if (event.target === feat) openFeat(feat);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const choice = update();
    if (submit.disabled) return;
    if (choice.feat && choice.feat !== saved?.feat &&
        !eligibleAdvancementFeats(sheet.fields, key, sheet.spellbook ?? [], sheet.attackReferences ?? []).includes(choice.feat)) {
      status.textContent = 'This character no longer meets the prerequisites for that feat.';
      return;
    }
    const previous = sheet.fields.advancementChoices;
    const spellbook = sheet.spellbook ??= [];
    const previousSpells = [...spellbook];
    const grants = choice.feat ? buildFeatSpells(sheet.fields, key, choice.feat, choice.featChoices) : [];
    spellbook.splice(0, spellbook.length, ...previousSpells.filter(spell => spell.featMilestone !== key), ...grants);
    sheet.fields = {...sheet.fields, advancementChoices: {...previous, [key]: choice}};
    if (!save({requireCurrent: true})) {
      spellbook.splice(0, spellbook.length, ...previousSpells);
      if (previous) sheet.fields.advancementChoices = previous;
      else delete sheet.fields.advancementChoices;
      status.textContent = 'Could not save this choice. Reload the sheet and try again.';
      return;
    }
    for (const name of advancementAbilities) {
      byId(name).dispatchEvent(new Event('ability-adjustment', {bubbles: true}));
    }
    renderClassFeatures();
    document.dispatchEvent(new Event('feat-spells-change'));
    [...document.querySelectorAll('#class-feature-entries summary')]
      .find(summary => summary.parentElement.dataset.feature === key)?.focus();
  });
  update();
}
