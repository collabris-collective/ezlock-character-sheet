const byId = id => document.getElementById(id);
const storageKey = 'wayfarer-folio-v1';
const historyKey = storageKey + '-history';
const startingHpRollKey = storageKey + '-starting-hp-roll';
const historyLimit = 50;
let sheet = { fields: {}, references: [] };
let savedSnapshot = null;
let committedSheet = sheet;
let history = {undo: [], redo: [], head: null};
let restoringHistory = false;

function snapshotSignature(snapshot) {
  if (snapshot === null) return null;
  let hash = 0;
  for (let index = 0; index < snapshot.length; index++) {
    hash = Math.imul(hash, 31) + snapshot.charCodeAt(index) | 0;
  }
  return snapshot.length + ':' + hash;
}

try {
  savedSnapshot = localStorage.getItem(storageKey);
  if (savedSnapshot) sheet = JSON.parse(savedSnapshot);
  committedSheet = JSON.parse(JSON.stringify(sheet));
} catch {
  byId('save').textContent = 'Browser storage unavailable';
}

try {
  const savedHistory = JSON.parse(sessionStorage.getItem(historyKey));
  if (savedHistory?.head === snapshotSignature(savedSnapshot)) history = savedHistory;
} catch {
  // The sheet can still be saved when tab history storage is unavailable.
}

function persistHistory() {
  while (true) {
    try {
      sessionStorage.setItem(historyKey, JSON.stringify(history));
      return;
    } catch {
      if (history.undo.length > 1) history.undo.shift();
      else if (history.redo.length > 1) history.redo.shift();
      else {
        try { sessionStorage.removeItem(historyKey); } catch {}
        return;
      }
    }
  }
}

function sheetChanges(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changes = [];
  for (const key of keys) {
    const previous = before[key];
    const current = after[key];
    if (JSON.stringify(previous) === JSON.stringify(current)) continue;
    if (Array.isArray(previous) && Array.isArray(current)) {
      const oldItems = previous.map(item => JSON.stringify(item));
      const newItems = current.map(item => JSON.stringify(item));
      let start = 0;
      while (start < oldItems.length && start < newItems.length && oldItems[start] === newItems[start]) start++;
      let oldEnd = oldItems.length, newEnd = newItems.length;
      while (oldEnd > start && newEnd > start && oldItems[oldEnd - 1] === newItems[newEnd - 1]) {
        oldEnd--;
        newEnd--;
      }
      changes.push({key, start, before: previous.slice(start, oldEnd), after: current.slice(start, newEnd)});
    } else {
      changes.push({key, before: previous, after: current});
    }
  }
  return changes;
}

function save({requireCurrent = false} = {}) {
  if (restoringHistory) return false;
  try {
    const current = localStorage.getItem(storageKey);
    const sameVersion = current === savedSnapshot;
    if (requireCurrent && !sameVersion) return false;
    const snapshot = JSON.stringify(sheet);
    const next = JSON.parse(snapshot);
    const changes = sheetChanges(committedSheet, next);
    if (!changes.length && sameVersion) return true;
    localStorage.setItem(storageKey, snapshot);
    if (!sameVersion) history = {undo: [], redo: [], head: null};
    if (changes.length && sameVersion) {
      history.undo.push(changes);
      if (history.undo.length > historyLimit) history.undo.shift();
      history.redo = [];
    }
    savedSnapshot = snapshot;
    committedSheet = next;
    history.head = snapshotSignature(snapshot);
    persistHistory();
    byId('save').textContent = 'Saved on this device';
    return true;
  } catch {
    byId('save').textContent = 'Changes could not be saved';
    return false;
  }
}

function restoreSheetEdit(direction) {
  const entries = history[direction];
  if (!entries.length || restoringHistory) return;
  const other = direction === 'undo' ? 'redo' : 'undo';
  const version = direction === 'undo' ? 'before' : 'after';
  const changes = entries.at(-1);
  const next = {...committedSheet};
  for (const change of changes) {
    if (change.start !== undefined) {
      const items = [...next[change.key]];
      const replaced = direction === 'undo' ? change.after : change.before;
      items.splice(change.start, replaced.length, ...change[version]);
      next[change.key] = items;
    } else if (Object.hasOwn(change, version)) {
      next[change.key] = change[version];
    } else {
      delete next[change.key];
    }
  }
  try {
    if (localStorage.getItem(storageKey) !== savedSnapshot) {
      history = {undo: [], redo: [], head: null};
      persistHistory();
      window.location.reload();
      return;
    }
    const snapshot = JSON.stringify(next);
    localStorage.setItem(storageKey, snapshot);
    savedSnapshot = snapshot;
    committedSheet = next;
    entries.pop();
    history[other].push(changes);
    history.head = snapshotSignature(snapshot);
    persistHistory();
    restoringHistory = true;
    window.location.reload();
  } catch {
    byId('save').textContent = 'Could not restore this edit';
  }
}

document.addEventListener('keydown', event => {
  if ((!event.ctrlKey && !event.metaKey) || event.altKey || event.isComposing || event.defaultPrevented) return;
  const key = event.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  const direction = key === 'y' || event.shiftKey ? 'redo' : 'undo';
  if (!history[direction].length) return;
  event.preventDefault();
  restoreSheetEdit(direction);
});

function numericValue(value) {
  return String(value).trim() === '' ? NaN : Number(value);
}

function enableNumericAdjustments(input, min, {onSubtract, splitValue, deferInput = false, commitOnBlur = false} = {}) {
  const number = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
  const operations = {
    '+': (base, operand) => base + operand,
    '-': (base, operand) => base - operand,
    '*': (base, operand) => base * operand,
    '/': (base, operand) => base / operand
  };
  let committed = input.value;
  let baseline = committed;
  let pending = false;
  let applying = false;

  input.addEventListener('focus', () => {
    committed = input.value;
    baseline = committed;
  });
  input.addEventListener('input', event => {
    const value = input.value.trim().replace('−', '-');
    const valid = splitValue ? splitValue(value) !== null : number.test(value) && Number.isFinite(Number(value));
    pending = !applying && (deferInput || (value !== '' && !valid));
    if (pending) {
      event.stopImmediatePropagation();
      return;
    }
    committed = value;
    input.value = value;
  });

  function finish() {
    if (!pending) {
      committed = input.value;
      baseline = committed;
      return;
    }
    const value = input.value.trim().replace('−', '-');
    const operator = value[0];
    const operandText = value.slice(1);
    let result = NaN;
    let suffix = '';
    if (deferInput && number.test(value)) {
      result = Number(value);
    } else if (operator === '=' && number.test(operandText.replace(/^[+-]/, ''))) {
      result = Number(operandText);
    } else if (Object.hasOwn(operations, operator) && number.test(operandText)) {
      const [baseText, modifier = ''] = splitValue?.(baseline) ?? [baseline];
      const base = Number(baseText || 0);
      suffix = modifier;
      const operand = Number(operandText);
      result = operations[operator](base, operand);
      if (operator === '-' && onSubtract && Number.isFinite(result)) {
        result = onSubtract(base, operand);
      }
      if (Number.isFinite(result)) {
        if (min !== undefined) result = Math.max(min, result);
        if (input.max !== '') result = Math.min(Number(input.max), result);
      }
    }
    pending = false;
    if (!Number.isFinite(result)) {
      input.value = committed;
    } else {
      committed = String(Number(result.toPrecision(15))) + suffix;
      input.value = committed;
      applying = true;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      applying = false;
      committed = input.value;
    }
    baseline = committed;
  }

  if (commitOnBlur) input.addEventListener('blur', finish);

  input.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const inlineSign = splitValue && (event.key === '+' || event.key === '-');
    if (Object.hasOwn(operations, event.key) && !pending && !inlineSign) {
      event.preventDefault();
      input.value = event.key;
      pending = true;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      finish();
    } else if (event.key === 'Escape' && pending) {
      input.value = committed;
      pending = false;
    }
  });
  input.addEventListener('blur', finish);
}

