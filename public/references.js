const referencePage = document.body.dataset.page;
const spellbookSection = {key: 'spellbook', title: 'Spells'};
const referenceSections = {
  'character-sheet': [
    {key: 'features', id: 'feature-entries', title: 'Features and Abilities', label: 'Feature'},
    {key: 'equipmentReferences', id: 'equipment-reference-entries', title: 'Equipment', label: 'Item'},
    {key: 'attackReferences', id: 'attack-reference-entries', title: 'Attacks & Spells', label: 'Entry'},
    {key: 'skillReferences', id: 'skill-reference-entries', title: 'Skills & Saves', label: 'Note'},
    {key: 'backgroundFeatures', id: 'background-feature-entries', title: 'Background Features', label: 'Feature', identityKey: 'background'},
    {key: 'ancestryFeatures', id: 'ancestry-feature-entries', title: 'Ancestry Features', label: 'Feature', identityKey: 'ancestry'}
  ],
  spellcasting: [
    {key: 'castingReferences', id: 'casting-reference-entries', title: 'Spellcasting Notes', label: 'Note'},
    spellbookSection
  ],
  profile: [
    {key: 'backstoryReferences', id: 'backstory-reference-entries', field: 'backstory', title: 'Backstory', label: 'Entry'},
    {key: 'alignmentReferences', id: 'alignment-reference-entries', field: 'alignment', title: 'Alignment', label: 'Entry'},
    {key: 'pronounReferences', id: 'pronoun-reference-entries', field: 'pronouns', title: 'Pronouns', label: 'Entry'},
    {key: 'motivationReferences', id: 'motivation-reference-entries', field: 'motivation', title: 'Motivation', label: 'Entry'},
    {key: 'bondReferences', id: 'bond-reference-entries', field: 'bonds', title: 'Bonds', label: 'Entry'},
    {key: 'traitReferences', id: 'trait-reference-entries', field: 'traits', title: 'Personality Traits', label: 'Entry'},
    {key: 'idealReferences', id: 'ideal-reference-entries', field: 'ideals', title: 'Ideals', label: 'Entry'},
    {key: 'flawReferences', id: 'flaw-reference-entries', field: 'flaws', title: 'Flaws', label: 'Entry'},
    {key: 'profileReferences', id: 'profile-reference-entries', field: 'backstory', title: 'Backstory', label: 'Entry', legacy: true}
  ]
};
const destinations = referenceSections[referencePage];

function destinationPicker() {
  const label = document.createElement('label');
  label.className = 'reference-destination';
  label.textContent = 'Add to section';
  const select = document.createElement('select');
  select.add(new Option('Automatic', ''));
  for (const {title, key, legacy} of destinations) {
    if (!legacy) select.add(new Option(title, key));
  }
  label.append(select);
  return {label, select};
}

const textDestination = destinationPicker();
byId('manual').querySelector('button').before(textDestination.label);

function isTextReference(reference) {
  return (reference.kind ?? (reference.url ? 'web' : 'text')) === 'text';
}

function renderReferences() {
  const list = byId('text-references');
  list.replaceChildren();
  const message = byId('text-message');
  for (const [index, reference] of sheet.references.entries()) {
    if ((reference.page ?? 'character-sheet') !== referencePage) continue;
    if (!isTextReference(reference)) continue;
    const card = document.createElement('article');
    card.className = 'reference';
    for (const [key, title, tag] of [['title','Reference title','input'], ['body','Reference text','textarea']]) {
      const label = document.createElement('label');
      label.textContent = title;
      const input = document.createElement(tag);
      input.value = reference[key];
      if (tag === 'textarea') input.rows = 7;
      input.addEventListener('input', () => {
        reference[key] = input.value;
        save();
      });
      label.append(input);
      card.append(label);
    }
    const actions = document.createElement('div');
    actions.className = 'ref-actions';
    if (reference.url) {
      const link = document.createElement('a');
      link.href = webUrl(reference.url).href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open source';
      actions.append(link);
    }
    const remove = document.createElement('button');
    remove.className = 'quiet';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove reference ' + (index + 1));
    remove.onclick = () => {
      sheet.references.splice(index, 1);
      save();
      renderReferences();
      byId('pasted').focus();
    };
    const addEntry = document.createElement('button');
    addEntry.type = 'button';
    addEntry.className = 'quiet';
    addEntry.textContent = 'Add to page section';
    const destination = destinationPicker();
    card.append(destination.label);
    addEntry.onclick = () => linkReferenceToSection(reference, message, destination.select.value);
    actions.append(addEntry, remove);
    card.append(actions);
    list.append(card);
  }
}

function movesTextToSpellbook(reference, destination) {
  return destination === spellbookSection && isTextReference(reference);
}

