// 2014 class resources. Each rule lists its unlock level, pool size, and recovery.
const classResourceRules = {
  artificer: [
    [1, 'Magical Tinkering', ({mod}) => mod('INT'), 'manual'],
    [7, 'Flash of Genius', ({mod}) => mod('INT'), 'long'],
    [11, 'Spell-Storing Item', ({mod}) => Math.max(2, 2 * mod('INT', 0)), 'long']
  ],
  barbarian: [[1, 'Rage', ({level}) =>
    level === 20 ? Infinity : level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2, 'long']],
  cleric: [
    [2, 'Channel Divinity', ({level}) => level >= 18 ? 3 : level >= 6 ? 2 : 1, 'short'],
    [10, 'Divine Intervention', 1, 'manual', 'After a failed attempt, use again after a long rest. After success, wait 7 days.']
  ],
  fighter: [
    [1, 'Second Wind', 1, 'short'],
    [2, 'Action Surge', ({level}) => level >= 17 ? 2 : 1, 'short'],
    [9, 'Indomitable', ({level}) => level >= 17 ? 3 : level >= 13 ? 2 : 1, 'long']
  ],
  monk: [[2, 'Ki Points', ({level}) => level, 'short']],
  paladin: [
    [1, 'Lay on Hands', ({level}) => level * 5, 'long'],
    [1, 'Divine Sense', ({mod}) => Math.max(1, 1 + mod('CHA', -Infinity)), 'long'],
    [3, 'Channel Divinity', 1, 'short'],
    [14, 'Cleansing Touch', ({mod}) => mod('CHA'), 'long']
  ],
  rogue: [[20, 'Stroke of Luck', 1, 'short']],
  warlock: [
    [11, 'Mystic Arcanum (6th level)', 1, 'long'],
    [13, 'Mystic Arcanum (7th level)', 1, 'long'],
    [15, 'Mystic Arcanum (8th level)', 1, 'long'],
    [17, 'Mystic Arcanum (9th level)', 1, 'long'],
    [20, 'Eldritch Master', 1, 'long']
  ],
  wizard: [
    [1, 'Arcane Recovery', 1, 'manual', 'Once per day, after a short rest.'],
    [20, 'Signature Spells · Free cast 1', 1, 'short'],
    [20, 'Signature Spells · Free cast 2', 1, 'short']
  ],
  'blood hunter': [
    [1, 'Blood Maledict', ({level, subclass}) =>
      (level >= 17 ? 4 : level >= 13 ? 3 : level >= 6 ? 2 : 1) +
      Number(level >= 3 && subclass === 'Order of the Ghostslayer'), 'short'],
    [6, 'Brand of Castigation', 1, 'short']
  ]
};

