const castingAbility = byId('castingAbility');
const previousAbility = sheet.fields.castingAbility ?? '';
const normalized = previousAbility.trim().toLowerCase();
const matchingOption = [...castingAbility.options].find(option =>
  option.value.toLowerCase() === normalized || (normalized && option.textContent.toLowerCase() === normalized)
);
if (matchingOption) {
  castingAbility.value = matchingOption.value;
} else {
  castingAbility.add(new Option(previousAbility, previousAbility, true, true));
}

const adjustments = [
  ['Save DC bonus', 'spellDcItemBonus', 'spellDc', 8, String],
  ['Spell attack bonus', 'spellAttackItemBonus', 'spellAttack', 0, signedBonus]
].map(([label, key, output, base, format]) => {
  const {input} = field(byId('spell-item-bonuses'), label, key, 'number', 0);
  input.addEventListener('input', updateCastingStats);
  return {input, output, base, format};
});

function updateCastingStats() {
  const casters = characterCastingClasses(sheet.fields);
  const ability = spellCastingAbility(sheet.fields);
  byId('casting-ability-name').textContent = casters.length
    ? casters.map(entry => entry.name + ' · ' + entry.ability).join(' / ')
    : ability ?? '—';
  for (const {input, output, base, format} of adjustments) {
    const showBonus = candidate => {
      const bonus = spellcastingBonus(candidate, input.value, output === 'spellDc' ? 'spellDc' : 'spellAttack');
      return bonus === null ? '—' : format(base + bonus);
    };
    byId(output).textContent = casters.length > 1
      ? casters.map(entry => entry.name + ' ' + showBonus(entry.ability)).join(' / ')
      : showBonus(ability);
  }
}

let savedCastingOption = castingAbility.value;
castingAbility.addEventListener('change', () => {
  const previous = sheet.fields;
  sheet.fields = {...previous, castingAbility: castingAbility.value};
  if (save({requireCurrent: true})) savedCastingOption = castingAbility.value;
  else {
    sheet.fields = previous;
    castingAbility.value = savedCastingOption;
  }
  updateCastingStats();
});
updateCastingStats();
field(byId('casting-notes'), 'Attacks & Spells Notes (shared with the main sheet)', 'spells', 'area');

const classCastingRestrictions = new Map([
  ['artificer', [1, 'Artificer spells require a focus in hand and have a material component when cast with this feature. Use thieves’ tools or artisan’s tools you are proficient with. From artificer level 2, an item bearing one of your infusions also works. Prepare Intelligence modifier + half your artificer level (rounded down, minimum 1). Rituals must be prepared.']],
  ['bard', [1, 'Learn spells from the bard list unless a feature expands your choices. You can cast a known bard spell as a ritual if it has the ritual tag.']],
  ['cleric', [1, 'Prepare Wisdom modifier + cleric level spells (minimum 1) from the cleric list. Rituals must be prepared. Domain spells are always prepared once granted and do not count toward this limit.']],
  ['druid', [1, 'Prepare Wisdom modifier + druid level spells (minimum 1) from the druid list. Rituals must be prepared. While in Wild Shape, you can maintain concentration on spells you already cast. At druid level 18 you can perform verbal and somatic components in beast form, but you cannot provide material components there until Archdruid allows you to ignore eligible components at level 20.']],
  ['paladin', [2, 'Prepare Charisma modifier + half your paladin level (rounded down, minimum 1) from the paladin list. Oath spells are always prepared once granted and do not count toward this limit.']],
  ['ranger', [2, 'Learn spells from the ranger list unless a feature expands your choices. Choose spells of a level available to your ranger class.']],
  ['sorcerer', [1, 'Learn spells from the sorcerer list unless a feature expands your choices. Choose spells of a level available to your sorcerer class.']],
  ['warlock', [1, 'Pact Magic slots all have the same level and return on a short or long rest. Mystic Arcanum spells have one use each per long rest through that feature and do not expend spell slots.']],
  ['wizard', [1, 'Prepare Intelligence modifier + wizard level spells (minimum 1) from your spellbook. A wizard ritual can be cast from your spellbook even if it is unprepared.']],
  ['barbarian', [1, 'While raging, you cannot cast spells or concentrate on them.']]
]);

const subclassCastingRestrictions = [
  ['rogue', 'Arcane Trickster', 3, 'Choose wizard cantrips, including Mage Hand. At rogue level 3, two of your three leveled spells must be enchantment or illusion. New leveled spells are limited to those schools except the spells learned at levels 8, 14, and 20. The unrestricted choices from levels 3, 8, 14, and 20 can also be replaced with spells from any school.'],
  ['fighter', 'Eldritch Knight', 3, 'Choose wizard cantrips. At fighter level 3, two of your three leveled spells must be abjuration or evocation. New leveled spells are limited to those schools except the spells learned at levels 8, 14, and 20. The unrestricted choices from levels 3, 8, 14, and 20 can also be replaced with spells from any school.'],
  ['blood hunter', 'Order of the Profane Soul', 3, 'Choose from the warlock list up to the slot level shown for your blood hunter level. Use your chosen Hemocraft ability (Intelligence or Wisdom). Pact Magic slots recover on short or long rests.'],
  ['blood hunter', 'Order of the Profane Soul', 7, 'Revealed Arcana grants a patron spell you can cast once per long rest with a Pact Magic slot.'],
  ['blood hunter', 'Order of the Profane Soul', 15, 'Unsealed Arcana grants a patron spell you can cast once per long rest without a spell slot.'],
  ['bard', 'College of Glamour', 6, 'Mantle of Majesty lets you cast Command as a bonus action without slots while the mantle lasts, for up to 1 minute with concentration. The mantle recharges on a long rest.'],
  ['bard', 'College of Spirits', 6, 'Spirit Session grants one divination or necromancy spell from any class. Its level cannot exceed either the number of ritual participants or the highest spell level you can cast. You know it until your next long rest starts.'],
  ['barbarian', 'Path of the Totem Warrior', 3, 'Spirit Seeker grants Beast Sense and Speak with Animals as rituals only.'],
  ['barbarian', 'Path of the Totem Warrior', 10, 'Spirit Walker grants Commune with Nature as a ritual only.'],
  ['sorcerer', 'Runechild', 1, 'When you gain a sorcerer level, you may replace one Runic Magic spell with an abjuration or transmutation spell of the same level from the sorcerer, warlock, or wizard list.'],
  ['sorcerer', 'Aberrant Mind', 1, 'When you gain a sorcerer level, you may replace one Psionic Spells spell with a divination or enchantment spell of the same level from the sorcerer, warlock, or wizard list.'],
  ['sorcerer', 'Clockwork Soul', 1, 'When you gain a sorcerer level, you may replace one Clockwork Magic spell with an abjuration or transmutation spell of the same level from the sorcerer, warlock, or wizard list.'],
  ['artificer', 'Alchemist', 9, 'Restorative Reagents casts Lesser Restoration without preparation or a slot, using alchemist’s supplies as the focus. Uses equal your Intelligence modifier (minimum 1) per long rest.'],
  ['artificer', 'Alchemist', 15, 'Chemical Mastery casts Greater Restoration and Heal once each per long rest without preparation, slots, or material components, using alchemist’s supplies as the focus.']
];

function renderCastingRestrictions() {
  const container = byId('casting-restrictions');
  const classes = characterClasses(sheet.fields);
  const entries = classes.flatMap(({name, level, subclass}) => {
    const key = name.trim().toLowerCase();
    const [minimum, rule] = classCastingRestrictions.get(key) ?? [];
    const subclassName = (subclass ?? '').trim().toLowerCase().replace(/^(?:college of |path of the |order of the )/, '').replace(/ \(hb\)$/, '');
    const entries = level >= minimum ? [[name, rule]] : [];
    for (const [classKey, title, unlock, note] of subclassCastingRestrictions) {
      const titleKey = title.toLowerCase().replace(/^(?:college of |path of the |order of the )/, '');
      if (key === classKey && subclassName === titleKey && level >= unlock) entries.push([subclass, note]);
    }
    return entries;
  });
  container.hidden = !entries.length;
  if (!entries.length) return;

  const heading = document.createElement('h3');
  heading.textContent = 'Class and subclass restrictions';
  const rules = document.createElement('ul');
  for (const [source, note] of entries) {
    const item = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = source + ' — ';
    item.append(label, note);
    rules.append(item);
  }
  container.replaceChildren(heading, rules);
}

renderCastingRestrictions();

const metamagicOptions = [
  'Careful Spell', 'Distant Spell', 'Empowered Spell', 'Extended Spell',
  'Heightened Spell', 'Quickened Spell', 'Subtle Spell', 'Twinned Spell'
];
const sorcererLevel = Number(characterCastingClasses(sheet.fields)
  .find(entry => entry.key === 'sorcerer')?.level ?? 0);
const metamagicChoiceCount = [3, 3, 10, 17].filter(level => sorcererLevel >= level).length;
if (metamagicChoiceCount) {
  const section = byId('metamagic');
  section.hidden = false;
  const choices = byId('metamagic-choices');
  for (let index = 0; index < metamagicChoiceCount; index++) {
    const label = document.createElement('label');
    const select = document.createElement('select');
    label.append('Metamagic ' + (index + 1), select);
    select.add(new Option('Choose an option', ''));
    for (const name of metamagicOptions) select.add(new Option(name, name));
    select.addEventListener('change', () => {
      const previous = sheet.fields;
      const selections = [...(previous.metamagicSelections ?? [])];
      selections[index] = select.value;
      sheet.fields = {...previous, metamagicSelections: selections};
      if (!save({requireCurrent: true})) sheet.fields = previous;
      updateMetamagicChoices();
    });
    choices.append(label);
  }

  function updateMetamagicChoices() {
    const selected = (sheet.fields.metamagicSelections ?? []).slice(0, metamagicChoiceCount);
    const saved = new Set(selected.filter(name => metamagicOptions.includes(name)));
    byId('metamagic-count').textContent = '· ' + saved.size + '/' + metamagicChoiceCount + ' selected';
    byId('metamagic-readout').textContent = [...saved].join(' · ') ||
      'Use the Casting Stats gear to choose Metamagic options.';
    for (const [index, select] of [...choices.querySelectorAll('select')].entries()) {
      select.value = selected[index] ?? '';
      for (const option of select.options) {
        option.disabled = Boolean(option.value) &&
          selected.some((name, position) => position !== index && name === option.value);
      }
    }
  }

  updateMetamagicChoices();
}

const editCastingStats = byId('edit-casting-stats');
editCastingStats.addEventListener('click', () => {
  const editing = editCastingStats.getAttribute('aria-pressed') !== 'true';
  editCastingStats.setAttribute('aria-pressed', String(editing));
  editCastingStats.title = editing ? 'Finish editing casting stats' : 'Edit casting stats';
  byId('casting-ability-editor').hidden = !editing;
  byId('casting-ability-readout').hidden = editing;
  byId('metamagic-choices').hidden = !editing;
  byId('metamagic-readout').hidden = editing;
  byId('magic-bonuses').hidden = !editing;
});

const slotMaximums = spellSlotMaximums(sheet.fields);

function spellLevelSlotLabel(level) {
  const maximum = regularSlotMaximum(sheet.fields, slotMaximums.regular, level);
  const available = availableSpellSlots(sheet.fields, 'slots' + level + 'Available', maximum);
  const pact = slotMaximums.pact;
  if (!pact.maximum || pact.level !== level) return available + '/' + maximum + ' slots';
  const pactAvailable = availableSpellSlots(sheet.fields, 'pactSlotsAvailable', pact.maximum);
  const pactLabel = pactAvailable + '/' + pact.maximum + ' Pact Magic slots';
  return maximum ? available + '/' + maximum + ' slots · ' + pactLabel : pactLabel;
}

function updateRegularSlotVisibility() {
  let hasRegularSlots = false;
  for (let level = 1; level <= 9; level++) {
    const hasSlots = regularSlotMaximum(sheet.fields, slotMaximums.regular, level) > 0;
    byId('slots' + level + 'Available').closest('.slot-level').hidden = !hasSlots;
    hasRegularSlots ||= hasSlots;
  }
  byId('no-regular-spell-slots').hidden = hasRegularSlots;
}