function splitTextReference(text) {
  const [first, ...rest] = text.trim().split(/\r?\n/);
  const title = first.trim().replace(/^#{1,6}\s+/, '').replace(/\*\*|__/g, '')
    .replace(/^(?:(?:spell|item|feature|attack) )?name\s*:\s*/i, '').trim();
  return {title: title || 'Untitled reference', body: rest.join('\n').trim()};
}

function addTextReference(text, url, sectionKey) {
  const message = byId('text-message');
  const reference = {id: crypto.randomUUID(), ...splitTextReference(text), url,
    kind: 'text', page: referencePage, titleFromText: true};
  const {destination, rollback} = appendReferenceEntry(reference, sectionKey);
  const moveToSpellbook = movesTextToSpellbook(reference, destination);
  if (!moveToSpellbook) sheet.references.unshift(reference);
  if (!save()) {
    if (!moveToSpellbook) sheet.references.shift();
    rollback();
    message.textContent = 'Could not save the reference on this device.';
    return false;
  }
  renderReferences();
  renderReferenceDestination(destination);
  message.textContent = moveToSpellbook ? 'Moved text to Spells.' : 'Added to ' + destination.title + '.';
  return true;
}

byId('manual').addEventListener('submit', event => {
  event.preventDefault();
  const body = byId('pasted').value.trim();
  const message = byId('text-message');
  if (!body) {
    message.textContent = 'Enter the text you want to add.';
    return;
  }
  const source = byId('text-source');
  let url;
  try {
    url = source.value.trim() ? webUrl(source.value) : null;
  } catch {
    message.textContent = 'Enter a valid HTTP or HTTPS source URL.';
    return;
  }
  if (addTextReference(body, url?.href || '', textDestination.select.value)) {
    byId('pasted').value = '';
    source.value = '';
  }
});

renderReferences();

function spellLevelFromReference(reference) {
  const spellSource = /\/spells\//i.test(reference.url || '');
  const castingTime = /^casting time\s*:/im.test(reference.body);
  const cantrip = /^\s*(?:level\s*:\s*)?cantrip\b/im.test(reference.body);
  const level = reference.body.match(/^\s*level\s*:\s*([0-9])\b/im)?.[1];
  if (cantrip) return '0';
  return spellSource || castingTime ? level : undefined;
}

function referenceMetadata(body) {
  const fields = new Map();
  for (const line of body.split(/\r?\n/)) {
    const label = line.trim().replace(/^[-•]\s+/, '').replace(/\*\*|__/g, '');
    const match = label.match(/^([\w /]+?)\s*:\s*(.+)$/);
    if (match) fields.set(match[1].toLowerCase(), match[2].trim());
  }
  return (...labels) => labels.map(label => fields.get(label)).find(Boolean) ?? '';
}

function referenceAttackFields(body, value) {
  const bonus = (value('attack bonus', 'to hit') ||
    body.match(/([+-]\d+)\s+to hit\b/i)?.[1] || '').match(/^[+-]?\d+$/)?.[0];
  const damage = value('damage', 'damage / type', 'damage/type') ||
    body.match(/\bHit:\s*\d+\s*\(([^)]+)\)\s+([a-z]+) damage/i)?.slice(1).join(' ');
  const damageType = value('damage type');
  const result = {};
  if (bonus !== undefined) result.bonus = bonus;
  if (damage) result.damage = [damage.replace(/\s+damage$/i, ''), damageType]
    .filter((part, index) => part && (index === 0 || !damage.toLowerCase().includes(part.toLowerCase()))).join(' ');
  return result;
}

function referenceEquipmentFields(title, body, value) {
  const result = {};
  const catalogItem = [...equipmentWeights.keys()].find(name =>
    name.toLowerCase() === title.toLowerCase());
  if (catalogItem) result.catalogItem = catalogItem;
  const wondrous = wondrousItem({title, catalogItem});
  const weight = value('weight').match(/^(\d+(?:\.\d+)?)(?:\s*(lb\.?s?\.?|pounds?|oz\.?|ounces?))?$/i);
  if (weight && Number.isFinite(Number(weight[1]))) {
    result.weight = Number(weight[1]) / (/^(?:oz|ounce)/i.test(weight[2] ?? '') ? 16 : 1);
  }
  const attunement = value('requires attunement', 'attunement');
  if (/^(?:no|false|none|not required)\b/i.test(attunement)) result.requiresAttunement = false;
  else if (attunement || wondrous?.requiresAttunement || /\brequires attunement\b/i.test(body)) {
    result.requiresAttunement = true;
  }
  const magical = value('magical', 'magic item');
  if (/^(?:no|false)\b/i.test(magical)) result.magical = false;
  else if (wondrous || result.requiresAttunement || /^(?:yes|true)\b/i.test(magical) ||
      /^(?:wondrous item|weapon|armor|ring|rod|staff|wand|potion|scroll)[^\n]*,\s*(?:common|uncommon|rare|very rare|legendary|artifact)\b/im.test(body)) {
    result.magical = true;
  }
  const bonusFields = [
    ['ac', ['armor class bonus', 'ac bonus', 'ac']],
    ['weaponBoth', ['attack and damage bonus']],
    ['weaponAttack', ['weapon attack bonus']],
    ['weaponDamage', ['weapon damage bonus']],
    ['spellAttack', ['spell attack bonus']],
    ['spellDc', ['spell save dc bonus']]
  ];
  for (const [target, labels] of bonusFields) {
    const amount = value(...labels);
    if (!/^[+-]\d+$/.test(amount) || !Number.isSafeInteger(Number(amount))) continue;
    result.magicBonusAmount = Number(amount);
    result.magicBonusTarget = target;
    result.magical ??= true;
    break;
  }
  return result;
}