const subclassResourceRules = {
  artificer: {
    Alchemist: [
      [3, 'Experimental Elixir', ({level}) => level >= 15 ? 3 : level >= 6 ? 2 : 1, 'long'],
      [9, 'Restorative Reagents · Lesser Restoration', ({mod}) => mod('INT'), 'long'],
      [15, 'Chemical Mastery · Greater Restoration', 1, 'long'],
      [15, 'Chemical Mastery · Heal', 1, 'long']
    ],
    Armorer: [[3, 'Defensive Field', ({pb}) => pb, 'long', 'Guardian model.'],
      [15, 'Perfected Armor · Guardian', ({pb}) => pb, 'long']],
    Artillerist: [[3, 'Eldritch Cannon · Free creation', 1, 'long']],
    'Battle Smith': [[9, 'Arcane Jolt', ({mod}) => mod('INT'), 'long'],
      [3, 'Steel Defender · Repair', 3, 'manual', 'Three uses per day.']]
  },
  barbarian: {
    'Path of the Ancestral Guardian': [[10, 'Consult the Spirits', 1, 'short']],
    'Path of the Beast': [[10, 'Infectious Fury', ({pb}) => pb, 'long'],
      [14, 'Call the Hunt', ({pb}) => pb, 'long']],
    'Path of Wild Magic': [[3, 'Magic Awareness', ({pb}) => pb, 'long'],
      [6, 'Bolstering Magic', ({pb}) => pb, 'long']],
    'Path of the Zealot': [[10, 'Zealous Presence', 1, 'long']]
  },
  bard: {
    'College of Creation': [[3, 'Performance of Creation · Free use', 1, 'long'],
      [6, 'Animating Performance · Free use', 1, 'long']],
    'College of Eloquence': [[6, 'Universal Speech · Free use', 1, 'long'],
      [14, 'Infectious Inspiration', ({mod}) => mod('CHA'), 'long']],
    'College of Glamour': [[3, 'Enthralling Performance', 1, 'short'],
      [6, 'Mantle of Majesty', 1, 'long'], [14, 'Unbreakable Majesty', 1, 'short']],
    'College of Spirits': [[6, 'Spirit Session', 1, 'long']],
    'College of Whispers': [[3, 'Words of Terror', 1, 'short'],
      [6, 'Mantle of Whispers · Capture shadow', 1, 'short'], [14, 'Shadow Lore', 1, 'long']]
  },
  cleric: {
    'Light Domain': [[1, 'Warding Flare', ({mod}) => mod('WIS'), 'long']],
    'War Domain': [[1, 'War Priest', ({mod}) => mod('WIS'), 'long']],
    'Grave Domain': [[6, 'Sentinel at Death’s Door', ({mod}) => mod('WIS'), 'long']],
    'Order Domain': [[6, 'Embodiment of the Law', ({mod}) => mod('WIS'), 'long']],
    'Peace Domain': [[1, 'Emboldening Bond', ({pb}) => pb, 'long']],
    'Twilight Domain': [[1, 'Eyes of Night · Free sharing', 1, 'long']]
  },
  druid: {
    'Circle of the Land': [[2, 'Natural Recovery', 1, 'long', 'Recover spell slots during a short rest.']],
    'Circle of Dreams': [[2, 'Balm of the Summer Court · Dice', ({level}) => level, 'long'],
      [10, 'Hidden Paths', ({mod}) => mod('WIS'), 'long'], [14, 'Walker in Dreams', 1, 'long']],
    'Circle of the Shepherd': [[2, 'Spirit Totem', 1, 'short'], [14, 'Faithful Summons', 1, 'long']],
    'Circle of Stars': [[2, 'Star Map · Guiding Bolt', ({pb}) => pb, 'long'],
      [6, 'Cosmic Omen', ({pb}) => pb, 'long']],
    'Circle of Wildfire': [[10, 'Cauterizing Flames', ({pb}) => pb, 'long'],
      [14, 'Blazing Revival', 1, 'long']]
  },
  fighter: {
    'Battle Master': [[3, 'Superiority Dice', ({level}) => level >= 15 ? 6 : level >= 7 ? 5 : 4, 'short']],
    'Arcane Archer': [[3, 'Arcane Shot', 2, 'short']],
    Cavalier: [[3, 'Unwavering Mark · Special attack', ({mod}) => mod('STR'), 'long'],
      [7, 'Warding Maneuver', ({mod}) => mod('CON'), 'long']],
    Samurai: [[3, 'Fighting Spirit', 3, 'long'], [18, 'Strength Before Death', 1, 'long']],
    'Echo Knight': [[3, 'Unleash Incarnation', ({mod}) => mod('CON'), 'long'],
      [15, 'Reclaim Potential', ({mod}) => mod('CON'), 'long']],
    'Psi Warrior': [[3, 'Psionic Energy Dice', ({pb}) => 2 * pb, 'long', 'Regain one die with the separate recovery use.'],
      [3, 'Psionic Energy Recovery', 1, 'short']],
    'Rune Knight': [[3, 'Giant’s Might', ({pb}) => pb, 'long'],
      [7, 'Runic Shield', ({pb}) => pb, 'long']],
  },
  monk: {
    'Way of the Open Hand': [[6, 'Wholeness of Body', 1, 'long']],
    'Way of the Ascendant Dragon': [[3, 'Breath of the Dragon · Free uses', ({pb}) => pb, 'long'],
      [6, 'Wings Unfurled', ({pb}) => pb, 'long']]
  },
  ranger: {
    'Horizon Walker': [[3, 'Detect Portal', 1, 'short'], [7, 'Ethereal Step', 1, 'short']],
    'Monster Slayer': [[3, 'Hunter’s Sense', ({mod}) => mod('WIS'), 'long'],
      [11, 'Magic-User’s Nemesis', 1, 'short']],
    'Fey Wanderer': [[11, 'Fey Reinforcements · Free Summon Fey', 1, 'long'],
      [15, 'Misty Wanderer', ({mod}) => mod('WIS'), 'long']],
    Swarmkeeper: [[7, 'Writhing Tide', ({pb}) => pb, 'long'], [15, 'Swarming Dispersal', ({pb}) => pb, 'long']],
    Drakewarden: [[3, 'Drake Companion · Free summon', 1, 'long'],
      [11, 'Drake’s Breath · Free use', 1, 'long']],
  },
  paladin: {
    'Oath of Devotion': [[20, 'Holy Nimbus', 1, 'long']],
    'Oath of the Ancients': [[20, 'Elder Champion', 1, 'long']],
    'Oath of Vengeance': [[20, 'Avenging Angel', 1, 'long']],
    'Oath of the Crown': [[20, 'Exalted Champion', 1, 'long']],
    'Oath of Conquest': [[20, 'Invincible Conqueror', 1, 'long']],
    'Oath of Glory': [[20, 'Living Legend · Free use', 1, 'long']],
    'Oath of the Watchers': [[20, 'Mortal Bulwark · Free use', 1, 'long']],
    Oathbreaker: [[20, 'Dread Lord', 1, 'long']]
  },
  rogue: {
    'Arcane Trickster': [[17, 'Spell Thief', 1, 'long']],
    Inquisitive: [[13, 'Unerring Eye', ({mod}) => mod('WIS'), 'long']],
    Phantom: [[3, 'Wails from the Grave', ({pb}) => pb, 'long']],
    Soulknife: [[3, 'Psionic Energy Dice', ({pb}) => 2 * pb, 'long', 'Regain one die with the separate recovery use.'],
      [3, 'Psionic Energy Recovery', 1, 'short'], [17, 'Rend Mind · Free use', 1, 'long']]
  },
  sorcerer: {
    'Divine Soul': [[1, 'Favored by the Gods', 1, 'short'], [18, 'Unearthly Recovery', 1, 'long']],
    'Shadow Magic': [[1, 'Strength of the Grave', 1, 'long']],
    'Clockwork Soul': [[14, 'Trance of Order · Free use', 1, 'long'],
      [18, 'Clockwork Cavalcade · Free use', 1, 'long']],
    'Aberrant Mind': [[18, 'Warping Implosion · Free use', 1, 'long']],
    'Runechild (HB)': [[1, 'Charged Runes', ({level}) => level, 'long', 'Starts empty. Add charges as you spend sorcery points.', true],
      [6, 'Sigilic Augmentation · Saving throw', 1, 'long'],
      [14, 'Runic Torrent', 1, 'short'], [18, 'Arcane Exemplar', 1, 'long']]
  },
  warlock: {
    'The Archfey': [[1, 'Fey Presence', 1, 'short'], [6, 'Misty Escape', 1, 'short'],
      [14, 'Dark Delirium', 1, 'short']],
    'The Fiend': [[6, 'Dark One’s Own Luck', 1, 'short'], [14, 'Hurl Through Hell', 1, 'long']],
    'The Great Old One': [[6, 'Entropic Ward', 1, 'short']],
    'The Undying': [[6, 'Defy Death', 1, 'long'], [14, 'Indestructible Life', 1, 'short']],
    'The Celestial': [[1, 'Healing Light · Dice', ({level}) => level + 1, 'long'],
      [14, 'Searing Vengeance', 1, 'long']],
    'The Hexblade': [[1, 'Hexblade’s Curse', 1, 'short'], [6, 'Accursed Specter', 1, 'long']],
    'The Fathomless': [[1, 'Tentacle of the Deeps', ({pb}) => pb, 'long'],
      [10, 'Grasping Tentacles · Free cast', 1, 'long'], [14, 'Fathomless Plunge', 1, 'short']],
    'The Genie': [[1, 'Bottled Respite', 1, 'long'], [14, 'Limited Wish', 1, 'manual', 'Recovers after 1d4 long rests.']],
    'The Undead': [[1, 'Form of Dread', ({pb}) => pb, 'long'], [10, 'Necrotic Husk · Defy death', 1, 'manual', 'Recovers after 1d4 long rests.'],
      [14, 'Spirit Projection', 1, 'long']]
  },
  wizard: {
    'School of Abjuration': [[2, 'Arcane Ward · Hit points', ({level, mod}) => Math.max(1, 2 * level + mod('INT', -Infinity)), 'long', 'Starts empty. Add hit points when you create or restore the ward.', true]],
    'School of Conjuration': [[6, 'Benign Transposition', 1, 'long', 'Also recharges when you cast a leveled conjuration spell.']],
    'School of Divination': [[2, 'Portent · Rolls', ({level}) => level >= 14 ? 3 : 2, 'long']],
    'School of Illusion': [[10, 'Illusory Self', 1, 'short']],
    'School of Transmutation': [[10, 'Shapechanger · Free Polymorph', 1, 'short'], [14, 'Master Transmuter', 1, 'long']],
    Bladesinging: [[2, 'Bladesong', ({pb}) => pb, 'long']],
    'Chronurgy Magic': [[2, 'Chronal Shift', 2, 'long'], [6, 'Momentary Stasis', ({mod}) => mod('INT'), 'long'],
      [10, 'Arcane Abeyance', 1, 'short']],
    'Graviturgy Magic': [[14, 'Event Horizon · Free use', 1, 'long']],
    'Order of Scribes': [[10, 'Master Scrivener · Scroll', 1, 'long'], [14, 'One with the Word', 1, 'long']]
  },
  'blood hunter': {
    'Order of the Ghostslayer': [[7, 'Aether Walk', ({level}) => level >= 15 ? 2 : 1, 'short']],
    'Order of the Lycan': [[3, 'Hybrid Transformation', ({level}) => level >= 18 ? Infinity : level >= 11 ? 2 : 1, 'short']],
    'Order of the Mutant': [[3, 'Mutagens Created', ({level}) => level >= 15 ? 3 : level >= 7 ? 2 : 1, 'short'],
      [7, 'Strange Metabolism', 1, 'long']],
    'Order of the Profane Soul': [[7, 'Revealed Arcana', 1, 'long'], [15, 'Unsealed Arcana', 1, 'long'],
      [18, 'Soul Eater · Amplify', 1, 'long']]
  }
};