function refreshSpellLevelSlots() {
  updateRegularSlotVisibility();
  for (const group of byId('spellbook').querySelectorAll('.spell-level-group')) {
    const counts = group.querySelector('.spell-level-slots');
    if (counts) counts.textContent = spellLevelSlotLabel(Number(group.dataset.level));
  }
  for (const option of byId('spell-picker-level').options) {
    if (Number(option.value) > 0) {
      option.textContent = 'Level ' + option.value + ' · ' + spellLevelSlotLabel(Number(option.value));
    }
  }
}

function renderSlotRow(table, level, key, maximum, label) {
  const row = byId(table).insertRow();
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.textContent = level;
  row.append(heading);
  addSlotInput(row.insertCell(), label, key, maximum);
  row.insertCell().textContent = maximum;
}

function addSlotInput(container, label, key, maximum) {
  const {box, input} = field(container, label + ' available', key, 'number', String(maximum), 0);
  box.querySelector('label').className = 'sr-only';
  input.max = maximum;
  input.disabled = maximum === 0;
  input.value = availableSpellSlots(sheet.fields, key, maximum);
  input.addEventListener('input', refreshSpellLevelSlots);
  input.addEventListener('blur', () => {
    input.value = availableSpellSlots(sheet.fields, key, Number(input.max));
  });
}

for (let level = 1; level <= 9; level++) {
  const slot = document.createElement('div');
  slot.className = 'slot-level';
  const heading = document.createElement('strong');
  heading.textContent = 'Level ' + level;
  slot.append(heading);
  const maximum = regularSlotMaximum(sheet.fields, slotMaximums.regular, level);
  addSlotInput(slot, 'Level ' + level + ' slots', 'slots' + level + 'Available', maximum);
  const count = document.createElement('span');
  count.id = 'slots' + level + 'Maximum';
  count.textContent = 'Max ' + maximum;
  slot.append(count);
  byId('slots').append(slot);
}
updateRegularSlotVisibility();
if (slotMaximums.pact.maximum) {
  byId('pact-magic').hidden = false;
  renderSlotRow('pact-slots', slotMaximums.pact.level, 'pactSlotsAvailable', slotMaximums.pact.maximum, 'Pact Magic slots');
}

const conversion = byId('sorcery-conversion');
if (sorceryPointMaximum(sheet.fields)) {
  conversion.hidden = false;
  const levelPicker = byId('conversion-level');
  for (const [index, cost] of sorceryConversionCosts.entries()) {
    levelPicker.add(new Option('Level ' + (index + 1) + ' · ' + cost + ' points', String(index + 1)));
  }

  function refreshConversion() {
    renderSorceryResource();
    for (let level = 1; level <= sorceryConversionCosts.length; level++) {
      const key = 'slots' + level + 'Available';
      const input = byId(key);
      const max = regularSlotMaximum(sheet.fields, slotMaximums.regular, level);
      input.max = max;
      input.disabled = !max;
      input.value = availableSpellSlots(sheet.fields, key, max);
      byId('slots' + level + 'Maximum').textContent = 'Max ' + max;
    }
  }

  byId('sorcery-conversion-form').onsubmit = event => {
    event.preventDefault();
    const status = byId('conversion-status');
    const result = convertSorcery(sheet.fields, slotMaximums.regular, Number(levelPicker.value), byId('conversion-direction').value);
    if (typeof result === 'string') {
      status.textContent = result;
      return;
    }
    const previous = sheet.fields;
    const maximum = sorceryPointMaximum(previous);
    const current = availableSpellSlots(previous, 'sorceryPoints', maximum);
    const transferred = sorcerySpendTransfer(previous, sheet.restResources ?? [], current,
      current - Number(result.sorceryPoints));
    if (typeof transferred === 'string') {
      status.textContent = transferred;
      return;
    }
    sheet.fields = {...previous, ...result};
    if (!(transferred ? saveRestResources(transferred) : save({requireCurrent: true}))) {
      sheet.fields = previous;
      status.textContent = 'Could not save the conversion.';
      return;
    }
    refreshConversion();
    refreshSpellLevelSlots();
    status.textContent = 'Converted.';
  };
  document.addEventListener('sheet-rest', refreshConversion);
  refreshConversion();
}

sheet.spellbook ??= [];
const spellCards = new Map();
const spellDrafts = new Map();
const newSpells = new Set();
const editSpells = byId('edit-spells');
const spellColumns = byId('spell-columns');
const spellbookLayout = byId('spellbook');

// Try every break between levels and keep the split with the smallest count difference.
function balancedSpellLevelColumns(counts, columns) {
  let best = [];
  let bestDifference = Infinity;
  let bestSquares = Infinity;
  function split(start, remaining, ends, totals) {
    if (remaining === 1) {
      const loads = [...totals, counts.slice(start).reduce((sum, count) => sum + count, 0)];
      const difference = Math.max(...loads) - Math.min(...loads);
      const squares = loads.reduce((sum, load) => sum + load * load, 0);
      if (difference < bestDifference || (difference === bestDifference && squares < bestSquares)) {
        best = [...ends, counts.length];
        bestDifference = difference;
        bestSquares = squares;
      }
      return;
    }
    let total = 0;
    for (let end = start + 1; end <= counts.length - remaining + 1; end++) {
      total += counts[end - 1];
      split(end, remaining - 1, [...ends, end], [...totals, total]);
    }
  }
  split(0, columns, [], []);
  return best;
}

function balanceSpellLevelLayout() {
  const layout = spellbookLayout.querySelector('.spell-level-layout');
  if (!layout) return;
  const groups = [...layout.querySelectorAll('.spell-level-group')]
    .sort((left, right) => Number(left.dataset.level) - Number(right.dataset.level));
  const visible = groups.filter(group => !group.hidden);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const width = spellbookLayout.clientWidth;
  const fit = width >= 54 * rem ? 3 : width >= 36 * rem ? 2 : 1;
  const columns = Math.min(Number(spellbookLayout.dataset.columns), fit, visible.length || 1);
  const counts = visible.map(group => group.querySelectorAll('.spell-list-entry:not([hidden])').length);
  const ends = balancedSpellLevelColumns(counts, columns);
  const signature = ends.join(',') + ':' + visible.map(group => group.dataset.level).join(',');
  if (layout.dataset.distribution === signature) return;
  layout.dataset.distribution = signature;
  layout.style.setProperty('--spell-columns', columns);
  layout.classList.toggle('has-columns', columns > 1);

  const focused = layout.contains(document.activeElement) ? document.activeElement : null;
  const contents = ends.map((end, index) => {
    const column = document.createElement('div');
    column.className = 'spell-level-column';
    column.append(...visible.slice(ends[index - 1] ?? 0, end));
    return column;
  });
  contents.at(-1).append(...groups.filter(group => group.hidden));
  layout.replaceChildren(...contents);
  focused?.focus({preventScroll: true});
}

function renderSpellColumns() {
  const saved = String(sheet.fields.spellColumns ?? '1');
  const columns = ['1', '2', '3'].includes(saved) ? saved : '1';
  spellColumns.value = columns;
  spellbookLayout.dataset.columns = columns;
  balanceSpellLevelLayout();
}

spellColumns.addEventListener('change', () => {
  const previous = sheet.fields;
  if (spellEditingEnabled() && ['1', '2', '3'].includes(spellColumns.value)) {
    sheet.fields = {...previous, spellColumns: spellColumns.value};
    if (!save({requireCurrent: true})) sheet.fields = previous;
  }
  renderSpellColumns();
});
renderSpellColumns();
const spellbookResizeObserver = new ResizeObserver(balanceSpellLevelLayout);
spellbookResizeObserver.observe(spellbookLayout);

function spellEditingEnabled() {
  return editSpells.getAttribute('aria-pressed') === 'true';
}

function setSpellEditing(editing) {
  byId('spell-columns-setting').hidden = !editing;
  editSpells.setAttribute('aria-pressed', String(editing));
  const label = editing ? 'Finish editing spells' : 'Edit spells';
  editSpells.title = label;
  editSpells.setAttribute('aria-label', label);
}