function appendReferenceEntry(reference, sectionKey) {
  const isText = isTextReference(reference);
  const {id: referenceId, url} = reference;
  const {title, body} = isText && !reference.titleFromText
    ? splitTextReference(reference.body) : reference;
  const level = referencePage === 'spellcasting' ? spellLevelFromReference({...reference, body}) : undefined;
  const parsedSpell = referencePage === 'spellcasting' && isText
    ? spellFromPastedText(body, {useFirstLineAsName: false}) : null;
  const looksLikeSpell = parsedSpell && (parsedSpell.level || parsedSpell.castingTime ||
    (parsedSpell.school && parsedSpell.duration));
  let inferred = level !== undefined || looksLikeSpell ? spellbookSection : destinations[0];
  if (referencePage === 'character-sheet') {
    const path = url ? webUrl(url).pathname : '';
    if (/\/(?:equipment|magic-items|items)\//i.test(path)) inferred = destinations[1];
    if (/\/spells\//i.test(path)) inferred = destinations[2];
    if (/\/skills\//i.test(path)) inferred = destinations[3];
  }
  const destination = destinations.find(section => section.key === sectionKey) ?? inferred;
  const value = referenceMetadata(body);
  let entry = {referenceId, title, body, url};
  if (destination === spellbookSection) {
    const spellDetails = parsedSpell ?? spellFromPastedText(body, {useFirstLineAsName: false});
    entry = {referenceId, level: level ?? '', prepared: false, notes: body, url,
      ...spellDetails, name: title};
    const source = value('spell source', 'learned from');
    if (source) entry.learnedFrom = source;
    const attack = value('spell attack');
    if (!/^(?:no|false)\b/i.test(attack) &&
        (/^(?:yes|true|melee|ranged)\b/i.test(attack) || /\bmake an? (?:ranged|melee) spell attack\b/i.test(body))) {
      entry.isAttack = true;
      const type = value('damage type') || body.match(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage\b/i)?.[1];
      const damage = value('damage').match(/^\d+d\d+(?:\s*[+-]\s*\d+)?/i) ||
        body.match(/\b\d+d\d+(?:\s*[+-]\s*\d+)?(?=\s+[a-z]+ damage)/i);
      const knownType = type && spellDamageTypes.find(name => name.toLowerCase() === type.toLowerCase());
      if (knownType) entry.damageType = knownType;
      if (damage) entry.damage = damage[0];
    }
  } else if (isText && destination.key === 'equipmentReferences') {
    Object.assign(entry, referenceEquipmentFields(title, body, value));
  } else if (isText && destination.key === 'attackReferences') {
    Object.assign(entry, referenceAttackFields(body, value));
  }
  (sheet[destination.key] ??= []).push(entry);
  return {destination, rollback: () => sheet[destination.key].pop()};
}

function renderReferenceDestination(destination) {
  if (destination === spellbookSection) renderSpells();
  else if (destination.key === 'attackReferences') renderAttacks();
  else renderSectionEntries(destination);
}

function linkReferenceToSection(reference, message, sectionKey) {
  const existing = destinations.find(({key}) => key === reference.textDestination ||
    (reference.id && sheet[key]?.some(entry => entry.referenceId === reference.id)));
  if (existing) {
    message.textContent = 'This reference is already in ' + existing.title + '.';
    return;
  }
  const previousId = reference.id;
  reference.id ??= crypto.randomUUID();
  const {destination, rollback} = appendReferenceEntry(reference, sectionKey);
  const moveToSpellbook = movesTextToSpellbook(reference, destination);
  const index = sheet.references.indexOf(reference);
  if (moveToSpellbook) sheet.references.splice(index, 1);
  if (!save()) {
    rollback();
    if (moveToSpellbook) sheet.references.splice(index, 0, reference);
    if (previousId === undefined) delete reference.id;
    else reference.id = previousId;
    message.textContent = 'Could not save the entry on this device.';
    return;
  }
  if (moveToSpellbook) renderReferences();
  renderReferenceDestination(destination);
  message.textContent = moveToSpellbook ? 'Moved text to Spells.' : 'Added to ' + destination.title + '.';
}

// Standard weights in pounds from the 2014 D&D Basic Rules.
function updateEquippedWeight() {
  let total = 0;
  let missing = 0;
  for (const entry of sheet.equipmentReferences ?? []) {
    if (entry.equipped !== true) continue;
    const weight = equipmentWeight(entry);
    if (Number.isFinite(weight) && weight >= 0) total += weight;
    else missing++;
  }
  const formatted = total.toLocaleString(undefined, {maximumFractionDigits: 6});
  byId('equipped-weight').textContent = 'Equipped weight ' + formatted + ' lb.' +
    (missing ? ' (' + missing + ' without a weight)' : '');
}

function addEquipmentWeight(section, weightLabel, entry) {
  const label = document.createElement('label');
  label.textContent = 'Weight (lb.)';
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = 'any';
  label.append(input);
  section.append(label);

  function updateWeight() {
    const weight = equipmentWeight(entry);
    input.value = weight ?? '';
    weightLabel.textContent = weight === undefined ? 'Weight not set' : weight + ' lb.';
  }
  input.addEventListener('change', () => {
    if (!input.validity.valid) {
      input.reportValidity();
      return;
    }
    const previous = entry.weight;
    if (input.value === '') delete entry.weight;
    else entry.weight = input.valueAsNumber;
    if (!save()) {
      if (previous === undefined) delete entry.weight;
      else entry.weight = previous;
    }
    updateWeight();
    updateEquippedWeight();
  });
  updateWeight();
  return updateWeight;
}

function refreshEquipmentEntries() {
  renderSectionEntries(destinations.find(({key}) => key === 'equipmentReferences'));
}

const editFeatures = byId('edit-features');
editFeatures?.addEventListener('click', () => {
  const editing = byId('features').classList.toggle('editing-features');
  editFeatures.setAttribute('aria-pressed', String(editing));
});

function identityFeatureSections(text) {
  const sections = [];
  let current = {title: '', lines: []};
  for (const line of text.split(/\r?\n/)) {
    const bold = line.match(/^\s*(?:[-*+]\s+)?\*\*([^*]+?)\*\*[:.]?\s+(.*)$/);
    const named = line.match(/^\s*(?:[-*+]\s+)?([A-Z][\w’'-]*(?: +(?:[A-Z][\w’'-]*|of|the|and|for|in|to)){0,8})[.:]\s+(.+)$/);
    const heading = bold ?? named;
    if (heading) {
      if (current.title || current.lines.some(part => part.trim())) sections.push(current);
      current = {title: heading[1].trim().replace(/[.:]$/, ''), lines: [heading[2]]};
    } else {
      current.lines.push(line);
    }
  }
  if (current.title || current.lines.some(part => part.trim())) sections.push(current);
  return sections;
}

function renderIdentityFeatureText(container, text, identity) {
  const sourceEntry = container.closest('details');
  const sibling = sourceEntry.nextElementSibling;
  const pinned = sibling?.classList.contains('pinned-feature-entries') ? [...sibling.children] : [];
  const open = container.dataset.identity === identity ?
    new Set([...container.querySelectorAll('details[open] > summary'),
      ...pinned
        .filter(card => card.open && card.dataset.pinOwner === container.id)
        .map(card => card.firstElementChild)].map(heading => heading.textContent)) : new Set();
  clearPinnedFeatures(container.id);
  container.dataset.identity = identity;
  container.replaceChildren();
  for (const [index, {title, lines}] of identityFeatureSections(text).entries()) {
    const description = document.createElement('p');
    description.className = 'profile-entry-text';
    description.textContent = lines.join('\n').trim();
    if (!title) {
      container.append(description);
      continue;
    }
    const trait = document.createElement('details');
    trait.className = 'feature-entry';
    trait.open = open.has(title);
    const heading = document.createElement('summary');
    heading.textContent = title;
    trait.append(heading, description);
    container.append(trait);
    mountFeaturePin(trait, JSON.stringify([container.id, identity, title, index]), container.id, sourceEntry);
  }
  container.hidden = !text.trim();
}

function updateIdentityFeatures({identityKey, key}) {
  const title = identityKey[0].toUpperCase() + identityKey.slice(1);
  const value = (sheet.fields[identityKey] ?? '').trim();
  byId(identityKey + '-features-heading').textContent = value ? title + ' · ' + value : title;
  const notes = sheet.fields[identityKey + 'Details']?.trim() ?? '';
  const description = byId(identityKey + '-description');
  renderIdentityFeatureText(description, notes, value);
  if (identityKey === 'ancestry') {
    const traits = byId('ancestry-traits');
    const name = Object.keys(ancestryInformation).find(ancestry => ancestry.toLowerCase() === value.toLowerCase());
    renderIdentityFeatureText(traits, ancestryInformation[name] ?? '', value);
  } else {
    const traits = byId('background-traits');
    renderIdentityFeatureText(traits, referenceBackgrounds[value.toLowerCase()] ?? '', value);
  }
  byId(identityKey + '-features').hidden = !value && !notes && !sheet[key]?.length;
  const ancestryChoices = identityKey === 'ancestry' && sheet.ancestryChoices?.name === value
    ? Object.entries(sheet.ancestryChoices.bonuses ?? {}).map(([ability, bonus]) => '+' + bonus + ' ' + ability)
    : [];
  byId(identityKey + '-features').style.setProperty('--feature-title-color',
    featureTitleColor(identityKey === 'ancestry' ? 0 : 1));
  mountFeatureSkills(byId(identityKey + '-features'), byId(identityKey + '-features-heading'),
    value ? title + ' · ' + value : title, identityKey + ':' + value.toLowerCase(), ancestryChoices);
  document.dispatchEvent(new Event('feature-skills-change'));
}

function setupIdentityFeatureEditor(destination) {
  const {identityKey} = destination;
  const identityInput = byId(identityKey);
  const editor = byId(identityKey + '-editor');
  const section = byId(identityKey + '-features');
  const name = byId(identityKey + '-editor-name');
  const picker = createIdentitySelector(name.id, identityKey, sheet.fields[identityKey]);
  name.replaceWith(picker.select, picker.custom);
  const notes = byId(identityKey + '-editor-notes');

  function loadEditor() {
    picker.setValue(sheet.fields[identityKey]);
    notes.value = sheet.fields[identityKey + 'Details'] ?? '';
  }

  function closeEditor() {
    section.open = false;
    (section.hidden ? editFeatures : section.querySelector('summary')).focus();
  }

  identityInput.addEventListener('identity-selection-change', () => updateIdentityFeatures(destination));
  section.addEventListener('toggle', () => {
    if (section.open) loadEditor();
  });
  editFeatures.addEventListener('click', loadEditor);
  loadEditor();
  byId('cancel-' + identityKey).addEventListener('click', closeEditor);
  editor.addEventListener('submit', event => {
    event.preventDefault();
    const previous = {...sheet.fields};
    sheet.fields[identityKey] = picker.value();
    sheet.fields[identityKey + 'Details'] = notes.value.trim();
    if (!save()) {
      sheet.fields = previous;
      return;
    }
    sheetIdentitySelectors[identityKey].setValue(sheet.fields[identityKey]);
    if (identity.hidden) showIdentity(false);
    updateIdentityFeatures(destination);
    closeEditor();
  });
}

const attunementLimit = 3;

function attunedEquipment() {
  return (sheet.equipmentReferences ?? []).filter(item =>
    item.magical === true && item.requiresAttunement === true && item.attuned === true);
}

function updateAttunedEquipment() {
  const items = attunedEquipment();
  const list = byId('equipment-attuned-list');
  const count = byId('equipment-attuned-count');
  count.textContent = items.length > attunementLimit
    ? items.length + ' attuned (maximum 3). Unattune items to free a slot.'
    : items.length + ' / ' + attunementLimit + ' attuned';
  list.replaceChildren();
  list.hidden = !items.length;
  for (const item of items) {
    const row = document.createElement('li');
    row.textContent = item.title || 'Untitled item';
    list.append(row);
  }
}

function chooseAttunementReplacement(item, candidates) {
  const dialog = byId('attunement-dialog');
  const select = byId('attunement-replacement');
  byId('attunement-dialog-message').textContent =
    'All three slots are in use. Choose an item to unattune before attuning ' +
    (item.title || 'this item') + '.';
  select.replaceChildren(new Option('Choose an item', ''));
  for (const [index, candidate] of candidates.entries()) {
    const name = candidate.title || 'Untitled item';
    const duplicate = candidates.some(other => other !== candidate && (other.title || 'Untitled item') === name);
    const label = duplicate ? name + ' (equipment item ' + (sheet.equipmentReferences.indexOf(candidate) + 1) + ')' : name;
    select.add(new Option(label, String(index)));
  }
  dialog.returnValue = 'cancel';
  dialog.showModal();
  select.focus();
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'replace' ? candidates[select.value] : undefined);
    }, {once: true});
  });
}