const resourceRecoveryLabels = {short: 'Short or long rest', long: 'Long rest', manual: 'Manual'};

function automaticResourceSettings(fields, id, defaults) {
  return {...defaults, ...fields.automaticResourceSettings?.[id]};
}

function appendAutomaticResourceEditor(card, id, defaults, rerender, keys = ['name', 'maximum', 'recovery', 'resetTo']) {
  card.querySelector(':scope > .automatic-resource-settings')?.remove();
  if (byId('edit-rest-resources')?.getAttribute('aria-pressed') !== 'true') return;
  const settings = sheet.fields.automaticResourceSettings?.[id] ?? {};
  const form = document.createElement('form');
  form.className = 'automatic-resource-settings';
  const controls = {};
  for (const key of keys) {
    const label = document.createElement('label');
    label.textContent = {name: 'Name', maximum: 'Max uses', recovery: 'Recovers on', resetTo: 'Reset to'}[key];
    const control = document.createElement(key === 'recovery' || key === 'resetTo' ? 'select' : 'input');
    if (key === 'recovery') {
      control.add(new Option('Automatic · ' + resourceRecoveryLabels[defaults.recovery], ''));
      for (const [value, text] of Object.entries(resourceRecoveryLabels)) control.add(new Option(text, value));
    } else if (key === 'resetTo') {
      control.add(new Option('Automatic · ' + (defaults.resetTo === 'zero' ? '0' : 'Max uses'), ''));
      control.add(new Option('Max uses', 'max'));
      control.add(new Option('0', 'zero'));
    } else {
      control.placeholder = key === 'name' ? defaults.name :
        'Automatic · ' + (Number.isFinite(defaults.maximum) ? defaults.maximum : 'Unlimited');
      if (key === 'maximum') {
        control.type = 'number';
        control.min = '1';
        control.step = '1';
      }
    }
    control.value = settings[key] ?? '';
    controls[key] = control;
    label.append(control);
    form.append(label);
  }
  const saveButton = document.createElement('button');
  saveButton.textContent = 'Save settings';
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Restore defaults';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'rest-status';
  form.append(saveButton, reset, status);

  function commit(override) {
    const previous = sheet.fields;
    const all = {...previous.automaticResourceSettings};
    if (Object.keys(override).length) all[id] = override;
    else delete all[id];
    sheet.fields = {...previous, automaticResourceSettings: all};
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      status.textContent = 'Settings could not be saved.';
      return;
    }
    rerender();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const override = {...settings};
    for (const [key, input] of Object.entries(controls)) {
      const value = input.value.trim();
      if (!value) delete override[key];
      else if (key === 'maximum') {
        const maximum = Number(value);
        if (!Number.isSafeInteger(maximum) || maximum < 1) {
          status.textContent = 'Enter a positive whole number for max uses.';
          return;
        }
        override.maximum = maximum;
      } else override[key] = value;
    }
    commit(override);
  });
  reset.onclick = () => commit({});
  card.append(form);
}