function field(container, title, key, type, initial = '', min, adjustments) {
  const box = document.createElement('div');
  box.className = 'field';
  const label = document.createElement('label');
  label.textContent = title;
  label.htmlFor = key;
  const input = document.createElement(type === 'area' ? 'textarea' : 'input');
  input.id = key;
  if (type === 'area') input.rows = 4;
  else input.type = type === 'number' ? 'text' : type;
  if (min !== undefined) input.min = min;
  input.value = sheet.fields[key] ?? initial;
  if (type === 'number') {
    input.classList.add('number-field');
    input.title = 'Use +, −, *, or / to adjust the value. Use = to set a signed value.';
    enableNumericAdjustments(input, min, adjustments);
  }
  input.addEventListener('input', () => {
    if (adjustments?.onCommit) {
      adjustments.onCommit(input);
      return;
    }
    sheet.fields[key] = input.value;
    save();
  });
  box.append(label, input);
  container.append(box);
  return {box, input};
}

function spellReferenceUrl(name) {
  const normalized = name?.trim().toLowerCase().replaceAll('’', "'");
  const aliases = {
    "leomund's secret chest": 'secret chest',
    "nystul's magic aura": "arcanist's magic aura"
  };
  const spell = spellCatalog.find(entry => entry.name.toLowerCase().replaceAll('’', "'") ===
    (aliases[normalized] ?? normalized));
  return spell ? 'reference.html?' + new URLSearchParams({category: 'Spells', entry: spell.name}) : '';
}

function webUrl(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid web address');
  return url;
}


const characterHeading = byId('character-heading');
if (characterHeading && sheet.fields.name?.trim()) {
  characterHeading.textContent = sheet.fields.name;
}

window.addEventListener('pageshow', event => {
  if (event.persisted) window.location.reload();
});

function abilityModifier(score) {
  return score === '' ? null : Math.floor((Number(score) - 10) / 2);
}

function abilityAdjustment(fields, key) {
  const value = Number(fields[key]);
  return Number.isSafeInteger(value) ? value : 0;
}

// Wondrous items from the 2014 Basic Rules. Descriptions summarize the item text.
const wondrousItems = {
  'Amulet of Health': {requiresAttunement: true, ability: 'CON',
    description: 'While worn, your Constitution is 19 unless it is already higher.'},
  'Bag of Holding': {weight: 15,
    description: 'An extradimensional bag that holds up to 500 lb. and 64 cubic feet. It weighs 15 lb. when loaded or empty. Retrieving an item takes an action. Overloading or puncturing it destroys it. Keep it out of other extradimensional containers.'},
  'Boots of Elvenkind': {
    description: 'Your footsteps are silent while wearing these boots. You have advantage on Stealth checks made to move silently.'},
  'Boots of Striding and Springing': {requiresAttunement: true, walkingSpeed: 30,
    description: 'Your walking speed is at least 30 feet. Encumbrance and heavy armor do not reduce it. You can jump three times the usual distance, within your remaining movement.'},
  'Bracers of Defense': {requiresAttunement: true, unarmoredAc: 2,
    description: 'Gain +2 AC while wearing the bracers without armor or a shield.'},
  'Broom of Flying': {weight: 3, flight: 'Broom flight 50 ft. (30 ft. over 200 lb.)',
    description: 'Speak its command word to ride the broom. It flies 50 feet per round, or 30 feet if carrying over 200 lb., and supports up to 400 lb. It can travel alone to a familiar destination within 1 mile and be called back from within that distance.'},
  'Cloak of Displacement': {requiresAttunement: true,
    description: 'The cloak projects an illusion that gives attackers disadvantage against you. The effect pauses after you take damage until your next turn begins, and is suppressed while you are incapacitated, restrained, or unable to move.'},
  'Cloak of Elvenkind': {requiresAttunement: true,
    description: 'Raise the hood as an action. While it is up, you have advantage on Stealth checks to hide, and creatures have disadvantage on Perception checks made to see you.'},
  'Cloak of Protection': {requiresAttunement: true, ac: 1, saves: 1,
    description: 'Gain +1 AC and +1 to saving throws while wearing the cloak.'},
  'Decanter of Endless Water': {weight: 2,
    description: 'Unstopper it and speak a command word as an action to release 1, 5, or 30 gallons of fresh or salt water. The 30-gallon geyser can knock a creature prone and deal bludgeoning damage on a failed DC 13 Strength save, or push a light object.'},
  'Eyes of the Eagle': {requiresAttunement: true,
    description: 'While wearing the lenses, you have advantage on Perception checks that rely on sight and can see distant details in clear conditions.'},
  'Gauntlets of Ogre Power': {requiresAttunement: true, ability: 'STR',
    description: 'While worn, your Strength is 19 unless it is already higher.'},
  'Goggles of Night': {darkvision: true,
    description: 'While wearing the goggles, you have darkvision out to 60 feet. If you already have darkvision, extend its range by 60 feet.'},
  'Handy Haversack': {weight: 5,
    description: 'The large compartment holds up to 80 lb. or 8 cubic feet. Each of the two side pouches holds up to 20 lb. or 2 cubic feet. The haversack weighs 5 lb. regardless of contents. Retrieving an item takes an action. Keep it out of other extradimensional containers.'},
  'Hat of Disguise': {requiresAttunement: true,
    description: 'Cast disguise self from the hat at will as an action. The spell ends if you remove the hat.'},
  'Headband of Intellect': {requiresAttunement: true, ability: 'INT',
    description: 'While worn, your Intelligence is 19 unless it is already higher.'},
  'Pearl of Power': {requiresAttunement: true,
    description: 'A spellcaster can use an action and speak the command word to recover an expended spell slot, capped at 3rd level. The pearl recharges at dawn.'},
  'Portable Hole': {
    description: 'Unfold the cloth onto a solid surface to open a 6-foot-wide, 10-foot-deep extradimensional space. Folding it closes the opening with the contents inside. The cloth weighs next to nothing. Keep it out of other extradimensional containers.'},
  'Robe of Useful Items': {
    description: 'Detach a patch as an action to turn it into the object or creature it depicts. Once removed, a patch is spent.'},
  'Slippers of Spider Climbing': {requiresAttunement: true, climbingSpeed: true,
    description: 'Gain a climbing speed equal to your walking speed and move on walls and ceilings with hands free. The slippers do not grip slippery surfaces.'},
  'Winged Boots': {requiresAttunement: true, flightMatchesWalk: true,
    description: 'While worn, the boots grant a flying speed equal to your walking speed for up to 4 hours, spent in increments of at least 1 minute. They recover 2 hours of flight for every 12 hours unused.'},
  'Wings of Flying': {requiresAttunement: true, flight: 'Wings flight 60 ft. when activated',
    description: 'Speak the command word as an action to turn the cloak into wings and gain a 60-foot flying speed for up to 1 hour. After the wings fold away, they recharge in 1d12 hours.'}
};

function wondrousItem(entry) {
  const name = entry.catalogItem ?? entry.title?.trim();
  return Object.hasOwn(wondrousItems, name) ? wondrousItems[name] : undefined;
}

function activeWondrousItems() {
  return (sheet.equipmentReferences ?? []).flatMap(item => {
    const effect = wondrousItem(item);
    return effect && item.equipped === true && item.magical === true &&
      (!(effect.requiresAttunement || item.requiresAttunement) || item.attuned === true) ? [{item, effect}] : [];
  });
}

function abilityImprovementLevels(className) {
  const levels = [4, 8, 12, 16, 19];
  if (className === 'fighter') levels.push(6, 14);
  if (className === 'rogue') levels.push(10);
  return levels;
}

function advancementAbilityBonus(fields, ability) {
  let bonus = 0;
  for (const row of characterClasses(fields)) {
    const name = row.name.trim().toLowerCase();
    for (const rank of abilityImprovementLevels(name)) {
      if (rank > row.level) continue;
      const increase = fields.advancementChoices?.[name + ':' + rank]?.increases?.[ability];
      if (increase === 1 || increase === 2) bonus += increase;
    }
  }
  return bonus;
}