function featureRecords(destination) {
  if (destination.group) {
    const groups = sheet.fields.classFeatureEntries ??= {};
    return groups[destination.group] ??= [];
  }
  return sheet[destination.key] ??= [];
}

function mountFeatureAdder(parent, destination) {
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'quiet feature-add feature-edit-controls';
  add.textContent = '+';
  add.setAttribute('aria-label', 'Add detail to ' + destination.title);
  add.setAttribute('aria-expanded', 'false');
  const form = document.createElement('form');
  form.className = 'feature-edit-controls';
  form.hidden = true;
  const nameLabel = document.createElement('label');
  nameLabel.textContent = 'Detail name';
  const name = document.createElement('input');
  name.required = true;
  nameLabel.append(name);
  const bodyLabel = document.createElement('label');
  bodyLabel.textContent = 'Description';
  const body = document.createElement('textarea');
  body.rows = 3;
  bodyLabel.append(body);
  const submit = document.createElement('button');
  submit.textContent = 'Add detail';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'quiet';
  cancel.textContent = 'Cancel';
  form.append(nameLabel, bodyLabel, submit, cancel);

  function close() {
    form.reset();
    form.hidden = true;
    add.setAttribute('aria-expanded', 'false');
    add.focus();
  }

  add.addEventListener('click', () => {
    if (!form.hidden) {
      close();
      return;
    }
    form.hidden = false;
    add.setAttribute('aria-expanded', 'true');
    name.focus();
  });
  cancel.addEventListener('click', close);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const title = name.value.trim();
    if (!title) return;
    const records = featureRecords(destination);
    records.push({title, body: body.value.trim()});
    if (!save()) {
      records.pop();
      return;
    }
    renderSectionEntries(destination);
    close();
  });
  parent.append(add, form);
}