editSpells.addEventListener('click', () => {
  setSpellEditing(!spellEditingEnabled());
  renderSpells();
});
const spellSchools = ['Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];
const spellDetails = [
  {key: 'school', title: 'School of Magic', labels: ['school', 'school of magic']},
  {key: 'castingTime', title: 'Casting Time', labels: ['casting time'], suggestions: ['1 action', '1 bonus action', '1 reaction', '1 minute', '10 minutes', '1 hour']},
  {key: 'range', title: 'Range', labels: ['range'], suggestions: ['Self', 'Touch', '30 feet', '60 feet', '120 feet', '150 feet', '300 feet', 'Unlimited']},
  {key: 'target', title: 'Target', labels: ['target', 'targets']},
  {key: 'components', title: 'Components', labels: ['components']},
  {key: 'duration', title: 'Duration', labels: ['duration'], suggestions: ['Instantaneous', '1 round', '1 minute', '10 minutes', '1 hour', '8 hours', '24 hours', 'Until dispelled']}
];

for (const {key, suggestions} of spellDetails) {
  if (!suggestions) continue;
  const list = document.createElement('datalist');
  list.id = 'spell-options-' + key;
  list.append(...suggestions.map(value => new Option(value, value)));
  document.body.append(list);
}

function spellFromPastedText(body, {useFirstLineAsName = true} = {}) {
  const lines = body.split(/\r?\n/);
  const clean = line => line.trim().replace(/^#{1,6}\s+|^[-•]\s+/g, '').replace(/\*\*|__|^\*|\*$/g, '').trim();
  const fields = new Map(spellDetails.flatMap(({key, labels}) => labels.map(label => [label, key])));
  for (const [label, key] of [
    ['name', 'name'], ['spell name', 'name'], ['level', 'level'], ['spell level', 'level'],
    ['material', 'material'], ['materials', 'material'], ['material components', 'material'],
    ['concentration', 'concentration'], ['description', 'notes']
  ]) fields.set(label, key);

  function header(line) {
    const colon = line.indexOf(':');
    const label = (colon < 0 ? line : line.slice(0, colon)).trim().toLowerCase();
    return {key: fields.get(label), value: colon < 0 ? '' : line.slice(colon + 1).trim()};
  }

  const spell = {};
  const schools = spellSchools.join('|');
  const schoolAndLevel = new RegExp('^(?:([1-9])(?:st|nd|rd|th)?[ -]+level\\s+(' + schools +
    ')|(' + schools + ')\\s+cantrip|cantrip\\s+(' + schools + '))(?:\\s+\\(ritual\\))?$', 'i');
  let index = lines.findIndex(line => clean(line));
  if (index === -1) return null;
  const firstLine = clean(lines[index]);
  const firstHeader = header(firstLine);
  if (useFirstLineAsName && !schoolAndLevel.test(firstLine) && firstHeader.key !== 'name' &&
      !(firstLine.includes(':') && firstHeader.key)) {
    spell.name = firstLine;
    index++;
  }
  for (; index < lines.length; index++) {
    const line = clean(lines[index]);
    if (!line) continue;
    const combined = line.match(schoolAndLevel);
    if (combined) {
      spell.level = combined[1] ?? '0';
      spell.school = combined[2] ?? combined[3] ?? combined[4];
      continue;
    }
    const {key, value} = header(line);
    if (key === 'notes') {
      spell.notes = [value, ...lines.slice(index + 1)].join('\n').trim();
      break;
    }
    if (key) {
      let detail = value;
      if (!detail) {
        const next = lines.findIndex((line, position) => position > index && line.trim());
        if (next >= 0 && !header(clean(lines[next])).key) {
          detail = clean(lines[next]);
          index = next;
        }
      }
      if (detail && (key !== 'name' || !spell.name)) spell[key] = detail;
      continue;
    }
    break;
  }

  spell.notes ??= lines.slice(index).join('\n').trim();
  // Some references put labeled spell details after the description starts.
  const extractedKeys = new Set([
    'level', 'school', 'castingTime', 'range', 'target', 'components', 'material', 'duration', 'concentration'
  ]);
  spell.notes = spell.notes.split('\n').filter(rawLine => {
    const line = clean(rawLine);
    if (!line.includes(':')) return true;
    const {key, value} = header(line);
    if (!extractedKeys.has(key) || !value) return true;
    if (spell[key] && spell[key] !== value) return true;
    spell[key] = value;
    return false;
  }).join('\n').trim();
  if (spell.level) spell.level = /^cantrip\b/i.test(spell.level) ? '0' :
    spell.level.match(/^(?:level\s+)?([0-9])(?:st|nd|rd|th)?\b/i)?.[1] ?? '';
  if (spell.school) spell.school = spellSchools.find(school => school.toLowerCase() === spell.school.toLowerCase()) ?? spell.school;
  const concentration = spell.concentration;
  delete spell.concentration;
  if (concentration || /^concentration\b/i.test(spell.duration ?? '')) {
    spell.requiresConcentration = !/^(?:no|false|none)\b/i.test(concentration ?? '');
  }
  if (spell.material && !spell.components) spell.components = 'M';
  return spell;
}

function storedSpellDetail(spell, {key, labels}) {
  if (spell[key] != null) return spell[key];
  for (const line of (spell.notes ?? '').split('\n')) {
    const separator = line.indexOf(':');
    if (separator > 0 && labels.includes(line.slice(0, separator).trim().toLowerCase())) {
      return line.slice(separator + 1).trim();
    }
  }
  return '';
}

function renderSpellComponents(spell, value) {
  const components = String(value ?? '');
  const inlineMaterial = components.match(/\((.*)\)\s*$/)?.[1] ?? '';
  const flags = components.replace(/\(.*\)\s*$/, '').toLowerCase();
  const group = document.createElement('fieldset');
  group.className = 'spell-components';
  const legend = document.createElement('legend');
  legend.textContent = 'Components';
  const choices = document.createElement('div');
  choices.className = 'spell-component-choices';
  const materialLabel = document.createElement('label');
  materialLabel.textContent = 'Material components';
  const material = document.createElement('textarea');
  material.rows = 2;
  material.value = spell.material ?? (inlineMaterial || storedSpellDetail(spell, {
    key: 'material', labels: ['material', 'materials', 'material components']
  }));
  materialLabel.append(material);
  material.addEventListener('input', () => {
    spell.material = material.value;
  });

  const checks = [];
  for (const [letter, meaning] of [['V', 'Verbal'], ['S', 'Somatic'], ['M', 'Material']]) {
    const label = document.createElement('label');
    label.className = 'check';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.value = letter;
    check.setAttribute('aria-label', letter + ' (' + meaning + ')');
    check.checked = new RegExp('\\b(?:' + letter + '|' + meaning + ')\\b', 'i').test(flags);
    checks.push(check);
    label.append(check, ' ' + letter);
    choices.append(label);
    check.addEventListener('change', () => {
      spell.components = checks.filter(input => input.checked).map(input => input.value).join(', ');
      if (material.value && spell.material == null) spell.material = material.value;
      materialLabel.hidden = !checks[2].checked;
    });
  }
  materialLabel.hidden = !checks[2].checked;
  group.append(legend, choices, materialLabel);
  return group;
}

function spellRequiresConcentration(spell, duration) {
  return spell.requiresConcentration ?? /^\s*concentration\b/i.test(duration);
}

function formatSpellComponents(spell, value) {
  const components = String(value);
  const flags = components.split('(')[0].trim();
  if (!/\b(?:M|Material)\b/i.test(flags)) return components;
  const material = storedSpellDetail(spell, {key: 'material', labels: ['material', 'materials', 'material components']});
  return material ? flags + ' (' + material + ')' : components;
}

const spellDamageTypes = [
  'Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic',
  'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'
];

function renderSpellAttackEditor(content, spell, description) {
  const toggle = document.createElement('label');
  toggle.className = 'check';
  const attack = document.createElement('input');
  attack.type = 'checkbox';
  attack.checked = isSpellAttack(spell);
  toggle.append(attack, ' Spell attack');

  const details = document.createElement('div');
  const damageLabel = document.createElement('label');
  const damage = document.createElement('input');
  damage.placeholder = 'Auto from description';
  damage.title = 'Enter a fixed damage formula to override automatic damage and scaling.';
  damage.value = spell.damage ?? '';
  damageLabel.append('Spell damage override', damage);

  const typeLabel = document.createElement('label');
  const type = document.createElement('select');
  type.add(new Option('Choose a damage type', ''));
  for (const name of spellDamageTypes) type.add(new Option(name, name));
  type.value = spell.damageType ?? '';
  typeLabel.append('Damage type', type);

  function updateAttackEditor() {
    const kind = spellAttackKind(spell);
    attack.checked = isSpellAttack(spell);
    attack.disabled = Boolean(kind);
    attack.title = kind ? 'Detected from the spell description' : '';
  }
  attack.addEventListener('change', () => {
    spell.isAttack = attack.checked;
    updateAttackEditor();
  });
  description.addEventListener('input', () => {
    spell.notes = description.value;
    updateAttackEditor();
  });
  updateAttackEditor();
  damage.addEventListener('input', () => { spell.damage = damage.value; });
  type.addEventListener('change', () => { spell.damageType = type.value; });
  details.append(damageLabel, typeLabel);
  content.append(toggle, details);
}

function renderSpellInformation(content, spell, showPrepared) {
  const facts = document.createElement('dl');
  facts.className = 'spell-information';
  for (const detail of spellDetails) {
    let value = storedSpellDetail(spell, detail);
    if (detail.key === 'components') value = formatSpellComponents(spell, value);
    if (detail.key === 'duration') {
      const duration = String(value).replace(/^\s*concentration\b[\s,:–—-]*/i, '');
      value = spellRequiresConcentration(spell, value)
        ? (duration ? 'Concentration, ' + duration : 'Concentration')
        : duration;
    }
    if (!value) continue;
    const term = document.createElement('dt');
    term.textContent = detail.title;
    const description = document.createElement('dd');
    description.textContent = value;
    facts.append(term, description);
  }
  const publication = spellPublication(spell);
  if (publication) {
    const term = document.createElement('dt');
    term.textContent = 'Book Source';
    const value = document.createElement('dd');
    value.textContent = publication;
    facts.append(term, value);
  }
  const shownDamage = spellDamageAtLevel(spell, Number(spell.level), sheet.fields.level,
    adjustedAbilityModifier(sheet.fields, spellCastingAbility(sheet.fields, spell)) ?? 0);
  if (isSpellAttack(spell) || shownDamage.length) {
    const term = document.createElement('dt');
    const kind = spellAttackKind(spell);
    term.textContent = kind && kind !== 'spell' ? kind[0].toUpperCase() + kind.slice(1) + ' spell attack' : isSpellAttack(spell) ? 'Spell attack' : 'Damage';
    const value = document.createElement('dd');
    value.textContent = shownDamage.map(({formula, damageType, count, unit}) =>
      [formula, damageType, unit ? 'per ' + unit + ' (' + count + ')' : ''].filter(Boolean).join(' ')
    ).join(' / ') || 'Damage unspecified';
    facts.append(term, value);
  }
  if (showPrepared) {
    const prepared = document.createElement('p');
    prepared.className = 'spell-prepared-status';
    prepared.textContent = spell.prepared ? 'Prepared' : 'Not prepared';
    content.append(prepared);
  }
  if (spell.castingLimit || spell.castingMethod === 'feature') {
    const restriction = document.createElement('p');
    const limit = spell.castingLimit === 'base' ? 'Base spell level only' :
      /^[1-9]$/.test(spell.castingLimit) ? 'Up to level ' + spell.castingLimit : '';
    restriction.textContent = [limit, spell.castingMethod === 'feature' ?
      'Feature only · no spell slot' : ''].filter(Boolean).join(' · ');
    content.append(restriction);
  }
  if ((spell.featMilestone || spell.featureGrant) && (spell.featRecharge || spell.featRestriction)) {
    const restriction = document.createElement('p');
    const recharge = spell.featRecharge === 'short' ? 'short or long rest' : 'long rest';
    const remaining = featureSpellUsesRemaining(sheet.fields, spell);
    const usage = spell.featRecharge
      ? (remaining + (remaining === 1 ? ' free cast available' : ' free casts available')) +
        ' per ' + recharge + (spell.featSlotAllowed ? ' · May also use spell slots' : ' · No spell slot casting') : '';
    restriction.textContent = [usage, spell.featRestriction].filter(Boolean).join('. ');
    content.append(restriction);
  }
  if (facts.childElementCount) content.append(facts);
  if (spell.notes) {
    const description = document.createElement('p');
    description.className = 'profile-entry-text';
    description.textContent = spell.notes;
    content.append(description);
  }
  const catalogSpell = spellCatalogByName.get(spellPublicationKey(spell.name));
  if (catalogSpell?.source === "Xanathar's Guide to Everything" && catalogSpell.notes !== spell.notes) {
    const reference = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Book reference';
    const rules = document.createElement('p');
    rules.className = 'profile-entry-text';
    rules.textContent = catalogSpell.notes;
    reference.append(summary, rules);
    content.append(reference);
  }
}

function renderSpellEditor(content, spell, index, showPrepared, updateSummaryConcentration) {
  const level = document.createElement('select');
  level.add(new Option('Choose a spell level', ''));
  for (let number = 0; number <= 9; number++) {
    level.add(new Option(number === 0 ? 'Cantrip' : 'Level ' + number, String(number)));
  }
  const description = document.createElement('textarea');
  description.rows = 3;
  const fields = [
    ['name', 'Spell name', document.createElement('input'), spell.name],
    ['level', 'Spell level', level, spell.level]
  ];
  if (showPrepared) {
    const prepared = document.createElement('input');
    prepared.type = 'checkbox';
    prepared.className = 'spell-editor-prepared';
    fields.push(['prepared', 'Prepared', prepared, spell.prepared]);
  }
  for (const detail of spellDetails) {
    const {key, title, suggestions} = detail;
    let value = storedSpellDetail(spell, detail);
    if (key === 'components') {
      fields.push([key, title, renderSpellComponents(spell, value)]);
      continue;
    }
    const input = document.createElement(key === 'school' ? 'select' : 'input');
    if (key === 'school') {
      input.add(new Option('Choose a school', ''));
      for (const school of spellSchools) input.add(new Option(school, school));
      value = spellSchools.find(school => school.toLowerCase() === String(value).toLowerCase()) ?? value;
      if (value && !spellSchools.includes(value)) input.add(new Option(value, value));
    } else if (suggestions) {
      input.setAttribute('list', 'spell-options-' + key);
    }
    fields.push([key, title, input, value]);
  }
  fields.push(['notes', 'Description', description, spell.notes]);
  const learnedFrom = document.createElement('input');
  learnedFrom.placeholder = 'e.g. Wizard or Magic Initiate';
  fields.push(['learnedFrom', 'Spell Source', learnedFrom, spell.learnedFrom]);
  const abilityOverride = document.createElement('select');
  abilityOverride.add(new Option('Automatic from spell source', ''));
  for (const option of castingAbility.options) {
    if (option.dataset.ability) abilityOverride.add(new Option(option.textContent, option.dataset.ability));
  }
  fields.push(['castingAbilityOverride', 'Casting ability override', abilityOverride, spell.castingAbilityOverride]);
  const castingLimit = document.createElement('select');
  castingLimit.add(new Option('No limit', ''));
  castingLimit.add(new Option('Base spell level only', 'base'));
  for (let rank = 1; rank <= 9; rank++) {
    castingLimit.add(new Option('Up to level ' + rank, String(rank)));
  }
  fields.push(['castingLimit', 'Casting level limit', castingLimit, spell.castingLimit]);
  const castingMethod = document.createElement('select');
  castingMethod.add(new Option('Normal casting', ''));
  castingMethod.add(new Option('Feature only · no spell slot', 'feature'));
  fields.push(['castingMethod', 'Casting method', castingMethod, spell.castingMethod]);


  if (sorcererLevel >= 3) {
    for (const [key, title] of [
      ['metamagicSave', 'Forces a saving throw'],
      ['metamagicDamage', 'Rolls spell damage'],
      ['metamagicSingle', 'Can target only one creature']
    ]) {
      const select = document.createElement('select');
      for (const [label, value] of [['Detect from spell text', ''], ['Yes', 'yes'], ['No', 'no']]) {
        select.add(new Option(label, value));
      }
      fields.push([key, title, select, spell[key]]);
    }
  }

  for (const [key, title, input, value] of fields) {
    if (key === 'notes') renderSpellAttackEditor(content, spell, description);
    if (key === 'components') {
      content.append(input);
      continue;
    }
    const label = document.createElement('label');
    label.textContent = title;
    if (key === 'prepared') {
      input.checked = Boolean(value);
      label.className = 'check';
    } else input.value = value ?? '';
    label.append(input);
    input.addEventListener('input', () => {
      spell[key] = key === 'prepared' ? input.checked : input.value;
    });
    if (key === 'duration') {
      const block = document.createElement('div');
      const header = document.createElement('div');
      header.className = 'spell-duration-header';
      input.id = 'spell-duration-' + index;
      label.htmlFor = input.id;
      const concentrationLabel = document.createElement('label');
      concentrationLabel.className = 'check';
      const concentration = document.createElement('input');
      concentration.type = 'checkbox';
      concentration.className = 'spell-editor-concentration';
      function updateConcentration() {
        concentration.checked = spellRequiresConcentration(spell, input.value);
        updateSummaryConcentration(concentration.checked);
      }
      updateConcentration();
      input.addEventListener('input', updateConcentration);
      concentration.addEventListener('change', () => {
        spell.requiresConcentration = concentration.checked;
        updateConcentration();
      });
      concentrationLabel.append(concentration, ' Concentration');
      header.append(label, concentrationLabel);
      block.append(header, input);
      content.append(block);
    } else {
      content.append(label);
    }
  }
}

function renderActiveSpells() {
  const list = byId('active-spells');
  list.replaceChildren();
  const ongoing = sheet.fields.activeSpells ?? [];
  const concentration = sheet.fields.concentrating === true;
  const concentrationName = sheet.fields.concentration?.trim();
  const entries = [...ongoing];
  if (concentration) {
    const spell = characterSpellbook().find(entry => spellDisplayName(entry) === concentrationName &&
      spellRequiresConcentration(entry, activeSpellDuration(entry)));
    entries.push({
      name: concentrationName || 'Unnamed spell or effect',
      duration: spell ? activeSpellDuration(spell) : '',
      concentration: true
    });
  }
  if (!entries.length) list.textContent = 'No active spells.';
  for (const [index, entry] of entries.entries()) {
    const row = document.createElement('div');
    row.className = 'active-spell-row';
    const matchingSpells = characterSpellbook().filter(spell =>
      spellDisplayName(spell).toLowerCase() === entry.name.trim().toLowerCase());
    const spell = matchingSpells.find(spell =>
      spellRequiresConcentration(spell, activeSpellDuration(spell)) === Boolean(entry.concentration))
      ?? matchingSpells[0];
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'active-spell-name';
    label.textContent = entry.name;
    label.setAttribute('aria-expanded', 'false');

    const description = document.createElement('p');
    description.id = 'active-spell-description-' + index;
    description.className = 'profile-entry-text active-spell-description';
    description.textContent = spell?.notes?.trim() || 'No description is saved for this spell or effect.';
    description.hidden = true;
    label.setAttribute('aria-controls', description.id);
    label.onclick = () => {
      description.hidden = !description.hidden;
      label.setAttribute('aria-expanded', String(!description.hidden));
    };
    const details = document.createElement('div');
    const duration = entry.duration.replace(/^\s*concentration\b[\s,:–—-]*/i, '');
    details.textContent = [entry.concentration ? 'Concentration' : '', duration].filter(Boolean).join(' · ');
    const end = document.createElement('button');
    end.type = 'button';
    end.className = 'quiet active-spell-end';
    end.textContent = 'End';
    end.setAttribute('aria-label', 'End ' + entry.name);
    end.onclick = () => {
      const previous = sheet.fields;
      sheet.fields = entry.concentration
        ? {...previous, concentrating: false, concentration: ''}
        : {...previous, activeSpells: ongoing.filter((_, position) => position !== index)};
      if (save({requireCurrent: true})) {
        renderActiveSpells();
        (list.querySelector('.active-spell-end') ?? list).focus();
        byId('active-spells-status').textContent = 'Ended ' + entry.name + '.';
      } else {
        sheet.fields = previous;
        byId('active-spells-status').textContent = 'Could not end ' + entry.name + '.';
      }
    };
    row.append(label, end, details, description);
    list.append(row);
  }
  for (const [spell, card] of spellCards) {
    const name = spellDisplayName(spell);
    const concentrating = spellRequiresConcentration(spell, activeSpellDuration(spell));
    const active = concentrating ? concentration && name === concentrationName :
      ongoing.some(entry => entry.name === name);
    card.querySelector('.spell-active').hidden = !active;
  }
}

function activeSpellDuration(spell) {
  return String(storedSpellDetail(spell, spellDetails.find(detail => detail.key === 'duration'))).trim();
}

function applicableMetamagic(spell, castLevel) {
  const detail = key => String(storedSpellDetail(spell, spellDetails.find(entry => entry.key === key))).trim();
  const range = detail('range');
  const target = detail('target');
  const notes = spell.notes ?? '';
  const duration = activeSpellDuration(spell);
  const durationMatch = duration.match(/(\d+)\s*(rounds?|minutes?|hours?|days?|weeks?|months?|years?)\b/i);
  const longDuration = durationMatch
    ? Number(durationMatch[1]) >= (/^round/i.test(durationMatch[2]) ? 10 : 1)
    : /\buntil (?:dispelled|triggered)\b/i.test(duration);
  const savingThrow = spell.metamagicSave ? spell.metamagicSave === 'yes' : /\bsaving throws?\b/i.test(notes);
  const damage = spell.metamagicDamage ? spell.metamagicDamage === 'yes' :
    Boolean(spell.damage?.trim()) || /\b\d+d\d+\b[^.\n]*\bdamage\b/i.test(notes);
  const singleTarget = spell.metamagicSingle ? spell.metamagicSingle === 'yes' :
    /^(?:one|1|a single)\s+(?:\w+\s+)?creature\b/i.test(target) &&
    !/\b(?:additional|second|multiple|other) (?:targets?|creatures?)\b/i.test(notes);
  const eligibility = {
    'Careful Spell': savingThrow,
    'Distant Spell': /^touch\b/i.test(range) || (Number(range.match(/^(\d+)\s*(?:feet|foot|ft\b)/i)?.[1]) >= 5),
    'Empowered Spell': damage,
    'Extended Spell': longDuration,
    'Heightened Spell': savingThrow,
    'Quickened Spell': /^(?:1|one)\s+action\b/i.test(detail('castingTime')),
    'Subtle Spell': true,
    'Twinned Spell': singleTarget && range !== '' && !/^self\b/i.test(range)
  };
  return [...new Set((sheet.fields.metamagicSelections ?? []).slice(0, metamagicChoiceCount))]
    .filter(name => eligibility[name] === true)
    .map(name => ({
      name,
      cost: name === 'Heightened Spell' ? 3 : name === 'Quickened Spell' ? 2 :
        name === 'Twinned Spell' ? Math.max(1, castLevel) : 1
    }));
}

function promptMetamagic(options, points, confirm) {
  const dialog = document.createElement('dialog');
  dialog.className = 'panel metamagic-dialog';
  dialog.setAttribute('aria-labelledby', 'metamagic-prompt-heading');
  const form = document.createElement('form');
  const heading = document.createElement('h2');
  heading.id = 'metamagic-prompt-heading';
  heading.textContent = 'Use Metamagic?';
  const balance = document.createElement('p');
  balance.textContent = 'Sorcery Points available · ' + points;
  const select = document.createElement('select');
  select.add(new Option('Cast without Metamagic', ''));
  const label = document.createElement('label');
  label.append('Metamagic option', select);
  form.append(heading, balance, label);
  for (const option of options.filter(entry => entry.name !== 'Empowered Spell')) {
    select.add(new Option(option.name + ' · ' + option.cost, option.name));
  }
  const empowered = document.createElement('input');
  empowered.type = 'checkbox';
  const hasEmpowered = options.some(entry => entry.name === 'Empowered Spell');
  if (hasEmpowered) {
    const empowerLabel = document.createElement('label');
    empowerLabel.className = 'check';
    empowerLabel.append(empowered, ' Empowered Spell · 1 point');
    form.append(empowerLabel);
  }
  const cast = document.createElement('button');
  cast.type = 'submit';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'quiet';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialog.close();
  const actions = document.createElement('div');
  actions.className = 'ref-actions';
  actions.append(cast, cancel);
  form.append(actions);

  function selection() {
    return options.filter(entry => entry.name === select.value ||
      (entry.name === 'Empowered Spell' && empowered.checked));
  }
  function update() {
    const cost = selection().reduce((sum, entry) => sum + entry.cost, 0);
    cast.disabled = cost > points;
    cast.textContent = cost ? 'Cast · ' + cost + (cost === 1 ? ' point' : ' points') : 'Cast normally';
  }
  form.onchange = update;
  form.onsubmit = event => {
    event.preventDefault();
    if (cast.disabled) return;
    const selected = selection();
    dialog.close();
    confirm(selected);
  };
  dialog.addEventListener('close', () => dialog.remove(), {once: true});
  dialog.append(form);
  document.body.append(dialog);
  update();
  dialog.showModal();
}

function promptSpellSlot(name, slots, onSelect) {
  const dialog = document.createElement('dialog');
  dialog.className = 'panel metamagic-dialog';
  dialog.setAttribute('aria-labelledby', 'spell-slot-prompt-heading');
  const heading = document.createElement('h2');
  heading.id = 'spell-slot-prompt-heading';
  heading.textContent = 'Choose a casting level for ' + name;
  const form = document.createElement('form');
  form.method = 'dialog';
  form.append(heading);
  for (const slot of slots) {
    const button = document.createElement('button');
    button.value = slot.key;
    const source = slot.key === 'pactSlotsAvailable' ? 'Pact Magic' : 'Spellcasting';
    button.textContent = (slot.key === 'feat' ? 'Free cast' : slot.key === 'sorcery' ? '2 Sorcery Points' : source) +
      ' · Level ' + slot.level + ' · ' + slot.available + '/' + slot.maximum;
    form.append(button, ' ');
  }
  const cancel = document.createElement('button');
  cancel.value = '';
  cancel.className = 'quiet';
  cancel.textContent = 'Cancel';
  form.append(cancel);
  dialog.append(form);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (dialog.returnValue) onSelect(dialog.returnValue);
  });
  document.body.append(dialog);
  dialog.showModal();
}