function earnedFeatureResources(fields) {
  const earned = new Map();
  const classes = characterClasses(fields);
  const pb = proficiencyBonus(classes.reduce((total, row) => total + Number(row.level || 0), 0)) ?? 2;
  const mod = (ability, minimum = 1) => Math.max(minimum,
    adjustedAbilityModifier({...fields, activeWildShape: null}, ability) ?? 0);
  for (const row of classes) {
    const key = row.name.trim().toLowerCase();
    const level = Number(row.level);
    if (!Number.isInteger(level) || level < 1 || level > 20) continue;
    const subclass = row.subclass;
    for (const [rules, origin, sourceKey] of [
      [classResourceRules[key], row.name, key],
      [subclassResourceRules[key]?.[subclass], subclass, key + ':' + subclass]
    ]) {
      for (const [rank, name, uses, recovery, note, empty] of rules ?? []) {
        if (level < rank) continue;
        const id = name === 'Channel Divinity' ? name : sourceKey + ':' + name;
        const maximum = typeof uses === 'function' ? uses({level, pb, mod, subclass}) : uses;
        if (!earned.has(id) || earned.get(id).maximum < maximum) {
          earned.set(id, {id, name, origin, maximum, recovery, note, empty});
        }
      }
    }
  }
  return [...earned.values()].map(rule => {
    const defaults = {...rule, resetTo: rule.empty ? 'zero' : 'max'};
    return {...automaticResourceSettings(fields, rule.id, defaults), defaults};
  });
}