function baseAbilityScore(fields, ability, base = fields[ability] ?? 10) {
  const score = numericValue(base);
  return Number.isFinite(score) ? score + abilityAdjustment(fields, ability + 'ScoreAdjustment') + advancementAbilityBonus(fields, ability) : '';
}

function effectiveMaxHp(fields) {
  const base = numericValue(fields.maxHp ?? '');
  const level = numericValue(fields.level ?? 1);
  if (!Number.isSafeInteger(base) || base < 1 || !Number.isSafeInteger(level) || level < 1) return base;
  const normal = abilityModifier(baseAbilityScore(fields, 'CON'));
  const adjusted = adjustedAbilityModifier({...fields, activeWildShape: null}, 'CON');
  return normal === null || adjusted === null ? base : base + (adjusted - normal) * level;
}

function wildShapeAbility(fields, ability) {
  if (!['STR', 'DEX', 'CON'].includes(ability)) return undefined;
  const form = fields.activeWildShape;
  const value = form?.abilities?.[ability];
  if (Number.isInteger(value) && value > 0) return value;
  // Earlier catalog saves kept the physical scores in the form notes.
  const legacy = form?.notes?.match(new RegExp('· ' + ability + ' (\\d+)'));
  return legacy ? Number(legacy[1]) : undefined;
}

function adjustedAbilityScore(fields, ability, base = fields[ability] ?? 10) {
  const beastScore = wildShapeAbility(fields, ability);
  if (beastScore !== undefined) return beastScore;
  const score = baseAbilityScore(fields, ability, base);
  const hasItem = activeWondrousItems().some(({effect}) => effect.ability === ability);
  return hasItem ? Math.max(score, 19) : score;
}

function adjustedAbilityModifier(fields, ability, base) {
  return abilityModifier(adjustedAbilityScore(fields, ability, base));
}

function proficiencyBonus(level) {
  const total = Number(level);
  return Number.isInteger(total) && total >= 1 && total <= 20
    ? 2 + Math.floor((total - 1) / 4)
    : null;
}

function signedBonus(value) {
  return value === null ? '—' : (value >= 0 ? '+' : '') + value;
}

const equipmentBonusTargets = [
  ['ac', 'Armor Class'], ['weaponAttack', 'This weapon’s attack rolls'],
  ['weaponDamage', 'This weapon’s damage rolls'], ['weaponBoth', 'This weapon’s attack and damage rolls'],
  ['spellAttack', 'Spell attack rolls'], ['spellDc', 'Spell Save DC']
];

function equipmentMagicBonus(item, target) {
  if (!item?.equipped || !item.magical || (item.requiresAttunement && !item.attuned)) return 0;
  const applies = item.magicBonusTarget === target ||
    (item.magicBonusTarget === 'weaponBoth' && ['weaponAttack', 'weaponDamage'].includes(target));
  const amount = item.magicBonusAmount;
  return applies && Number.isSafeInteger(amount) ? amount : 0;
}

function equippedMagicBonus(target) {
  return (sheet.equipmentReferences ?? []).reduce((total, item) => total + equipmentMagicBonus(item, target), 0);
}