function mountClassFeatureDetails(entry, key) {
  const groups = sheet.fields.classFeatureEntries;
  const destination = {
    label: 'Detail',
    title: entry.firstElementChild.textContent,
    container: document.createElement('div'),
    group: key,
    pinSource: entry
  };
  if (groups?.[key]?.length) renderSectionEntries(destination);
  entry.append(destination.container);
  mountFeatureAdder(entry, destination);
}

function renderSectionEntries(destination) {
  if (destination.identityKey) updateIdentityFeatures(destination);
  if (destination.key === 'equipmentReferences') {
    updateEquippedWeight();
    updateAttunedEquipment();
  }
  const list = destination.container ?? byId(destination.id);
  const pinOwner = destination.group ? 'classes:custom:' + destination.group : destination.identityKey ? destination.id : '';
  if (pinOwner) clearPinnedFeatures(pinOwner);
  list.replaceChildren();
  const records = destination.group ? sheet.fields.classFeatureEntries?.[destination.group] : sheet[destination.key];
  for (const [index, feature] of (records ?? []).entries()) {
    const profileEntry = referencePage === 'profile';
    const isFeature = destination.key === 'features' || Boolean(destination.identityKey || destination.group);
    const section = document.createElement('details');
    section.className = 'feature-entry';
    const heading = document.createElement('summary');
    const isEquipment = destination.key === 'equipmentReferences';
    const entryName = () => {
      const name = feature.title || 'Untitled ' + destination.label.toLowerCase();
      if (!isEquipment || feature.magical !== true) return name;
      const attuned = feature.requiresAttunement === true && feature.attuned === true;
      return name + (attuned ? ' (Attuned)' : ' (Magical)');
    };
    heading.textContent = profileEntry ? 'Edit entry' : entryName();
    section.append(heading);
    const entryTitle = profileEntry ? document.createElement('h4') : heading;
    entryTitle.textContent = profileEntry ? entryName() : heading.textContent;
    let updateWeight;
    let weight;
    let equipmentRow;
    let equipmentControls;
    let weaponCheckbox;
    if (isEquipment) {
      const name = document.createElement('span');
      name.textContent = entryName();
      name.id = 'equipment-name-' + index;
      const equippedLabel = document.createElement('label');
      equippedLabel.className = 'check equipment-equipped';
      const equipped = document.createElement('input');
      equipped.type = 'checkbox';
      equipped.checked = feature.equipped === true;
      equipped.setAttribute('aria-describedby', name.id);
      equipped.addEventListener('change', () => {
        const previous = feature.equipped;
        feature.equipped = equipped.checked;
        if (save()) {
          updateEquippedWeight();
          updateEquipmentStats();
        }
        else {
          feature.equipped = previous;
          equipped.checked = previous === true;
        }
      });
      equippedLabel.append(equipped, ' Equipped');
      equipmentRow = document.createElement('div');
      equipmentRow.className = 'equipment-entry';
      equipmentControls = document.createElement('div');
      equipmentControls.className = 'equipment-controls';
      equipmentControls.append(equippedLabel);
      equipmentRow.append(section, equipmentControls);
      weight = document.createElement('span');
      weight.className = 'equipment-weight';
      heading.replaceChildren(name, ' ', weight);
    }
    const preview = document.createElement('p');
    preview.className = 'profile-entry-text';
    preview.textContent = feature.body;
    let editor = section;
    if (isFeature) {
      preview.classList.add('feature-description');
      editor = document.createElement('div');
      editor.className = 'feature-edit-controls';
      section.append(preview, editor);
    }
    function updateItemDescription() {
      const rules = equipmentDescription(feature);
      const saved = feature.body?.trim();
      preview.textContent = [...new Set([saved, rules].filter(Boolean))].join('\n\n') ||
        'No description saved.';
    }
    if (isEquipment) {
      preview.classList.add('feature-description');
      updateItemDescription();
      editor = document.createElement('div');
      editor.id = 'equipment-editor-' + index;
      editor.hidden = true;
      section.append(preview, editor);
      updateWeight = addEquipmentWeight(editor, weight, feature);
    }
    for (const [key, title, tag] of [['title', destination.label + ' name', 'input'], ['body', 'Description', 'textarea']]) {
      const label = document.createElement('label');
      label.textContent = title;
      const input = document.createElement(tag);
      input.value = key === 'body' && isEquipment
        ? feature.body || equipmentDescription(feature)
        : feature[key] ?? '';
      if (key === 'body') input.rows = 5;
      input.addEventListener('input', () => {
        feature[key] = input.value;
        if (isEquipment) {
          heading.firstElementChild.textContent = entryName();
          if (key === 'title') weaponCheckbox.checked = isEquipmentWeapon(feature);
          updateWeight();
        } else {
          entryTitle.textContent = entryName();
        }
        if (isEquipment) updateItemDescription();
        else preview.textContent = feature.body;
        if (save() && isEquipment) {
          if (key === 'title') updateAttunedEquipment();
          if (feature.equipped) {
            updateEquippedWeight();
            updateEquipmentStats();
          }
        }
      });
      label.append(input);
      editor.append(label);
    }
    if (isEquipment) {
      const magicLabel = document.createElement('label');
      magicLabel.className = 'check';
      const magical = document.createElement('input');
      magical.type = 'checkbox';
      magical.checked = feature.magical === true;
      function saveEquipmentSetting(key, value, replacement) {
        const previous = feature[key];
        const previousAttuned = feature.attuned;
        feature[key] = value;
        if (value !== previous && ['magical', 'requiresAttunement'].includes(key) && feature.attuned) {
          feature.attuned = false;
        }
        if (replacement) replacement.attuned = false;
        if (!save({requireCurrent: true})) {
          if (previous === undefined) delete feature[key];
          else feature[key] = previous;
          if (previousAttuned === undefined) delete feature.attuned;
          else feature.attuned = previousAttuned;
          if (replacement) replacement.attuned = true;
          return false;
        }
        if (feature.equipped || replacement?.equipped) {
          updateEquipmentStats();
        }
        return true;
      }

      const bonusFields = document.createElement('div');
      bonusFields.hidden = !magical.checked;
      const amountLabel = document.createElement('label');
      const amount = document.createElement('input');
      amount.type = 'number';
      amount.step = '1';
      amount.value = feature.magicBonusAmount ?? 0;
      amountLabel.append('Magical bonus', amount);
      const targetLabel = document.createElement('label');
      const target = document.createElement('select');
      target.add(new Option('Choose a stat', ''));
      for (const [key, title] of equipmentBonusTargets) target.add(new Option(title, key));
      target.value = feature.magicBonusTarget ?? '';
      targetLabel.append('Applies to', target);
      bonusFields.append(amountLabel, targetLabel);
      amount.addEventListener('change', () => {
        const value = amount.value === '' ? 0 : amount.valueAsNumber;
        if (amount.validity.valid && Number.isSafeInteger(value)) saveEquipmentSetting('magicBonusAmount', value);
        amount.value = feature.magicBonusAmount ?? 0;
      });
      target.addEventListener('change', () => {
        if (!saveEquipmentSetting('magicBonusTarget', target.value)) target.value = feature.magicBonusTarget ?? '';
      });

      const requiresLabel = document.createElement('label');
      requiresLabel.className = 'check equipment-attunement';
      const requires = document.createElement('input');
      requires.type = 'checkbox';
      requiresLabel.append(requires, ' Requires attunement');

      const attunedLabel = document.createElement('label');
      attunedLabel.className = 'check equipment-attunement';
      const attuned = document.createElement('input');
      attuned.type = 'checkbox';
      attuned.setAttribute('aria-describedby', heading.firstElementChild.id);
      attunedLabel.append(attuned, ' Attuned');
      equipmentControls.append(attunedLabel);

      function updateAttunement() {
        magical.checked = feature.magical === true;
        requires.checked = feature.requiresAttunement === true;
        attuned.checked = feature.attuned === true;
        requiresLabel.hidden = bonusFields.hidden = !magical.checked;
        attunedLabel.hidden = !magical.checked || (!requires.checked && !attuned.checked);
        heading.firstElementChild.textContent = entryName();
      }
      for (const [key, control] of [['magical', magical], ['requiresAttunement', requires]]) {
        control.addEventListener('change', () => {
          if (saveEquipmentSetting(key, control.checked)) updateAttunedEquipment();
          updateAttunement();
        });
      }
      attuned.addEventListener('change', async () => {
        const checked = attuned.checked;
        const current = attunedEquipment();
        updateAttunement();
        if (checked && (!feature.magical || !feature.requiresAttunement)) return;
        if (checked && current.length > attunementLimit) return;
        if (checked && current.length === attunementLimit) {
          const replacement = await chooseAttunementReplacement(feature, current);
          if (!replacement || !saveEquipmentSetting('attuned', true, replacement)) return;
          const openRows = [...list.querySelectorAll('.equipment-entry > details')].map(row => row.open);
          renderSectionEntries(destination);
          list.querySelectorAll('.equipment-entry > details').forEach((row, itemIndex) => {
            row.open = openRows[itemIndex];
          });
          list.querySelectorAll('.equipment-attunement input[aria-describedby]')[index]?.focus();
        } else if (saveEquipmentSetting('attuned', checked)) {
          updateAttunement();
          updateAttunedEquipment();
        }
      });
      updateAttunement();
      const weaponLabel = document.createElement('label');
      weaponLabel.className = 'check';
      weaponCheckbox = document.createElement('input');
      weaponCheckbox.type = 'checkbox';
      weaponCheckbox.checked = isEquipmentWeapon(feature);
      weaponCheckbox.addEventListener('change', () => {
        saveEquipmentSetting('isWeapon', weaponCheckbox.checked);
        weaponCheckbox.checked = isEquipmentWeapon(feature);
      });
      weaponLabel.append(weaponCheckbox, ' Weapon (show in Attacks & Spells when equipped)');
      magicLabel.append(magical, ' Magical');
      editor.append(weaponLabel, magicLabel, requiresLabel, bonusFields);
    }
    if (isEquipment) {
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'settings-gear equipment-edit';
      edit.textContent = '⚙';
      edit.setAttribute('aria-describedby', heading.firstElementChild.id);
      edit.setAttribute('aria-controls', editor.id);

      function setEquipmentEditing(editing) {
        editor.hidden = !editing;
        preview.hidden = editing;
        edit.setAttribute('aria-expanded', String(editing));
        edit.setAttribute('aria-pressed', String(editing));
        edit.setAttribute('aria-label', editing ? 'Finish editing item' : 'Edit item');
        edit.title = editing ? 'Done editing' : 'Edit item';
      }
      setEquipmentEditing(false);
      edit.onclick = () => {
        const editing = editor.hidden;
        if (editing) section.open = true;
        setEquipmentEditing(editing);
        if (editing) editor.querySelector('input').focus();
      };
      heading.addEventListener('click', event => {
        if (editor.hidden) return;
        event.preventDefault();
        setEquipmentEditing(false);
      });
      section.addEventListener('toggle', () => {
        if (!section.open) setEquipmentEditing(false);
      });
      equipmentControls.append(edit);
    }
    const actions = document.createElement('div');
    actions.className = 'ref-actions';
    if (feature.url && !isFeature) {
      const source = document.createElement('a');
      source.href = webUrl(feature.url).href;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'Open source';
      actions.append(source);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quiet';
    remove.textContent = 'Remove ' + destination.label.toLowerCase();
    remove.onclick = () => {
      records.splice(index, 1);
      if (save()) {
        renderSectionEntries(destination);
        if (isEquipment && feature.equipped) {
          updateEquipmentStats();
        }
      } else records.splice(index, 0, feature);
      (list.querySelector('summary') ?? list.parentElement.querySelector('h3, h2'))?.focus();
    };
    if (isFeature) remove.classList.add('feature-edit-controls');
    actions.append(remove);
    (isEquipment ? editor : section).append(actions);
    if (profileEntry) {
      const article = document.createElement('article');
      article.className = 'profile-entry';
      article.append(entryTitle, preview, section);
      list.append(article);
    } else {
      list.append(equipmentRow ?? section);
      if (pinOwner) {
        feature.id ??= crypto.randomUUID();
        mountFeaturePin(section, JSON.stringify([pinOwner, feature.id]), pinOwner,
          destination.pinSource ?? byId(destination.identityKey + '-features'));
      }
    }
  }
}

for (const destination of destinations) {
  if (destination.identityKey) {
    setupIdentityFeatureEditor(destination);
    mountFeatureAdder(byId(destination.identityKey + '-features'), destination);
  }
  if (destination === spellbookSection || destination.key === 'attackReferences') continue;
  if (destination.field) {
    const list = document.createElement('div');
    list.id = destination.id;
    byId('profile-' + destination.field).append(list);
  }
  renderSectionEntries(destination);
}

if (referencePage === 'character-sheet') {
  mountFeatureAdder(byId('features'), destinations.find(({key}) => key === 'features'));
  renderClassFeatures();
  const equipment = destinations.find(({key}) => key === 'equipmentReferences');
  const category = byId('equipment-category');
  const select = byId('equipment-item');
  const custom = byId('custom-equipment');
  const customItem = '__custom__';
  for (const label of Object.keys(equipmentGroups)) category.add(new Option(label, label));
  category.add(new Option('Custom item', customItem));

  function updateCustomItem() {
    const showCustom = select.value === customItem;
    byId('custom-equipment-label').hidden = !showCustom;
    custom.disabled = !showCustom;
    custom.setCustomValidity('');
  }

  function updateEquipmentChoices() {
    const group = category.value;
    select.replaceChildren(new Option(group ? 'Choose an item' : 'Choose a category first', ''));
    select.disabled = !group;
    if (group === customItem) {
      select.add(new Option('Custom item…', customItem));
      select.value = customItem;
    } else if (Object.hasOwn(equipmentGroups, group)) {
      for (const item of Object.keys(equipmentGroups[group])) select.add(new Option(item, item));
      select.add(new Option('Custom item…', customItem));
    }
    updateCustomItem();
  }

  category.addEventListener('change', updateEquipmentChoices);
  updateEquipmentChoices();
  select.addEventListener('change', updateCustomItem);
  custom.addEventListener('input', () => custom.setCustomValidity(''));
  byId('equipment-picker').addEventListener('submit', event => {
    event.preventDefault();
    const title = custom.disabled ? select.value : custom.value.trim();
    if (!title && custom.disabled) return;
    if (!title) {
      custom.setCustomValidity('Enter an item name.');
      custom.reportValidity();
      return;
    }
    const entries = sheet[equipment.key] ??= [];
    const entry = {title, body: '', url: ''};
    if (custom.disabled) entry.catalogItem = title;
    const preset = custom.disabled ? wondrousItem(entry) : undefined;
    if (custom.disabled) entry.body = equipmentDescription(entry);
    if (category.value === wondrousCategory) {
      entry.magical = true;
      if (preset?.requiresAttunement) entry.requiresAttunement = true;
    }
    entries.push(entry);
    if (!save()) {
      entries.pop();
      return;
    }
    renderSectionEntries(equipment);
    event.currentTarget.reset();
    updateEquipmentChoices();
    const addItem = byId('equipment-add');
    addItem.open = false;
    addItem.querySelector('summary').focus();
  });
}