const portentResourceId = 'wizard:School of Divination:Portent · Rolls';

function resourceRecoversOn(recovery, kind) {
  return recovery === 'short' || (kind === 'long' && recovery === 'long');
}

function featureResourceRestChanges(fields, kind) {
  const previous = fields.featureResourceUsage ?? {};
  const usage = {...previous};
  let changed = false;
  for (const {id, recovery, maximum, resetTo, empty} of earnedFeatureResources(fields)) {
    if (!Number.isFinite(maximum) || !resourceRecoversOn(id === portentResourceId ? 'long' : recovery, kind)) continue;
    const resetAmount = id === portentResourceId || (resetTo === 'zero') === Boolean(empty) ? 0 : maximum;
    if ((usage[id] ?? 0) === resetAmount) continue;
    if (resetAmount) usage[id] = resetAmount;
    else delete usage[id];
    changed = true;
  }
  const changes = changed ? {featureResourceUsage: usage} : {};
  if (kind === 'long' && fields.portentDice?.length &&
      earnedFeatureResources(fields).some(({id}) => id === portentResourceId)) changes.portentDice = [];
  return changes;
}

function portentDieAt(fields, index) {
  const die = fields.portentDice?.[index];
  if (die && die.spent === false && die.value === undefined) return null;
  return die ??
    (index < (fields.featureResourceUsage?.[portentResourceId] ?? 0) ? {spent: true} : null);
}

function usePortentDie(index) {
  const previous = sheet.fields;
  const current = portentDieAt(previous, index);
  if (current?.spent) return null;
  const result = current ?
    {...current, spent: true} : {value: Math.floor(Math.random() * 20) + 1, spent: false};
  const dice = [...(previous.portentDice ?? [])];
  dice[index] = result;
  const transfer = automaticSpendTransfer(previous, portentResourceId, 1, result.spent ? 1 : 0);
  return saveResourceSpend(previous, {portentDice: dice}, transfer) ? result : null;
}