function spellAttackKind(spell) {
  const text = String(spell.notes ?? '').replace(/[*_`]/g, '');
  const typed = text.match(/\b(melee|ranged)[\s-]+spell[\s-]+attacks?\b/i);
  if (typed) return typed[1].toLowerCase();
  if (/\b(?:make|roll)\s+(?:an?\s+|one\s+|a separate\s+)?(?:spell[\s-]+attacks?(?:\s+rolls?)?|attack rolls?\s+using\s+your\s+spell[\s-]+attack\s+(?:bonus|modifier))\b/i.test(text)) {
    return 'spell';
  }
}

function isSpellAttack(spell) {
  return Boolean(spellAttackKind(spell)) || spell.isAttack === true;
}

const spellAbilities = {
  str: 'STR', strength: 'STR', dex: 'DEX', dexterity: 'DEX', con: 'CON', constitution: 'CON',
  int: 'INT', intelligence: 'INT', wis: 'WIS', wisdom: 'WIS', cha: 'CHA', charisma: 'CHA'
};

function characterCastingClasses(fields) {
  const abilities = {
    artificer: 'INT', bard: 'CHA', cleric: 'WIS', druid: 'WIS', sorcerer: 'CHA',
    warlock: 'CHA', wizard: 'INT'
  };
  return characterClasses(fields).flatMap(row => {
    const key = row.name.trim().toLowerCase();
    const level = Number(row.level);
    if (!(level >= 1)) return [];
    let ability = Object.hasOwn(abilities, key) ? abilities[key] : undefined;
    if (level >= 2 && key === 'paladin') ability = 'CHA';
    if (level >= 2 && key === 'ranger') ability = 'WIS';
    if (level >= 3 && ((key === 'fighter' && row.subclass === 'Eldritch Knight') ||
        (key === 'rogue' && row.subclass === 'Arcane Trickster'))) ability = 'INT';
    return ability ? [{...row, key, ability}] : [];
  });
}

const startingFeatMilestone = 'starting-feat';

function activeFeatSpell(fields, spell) {
  if (!spell.featMilestone) return true;
  if (spell.featMilestone === startingFeatMilestone) {
    return Boolean(fields.advancementChoices?.[startingFeatMilestone]?.feat);
  }
  const [className, rank] = spell.featMilestone.split(':');
  return characterClasses(fields).some(row => row.name.trim().toLowerCase() === className &&
    Number(row.level) >= Number(rank));
}

function spellCastingAbility(fields, spell = {}) {
  if (spell.castingAbilityOverride === 'NONE') return undefined;
  const override = spellAbilities[spell.castingAbilityOverride?.trim().toLowerCase()];
  if (override) return override;
  const casters = characterCastingClasses(fields);
  const source = spell.learnedFrom?.trim().toLowerCase();
  const match = source && casters.find(entry =>
    entry.key === source || entry.subclass?.trim().toLowerCase() === source);
  if (match) return match.ability;
  const abilities = [...new Set(casters.map(entry => entry.ability))];
  const manual = spellAbilities[fields.castingAbility?.trim().toLowerCase()];
  return source ? manual ?? (abilities.length === 1 ? abilities[0] : undefined) :
    abilities.length === 1 ? abilities[0] : manual;
}

function spellcastingBonus(ability, itemBonus, target) {
  const modifier = ability ? adjustedAbilityModifier(sheet.fields, ability) : null;
  const proficiency = proficiencyBonus(sheet.fields.level ?? 1);
  const item = itemBonus === '' || itemBonus == null ? 0 : numericValue(itemBonus);
  return modifier === null || proficiency === null || !Number.isInteger(item)
    ? null
    : modifier + proficiency + item + equippedMagicBonus(target);
}

const rollModes = {advantage: 'Advantage', straight: 'Straight', disadvantage: 'Disadvantage'};
const rollModeBar = byId('roll-modes');
const rollModeBars = [];

function selectedRollMode() {
  return Object.hasOwn(rollModes, sheet.fields.rollMode) ? sheet.fields.rollMode : 'straight';
}

function updateRollModeBar() {
  const selected = selectedRollMode();
  for (const bar of rollModeBars) {
    for (const button of bar.querySelectorAll(':scope > button[value]')) {
      button.setAttribute('aria-pressed', String(button.value === selected));
    }
  }
}

function mountRollModeBar(bar) {
  rollModeBars.push(bar);
  for (const [mode, label] of Object.entries(rollModes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = mode;
    button.textContent = label;
    button.addEventListener('click', () => {
      const previous = sheet.fields.rollMode;
      if (mode === selectedRollMode()) return;
      sheet.fields.rollMode = mode;
      if (!save()) sheet.fields.rollMode = previous;
      updateRollModeBar();
    });
    bar.append(button);
  }
  updateRollModeBar();
}
if (rollModeBar) mountRollModeBar(rollModeBar);

const classMulticlassRequirements = new Map([
  ['Artificer', 'Intelligence 13'],
  ['Barbarian', 'Strength 13'],
  ['Bard', 'Charisma 13'],
  ['Cleric', 'Wisdom 13'],
  ['Druid', 'Wisdom 13'],
  ['Fighter', 'Strength 13 or Dexterity 13'],
  ['Monk', 'Dexterity 13 and Wisdom 13'],
  ['Paladin', 'Strength 13 and Charisma 13'],
  ['Ranger', 'Dexterity 13 and Wisdom 13'],
  ['Rogue', 'Dexterity 13'],
  ['Sorcerer', 'Charisma 13'],
  ['Warlock', 'Charisma 13'],
  ['Wizard', 'Intelligence 13']
]);

function characterClasses(fields) {
  const name = fields.class?.trim();
  return fields.classes ?? (name ? [{name, level: fields.level ?? 1}] : []);
}

// 2014 multiclass slots, also used by full casters at their class level.
const castingSlotTable = [
  [], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2],
  [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]
];
const fullCastingClasses = new Set(['bard', 'cleric', 'druid', 'sorcerer', 'wizard']);

function spellSlotMaximums(fields) {
  const casting = [];
  let pact = {level: 0, maximum: 0};
  for (const entry of characterClasses(fields)) {
    const key = entry.name.trim().toLowerCase();
    const level = Number(entry.level);
    if (!Number.isInteger(level) || level < 1 || level > 20) continue;
    if (fullCastingClasses.has(key)) casting.push({level, divisor: 1});
    if (key === 'artificer') casting.push({level, divisor: 2, roundUp: true});
    if ((key === 'paladin' || key === 'ranger') && level >= 2) casting.push({level, divisor: 2});
    if (level >= 3 && ((key === 'fighter' && entry.subclass === 'Eldritch Knight') ||
        (key === 'rogue' && entry.subclass === 'Arcane Trickster'))) {
      casting.push({level, divisor: 3});
    }
    if (key === 'warlock') {
      pact = {
        level: Math.min(5, Math.ceil(level / 2)),
        maximum: 1 + Number(level >= 2) + Number(level >= 11) + Number(level >= 17)
      };
    }
  }
  const casterLevel = casting.reduce((sum, {level, divisor, roundUp}) =>
    sum + (roundUp || casting.length === 1 ? Math.ceil(level / divisor) : Math.floor(level / divisor)), 0);
  return {regular: castingSlotTable[Math.min(20, casterLevel)], pact};
}

function availableSpellSlots(fields, key, maximum) {
  const amount = numericValue(fields[key] ?? '');
  return Number.isSafeInteger(amount) ? Math.min(maximum, Math.max(0, amount)) : maximum;
}

const sorceryConversionCosts = [2, 3, 5, 6, 7];

function sorceryPointMaximum(fields) {
  const sorcerer = characterClasses(fields).find(entry => entry.name.trim().toLowerCase() === 'sorcerer');
  const level = Number(sorcerer?.level);
  return Number.isInteger(level) && level >= 1 && level <= 20 ?
    automaticResourceSettings(fields, 'sorcery-points', {maximum: level}).maximum : 0;
}

function regularSlotMaximum(fields, base, level) {
  return (base[level - 1] ?? 0) + (sorceryPointMaximum(fields) ? fields.createdSpellSlots?.[level] ?? 0 : 0);
}

function convertSorcery(fields, base, level, direction) {
  const cost = sorceryConversionCosts[level - 1];
  const maximum = sorceryPointMaximum(fields);
  if (!maximum || !cost || !['to-points', 'to-slot'].includes(direction)) return 'Choose a conversion.';
  const points = availableSpellSlots(fields, 'sorceryPoints', maximum);
  const key = 'slots' + level + 'Available';
  const slotMaximum = regularSlotMaximum(fields, base, level);
  const slots = availableSpellSlots(fields, key, slotMaximum);
  if (direction === 'to-points') {
    if (!slots) return 'No slots of that level are available.';
    if (points + cost > maximum) return 'This conversion would exceed your Sorcery Points maximum.';
    return {[key]: String(slots - 1), sorceryPoints: String(points + cost)};
  }
  if (points < cost) return 'You need ' + cost + ' Sorcery Points.';
  return {
    [key]: String(slots + 1),
    sorceryPoints: String(points - cost),
    createdSpellSlots: {...fields.createdSpellSlots, [level]: Math.max(slots + 1, slotMaximum) - (base[level - 1] ?? 0)}
  };
}

let editingRestResources = false;

function sorcerySpendTransfer(fields, resources, current, amount) {
  return planResourceTransfer(fields, resources, null, current, amount, fields.sorceryTransferTo, 'sorcery');
}

function renderSorceryResource() {
  const section = byId('sorcery-resource');
  if (!section) return;
  const maximum = sorceryPointMaximum(sheet.fields);
  section.hidden = !maximum;
  const points = availableSpellSlots(sheet.fields, 'sorceryPoints', maximum);
  byId('resource-sorcery-points').value = points;
  const conversion = byId('conversion-points');
  if (conversion) conversion.textContent = points + ' / ' + maximum;
  byId('resource-sorcery-points').max = maximum;
  byId('resource-sorcery-maximum').textContent = maximum;
  byId('sorcery-recovery-display').textContent = sheet.fields.sorceryRecharge === 'short' ? 'Short or long rest' : 'Long rest';
  if (!byId('sorcery-resource-settings')) return;
  const level = Number(characterClasses(sheet.fields).find(row => row.name.trim().toLowerCase() === 'sorcerer')?.level);
  const defaults = {name: 'Sorcery Points', maximum: level};
  section.querySelector('legend').textContent = automaticResourceSettings(sheet.fields, 'sorcery-points', defaults).name;
  if (maximum) appendAutomaticResourceEditor(section, 'sorcery-points', defaults, renderSorceryResource, ['name', 'maximum']);

  byId('sorcery-recharge').value = sheet.fields.sorceryRecharge ?? 'long';
  byId('sorcery-reset').value = sheet.fields.sorceryReset ?? 'max';
  const transfer = byId('sorcery-transfer-to');
  const resources = sheet.restResources ?? [];
  transfer.replaceChildren();
  if (editingRestResources) {
    transfer.append(resourceTransferControls(resources, -1, sheet.fields.sorceryTransferTo, value => {
      const previous = sheet.fields;
      sheet.fields = {...previous, sorceryTransferTo: value};
      if (save({requireCurrent: true})) return true;
      sheet.fields = previous;
      restStatus.textContent = 'Could not save transfer destinations.';
      return false;
    }, {sourceId: 'sorcery'}));
  }
}

const sorceryResourceInput = byId('resource-sorcery-points');
if (sorceryResourceInput) {
  renderSorceryResource();
  enableNumericAdjustments(sorceryResourceInput, 0, {deferInput: true, commitOnBlur: true});
  sorceryResourceInput.addEventListener('input', () => {
    const maximum = sorceryPointMaximum(sheet.fields);
    const amount = numericValue(sorceryResourceInput.value);
    if (Number.isSafeInteger(amount)) {
      const previous = sheet.fields;
      const resources = sheet.restResources ?? [];
      const current = availableSpellSlots(previous, 'sorceryPoints', maximum);
      const next = Math.min(maximum, Math.max(0, amount));
      const updated = sorcerySpendTransfer(previous, resources, current, current - next);
      saveResourceSpend(previous, {sorceryPoints: String(next)}, updated);
    }
    renderSorceryResource();
  });
  for (const [id, key] of [['sorcery-recharge', 'sorceryRecharge'], ['sorcery-reset', 'sorceryReset']]) {
    const select = byId(id);
    select?.addEventListener('change', () => {
      const previous = sheet.fields;
      sheet.fields = {...previous, [key]: select.value};
      if (!save({requireCurrent: true})) sheet.fields = previous;
      renderSorceryResource();
    });
  }
  document.addEventListener('input', event => {
    if (event.target.id === 'level') renderSorceryResource();
  });
}

function bardicInspirationRules(fields) {
  const bard = characterClasses(fields).find(row => row.name.trim().toLowerCase() === 'bard');
  const level = Number(bard?.level);
  if (!Number.isInteger(level) || level < 1 || level > 20) return null;
  const defaults = {
    name: 'Bardic Inspiration', maximum: Math.max(1, adjustedAbilityModifier(fields, 'CHA') ?? 0),
    recovery: level >= 5 ? 'short' : 'long', resetTo: 'max'
  };
  return {...automaticResourceSettings(fields, 'bardic-inspiration', defaults), defaults,
    die: level >= 15 ? 12 : level >= 10 ? 10 : level >= 5 ? 8 : 6};

}

const bardicInspirationInput = byId('bardic-inspiration-uses');

function renderBardicInspiration() {
  if (!bardicInspirationInput) return;
  const rules = bardicInspirationRules(sheet.fields);
  byId('bardic-inspiration-resource').hidden = !rules;
  if (!rules) return;
  const {maximum, die, recovery, name, defaults} = rules;
  const section = byId('bardic-inspiration-resource');
  section.querySelector('legend').textContent = name;
  appendAutomaticResourceEditor(section, 'bardic-inspiration', defaults, renderBardicInspiration);
  mountAutomaticTransfer(section, 'bardic-inspiration');
  const spent = Math.max(0, sheet.fields.bardicInspirationSpent ?? 0);
  bardicInspirationInput.value = Math.max(0, maximum - spent);
  byId('bardic-inspiration-maximum').textContent = maximum;
  byId('bardic-inspiration-die').textContent = 'd' + die;
  byId('bardic-inspiration-recovery').textContent = resourceRecoveryLabels[recovery];
}

if (bardicInspirationInput) {
  enableNumericAdjustments(bardicInspirationInput, 0, {deferInput: true, commitOnBlur: true});
  bardicInspirationInput.addEventListener('input', () => {
    const rules = bardicInspirationRules(sheet.fields);
    const amount = numericValue(bardicInspirationInput.value);
    if (rules && Number.isSafeInteger(amount)) {
      const previous = sheet.fields;
      const available = Math.max(0, Math.min(rules.maximum, amount));
      const current = Math.max(0, rules.maximum - (previous.bardicInspirationSpent ?? 0));
      const transfer = automaticSpendTransfer(previous, 'bardic-inspiration', current, current - available);
      saveResourceSpend(previous, {bardicInspirationSpent: rules.maximum - available}, transfer);
    }
    renderBardicInspiration();
  });
  byId('level')?.addEventListener('input', renderBardicInspiration);
  byId('CHA')?.addEventListener('ability-adjustment', renderBardicInspiration);
  document.addEventListener('input', event => {
    if (event.target.id === 'CHA') renderBardicInspiration();
  });
  document.addEventListener('sheet-rest', renderBardicInspiration);
  renderBardicInspiration();
}

function wildShapeRules(fields) {
  const druid = characterClasses(fields).find(row => row.name.trim().toLowerCase() === 'druid');
  const level = Number(druid?.level);
  if (!Number.isInteger(level) || level < 2 || level > 20) return null;
  const moon = druid.subclass === 'Circle of the Moon';
  const defaults = {name: 'Wild Shape', maximum: level === 20 ? Infinity : 2, recovery: 'short', resetTo: 'max'};
  return {
    ...automaticResourceSettings(fields, 'wild-shape', defaults), defaults,
    cr: moon ? Math.max(1, Math.floor(level / 3)) : level >= 8 ? 1 : level >= 4 ? 0.5 : 0.25,
    canSwim: level >= 4,
    canFly: level >= 8,
    movement: level < 4 ? 'No swimming or flying speed' : level < 8 ? 'No flying speed' : 'Swimming and flying allowed',
    hours: Math.floor(level / 2)
  };
}

function wildShapeCR(cr) {
  return ({0.125: '⅛', 0.25: '¼', 0.5: '½'})[cr] ?? String(cr);
}

const wildShapeInput = byId('wild-shape-uses');
function renderWildShapeResource() {
  if (!wildShapeInput) return;
  const rules = wildShapeRules(sheet.fields);
  byId('wild-shape-resource').hidden = !rules;
  if (!rules) return;
  byId('wild-shape-limits').textContent = 'Max CR ' + wildShapeCR(rules.cr) + ' · ' + rules.movement +
    ' · Up to ' + rules.hours + (rules.hours === 1 ? ' hour' : ' hours') + ' per use';
  const section = byId('wild-shape-resource');
  section.querySelector('legend').textContent = rules.name;
  appendAutomaticResourceEditor(section, 'wild-shape', rules.defaults, renderWildShapeResource);
  const summary = byId('wild-shape-recovery');
  summary.replaceChildren('Max uses · ' + rules.maximum, document.createElement('br'),
    'Recovers on · ' + resourceRecoveryLabels[rules.recovery]);
  const unlimited = rules.maximum === Infinity;
  byId('wild-shape-available').hidden = unlimited;
  byId('wild-shape-recovery').hidden = unlimited;
  byId('wild-shape-unlimited').hidden = !unlimited;
  if (unlimited) {
    section.querySelector(':scope > .resource-transfer-destination')?.remove();
    return;
  }
  mountAutomaticTransfer(section, 'wild-shape');
  wildShapeInput.max = rules.maximum;
  wildShapeInput.value = availableSpellSlots(sheet.fields, 'wildShapeUses', rules.maximum);
}

if (wildShapeInput) {
  enableNumericAdjustments(wildShapeInput, 0, {deferInput: true, commitOnBlur: true});
  wildShapeInput.addEventListener('input', () => {
    const rules = wildShapeRules(sheet.fields);
    const amount = numericValue(wildShapeInput.value);
    if (rules && Number.isSafeInteger(amount)) {
      const previous = sheet.fields;
      const value = String(Math.min(rules.maximum, Math.max(0, amount)));
      const current = availableSpellSlots(previous, 'wildShapeUses', rules.maximum);
      const transfer = automaticSpendTransfer(previous, 'wild-shape', current, current - Number(value));
      saveResourceSpend(previous, {wildShapeUses: value}, transfer);
    }
    renderWildShapeResource();
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'level') renderWildShapeResource();
  }, true);
  document.addEventListener('sheet-rest', renderWildShapeResource);
  document.addEventListener('wild-shape-change', renderWildShapeResource);
  renderWildShapeResource();
}

const classHitDice = new Map([
  ['artificer', 8], ['barbarian', 12], ['bard', 8], ['cleric', 8], ['druid', 8],
  ['fighter', 10], ['monk', 8], ['paladin', 10], ['ranger', 10], ['rogue', 8],
  ['sorcerer', 6], ['warlock', 8], ['wizard', 6]
]);

function hitDicePool(fields) {
  const pool = new Map();
  for (const entry of characterClasses(fields)) {
    const sides = classHitDice.get(entry.name.trim().toLowerCase());
    const count = Number(entry.level);
    if (sides && Number.isInteger(count) && count >= 1 && count <= 20) {
      pool.set(sides, (pool.get(sides) ?? 0) + count);
    }
  }
  return [...pool].sort(([a], [b]) => b - a);
}

function spentHitDice(fields, sides, total) {
  const spent = fields.hitDiceSpent?.[sides];
  return Number.isSafeInteger(spent) ? Math.max(0, Math.min(spent, total)) : 0;
}

function recoverHitDice(fields) {
  const pool = hitDicePool(fields);
  const total = pool.reduce((sum, [, count]) => sum + count, 0);
  let remaining = Math.max(1, Math.floor(total / 2));
  const spent = {};
  for (const [sides, count] of pool) {
    const used = spentHitDice(fields, sides, count);
    const recovered = Math.min(remaining, used);
    if (used > recovered) spent[sides] = used - recovered;
    remaining -= recovered;
  }
  return spent;
}

function restChanges(fields, resources, kind) {
  const changes = {spendingHitDice: kind === 'short' && hitDicePool(fields).length > 0,
    ...featureResourceRestChanges(fields, kind)};
  if (fields.featSpellUses && Object.keys(fields.featSpellUses).length) {
    const remaining = Object.entries(fields.featSpellUses).filter(([, recharge]) =>
      kind !== 'long' && (typeof recharge === 'string' ? recharge : recharge.recharge) !== 'short');
    if (remaining.length !== Object.keys(fields.featSpellUses).length) {
      changes.featSpellUses = Object.fromEntries(remaining);
    }
  }
  const inspiration = bardicInspirationRules(fields);
  if (inspiration && resourceRecoversOn(inspiration.recovery, kind)) {
    changes.bardicInspirationSpent = inspiration.resetTo === 'zero' ? inspiration.maximum : 0;
  }
  const wildShape = wildShapeRules(fields);
  if (wildShape && Number.isFinite(wildShape.maximum) && resourceRecoversOn(wildShape.recovery, kind)) {
    const available = wildShape.resetTo === 'zero' ? 0 : wildShape.maximum;
    if (availableSpellSlots(fields, 'wildShapeUses', wildShape.maximum) !== available) {
      changes.wildShapeUses = String(available);
    }
  }
  const {regular, pact} = spellSlotMaximums(fields);
  if (pact.maximum) changes.pactSlotsAvailable = String(pact.maximum);
  const maximum = sorceryPointMaximum(fields);
  if (maximum && (kind === 'long' || fields.sorceryRecharge === 'short')) {
    changes.sorceryPoints = String(fields.sorceryReset === 'zero' ? 0 : maximum);
  }
  if (kind === 'long') {
    if (fields.hitDiceSpent && Object.keys(fields.hitDiceSpent).length) changes.hitDiceSpent = recoverHitDice(fields);
    if (fields.createdSpellSlots && Object.keys(fields.createdSpellSlots).length) changes.createdSpellSlots = {};
    const hp = effectiveMaxHp(fields);
    if (Number.isSafeInteger(hp) && hp >= 1) changes.hp = String(hp);
    for (let index = 0; index < 9; index++) {
      const key = 'slots' + (index + 1) + 'Available';
      if (regular[index] || fields.createdSpellSlots?.[index + 1] || Object.hasOwn(fields, key)) changes[key] = String(regular[index] ?? 0);
    }
    if (numericValue(fields.tempHp ?? '') > 0) changes.tempHp = '0';
  }
  const recharged = resources.map(resource => {
    if (resource.recharge === 'short' || (kind === 'long' && resource.recharge === 'long')) {
      return {...resource, current: resource.resetTo === 'zero' ? 0 : resource.maximum};
    }
    return resource;
  });
  return {changes, recharged};
}

const restControls = document.createElement('div');
restControls.className = 'rest-controls';
restControls.setAttribute('role', 'group');
restControls.setAttribute('aria-label', 'Rest');
rollModeBar?.setAttribute('aria-label', 'Roll mode and rest');
rollModeBar?.append(restControls);

const restStatus = document.createElement('span');
restStatus.className = 'rest-status';
restStatus.setAttribute('role', 'status');
rollModeBar?.append(restStatus);

for (const [kind, label] of [['short', 'Short Rest'], ['long', 'Long Rest']]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = () => {
    const previousFields = sheet.fields;
    const previousResources = sheet.restResources;
    const {changes, recharged} = restChanges(previousFields, previousResources ?? [], kind);
    const restored = Object.entries(changes).some(([key, value]) => key !== 'spendingHitDice' && previousFields[key] !== value) ||
      recharged.some((resource, index) => resource.current !== previousResources[index].current);
    sheet.fields = {...previousFields, ...changes};
    if (previousResources) sheet.restResources = recharged;
    if (!save({requireCurrent: true})) {
      sheet.fields = previousFields;
      if (previousResources) sheet.restResources = previousResources;
      restStatus.textContent = 'Rest could not be saved. Reload if the sheet is open in another tab.';
      return;
    }
    for (const [key, value] of Object.entries(changes)) {
      const input = byId(key);
      if (input) input.value = value;
    }
    renderRestResources();
    renderSorceryResource();
    document.dispatchEvent(new Event('sheet-rest'));
    restStatus.textContent = label + (restored ? ' applied.' : ' applied. No resources needed recovery.');
  };
  restControls.append(button);
}

function reportResourceTransfer(message) {
  const status = byId('resource-transfer-status') ?? restStatus;
  status.textContent = message;
}

function saveRestResources(resources) {
  const previous = sheet.restResources;
  const previousFields = sheet.fields;
  if (resources.resourceCredits?.length) {
    sheet.fields = {...previousFields};
    for (const {destination, amount} of resources.resourceCredits) destination.credit(sheet.fields, amount);
  }
  sheet.restResources = resources.resourceCredits ? resources.slice() : resources;
  if (save({requireCurrent: true})) return true;
  sheet.fields = previousFields;
  restStatus.textContent = 'Resource change could not be saved.';
  if (previous === undefined) delete sheet.restResources;
  else sheet.restResources = previous;
  return false;
}


function resourceTransferDestinations(value) {
  return [...new Set(String(value ?? '').split(',').filter(index => /^\d+$/.test(index)).map(Number))];
}

function builtInTransferDestinations(fields) {
  const destinations = [];
  function add(id, name, maximum, current, credit) {
    if (Number.isFinite(maximum) && maximum > 0) {
      destinations.push({id, name, maximum, current: Math.max(0, Math.min(maximum, current)), credit});
    }
  }
  const sorcery = sorceryPointMaximum(fields);
  if (sorcery) {
    const {name} = automaticResourceSettings(fields, 'sorcery-points', {name: 'Sorcery Points', maximum: sorcery});
    add('sorcery', name, sorcery, availableSpellSlots(fields, 'sorceryPoints', sorcery), (next, amount) => {
      next.sorceryPoints = String(availableSpellSlots(next, 'sorceryPoints', sorcery) + amount);
    });
  }
  const bard = bardicInspirationRules(fields);
  if (bard) add('bardic-inspiration', bard.name, bard.maximum,
    bard.maximum - (fields.bardicInspirationSpent ?? 0), (next, amount) => {
      next.bardicInspirationSpent = Math.max(0, (next.bardicInspirationSpent ?? 0) - amount);
    });
  const wild = wildShapeRules(fields);
  if (wild && Number.isFinite(wild.maximum)) add('wild-shape', wild.name, wild.maximum,
    availableSpellSlots(fields, 'wildShapeUses', wild.maximum), (next, amount) => {
      next.wildShapeUses = String(availableSpellSlots(next, 'wildShapeUses', wild.maximum) + amount);
    });
  for (const {id, name, maximum, empty} of earnedFeatureResources(fields)) {
    if (id === portentResourceId) {
      const spent = Array.from({length: Math.min(maximum, 100)}, (_, index) => index)
        .filter(index => portentDieAt(fields, index)?.spent);
      add(id, name, maximum, maximum - spent.length, (next, amount) => {
        const dice = [...(next.portentDice ?? [])];
        for (const index of spent.slice(0, amount)) {
          dice[index] = {...portentDieAt(next, index), spent: false};
        }
        next.portentDice = dice;
      });
      continue;
    }
    const usage = fields.featureResourceUsage?.[id] ?? 0;
    add(id, name, maximum, empty ? usage : maximum - usage, (next, amount) => {
      const usage = next.featureResourceUsage?.[id] ?? 0;
      next.featureResourceUsage = {...next.featureResourceUsage,
        [id]: empty ? usage + amount : Math.max(0, usage - amount)};
    });
  }
  return destinations;
}

function resourceTransferControls(resources, from, value, saveDestinations, {sourceId} = {}) {
  const label = document.createElement('label');
  label.className = 'resource-transfer-destination';
  label.textContent = 'Transfer spent uses to';
  const picker = document.createElement('select');
  const choices = [...resources.entries()].filter(([index]) => index !== from);
  for (const resource of builtInTransferDestinations(sheet.fields)) {
    if (resource.id !== sourceId) choices.push([resource.id === 'sorcery' ? 'sorcery' : 'built-in:' + resource.id, resource]);
  }
  picker.add(new Option('No transfer', ''));
  for (const [index, resource] of choices) {
    const option = new Option(resource.name, String(index));
    option.dataset.transferName = index;
    picker.add(option);
  }

  const selected = resourceTransferSelection(value).filter(index =>
    choices.some(([candidate]) => candidate === index));
  let saved = selected.join(',');
  let legacy;
  if (selected.length > 1) {
    legacy = new Option('Multiple destinations (saved setting)', saved);
    legacy.disabled = true;
    picker.add(legacy);
  }
  picker.value = saved;
  picker.addEventListener('change', () => {
    if (editingRestResources && saveDestinations(picker.value)) {
      saved = picker.value;
      legacy?.remove();
    } else picker.value = saved;
  });
  label.append(picker);
  return label;
}

function transferResourceUses(resources, from, destinations, amount) {
  const source = resources[from];
  const indices = [...new Set(destinations)].sort((a, b) => a - b);
  if (!source || !indices.length || indices.some(index => index === from || !resources[index])) {
    return 'Choose at least one other resource.';
  }
  if (!Number.isSafeInteger(amount) || amount < 1) return 'Enter a positive whole number of uses.';
  if (amount > source.current) return 'The source does not have that many uses left.';
  const updated = [...resources];
  let remaining = amount;
  for (const index of indices) {
    const resource = resources[index];
    const credit = Math.min(remaining, Math.max(0, resource.maximum - resource.current));
    if (credit) updated[index] = {...resource, current: resource.current + credit};
    remaining -= credit;
  }
  if (remaining) {
    const capacity = amount - remaining;
    return 'Transfer needs room for ' + amount + ' uses. The selected resources can hold ' + capacity + '.';
  }
  updated[from] = {...source, current: source.current - amount};
  return updated;
}

function resourceTransferSelection(value) {
  const indices = resourceTransferDestinations(value);
  return [...indices, ...new Set(String(value ?? '').split(',').filter(index =>
    index === 'sorcery' || index.startsWith('built-in:')))];
}

function planResourceTransfer(fields, resources, from, current, amount, value, sourceId) {
  if (amount <= 0 || !value) return;
  const selected = resourceTransferSelection(value);
  const destinations = selected.filter(index => index !== from && resources[index]);
  const credits = new Map((resources.resourceCredits ?? []).map(entry => [entry.destination.id, entry]));
  const balances = [...resources];
  const builtIn = builtInTransferDestinations(fields).filter(({id}) =>
    id !== sourceId && selected.includes(id === 'sorcery' ? id : 'built-in:' + id));
  for (const destination of builtIn) {
    destinations.push(balances.length);
    balances.push({...destination, current: destination.current + (credits.get(destination.id)?.amount ?? 0)});
  }
  if (!destinations.length) return;
  const sourceIndex = from ?? balances.length;
  if (from == null) balances.push({current});
  const updated = transferResourceUses(balances, sourceIndex, destinations, amount);
  if (typeof updated === 'string') return updated;
  const result = updated.slice(0, resources.length);
  for (const [index, destination] of builtIn.entries()) {
    const credit = updated[resources.length + index].current - destination.current;
    if (credit) credits.set(destination.id, {destination, amount: credit});
  }
  result.resourceCredits = [...credits.values()];
  return result;
}

function automaticSpendTransfer(fields, id, current, amount, resources = sheet.restResources ?? []) {
  return planResourceTransfer(fields, resources, null, current, amount, fields['resourceTransfer:' + id], id);
}

function refreshBuiltInTransferReadouts() {
  renderSorceryResource();
  renderBardicInspiration();
  renderWildShapeResource();
  renderFeatureResources();
}

function saveResourceSpend(previous, changes, transferred) {
  if (typeof transferred === 'string') {
    reportResourceTransfer(transferred);
    return false;
  }
  const resources = sheet.restResources ?? [];
  sheet.fields = {...previous, ...changes};
  if (!(transferred ? saveRestResources(transferred) : save({requireCurrent: true}))) {
    sheet.fields = previous;
    return false;
  }
  if (transferred) {
    const list = byId('rest-resource-list');
    const names = transferred.filter((resource, index) => resource.current > resources[index].current)
      .map(resource => resource.name);
    for (const [index, resource] of transferred.entries()) {
      resources[index].current = resource.current;
      const input = list?.children[index]?.querySelector('.resource-uses-left');
      if (input) input.value = resource.current;
    }
    sheet.restResources = resources;
    if (transferred.resourceCredits?.length) {
      names.push(...transferred.resourceCredits.map(({destination}) => destination.name));
      refreshBuiltInTransferReadouts();
    }
    if (names.length) reportResourceTransfer('Transferred uses to ' + names.join(', ') + '.');
  }
  return true;
}

function mountAutomaticTransfer(card, id) {
  card.querySelector(':scope > .resource-transfer-destination')?.remove();
  const resources = sheet.restResources ?? [];
  if (!editingRestResources) return;
  const key = 'resourceTransfer:' + id;
  card.append(resourceTransferControls(resources, -1, sheet.fields[key], value => {
    const previous = sheet.fields;
    sheet.fields = {...previous, [key]: value};
    if (save({requireCurrent: true})) return true;
    sheet.fields = previous;
    restStatus.textContent = 'Could not save transfer destinations.';
    return false;
  }, {sourceId: id}));
}

function renderRestResources() {
  const list = byId('rest-resource-list');
  if (!list) return;
  const resources = sheet.restResources ?? [];
  renderSorceryResource();
  renderFeatureResources();
  renderBardicInspiration();
  renderWildShapeResource();
  list.replaceChildren();
  byId('remove-rest-resource').disabled = !resources.length;
  for (const [index, resource] of resources.entries()) {
    const row = document.createElement('fieldset');
    row.className = editingRestResources ? 'rest-resource' : 'rest-resource resource-readout';
    const legend = document.createElement('legend');
    legend.textContent = resource.name;
    row.append(legend);
    const fields = editingRestResources
      ? [['name', 'Name'], ['current', 'Available'], ['recharge', 'Recovers on'], ['maximum', 'Max uses'], ['resetTo', 'Reset to']]
      : [['current', 'Available']];
    for (const [key, title] of fields) {
      const label = document.createElement('label');
      label.textContent = title;
      const input = document.createElement(['recharge', 'resetTo'].includes(key) ? 'select' : 'input');
      const quantity = key === 'current' || key === 'maximum';
      if (key === 'recharge') {
        input.add(new Option('Short or long rest', 'short'));
        input.add(new Option('Long rest', 'long'));
      } else if (key === 'resetTo') {
        input.add(new Option('Max uses', 'max'));
        input.add(new Option('0', 'zero'));
      } else if (key === 'current') {
        input.className = 'resource-uses-left';
        input.title = 'Use +, −, *, or / to adjust the value. Use = to set a value.';
        input.max = resource.maximum;
      } else if (quantity) {
        input.type = 'number';
        input.min = '0';
        input.step = '1';
      }
      input.required = true;
      const savedValue = () => key === 'resetTo' ? resource.resetTo ?? 'max' : resource[key] ?? '';
      input.value = savedValue();
      if (key === 'current') enableNumericAdjustments(input, 0, {deferInput: true, commitOnBlur: true});
      input.addEventListener(key === 'current' ? 'input' : 'change', () => {
        const value = key === 'current' ? numericValue(input.value) :
          quantity ? input.valueAsNumber : input.value.trim();
        if (!input.validity.valid || (quantity && !Number.isSafeInteger(value)) || value === '') {
          input.value = savedValue();
          return;
        }
        const updatedTransfer = key === 'current' && value < resource.current ?
          planResourceTransfer(sheet.fields, resources, index, resource.current,
            resource.current - Math.max(0, value), resource.transferTo) : undefined;
        if (updatedTransfer) {
          const updated = updatedTransfer;
          if (typeof updated === 'string') {
            reportResourceTransfer(updated);
            input.value = savedValue();
            return;
          }
          if (saveRestResources(updated)) {
            const credited = updated.flatMap((entry, position) => entry.current > resources[position].current ? [position] : []);
            for (const position of [index, ...credited]) {
              Object.assign(resources[position], updated[position]);
              list.children[position].querySelector('.resource-uses-left').value = resources[position].current;
            }
            sheet.restResources = resources;
            const names = credited.map(position => resources[position].name);
            if (updated.resourceCredits?.length) {
              names.push(...updated.resourceCredits.map(({destination}) => destination.name));
              refreshBuiltInTransferReadouts();
            }
            reportResourceTransfer('Transferred uses to ' + names.join(', ') + '.');
          }
          input.value = savedValue();
          return;
        }
        const updated = {...resource, [key]: value};
        updated.current = Math.max(0, Math.min(updated.current, updated.maximum));
        const previous = {...resource};
        Object.assign(resource, updated);
        if (!saveRestResources(resources)) {
          Object.assign(resource, previous);
          input.value = savedValue();
          return;
        }
        legend.textContent = resource.name;
        const option = byId('resource-to-remove').options[index + 1];
        if (option) option.textContent = resource.name;
        if (key === 'name') {
          for (const name of document.querySelectorAll('[data-transfer-name="' + index + '"]')) {
            name.textContent = resource.name;
          }
        }
        input.value = updated[key];
        const current = row.querySelector('.resource-uses-left');
        current.max = updated.maximum;
        current.value = updated.current;
      });
      label.append(input);
      row.append(label);
    }
    if (!editingRestResources) {
      const details = document.createElement('div');
      for (const [title, value] of [
        ['Max uses', resource.maximum],
        ['Recovers on', resource.recharge === 'short' ? 'Short or long rest' : 'Long rest']
      ]) {
        const detail = document.createElement('div');
        detail.textContent = title + ' · ' + value;
        details.append(detail);
      }
      row.append(details);
    }
    if (editingRestResources) {
      row.append(resourceTransferControls(resources, index, resource.transferTo, value => {
        const previous = resource.transferTo;
        resource.transferTo = value;
        if (saveRestResources(resources)) return true;
        resource.transferTo = previous;
        return false;
      }));
    }
    list.append(row);
  }
}

const addRestResource = byId('add-rest-resource');
if (addRestResource) {
  const remove = byId('remove-rest-resource');
  const form = byId('remove-resource-form');
  const choice = byId('resource-to-remove');
  const edit = byId('edit-rest-resources');

  function setResourceEditing(editing) {
    editingRestResources = editing;
    byId('sorcery-resource-settings').hidden = !editing;
    edit.setAttribute('aria-pressed', String(editing));
    edit.title = editing ? 'Finish editing resources' : 'Edit resources';
    renderRestResources();
  }

  edit.onclick = () => setResourceEditing(!editingRestResources);

  function closeRemoval(focus = false) {
    form.hidden = true;
    remove.setAttribute('aria-expanded', 'false');
    if (focus) (remove.disabled ? addRestResource : remove).focus();
  }

  remove.onclick = () => {
    const resources = sheet.restResources ?? [];
    choice.replaceChildren(new Option('Choose a resource', ''));
    for (const [index, resource] of resources.entries()) {
      choice.add(new Option(resource.name, String(index)));
    }
    form.hidden = false;
    remove.setAttribute('aria-expanded', 'true');
    choice.focus();
  };
  byId('cancel-remove-resource').onclick = () => closeRemoval(true);
  form.onsubmit = event => {
    event.preventDefault();
    if (!choice.value) return;
    const resources = sheet.restResources ?? [];
    const index = Number(choice.value);
    const remap = value => resourceTransferSelection(value)
      .filter(destination => destination !== index)
      .map(destination => destination > index ? destination - 1 : destination).join(',');
    const remaining = resources.filter((_, position) => position !== index).map(resource =>
      resource.transferTo ? {...resource, transferTo: remap(resource.transferTo)} : resource);
    const previous = sheet.fields;
    const transferKeys = Object.keys(previous).filter(key =>
      key === 'sorceryTransferTo' || key.startsWith('resourceTransfer:'));
    sheet.fields = {...previous};
    for (const key of transferKeys) sheet.fields[key] = remap(previous[key]);
    if (!saveRestResources(remaining)) {
      sheet.fields = previous;
      return;
    }
    renderRestResources();
    closeRemoval(true);
  };

  addRestResource.onclick = () => {
    const resources = sheet.restResources ?? [];
    if (!saveRestResources([...resources, {name: 'New resource', current: 1, maximum: 1, recharge: 'long'}])) return;
    setResourceEditing(true);
    closeRemoval();
    const input = byId('rest-resource-list').lastElementChild.querySelector('input');
    input.focus();
    input.select();
  };
  renderRestResources();
}

function rollD20() {
  const mode = selectedRollMode();
  const first = Math.floor(Math.random() * 20) + 1;
  if (mode === 'straight') return {die: first, breakdown: 'd20 (' + first + ')'};

  const second = Math.floor(Math.random() * 20) + 1;
  const die = mode === 'advantage' ? Math.max(first, second) : Math.min(first, second);
  return {die, breakdown: rollModes[mode] + ' (' + first + ', ' + second + ' → ' + die + ')'};
}

function enablePageSwipes() {
  const tabs = [...document.querySelectorAll('.tabs a[href]')];
  const current = tabs.findIndex(tab => tab.getAttribute('aria-current') === 'page');
  if (current < 0 || tabs.length < 2) return;
  onPageSwipe(direction => {
    const destination = tabs[current + direction];
    if (!destination) return;
    if (document.body.dataset.page === 'character-sheet' && direction === -1) {
      window.location.assign('./?contents=1');
    } else window.location.assign(destination.href);
  });
}

enablePageSwipes();

// Original line emblems for the character classes.
const suppliedClassEmblems = new Set([
  'barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk',
  'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard', 'artificer', 'blood hunter'
]);
const classEmblemToken = document.querySelector('.identity-with-token .token-frame');
if (classEmblemToken) {
  const emblems = document.createElement('div');
  emblems.className = 'class-header-emblems';
  emblems.setAttribute('aria-hidden', 'true');
  const tokenRow = document.createElement('div');
  tokenRow.className = 'token-with-class-emblems';
  classEmblemToken.before(tokenRow);
  tokenRow.append(emblems, classEmblemToken);

  function renderClassEmblem() {
    const classes = characterClasses(sheet.fields)
      .map(({name, level}) => ({key: name.trim().toLowerCase(), level: Number(level)}))
      .filter(entry => suppliedClassEmblems.has(entry.key) && entry.level > 0)
      .sort((left, right) => right.level - left.level);
    const ranks = [...new Set(classes.map(entry => entry.level))];
    emblems.hidden = !classes.length;
    emblems.replaceChildren(...classes.map(({key, level}) => {
      const emblem = document.createElement('span');
      emblem.className = 'class-header-emblem';
      emblem.dataset.class = key;
      const rank = ranks.indexOf(level);
      emblem.toggleAttribute('data-primary', rank === 0);
      const size = Math.pow(0.78, rank);
      emblem.style.setProperty('--emblem-scale', String(size));
      return emblem;
    }));
  }

  document.addEventListener('input', event => {
    if (event.target.id === 'level' || event.target.id === 'class') renderClassEmblem();
  }, true);
  renderClassEmblem();
}