function spellSavingThrows(spell, defaultDc) {
  const text = String(spell.notes ?? '').replace(/[*_]/g, '');
  const saves = new Map();
  const namedSave = /\b(?:DC\s+(\d+)\s+)?(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+saving throws?\b/gi;
  for (const [, fixedDc, ability] of text.matchAll(namedSave)) {
    const label = ability[0].toUpperCase() + ability.slice(1).toLowerCase();
    const dc = fixedDc ?? defaultDc;
    saves.set(label + ':' + dc, {label: label + ' saving throw', dc});
  }
  if (!saves.size && /\bsaving throws?\b/i.test(text)) {
    const fixedDc = text.match(/\bDC\s+(\d+)\s+saving throws?\b/i)?.[1];
    saves.set('generic', {label: 'Saving throw', dc: fixedDc ?? defaultDc});
  }
  return [...saves.values()];
}

function spellFailedSaveEffect(spell) {
  const text = String(spell.notes ?? '').replace(/[*_]/g, '').trim();
  const rules = text.split(/(?:^|\n)\s*At Higher Levels\b/i)[0];
  const sentences = rules.split(/(?<=[.!?])\s+|\n+/).map(line => line.trim()).filter(Boolean);
  const failedSave = /\b(?:on (?:a|the|its) fail(?:ed|ure)|(?:if|when|whenever|that)\b[^.!?]*?\bfails?\b(?:[^.!?]*?\b(?:save|saving throw)\b|,)|\bon a failed (?:save|saving throw)\b)/i;
  const saveOrEffect = /\bsaving throws?\s+or\s+(?!saving throws?\b)/i;
  const continuation = /^(?:while (?:charmed|frightened|restrained|affected|paralyzed)\b|(?:a|the) (?:charmed|frightened|restrained|affected|paralyzed) creature\b)/i;
  const effects = [];
  for (const [index, sentence] of sentences.entries()) {
    if (!failedSave.test(sentence) && !saveOrEffect.test(sentence)) continue;
    const outcome = sentence.replace(/,?\s+or half(?: as much)? damage on a successful (?:one|save|saving throw)\b[^.!?]*/i, '');
    effects.push(outcome);
    for (let next = index + 1; continuation.test(sentences[next] ?? ''); next++) {
      effects.push(sentences[next]);
    }
  }
  if (!effects.length) return rules ? 'Spell description · ' + rules : '';
  // Some saves describe failure by referring to the effect in the surrounding rules.
  if (effects.some(effect => /\b(?:be affected by this spell|suffer (?:the|its) effects?)\b/i.test(effect))) {
    return 'Spell description · ' + rules;
  }
  return 'On a failed save · ' + [...new Set(effects)].join(' ');
}

function spellHalvesDamageOnSave(spell) {
  const text = String(spell.notes ?? '').replace(/[*_]/g, '').replace(/\s+/g, ' ');
  const halfDamage = /\bhalf(?: as much| of (?:the|this))? damage\b/i;
  const successfulSave = /\b(?:successful (?:save|saving throw|one)|succeeds? on (?:the|its|this) (?:save|saving throw))\b/i;
  return text.split(/[.!?]/).some(sentence => halfDamage.test(sentence) && successfulSave.test(sentence));
}

// The 2014 spell formulas that roll healing as part of the cast.
const immediateSpellHealing = new Map([
  ['cure wounds', {dice: 1, sides: 8, scales: true}],
  ['healing word', {dice: 1, sides: 4, scales: true}],
  ['mass cure wounds', {dice: 3, sides: 8, scales: true, perTarget: true}],
  ['mass healing word', {dice: 1, sides: 4, scales: true, perTarget: true}],
  ['prayer of healing', {dice: 2, sides: 8, scales: true, perTarget: true}],
  ['regenerate', {dice: 4, sides: 8, flat: 15}],
  ['life transference', {dice: 4, sides: 8, scales: true, transfersLife: true}]
]);

function rollSpellHealing(spell, castLevel, abilityModifier) {
  const healing = immediateSpellHealing.get(spellDisplayName(spell).toLowerCase());
  if (!healing) return null;
  const {dice, sides, scales, perTarget, transfersLife} = healing;
  const count = dice + (scales ? Math.max(0, castLevel - Number(spell.level)) : 0);
  const modifier = transfersLife ? 0 : healing.flat ?? abilityModifier;
  const rolled = Array.from({length: count}, () => Math.floor(Math.random() * sides) + 1);
  const subtotal = rolled.reduce((sum, die) => sum + die, 0);
  const total = transfersLife ? subtotal * 2 : Math.max(0, subtotal + modifier);
  const adjustment = modifier ? (modifier < 0 ? ' − ' : ' + ') + Math.abs(modifier) : '';
  const result = 'Healing ' + total + (perTarget ? ' per target' : '');
  const secondary = transfersLife ? 'Caster takes ' + subtotal + ' necrotic damage' : undefined;
  const calculation = count + 'd' + sides + ' (' + rolled.join(', ') + ')' +
    (transfersLife ? ' × 2' : adjustment) + ' = ' + total;
  return {result, secondary, calculation, transfersLife};
}

function castSpell(spell, name, status, metamagic, selectedSlot) {
  const level = String(spell.level);
  if (!/^[0-9]$/.test(level)) {
    status.textContent = 'Assign a spell level before casting.';
    return;
  }
  let slotKey;
  let available;
  let castLevel = Number(level);
  const freeCasts = featureSpellUsesRemaining(sheet.fields, spell);
  const featCastAvailable = freeCasts > 0;
  const usingFeat = selectedSlot === 'feat' || Boolean(featCastAvailable && !spell.featSlotAllowed);
  if (spell.featureGrant && spell.castingAbilityOverride === 'NONE') {
    status.textContent = 'Choose the spellcasting ability for this feature above.';
    return;
  }
  if (spell.featRecharge && (usingFeat || !spell.featSlotAllowed) && !featCastAvailable) {
    status.textContent = 'The free cast is spent. Take the required rest to restore it.';
    return;
  }
  const kiId = 'monk:Ki Points';
  const kiSpent = sheet.fields.featureResourceUsage?.[kiId] ?? 0;
  let kiAvailable = 0;
  if (spell.featureKiCost) {
    const ki = earnedFeatureResources(sheet.fields).find(resource => resource.id === kiId);
    kiAvailable = (ki?.maximum ?? 0) - kiSpent;
    if (kiAvailable < spell.featureKiCost) {
      status.textContent = 'Requires ' + spell.featureKiCost + ' available ki points.';
      return;
    }
  }
  const maximum = sorceryPointMaximum(sheet.fields);
  const points = availableSpellSlots(sheet.fields, 'sorceryPoints', maximum);
  const featureSorceryCost = selectedSlot === 'sorcery' ? spell.featureSorceryCost : 0;
  const featureOnly = spell.castingMethod === 'feature' || spell.featRitual || usingFeat || Boolean(featureSorceryCost);
  const usesSlot = level !== '0' && !featureOnly;
  const cap = spell.castingLimit === 'base' ? castLevel :
    /^[1-9]$/.test(spell.castingLimit) ? Number(spell.castingLimit) : 9;
  if (castLevel > cap) {
    status.textContent = 'The casting level limit is below this spell’s base level.';
    return;
  }
  if (usesSlot) {
    const regular = [];
    for (let rank = castLevel; rank <= cap; rank++) {
      const key = 'slots' + rank + 'Available';
      const maximum = regularSlotMaximum(sheet.fields, slotMaximums.regular, rank);
      const remaining = availableSpellSlots(sheet.fields, key, maximum);
      if (remaining) regular.push({key, level: rank, available: remaining, maximum});
    }
    const pact = slotMaximums.pact;
    const pactRemaining = availableSpellSlots(sheet.fields, 'pactSlotsAvailable', pact.maximum);
    const pactSlot = castLevel <= pact.level && pact.level <= cap && pactRemaining
      ? {key: 'pactSlotsAvailable', level: pact.level, available: pactRemaining, maximum: pact.maximum} : null;
    const options = pactSlot ? [...regular, pactSlot] : regular;
    if (featCastAvailable) options.unshift({key: 'feat', level: spell.featureCastLevel ?? castLevel, available: freeCasts, maximum: spell.featureCastMaximum ?? 1});
    if (spell.featureSorceryCost && points >= spell.featureSorceryCost) {
      options.unshift({key: 'sorcery', level: castLevel, available: points, maximum});
    }
    if (!selectedSlot && options.length) {
      promptSpellSlot(name, options, key => castSpell(spell, name, status, undefined, key));
      return;
    }
    const slot = options.find(option => option.key === selectedSlot);
    if (!slot) {
      status.textContent = selectedSlot ? 'The chosen slot is no longer available.' :
        cap === 9 ? 'No level ' + level + ' or higher spell slots available.' :
        'No spell slots available within this spell’s casting level limit.';
      return;
    }
    ({key: slotKey, available, level: castLevel} = slot);
  }

  castLevel = usingFeat ? spell.featureCastLevel ?? castLevel : castLevel;
  if (!metamagic) {
    const options = applicableMetamagic(spell, castLevel);
    if (options.length) {
      promptMetamagic(options, points - featureSorceryCost, selected => castSpell(spell, name, status, selected, selectedSlot ?? (usingFeat ? 'feat' : slotKey)));
      return;
    }
  }
  const cost = (metamagic ?? []).reduce((sum, option) => sum + option.cost, 0);
  if (cost + featureSorceryCost > points) {
    status.textContent = 'Not enough Sorcery Points.';
    return;
  }
  let transferred = sorcerySpendTransfer(sheet.fields, sheet.restResources ?? [], points, cost + featureSorceryCost);
  if (typeof transferred === 'string') {
    status.textContent = transferred;
    return;
  }
  if (spell.featureKiCost) {
    const kiTransfer = automaticSpendTransfer(sheet.fields, kiId, kiAvailable, spell.featureKiCost,
      transferred ?? sheet.restResources ?? []);
    if (typeof kiTransfer === 'string') {
      status.textContent = kiTransfer;
      return;
    }
    transferred = kiTransfer ?? transferred;
  }
  const changes = {};
  if (spell.featureKiCost) changes.featureResourceUsage = {...sheet.fields.featureResourceUsage, [kiId]: kiSpent + spell.featureKiCost};
  if (cost || featureSorceryCost) changes.sorceryPoints = String(points - cost - featureSorceryCost);
  if (usesSlot) changes[slotKey] = String(available - 1);
  if (usingFeat) {
    const spent = (spell.featureCastMaximum ?? 1) - freeCasts + 1;
    changes.featSpellUses = {...sheet.fields.featSpellUses, [spell.featUseKey]: spell.featureCastMaximum > 1
      ? {spent, recharge: spell.featRecharge} : spell.featRecharge};
  }
  const duration = activeSpellDuration(spell);
  const concentrating = spellRequiresConcentration(spell, duration);
  if (concentrating) {
    changes.concentrating = true;
    changes.concentration = name;
  } else if (duration && !/^instantaneous\b/i.test(duration)) {
    changes.activeSpells = [
      ...(sheet.fields.activeSpells ?? []).filter(entry => entry.name !== name),
      {name, duration}
    ];
  }
  if (Object.keys(changes).length) {
    const previous = sheet.fields;
    sheet.fields = {...previous, ...changes};
    const saved = transferred ? saveRestResources(transferred) : save({requireCurrent: true});
    if (!saved) {
      sheet.fields = previous;
      status.textContent = 'The cast could not be saved.';
      return;
    }
    if (usesSlot) {
      byId(slotKey).value = changes[slotKey];
      refreshSpellLevelSlots();
    }
  }
  if (usingFeat) {
    const card = spellCards.get(spell);
    const info = card?.querySelector('[data-spell-information]');
    if (info) {
      info.replaceChildren();
      renderSpellInformation(info, spell, false);
    }
  }
  if (transferred?.resourceCredits?.length) refreshBuiltInTransferReadouts();
  else if (cost || featureSorceryCost) renderSorceryResource();
  if (concentrating || changes.activeSpells) renderActiveSpells();
  const ability = spellCastingAbility(sheet.fields, spell);
  const abilityModifier = adjustedAbilityModifier(sheet.fields, ability) ?? 0;
  const healing = rollSpellHealing(spell, castLevel, abilityModifier);
  const damage = healing?.transfersLife ? [] : spellDamageAtLevel(spell, castLevel, sheet.fields.level, abilityModifier);
  const attack = isSpellAttack(spell);
  const saveBonus = spellcastingBonus(ability, sheet.fields.spellDcItemBonus, 'spellDc');
  const saves = spellSavingThrows(spell, saveBonus === null ? null : 8 + saveBonus);
  const castButton = status.parentElement.querySelector('.spell-cast');
  const castLabel = name + ' · ' + (castLevel === 0 ? 'Cantrip' : 'Level ' + castLevel);
  const description = spell.notes?.trim();
  let die;
  if (attack) {
    const kind = spellAttackKind(spell);
    const modifier = spellcastingBonus(ability, sheet.fields.spellAttackItemBonus, 'spellAttack');
    die = showD20Roll(castButton,
      castLabel + ' · ' + (kind && kind !== 'spell' ? kind + ' ' : '') + 'spell attack', modifier, description);
  }
  if (!attack) openDiceWindow(castButton);
  const failedSaveEffect = saves.length ? spellFailedSaveEffect(spell) : '';
  for (const {label, dc} of saves) {
    addDiceRoll(castLabel + ' · ' + label, 'DC ' + (dc ?? 'unavailable'), undefined, undefined, failedSaveEffect, undefined, description);
  }
  if (damage.length && (!attack || die !== undefined || saves.length)) {
    const halfOnSave = saves.length > 0 && spellHalvesDamageOnSave(spell);
    for (const {formula, damageType, unit, count, detail} of damage) {
      const label = unit ? 'Roll damage per ' + unit + ' (' + count + ' ' + unit + 's)' :
        detail ? 'Roll damage · ' + detail : 'Roll damage';
      showDamageActions(castLabel, formula, 0, die === 20, damageType, spell.extraDamage, spell.extraDamageType, label, halfOnSave,
        attack ? spellAttackEffects(spell, detail) : '');
    }
  }
  if (healing) addDiceRoll(castLabel, healing.result, healing.calculation, undefined, healing.secondary, undefined, description);
  if (die === undefined && !saves.length && !healing) addDiceRoll(castLabel, 'Cast', undefined, undefined, undefined, undefined, description);
  const elementalWeaponTier = castLevel >= 7 ? 3 : castLevel >= 5 ? 2 : 1;
  const elementalWeaponEffect = name.trim().toLowerCase() === 'elemental weapon' ?
    ' The touched weapon becomes magical and gains +' + elementalWeaponTier +
      ' to attack rolls and ' + elementalWeaponTier + 'd4 extra damage on each hit. Choose acid, cold, fire, lightning, or thunder.' : '';
  const castResult = recentDiceActions.get(castButton)?.result;
  rememberDiceAction(castButton, 'Cast ' + name, healing?.result ?? (die !== undefined ? castResult : 'Cast'),
    () => castButton.click(), castButton);
  status.textContent = 'Cast ' + name + '.' + elementalWeaponEffect +
    (featureOnly ? ' Cast through its feature without spending a spell slot.' : '') +
    (spell.featRitual ? ' Cast as a ritual.' : '') +
    (!usesSlot ? '' : (slotKey === 'pactSlotsAvailable' ? ' Pact Magic slots left: ' : ' Level ' + castLevel + ' slots left: ') + changes[slotKey] + '.') +
    (concentrating ? ' Concentration started.' : '') +
    (cost ? ' ' + metamagic.map(option => option.name).join(' + ') + ' · ' + (points - cost) + ' Sorcery Points left.' : '');
}

function spellDisplayName(spell) {
  return spell.name?.trim() || 'Unnamed spell';
}

function spellLevelGroup(spell) {
  return /^[0-9]$/.test(String(spell.level)) ? Number(spell.level) : 10;
}

// 2014 class tables. The first entry in each table is class level 1.
const classSpellsKnown = {
  bard:     [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  ranger:   [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  warlock:  [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15]
};
const classCantrips = {
  artificer: 2, bard: 2, cleric: 3, druid: 2, sorcerer: 4, warlock: 2, wizard: 3
};
const preparationAbility = {
  artificer: 'INT', cleric: 'WIS', druid: 'WIS', paladin: 'CHA', wizard: 'INT'
};

function preparingClassKeys(fields) {
  return new Set(characterClasses(fields).flatMap(({name, level}) => {
    const key = name.trim().toLowerCase();
    const rank = Number(level);
    return Object.hasOwn(preparationAbility, key) && Number.isInteger(rank) &&
      rank >= (key === 'paladin' ? 2 : 1) && rank <= 20 ? [key] : [];
  }));
}

function spellPreparation(spell, preparingClasses, castingClasses) {
  if (spell.alwaysPrepared) return 'always';
  const rank = spellLevelGroup(spell);
  if (!preparingClasses.size || rank < 1 || rank > 9) return null;
  if (spell.featureGrant || spell.featMilestone) return 'always';
  const source = spell.learnedFrom?.trim().toLowerCase() ||
    (castingClasses.length === 1 ? castingClasses[0].key : '');
  if (preparingClasses.has(source)) return source;
  return castingClasses.some(({key}) => key === source) ? null : 'always';
}

function classPreparationLimit(fields, key, level) {
  if (key === 'paladin' && level === 1) return 0;
  const modifier = adjustedAbilityModifier(fields, preparationAbility[key]) ?? 0;
  const rank = key === 'artificer' || key === 'paladin' ? Math.floor(level / 2) : level;
  return Math.max(1, modifier + rank);
}

function promptPreparedSpellSwap(name, className, candidates, required, commit) {
  const dialog = document.createElement('dialog');
  dialog.className = 'panel metamagic-dialog';
  dialog.setAttribute('aria-labelledby', 'prepared-swap-heading');
  const form = document.createElement('form');
  const heading = document.createElement('h2');
  heading.id = 'prepared-swap-heading';
  heading.textContent = 'Prepare ' + name;
  const instructions = document.createElement('p');
  instructions.textContent = 'Choose ' + (required === 1 ? 'one prepared ' + className + ' spell' :
    required + ' prepared ' + className + ' spells') + ' to unprepare.';
  form.append(heading, instructions);
  const controls = candidates.map(spell => {
    const label = document.createElement('label');
    label.className = 'check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    label.append(input, spellDisplayName(spell) + ' · Level ' + spellLevelGroup(spell));
    form.append(label);
    return {input, spell};
  });
  const actions = document.createElement('div');
  actions.className = 'ref-actions';
  const confirm = document.createElement('button');
  confirm.type = 'submit';
  confirm.textContent = 'Swap spells';
  confirm.disabled = true;
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'quiet';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialog.close();
  actions.append(confirm, cancel);
  form.append(actions);
  const selected = () => controls.filter(({input}) => input.checked).map(({spell}) => spell);
  form.onchange = () => { confirm.disabled = selected().length !== required; };
  form.onsubmit = event => {
    event.preventDefault();
    const swaps = selected();
    if (swaps.length !== required) return;
    dialog.close();
    commit(swaps);
  };
  dialog.addEventListener('close', () => dialog.remove(), {once: true});
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
}

function saveSpellPreparationChange(spell, updated, focusSelector) {
  const fields = sheet.fields;
  const preparing = preparingClassKeys(fields);
  const casters = characterCastingClasses(fields);
  const preparation = spellPreparation(updated, preparing, casters);

  function commit(swaps = []) {
    const index = sheet.spellbook.indexOf(spell);
    if (index === -1 && !newSpells.has(spell)) return;
    const previous = [...sheet.spellbook];
    for (const swap of swaps) swap.prepared = false;
    if (index === -1) sheet.spellbook.push(updated);
    else sheet.spellbook[index] = updated;
    if (!save({requireCurrent: true})) {
      sheet.spellbook.splice(0, sheet.spellbook.length, ...previous);
      for (const swap of swaps) swap.prepared = true;
      return;
    }
    for (const swap of swaps) {
      const draft = spellDrafts.get(swap);
      if (draft) draft.prepared = false;
    }
    spellDrafts.delete(spell);
    newSpells.delete(spell);
    const card = spellCards.get(spell);
    spellCards.delete(spell);
    spellCards.set(updated, card);
    renderSpells();
    const savedCard = spellCards.get(updated);
    savedCard.closest('.spell-level-group').open = true;
    const unprepared = savedCard.closest('.spell-unprepared-group');
    if (unprepared) unprepared.open = true;
    savedCard.querySelector(focusSelector)?.focus();
  }

  if (!updated.prepared || !preparing.has(preparation) ||
      (spell.prepared === true && spellPreparation(spell, preparing, casters) === preparation)) {
    commit();
    return;
  }
  const {name, level} = characterClasses(fields).find(row => row.name.trim().toLowerCase() === preparation);
  const candidates = sheet.spellbook.filter(candidate => candidate !== spell && candidate.prepared === true &&
    spellPreparation(candidate, preparing, casters) === preparation);
  const required = candidates.length + 1 - classPreparationLimit(fields, preparation, Number(level));
  if (required <= 0) commit();
  else promptPreparedSpellSwap(spellDisplayName(updated), name, candidates, required, commit);
}

function classSpellStats(fields, preparedCounts) {
  const stats = [];
  for (const {name, level: classLevel} of characterClasses(fields)) {
    const key = name.trim().toLowerCase();
    const level = Number(classLevel);
    if (!Number.isInteger(level) || level < 1 || level > 20) continue;
    const known = Object.hasOwn(classSpellsKnown, key) ? classSpellsKnown[key][level - 1] : undefined;
    const ability = Object.hasOwn(preparationAbility, key) ? preparationAbility[key] : undefined;
    if (known === undefined && !ability) continue;
    const label = name.trim() + ' ' + level;
    const cantripBase = Object.hasOwn(classCantrips, key) ? classCantrips[key] : 0;
    const cantrips = cantripBase && (cantripBase + Number(level >= (key === 'artificer' ? 10 : 4)) +
      Number(level >= (key === 'artificer' ? 14 : 10)));
    const prepared = ability ? classPreparationLimit(fields, key, level) : 0;
    const details = [];
    if (cantrips) details.push(cantrips + ' cantrips known');
    if (key === 'wizard') details.push((6 + 2 * (level - 1)) + ' spellbook spells from leveling');
    if (key === 'warlock' && level >= 11) details.push((Math.min(4, 1 + Math.floor((level - 11) / 2))) + ' Mystic Arcanum');
    stats.push({label, count: known ?? ((preparedCounts.get(key) ?? 0) + ' / ' + prepared), metric: ability ? 'Spells prepared' : 'Spells known', details});
  }
  return stats;
}

function renderClassSpellCounts(preparedCounts) {
  const container = byId('class-spells-known');
  container.replaceChildren();
  for (const {label, count, metric, details} of classSpellStats(sheet.fields, preparedCounts)) {
    const stat = document.createElement('div');
    stat.className = 'field';
    const title = document.createElement('span');
    title.textContent = label + ' · ' + metric;
    const value = document.createElement('output');
    value.className = 'casting-dc';
    value.textContent = count;
    stat.append(title, value);
    if (details.length) {
      const note = document.createElement('small');
      note.textContent = details.join(' · ');
      stat.append(note);
    }
    container.append(stat);
  }
  container.hidden = !container.childElementCount;
}

const spellTimeFilter = byId('spell-filter-time');
const spellConcentrationFilter = byId('spell-filter-concentration');

function castingTimeCategory(spell) {
  const detail = spellDetails.find(entry => entry.key === 'castingTime');
  const time = String(storedSpellDetail(spell, detail)).trim().replace(/^(?:1|one)\s+/i, '');
  if (/^bonus[ -]action\b/i.test(time)) return 'bonus';
  if (/^reaction\b/i.test(time)) return 'reaction';
  if (/^action\b/i.test(time)) return 'action';
  if (/^(?:(?:\d+|one)\s+)?(?:minutes?|hours?|days?|weeks?|months?|years?)\b/i.test(time)) return 'longer';
  return 'other';
}

function matchesSpellFilters(spell, time, concentration) {
  return (!time || castingTimeCategory(spell) === time) &&
    (!concentration || spellRequiresConcentration(spell, activeSpellDuration(spell)) === (concentration === 'yes'));
}

function applySpellFilters() {
  const time = spellTimeFilter.value;
  const concentration = spellConcentrationFilter.value;
  let matches = 0;
  for (const [spell, card] of spellCards) {
    const matching = matchesSpellFilters(spell, time, concentration);
    card.closest('.spell-list-entry').hidden = !matching && !(spellEditingEnabled() && spellDrafts.has(spell));
    if (matching && !newSpells.has(spell)) matches++;
  }
  for (const group of byId('spellbook').querySelectorAll('.spell-level-group')) {
    group.hidden = !group.querySelector('.spell-list-entry:not([hidden])');
    for (const section of group.querySelectorAll(':scope > .spell-preparation-group')) {
      section.hidden = !section.querySelector('.spell-list-entry:not([hidden])');
    }
  }
  byId('spell-filter-empty').hidden = !(time || concentration) || !characterSpellbook().length || matches > 0;
  balanceSpellLevelLayout();
}

function refreshSpellFilters() {
  applySpellFilters();
  if (!spellPicker.hidden) populateCatalogSpells(true);
}

spellTimeFilter.addEventListener('change', refreshSpellFilters);
spellConcentrationFilter.addEventListener('change', refreshSpellFilters);

for (const [id, open] of [['expand-spell-levels', true], ['collapse-spell-levels', false]]) {
  byId(id).addEventListener('click', () => {
    for (const group of spellbookLayout.querySelectorAll('.spell-level-group')) {
      group.open = open;
    }
  });
}

function renderSpellGrantChoices() {
  const panel = byId('spell-grant-choices');
  const {choices} = characterSpellGrants(sheet.fields);
  panel.replaceChildren();
  if (!choices.length) return;
  const heading = document.createElement('h3');
  heading.textContent = 'Granted spell choices';
  panel.append(heading);
  for (const {key, title, value, options} of choices) {
    const label = document.createElement('label');
    label.className = 'field';
    const picker = document.createElement('select');
    picker.add(new Option('Choose…', ''));
    for (const option of options) picker.add(new Option(option.label, option.value));
    picker.value = value;
    label.append(title, picker);
    panel.append(label);
    picker.onchange = () => {
      const previous = sheet.fields;
      sheet.fields = {...previous, spellGrantChoices: {...previous.spellGrantChoices, [key]: picker.value}};
      if (!save({requireCurrent: true})) sheet.fields = previous;
      renderSpells();
      [...panel.querySelectorAll('label')].find(item => item.firstChild.textContent === title)
        ?.querySelector('select').focus();
    };
  }
}

function mountSpellSwap(row, spell) {
  const {key, usedKey, label, options} = spell.swap;
  const details = document.createElement('details');
  details.className = 'spell-swap';
  const summary = document.createElement('summary');
  summary.textContent = 'Swap spell';
  const form = document.createElement('form');
  const field = document.createElement('label');
  field.textContent = label + ' replacement';
  const picker = document.createElement('select');
  picker.required = true;
  picker.add(new Option('Choose a spell', ''));
  for (const record of options) {
    const level = Number(record.level);
    picker.add(new Option(record.name + (level ? ' · Level ' + level : ' · Cantrip'), record.name));
  }
  field.append(picker);
  const prompt = document.createElement('p');
  prompt.textContent = 'Use this feature’s one spell replacement for your current Sorcerer level.';
  const confirm = document.createElement('button');
  confirm.textContent = 'Confirm swap';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'spell-cast-status';
  form.append(prompt, field, confirm, status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const previous = sheet.fields;
    if (previous.spellGrantChoices?.[usedKey] || !options.some(record => record.name === picker.value)) return;
    sheet.fields = {...previous, spellGrantChoices: {
      ...previous.spellGrantChoices, [key]: picker.value, [usedKey]: 'used'
    }};
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      status.textContent = 'The swap could not be saved.';
      return;
    }
    renderSpells();
    const replacement = [...spellCards].find(([entry]) => entry.id === spell.id)?.[1];
    if (replacement) {
      replacement.closest('.spell-level-group').open = true;
      replacement.querySelector('summary').focus();
    }
  });
  details.append(summary, form);
  row.append(details);
}

function renderSpells() {
  const editing = spellEditingEnabled();
  const preparingClasses = preparingClassKeys(sheet.fields);
  const castingClasses = characterCastingClasses(sheet.fields);
  const list = byId('spellbook');
  const collapsedLevels = new Set([...list.querySelectorAll('.spell-level-group:not([open])')]
    .map(group => group.dataset.level));
  const openUnprepared = new Set([...list.querySelectorAll('.spell-unprepared-group[open]')]
    .map(group => group.closest('.spell-level-group').dataset.level));
  const openSpells = new Set([...spellCards].filter(([, card]) => card.open).map(([spell]) => spell.id ?? spell));
  spellCards.clear();
  list.replaceChildren();
  byId('spell-grant-choices').hidden = !editing;
  if (editing) renderSpellGrantChoices();
  const sortedSpells = characterSpellbook().sort((left, right) =>
    spellDisplayName(left).localeCompare(spellDisplayName(right), undefined, {sensitivity: 'base'}));
  const knownCounts = new Map();
  const preparedCounts = new Map();
  const preparedByLevel = new Map();
  for (const spell of sortedSpells) {
    const level = spellLevelGroup(spell);
    knownCounts.set(level, (knownCounts.get(level) ?? 0) + 1);
    const preparation = spellPreparation(spell, preparingClasses, castingClasses);
    if (preparingClasses.has(preparation) && spell.prepared === true) {
      preparedCounts.set(preparation, (preparedCounts.get(preparation) ?? 0) + 1);
      preparedByLevel.set(level, (preparedByLevel.get(level) ?? 0) + 1);
    }
  }
  renderClassSpellCounts(preparedCounts);
  const shownSpells = editing ? [...sortedSpells, ...newSpells] : sortedSpells;
  const sourceNames = [...new Set(shownSpells.map(spell => spell.learnedFrom?.trim().toLowerCase()).filter(Boolean))].sort();
  const sourceHues = new Map(sourceNames.map((name, index) => [name, Math.round(index * 137.5) % 360]));
  if (!shownSpells.length) {
    const note = document.createElement('p');
    note.textContent = 'Add a cantrip or spell to get started.';
    list.append(note);
  }
  const groups = new Map();
  for (const [index, spell] of shownSpells.entries()) {
    const spellLevel = spellLevelGroup(spell);
    if (!groups.has(spellLevel)) {
      const group = document.createElement('details');
      group.className = 'spell-level-group';
      group.dataset.level = String(spellLevel);
      group.open = !collapsedLevels.has(group.dataset.level);
      const levelToggle = document.createElement('summary');
      const heading = document.createElement('h3');
      heading.textContent = spellLevel === 0 ? 'Cantrips' : spellLevel === 10 ? 'Level unassigned' : 'Level ' + spellLevel;
      const count = knownCounts.get(spellLevel) ?? 0;
      const known = document.createElement('span');
      known.className = 'spell-known-count';
      known.textContent = count + (count === 1 ? ' spell known' : ' spells known');
      heading.append(' ', known);
      if (spellLevel >= 1 && spellLevel <= 9) {
        if (preparingClasses.size) {
          const preparedCount = document.createElement('span');
          preparedCount.className = 'spell-known-count';
          preparedCount.textContent = (preparedByLevel.get(spellLevel) ?? 0) + ' prepared';
          heading.append(' ', preparedCount);
        }
        const slots = document.createElement('span');
        slots.className = 'spell-known-count spell-level-slots';
        slots.textContent = spellLevelSlotLabel(spellLevel);
        heading.append(' ', slots);
      }
      levelToggle.append(heading);
      group.append(levelToggle);
      const prepared = document.createElement('section');
      prepared.className = 'spell-preparation-group';
      const preparedTitle = document.createElement('h4');
      preparedTitle.textContent = 'Prepared';
      prepared.append(preparedTitle);
      const unprepared = document.createElement('details');
      unprepared.className = 'spell-preparation-group spell-unprepared-group';
      unprepared.open = openUnprepared.has(group.dataset.level);
      const unpreparedTitle = document.createElement('summary');
      unpreparedTitle.textContent = 'Unprepared';
      unprepared.append(unpreparedTitle);
      group.append(prepared, unprepared);
      groups.set(spellLevel, {group, prepared, unprepared});
    }
    const card = document.createElement('details');
    card.className = 'spell-card spell-disclosure';
    card.open = openSpells.has(spell.id ?? spell);
    spellCards.set(spell, card);
    const summary = document.createElement('summary');
    const name = spellDisplayName(spell);
    summary.textContent = name;
    for (const key of ['castingTime', 'range', 'components']) {
      const detail = spellDetails.find(detail => detail.key === key);
      let value = storedSpellDetail(spell, detail);
      if (key === 'components') value = formatSpellComponents(spell, value);
      if (!value) continue;
      const metadata = document.createElement('span');
      metadata.className = 'spell-summary-detail';
      metadata.textContent = value;
      metadata.title = detail.title;
      summary.append(' ', metadata);
    }
    const activeBadge = document.createElement('span');
    activeBadge.className = 'spell-active';
    activeBadge.textContent = 'Active';
    activeBadge.title = 'Active spell';
    activeBadge.hidden = true;
    summary.append(' ', activeBadge);
    const learnedFrom = spell.learnedFrom?.trim();
    if (learnedFrom) {
      const source = document.createElement('span');
      source.className = 'spell-summary-source';
      source.style.setProperty('--spell-source-offset', sourceHues.get(learnedFrom.toLowerCase()));
      source.textContent = 'Spell Source: ' + learnedFrom;
      summary.append(source);
    }
    const content = document.createElement('div');
    content.className = 'spell-disclosure-content';
    card.append(summary, content);

    const row = document.createElement('div');
    row.className = 'spell-list-entry';
    const concentrationLabel = document.createElement('label');
    concentrationLabel.className = 'check spell-summary-concentration';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.disabled = !editing || Boolean(spell.featureGrant || spell.featMilestone);
    checkbox.setAttribute('aria-label', 'Concentration for ' + name);
    concentrationLabel.append(checkbox, ' Concentration');
    const rowActions = document.createElement('span');
    rowActions.className = 'spell-summary-actions';
    rowActions.append(concentrationLabel);
    const preparation = spellPreparation(spell, preparingClasses, castingClasses);
    const showPrepared = preparingClasses.has(preparation);
    const prepared = document.createElement('input');
    if (preparation === 'always') {
      const badge = document.createElement('span');
      badge.textContent = 'Always prepared';
      rowActions.append(badge);
    }
    if (showPrepared) {
      const label = document.createElement('label');
      label.className = 'check spell-summary-prepared';
      prepared.type = 'checkbox';
      prepared.setAttribute('aria-label', 'Prepared: ' + name);
      label.append(prepared, ' Prepared');
      rowActions.append(label);
    }
    summary.insertBefore(rowActions, summary.querySelector('.spell-summary-source'));
    row.append(card);
    if (!newSpells.has(spell)) {
      const cast = document.createElement('button');
      cast.type = 'button';
      cast.className = 'spell-cast';
      cast.textContent = 'Cast';
      cast.setAttribute('aria-label', 'Cast ' + name);
      const status = document.createElement('p');
      status.className = 'spell-cast-status';
      status.setAttribute('role', 'status');
      cast.onclick = () => castSpell(spell, name, status);
      rowActions.append(cast);
      row.append(status);
    }

    if (editing && spell.swap) mountSpellSwap(row, spell);
    const draft = editing ? spellDrafts.get(spell) : undefined;
    const editable = draft ?? spell;
    const duration = storedSpellDetail(editable, spellDetails.find(detail => detail.key === 'duration'));
    function updateSummaryConcentration(required) {
      checkbox.checked = required;
      concentrationLabel.hidden = !required;
    }
    updateSummaryConcentration(spellRequiresConcentration(editable, duration));
    const information = document.createElement('div');
    information.dataset.spellInformation = '';
    if (draft) renderSpellEditor(content, draft, index, showPrepared, updateSummaryConcentration);
    else {
      renderSpellInformation(information, spell, showPrepared);
      content.append(information);
    }
    if (showPrepared) {
      prepared.checked = editable.prepared === true;
      const preparedEditor = content.querySelector('.spell-editor-prepared');
      preparedEditor?.addEventListener('input', () => {
        prepared.checked = preparedEditor.checked;
      });
      prepared.addEventListener('change', () => {
        const requested = prepared.checked;
        if (preparedEditor) {
          editable.prepared = requested;
          preparedEditor.checked = requested;
          return;
        }
        prepared.checked = spell.prepared === true;
        saveSpellPreparationChange(spell, {...spell, prepared: requested}, '.spell-summary-prepared input');
      });
    }
    checkbox.addEventListener('change', () => {
      const previous = editable.requiresConcentration;
      editable.requiresConcentration = checkbox.checked;
      if (draft) {
        content.querySelector('.spell-editor-concentration').checked = checkbox.checked;
      } else if (save()) {
        information.replaceChildren();
        renderSpellInformation(information, spell, showPrepared);
      } else {
        editable.requiresConcentration = previous;
      }
      updateSummaryConcentration(spellRequiresConcentration(editable, duration));
    });

    const actions = document.createElement('div');
    actions.className = 'ref-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'quiet';
    edit.textContent = draft ? 'Save spell' : 'Edit spell';
    edit.onclick = () => {
      if (!draft) {
        spellDrafts.set(spell, {...spell});
        renderSpells();
        spellCards.get(spell).querySelector('input').focus();
        return;
      }
      saveSpellPreparationChange(spell, draft, 'summary');
    };
    if (editing) actions.append(edit);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quiet';
    remove.textContent = 'Remove spell';
    remove.onclick = () => {
      const savedIndex = sheet.spellbook.indexOf(spell);
      if (savedIndex !== -1) {
        sheet.spellbook.splice(savedIndex, 1);
        if (!save()) {
          sheet.spellbook.splice(savedIndex, 0, spell);
          return;
        }
      }
      newSpells.delete(spell);
      spellDrafts.delete(spell);
      renderSpells();
      byId('add-spell').focus();
    };
    const referenceUrl = spellReferenceUrl(spellDisplayName(spell));
    if (referenceUrl) {
      const source = document.createElement('a');
      source.href = referenceUrl;
      source.textContent = 'Spell reference';
      actions.prepend(source);
    }
    if (editing) actions.append(remove);
    if (!spell.featMilestone && !spell.featureGrant && actions.childElementCount) content.append(actions);
    const {prepared: preparedGroup, unprepared, group} = groups.get(spellLevel);
    if (preparation === 'always' || (showPrepared && spell.prepared)) preparedGroup.append(row);
    else if (showPrepared) unprepared.append(row);
    else unprepared.before(row);
  }
  if (groups.size) {
    const layout = document.createElement('div');
    layout.className = 'spell-level-layout';
    const ordered = [...groups].sort(([left], [right]) => left - right);
    layout.append(...ordered.map(([, {group}]) => group));
    list.append(layout);
  }
  applySpellFilters();
  renderActiveSpells();
}

function catalogProgression({name, level, subclass}) {
  const key = name.trim().toLowerCase();
  const rank = Number(level);
  if (!Number.isInteger(rank) || rank < 1 || rank > 20) return null;
  if (fullCastingClasses.has(key) || key === 'warlock') return {key, maximum: Math.min(9, Math.ceil(rank / 2)), cantrips: true};
  if ((key === 'paladin' || key === 'ranger') && rank >= 2) {
    return {key, maximum: castingSlotTable[Math.ceil(rank / 2)].length, cantrips: false};
  }
  if (rank >= 3 && (subclass === 'Eldritch Knight' || subclass === 'Arcane Trickster')) {
    return {key: 'wizard', maximum: castingSlotTable[Math.ceil(rank / 3)].length, cantrips: true};
  }
  return null;
}

const addSpellButton = byId('add-spell');
const spellPicker = byId('spell-picker');
const catalogClass = byId('spell-picker-class');
const catalogOtherClass = byId('spell-picker-other-class');
const catalogSubclass = byId('spell-picker-subclass');
const catalogSource = byId('spell-picker-source');
const catalogSpell = byId('spell-picker-spell');
const catalogLevel = byId('spell-picker-level');
const catalogForm = byId('add-catalog-spell');
const catalogStatus = byId('spell-picker-status');
const customSpellButton = byId('add-custom-spell');
const characterClassEntries = characterClasses(sheet.fields);
const catalogClasses = characterClassEntries
  .filter(entry => catalogProgression(entry) ||
    (Number(entry.level) >= 3 && ['fighter', 'rogue'].includes(entry.name.trim().toLowerCase())));
const ownedClassKeys = new Set(characterClassEntries.filter(({level}) => Number(level) > 0)
  .map(({name}) => name.trim().toLowerCase()));
const otherClassKeys = [...new Set(spellCatalog.flatMap(spell => spell.classes))]
  .filter(key => !ownedClassKeys.has(key)).sort();
catalogOtherClass.add(new Option('Choose another class', ''));
for (const key of otherClassKeys) {
  catalogOtherClass.add(new Option(key[0].toUpperCase() + key.slice(1), key));
}
catalogOtherClass.disabled = !otherClassKeys.length;
catalogClass.add(new Option('Choose a class', ''));
let catalogAvailable = [];
let catalogChoices = [];
for (const [index, entry] of catalogClasses.entries()) {
  catalogClass.add(new Option(entry.name, String(index)));
}

if (catalogClasses.length) catalogClass.value = '0';

function populateCatalogSubclasses(reset = false) {
  const entry = catalogClass.value === '' ? null : catalogClasses[Number(catalogClass.value)];
  const className = catalogOtherClass.selectedOptions[0]?.value || entry?.name;
  const [unlock, choices] = className ? subclassRule(className) ?? [] : [];
  const eligible = choices && (!entry || Number(entry.level) >= unlock);
  const options = eligible ? [...new Set([...choices, entry?.subclass].filter(Boolean))] : [];
  const previous = catalogSubclass.value;
  const requiresSubclass = Boolean(entry && !catalogProgression(entry));
  catalogSubclass.replaceChildren(new Option(requiresSubclass ? 'Choose a subclass' :
    'All class spells', ''));
  for (const option of options) catalogSubclass.add(new Option(option, option));
  const defaultSubclass = entry && !catalogProgression({...entry, subclass: ''}) ? entry.subclass : '';
  catalogSubclass.value = !reset && options.includes(previous) ? previous :
    options.includes(defaultSubclass) ? defaultSubclass : '';
  catalogSubclass.disabled = !options.length;
  byId('spell-picker-subclass-label').hidden = !options.length;
}

function selectedCatalogList() {
  const subclass = catalogSubclass.value;
  const other = Boolean(catalogOtherClass.value);
  const entry = catalogClass.value === '' ? null : catalogClasses[Number(catalogClass.value)];
  const access = other ? {key: catalogOtherClass.value, maximum: 9, cantrips: true} :
    entry && catalogProgression({...entry, subclass: subclass || entry.subclass});
  if (!access) return undefined;
  return {entry, access, other, subclass, spells: subclassSpellLists.get(subclass),
    schools: subclassSpellSchools.get(subclass),
    source: subclass || (other ? catalogOtherClass.selectedOptions[0].textContent + ' spell list' : entry.name)};
}

function populateSpellPicker() {
  const previousLevel = catalogLevel.value;
  const selected = selectedCatalogList();
  catalogSource.disabled = !catalogOtherClass.value;
  byId('spell-picker-source-label').hidden = catalogSource.disabled;
  const saved = new Set(characterSpellbook().filter(spell => !spell.featMilestone && !spell.featureGrant).map(spell => spellDisplayName(spell).toLowerCase()));
  catalogAvailable = selected ? spellCatalog.filter(spell => {
    const name = spell.name.toLowerCase().replace(/[’]/g, "'");
    const inList = selected.spells ? selected.spells.has(name) :
      spell.classes.includes(selected.access.key) &&
      (!selected.schools || spell.level === '0' || selected.schools.has(spell.school));
    return inList && Number(spell.level) <= selected.access.maximum &&
    (spell.level !== '0' || selected.access.cantrips) && !saved.has(spell.name.toLowerCase());
  }) : [];
  const levels = [...new Set(catalogAvailable.map(spell => spell.level))].sort((a, b) => Number(a) - Number(b));
  catalogLevel.replaceChildren(new Option('Choose a level', ''));
  for (const level of levels) catalogLevel.add(new Option(level === '0' ? 'Cantrips' : 'Level ' + level + ' · ' + spellLevelSlotLabel(Number(level)), level));
  catalogLevel.value = levels.includes(previousLevel) ? previousLevel : '';
  catalogLevel.disabled = !levels.length;
  catalogClass.disabled = !catalogClasses.length;
  const status = !selected ? (catalogClass.value ?
    'Choose a spellcasting subclass to browse its spells.' : 'Choose a class to browse its spells.') :
    !catalogAvailable.length ? 'No new spells from this list are available.' :
    selected.schools ? 'Showing the subclass’s usual schools. Use All class spells for unrestricted picks.' :
    selected.subclass && !selected.spells ? 'Showing the class list. This subclass has no separate list in the catalog.' : '';
  catalogStatus.textContent = status;
  populateCatalogSpells();

}

const spellOptions = byId('spell-picker-options');
const spellOptionList = byId('spell-picker-option-list');
const spellPreview = byId('spell-picker-preview');
let selectedCatalogSpell;

function displayCatalogPreview(spell) {
  const heading = document.createElement('h3');
  heading.textContent = spell.name;
  const metadata = document.createElement('p');
  metadata.textContent = [
    spell.level === '0' ? 'Cantrip' : 'Level ' + spell.level,
    spell.school, spell.castingTime, spell.range, spell.components, spell.duration
  ].filter(Boolean).join(' · ');
  const description = document.createElement('p');
  description.className = 'profile-entry-text';
  description.textContent = spell.notes ?? '';
  const publication = document.createElement('p');
  publication.textContent = 'Book Source · ' + spell.source;
  spellPreview.replaceChildren(heading, metadata, publication, description);
  if (spell.material) {
    const material = document.createElement('p');
    material.textContent = 'Materials · ' + spell.material;
    metadata.after(material);
  }
  spellPreview.scrollTop = 0;
}

function setSpellOptionsOpen(open) {
  spellOptions.hidden = !open;
  catalogSpell.setAttribute('aria-expanded', String(open));
}

function populateCatalogSpells(keepSelection = false) {
  const keepOpen = keepSelection === true && !spellOptions.hidden;
  const atLevel = catalogAvailable.filter(spell => spell.level === catalogLevel.value);
  catalogChoices = atLevel.filter(spell =>
    matchesSpellFilters(spell, spellTimeFilter.value, spellConcentrationFilter.value))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (keepSelection !== true || !catalogChoices.includes(selectedCatalogSpell)) selectedCatalogSpell = undefined;
  const noMatches = atLevel.length > 0 && !catalogChoices.length;
  catalogSpell.textContent = selectedCatalogSpell?.name ??
    (noMatches ? 'No spells match the current filters' : catalogLevel.value ? 'Choose a spell' : 'Choose a level first');
  spellOptionList.replaceChildren();
  spellPreview.textContent = 'Hover or focus a spell to see its details.';
  for (const spell of catalogChoices) {
    const option = document.createElement('button');
    option.type = 'button';
    option.textContent = spell.name;
    option.setAttribute('aria-pressed', String(spell === selectedCatalogSpell));
    option.onpointerenter = option.onfocus = () => displayCatalogPreview(spell);
    option.onclick = () => {
      selectedCatalogSpell = spell;
      catalogSpell.textContent = spell.name;
      for (const button of spellOptionList.children) {
        button.setAttribute('aria-pressed', String(button === option));
      }
      displayCatalogPreview(spell);
      catalogForm.querySelector('[type="submit"]').disabled = false;
    };
    spellOptionList.append(option);
  }
  catalogSpell.disabled = !catalogChoices.length;
  catalogForm.querySelector('[type="submit"]').disabled = !selectedCatalogSpell;
  setSpellOptionsOpen(keepOpen && catalogChoices.length > 0);
  if (selectedCatalogSpell) displayCatalogPreview(selectedCatalogSpell);
}

catalogSpell.onclick = () => {
  const opening = spellOptions.hidden;
  setSpellOptionsOpen(opening);
  if (opening) (spellOptionList.querySelector('[aria-pressed="true"]') ??
    spellOptionList.firstElementChild)?.focus();
};

catalogSpell.closest('.spell-option-picker').addEventListener('keydown', event => {
  if (spellOptions.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    setSpellOptionsOpen(false);
    catalogSpell.focus();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const options = [...spellOptionList.children];
    const index = options.indexOf(document.activeElement);
    options[Math.max(0, Math.min(options.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  }
});

function showSpellPicker(open) {
  spellPicker.hidden = !open;
  if (!open) setSpellOptionsOpen(false);
  addSpellButton.setAttribute('aria-expanded', String(open));
}

addSpellButton.onclick = () => {
  if (spellPicker.hidden) {
    populateCatalogSubclasses();
    populateSpellPicker();
    showSpellPicker(true);
    (catalogSubclass.disabled ? (catalogLevel.disabled ? (catalogOtherClass.disabled ? customSpellButton : catalogOtherClass) : catalogLevel) : catalogSubclass).focus();
  } else showSpellPicker(false);
};
catalogClass.onchange = () => {
  if (catalogClass.value) catalogOtherClass.value = '';
  catalogLevel.value = '';
  populateCatalogSubclasses(true);
  populateSpellPicker();
};
catalogOtherClass.onchange = () => {
  if (catalogOtherClass.value) catalogClass.value = '';
  else if (catalogClasses.length) catalogClass.value = '0';
  catalogLevel.value = '';
  populateCatalogSubclasses(true);
  populateSpellPicker();
};
catalogSubclass.onchange = () => {
  catalogLevel.value = '';
  populateSpellPicker();
};
catalogLevel.onchange = populateCatalogSpells;
catalogForm.onsubmit = event => {
  event.preventDefault();
  const selection = selectedCatalogSpell;
  const selected = selectedCatalogList();
  if (!selection || !selected) return;
  const {classes, ...details} = selection;
  const source = (selected.other && catalogSource.value.trim()) || selected.source;
  const spell = {...details, prepared: false, learnedFrom: source};
  sheet.spellbook.push(spell);
  if (!save({requireCurrent: true})) {
    sheet.spellbook.pop();
    catalogStatus.textContent = 'Could not save the spell.';
    return;
  }
  renderSpells();
  populateSpellPicker();
  catalogStatus.textContent = 'Added ' + spell.name + '.';
};
customSpellButton.onclick = () => {
  setSpellEditing(true);
  showSpellPicker(false);
  const spell = {name: '', level: '0', prepared: false, notes: ''};
  newSpells.add(spell);
  spellDrafts.set(spell, {...spell});
  renderSpells();
  const card = spellCards.get(spell);
  card.closest('.spell-level-group').open = true;
  card.open = true;
  card.querySelector('input').focus();
};
renderSpells();

document.addEventListener('sheet-rest', () => {
  refreshSpellLevelSlots();
  if (characterSpellbook().some(spell => spell.featRecharge)) renderSpells();
});