function renderPortentDice(card, resource) {
  const row = document.createElement('div');
  row.className = 'portent-dice';
  const status = document.createElement('div');
  status.setAttribute('role', 'status');

  for (let index = 0; index < Math.min(resource.maximum, 100); index++) {
    const dieButton = document.createElement('button');
    dieButton.type = 'button';

    function display(die) {
      if (!die) dieButton.textContent = 'Roll d20';
      else if (die.spent) dieButton.textContent = die.value === undefined ? 'Spent' : die.value + ' · Spent';
      else dieButton.textContent = 'Spend ' + die.value;
      dieButton.disabled = Boolean(die?.spent);
      dieButton.setAttribute('aria-label', 'Portent die ' + (index + 1) + ': ' + dieButton.textContent);
    }

    display(portentDieAt(sheet.fields, index));
    dieButton.onclick = () => {
      const result = usePortentDie(index);
      if (!result) {
        status.textContent = 'The die could not be saved.';
        return;
      }
      display(result);
      status.textContent = (result.spent ? 'Spent Portent ' : 'Rolled Portent ') + result.value + '.';
      if (result.spent) row.querySelector('button:not(:disabled)')?.focus();
    };
    row.append(dieButton);
  }
  card.append(row, status, 'Dice reset on a long rest.');
  appendAutomaticResourceEditor(card, resource.id, resource.defaults, renderFeatureResources, ['name', 'maximum']);
}

function renderFeatureResources() {
  const list = byId('class-feature-resources');
  if (!list) return;
  const elements = earnedFeatureResources(sheet.fields).map(resource => {
    const {id, name, origin, maximum, recovery, note, empty, defaults} = resource;
    const card = document.createElement('fieldset');
    card.className = 'rest-resource resource-readout';
    const legend = document.createElement('legend');
    legend.textContent = name;
    const source = document.createElement('div');
    source.textContent = origin;
    card.append(legend, source);
    if (id === portentResourceId) {
      renderPortentDice(card, resource);
      mountAutomaticTransfer(card, id);
      return card;
    }
    if (!Number.isFinite(maximum)) {
      card.append('Unlimited uses');
      appendAutomaticResourceEditor(card, id, defaults, renderFeatureResources);
      return card;
    }
    const label = document.createElement('label');
    label.textContent = 'Available';
    const input = document.createElement('input');
    input.className = 'resource-uses-left';
    input.title = 'Use + or − to adjust the value.';
    input.setAttribute('aria-label', name + ' available');
    const read = () => {
      const amount = sheet.fields.featureResourceUsage?.[id] ?? 0;
      return Math.max(0, Math.min(maximum, empty ? amount : maximum - amount));
    };
    input.value = read();
    enableNumericAdjustments(input, 0, {deferInput: true, commitOnBlur: true});
    input.addEventListener('input', () => {
      const amount = numericValue(input.value);
      if (Number.isSafeInteger(amount)) {
        const previous = sheet.fields;
        const available = Math.max(0, Math.min(maximum, amount));
        const usage = {...previous.featureResourceUsage, [id]: empty ? available : maximum - available};
        if (!usage[id]) delete usage[id];
        const current = read();
        const transfer = automaticSpendTransfer(previous, id, current, current - available);
        saveResourceSpend(previous, {featureResourceUsage: usage}, transfer);
      }
      input.value = read();
    });
    label.append(input);
    const summary = document.createElement('div');
    const rest = resourceRecoveryLabels[recovery];
    summary.append('Max uses · ' + maximum, document.createElement('br'), 'Recovers on · ' + rest);
    card.append(label, summary);
    if (note) {
      const detail = document.createElement('div');
      detail.textContent = note;
      card.append(detail);
    }
    appendAutomaticResourceEditor(card, id, defaults, renderFeatureResources);
    mountAutomaticTransfer(card, id);
    return card;
  });
  const rogue = characterClasses(sheet.fields).find(row => row.name.trim().toLowerCase() === 'rogue');
  const rogueLevel = Number(rogue?.level);
  if (Number.isInteger(rogueLevel) && rogueLevel >= 1 && rogueLevel <= 20) {
    const card = document.createElement('fieldset');
    card.className = 'rest-resource resource-readout';
    const legend = document.createElement('legend');
    legend.textContent = 'Sneak Attack';
    const damage = document.createElement('div');
    damage.className = 'sneak-attack-dice';
    damage.textContent = Math.ceil(rogueLevel / 2) + 'd6';
    const frequency = document.createElement('div');
    frequency.textContent = 'Extra damage once per turn on a qualifying hit';
    card.append(legend, damage, frequency);
    elements.push(card);
  }
  list.replaceChildren(...elements);
}
