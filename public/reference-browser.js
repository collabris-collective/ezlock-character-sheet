const subclassThemes = {
  Alchemist: 'Brews magical elixirs and specializes in healing and chemical effects.',
  Armorer: 'Builds a suit of magical armor for frontline defense or infiltration.',
  Artillerist: 'Creates eldritch cannons and channels destructive magic through a focus.',
  'Battle Smith': 'Fights with magically enhanced weapons alongside a Steel Defender.',
  'Path of the Berserker': 'Channels rage into a frantic assault.',
  'Path of the Totem Warrior': 'Draws on animal spirits to shape the benefits of rage.',
  'Path of the Ancestral Guardian': 'Calls on ancestral spirits to protect allies.',
  'Path of the Storm Herald': 'Surrounds their rage with the power of desert, sea, or tundra.',
  'Path of the Zealot': 'Channels divine power through rage.',
  'Path of the Beast': 'Manifests natural weapons when raging.',
  'Path of Wild Magic': 'Releases unpredictable magical surges when raging.',
  'College of Lore': 'Collects knowledge, undermines foes with words, and learns spells from outside the bard list.',
  'College of Valor': 'Inspires allies in combat and fights alongside them.',
  'College of Glamour': 'Uses Feywild magic to enthrall audiences and rally allies.',
  'College of Swords': 'Combines performance with weapon flourishes.',
  'College of Whispers': 'Uses psychic manipulation and stolen identities.',
  'College of Creation': 'Animates objects and gives physical form to the magic of creation.',
  'College of Eloquence': 'Specializes in persuasion and speech that unsettles foes.',
  'College of Spirits': 'Channels supernatural tales through performance.',
  'Circle of the Land': 'Draws extra spells and magic from a chosen environment.',
  'Circle of the Moon': 'Specializes in combat-oriented Wild Shape.',
  'Circle of Dreams': 'Uses Feywild magic to heal and shelter companions.',
  'Circle of the Shepherd': 'Calls on spirit totems and supports summoned creatures.',
  'Circle of Spores': 'Uses fungal spores to harm foes and animate the dead.',
  'Circle of Stars': 'Channels constellations through a star map and Starry Form.',
  'Circle of Wildfire': 'Summons a wildfire spirit and balances destruction with renewal.',
  Champion: 'Emphasizes physical training and more frequent critical hits.',
  'Battle Master': 'Uses superiority dice to perform combat maneuvers.',
  'Eldritch Knight': 'Combines martial training with wizard spellcasting.',
  'Arcane Archer': 'Infuses arrows with specialized magical effects.',
  Cavalier: 'Protects allies and controls nearby enemies.',
  Samurai: 'Uses discipline and resolve to press a decisive attack.',
  'Echo Knight': 'Manifests an echo to strike or maneuver from another position.',
  'Psi Warrior': 'Uses psionic power for defense, movement, and attacks.',
  'Rune Knight': 'Invokes giant runes and grows to giant size.',
  'Purple Dragon Knight': 'Extends martial resolve and leadership to allies.',
  'Way of the Open Hand': 'Uses precise strikes to control an opponent’s movement.',
  'Way of Shadow': 'Uses darkness and stealth to infiltrate and fight.',
  'Way of the Four Elements': 'Channels ki into elemental disciplines.',
  'Way of the Drunken Master': 'Uses unpredictable movement and evasive footwork.',
  'Way of the Kensei': 'Specializes in disciplined use of chosen weapons.',
  'Way of the Sun Soul': 'Projects radiant energy through martial arts.',
  'Way of the Long Death': 'Studies mortality and draws power from nearby death.',
  'Way of Mercy': 'Uses touch to heal allies or harm enemies.',
  'Way of the Astral Self': 'Manifests parts of an astral self.',
  'Way of the Ascendant Dragon': 'Emulates dragons with elemental strikes and breath.',
  Hunter: 'Chooses combat techniques for different quarry and threats.',
  'Beast Master': 'Adventures alongside a trained beast companion.',
  'Gloom Stalker': 'Ambushes enemies and thrives in darkness.',
  'Horizon Walker': 'Uses planar energy and watches for planar crossings.',
  'Monster Slayer': 'Studies dangerous creatures and counters their supernatural abilities.',
  'Fey Wanderer': 'Combines ranger training with Feywild magic and influence.',
  Swarmkeeper: 'Commands a magical swarm to aid attacks and movement.',
  Drakewarden: 'Adventures alongside a drake companion.',
  Thief: 'Specializes in climbing, quick hands, and using objects.',
  Assassin: 'Specializes in surprise attacks, disguise, and infiltration.',
  'Arcane Trickster': 'Combines rogue skills with spells and an enhanced Mage Hand.',
  Inquisitive: 'Reads people and scenes to uncover secrets and openings.',
  Mastermind: 'Uses deception, strategy, and coordinated assistance.',
  Scout: 'Excels at wilderness skills and moving away from threats.',
  Swashbuckler: 'Uses confident footwork to fight one-on-one.',
  Phantom: 'Draws knowledge and power from spirits of the dead.',
  Soulknife: 'Manifests psychic blades and applies psionic power to rogue skills.',
  'Draconic Bloodline': 'Channels innate magic tied to a draconic ancestor.',
  'Wild Magic': 'Draws on chaotic magic that can produce unpredictable surges.',
  'Divine Soul': 'Combines innate sorcery with access to cleric magic.',
  'Shadow Magic': 'Channels darkness and the power of the Shadowfell.',
  'Storm Sorcery': 'Channels wind, thunder, and lightning.',
  'Aberrant Mind': 'Uses psionic spells and telepathic communication.',
  'Clockwork Soul': 'Uses magic of order and balance to counter uncertainty.',
  'Lunar Sorcery': 'Attunes spellcasting to phases of the moon.',
  'The Archfey': 'Gains magic of charm, fear, and illusion from a powerful Fey patron.',
  'The Fiend': 'Gains destructive magic and resilience from a fiendish patron.',
  'The Great Old One': 'Gains telepathy and uncanny magic from an alien patron.',
  'The Undying': 'Draws supernatural endurance from a patron that has evaded death.',
  'The Celestial': 'Gains healing and radiant magic from a celestial patron.',
  'The Hexblade': 'Channels a Shadowfell patron through curses and weapon combat.',
  'The Fathomless': 'Draws on a deep-water patron and summons a spectral tentacle.',
  'The Genie': 'Binds magic to a vessel associated with a noble genie.',
  'The Undead': 'Gains a frightening transformation and powers tied to undeath.',
  Bladesinging: 'Blends wizard spellcasting with an agile defensive fighting style.',
  'War Magic': 'Uses quick magical defenses and redirects arcane energy in battle.',
  'Chronurgy Magic': 'Manipulates time to alter outcomes and preserve spells.',
  'Graviturgy Magic': 'Manipulates weight, attraction, and movement.',
  'Order of Scribes': 'Awakens a spellbook and reshapes how its spells are cast.'
};

function subclassOverview(name) {
  if (name.startsWith('School of ')) return 'Specializes in ' + name.slice('School of '.length).toLowerCase() + ' magic.';
  if (name.endsWith(' Domain')) return 'Channels divine magic through the ' + name.slice(0, -7).toLowerCase() + ' domain.';
  if (name.startsWith('Oath of ')) return 'Draws divine power from the ' + name.toLowerCase() + '.';
  return subclassThemes[name] ?? '';
}

const referenceCatalogs = {
  Classes: [...subclassChoices].map(([key, [level, names]]) => {
    const name = titleCaseReference(key);
    const requirement = key === 'blood hunter' ? 'Intelligence 13 and Strength or Dexterity 13' : classMulticlassRequirements.get(name);
    const hitDie = key === 'blood hunter' ? 10 : classHitDice.get(key);
    return {
      name, subtitle: [hitDie && 'Hit Die d' + hitDie, requirement && 'Multiclassing: ' + requirement].filter(Boolean).join(' · '),
      rulesTemplate: byId(key.replaceAll(' ', '-') + '-class-rules'),
      extraRules: key === 'warlock' ? byId('warlock-invocations') : undefined,
      features: earnedClassFeatures(key, 20),
      subclasses: [...names].sort((left, right) => left.localeCompare(right)).map(name => {
        const table = subclassReferenceTable(name, key, titleCaseReference);
        return {
          name, subtitle: 'Choose at class level ' + level,
          rulesTemplate: byId(name.toLowerCase().replaceAll(' ', '-') + '-rules'),
          highlights: [...(subclassHighlights[name] ?? []), ...(subclassAdditionalMilestones[name] ?? [])]
            .sort(([left], [right]) => left - right),
          extraRules: byId(name.toLowerCase().replaceAll(' ', '-') + '-extra-rules'),
          use: subclassUse[name],
          table,
          text: [
            subclassOverview(name),
            !table && subclassSpellLists.has(name) && 'Subclass spell list: ' +
              [...subclassSpellLists.get(name)].map(titleCaseReference).join(', ') + '.',
            subclassSpellSchools.has(name) && 'Typical spell schools: ' + [...subclassSpellSchools.get(name)].join(', ') + '.'
          ].filter(Boolean).join('\n\n')
        };
      })
    };
  }),
  Ancestries: Object.entries(ancestryInformation).map(([name, text]) => ({name, text})),
  Backgrounds: Object.entries(backgroundSkills).map(([key, skills]) => ({
    name: titleCaseReference(key), subtitle: skills.split('|').join(' · '), text: referenceBackgrounds[key] ?? ''
  })),
  Spells: referenceSpellCatalog,
  Feats: Object.entries(featDetails).map(([name, [text, ...choices]]) => ({
    name, text, feat: true,
    subtitle: [featPrerequisites[name] && 'Prerequisite: ' + featPrerequisites[name],
      choices.length && 'Includes choices'].filter(Boolean).join(' · '),
    choices: choices.map(choice => choice.split('|')[0])
  })),
  "Variant Rules": [{
    name: "Spell Points",
    subtitle: "Dungeon Master’s Guide · Spellcasting variant",
    rulesTemplate: byId("spell-points-rules")
  }],
  Items: Object.entries(equipmentGroups).flatMap(([category, entries]) =>
    Object.entries(entries).map(([name, weight]) => ({
      name, groups: [category],
      subtitle: [category, typeof weight === 'number' && weight + ' lb',
        wondrousItem({title: name})?.requiresAttunement && 'Requires attunement'].filter(Boolean).join(' · '),
      text: equipmentDescription({title: name}) || weaponStats.get(name)?.damage || ''
    })))
};

const referenceSaveKey = 'wayfarer-saved-references-v1';
const referenceIds = new Map();
const referencesById = new Map();

function registerReference(entry, category, parent = '') {
  const id = JSON.stringify([category, parent, entry.name, category === 'Items' ? entry.groups[0] : '']);
  referenceIds.set(entry, id);
  referencesById.set(id, {entry, category, parent});
  for (const subclass of entry.subclasses ?? []) registerReference(subclass, category, entry.name);
}
for (const [category, entries] of Object.entries(referenceCatalogs)) {
  for (const entry of entries) registerReference(entry, category);
}

function parseSavedReferences(file) {
  if (file?.format !== 'ezlock-saved-references' || file.version !== 1 ||
      !Array.isArray(file.references) || file.references.some(id => typeof id !== 'string')) {
    throw new Error('Choose an Ezlock Saved References JSON file.');
  }
  return new Set(file.references.filter(id => referencesById.has(id)));
}

function readSavedReferences() {
  try {
    return parseSavedReferences(JSON.parse(localStorage.getItem(referenceSaveKey)));
  } catch {
    return new Set();
  }
}

const savedReferenceList = byId('saved-reference-list');
const savedReferenceStatus = byId('saved-reference-status');
const referenceImportFile = byId('reference-import-file');
const exportReferences = byId('export-references');
let savedReferences = readSavedReferences();

function referenceListData(ids) {
  return {format: 'ezlock-saved-references', version: 1, references: [...ids]};
}

function writeSavedReferences(ids) {
  localStorage.setItem(referenceSaveKey, JSON.stringify(referenceListData(ids)));
  savedReferences = ids;
  renderSavedReferences();
}

function updateReferenceButton(button) {
  const id = button.getAttribute('data-reference-bookmark');
  const {entry} = referencesById.get(id);
  const saved = savedReferences.has(id);
  const label = (saved ? 'Remove ' : 'Save ') + entry.name + (saved ? ' from Saved References' : ' to Saved References');
  button.textContent = saved ? '−' : '+';
  button.title = label;
  button.setAttribute('aria-label', label);
}

function referenceBookmark(id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'reference-bookmark';
  button.setAttribute('data-reference-bookmark', id);
  updateReferenceButton(button);
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const fromList = savedReferenceList.contains(button);
    const nextLink = button.parentElement.nextElementSibling?.querySelector('a') ??
      button.parentElement.previousElementSibling?.querySelector('a');
    const next = readSavedReferences();
    const removing = next.has(id);
    if (removing) next.delete(id);
    else next.add(id);
    try {
      writeSavedReferences(next);
      savedReferenceStatus.textContent = referencesById.get(id).entry.name +
        (removing ? ' removed.' : ' saved.');
      if (fromList) {
        const nextHref = nextLink?.getAttribute('href');
        const newLink = [...savedReferenceList.querySelectorAll('a')].find(link => link.getAttribute('href') === nextHref);
        (newLink ?? byId('import-references')).focus();
      }
    } catch {
      savedReferenceStatus.textContent = 'The reference list could not be saved on this device.';
    }
  });
  return button;
}

function renderSavedReferences() {
  const rows = [];
  for (const id of savedReferences) {
    const {entry, category, parent} = referencesById.get(id);
    const params = new URLSearchParams({category, entry: entry.name});
    if (category === 'Items') params.set('group', entry.groups[0]);
    if (parent) params.set('parent', parent);
    const link = document.createElement('a');
    link.href = 'reference.html?' + params + '#reference-results';
    link.textContent = entry.name;
    const context = document.createElement('small');
    context.textContent = parent ? parent + ' subclass' : category;
    const row = document.createElement('li');
    row.append(link, context, referenceBookmark(id));
    rows.push(row);
  }
  savedReferenceList.replaceChildren(...rows);
  byId('saved-reference-empty').hidden = !!rows.length;
  exportReferences.disabled = !rows.length;
  for (const button of document.querySelectorAll('.reference-result [data-reference-bookmark]')) updateReferenceButton(button);
}

exportReferences.addEventListener('click', () => {
  const file = new Blob([JSON.stringify(referenceListData(savedReferences), null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ezlock-saved-references.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
byId('import-references').addEventListener('click', () => referenceImportFile.click());
referenceImportFile.addEventListener('change', async () => {
  const [file] = referenceImportFile.files;
  referenceImportFile.value = '';
  if (!file) return;
  try {
    if (file.size > 1024 * 1024) throw new Error('Choose a Saved References file smaller than 1 MB.');
    let data;
    try { data = JSON.parse(await file.text()); }
    catch { throw new Error('The file does not contain valid JSON.'); }
    const imported = parseSavedReferences(data);
    const next = readSavedReferences();
    const before = next.size;
    for (const id of imported) next.add(id);
    writeSavedReferences(next);
    const added = next.size - before;
    const skipped = new Set(data.references).size - imported.size;
    savedReferenceStatus.textContent = added + (added === 1 ? ' reference added.' : ' references added.') +
      (skipped ? ' ' + skipped + ' unavailable in this catalog.' : '');
  } catch (error) {
    savedReferenceStatus.textContent = error.message || 'The reference list could not be imported.';
  }
});
window.addEventListener('storage', event => {
  if (event.key !== referenceSaveKey) return;
  savedReferences = readSavedReferences();
  renderSavedReferences();
});
renderSavedReferences();

const referenceButtons = [...document.querySelectorAll('[data-category]')];
const referenceSearch = byId('reference-search');
const referenceGroup = byId('reference-group');
const referenceLevel = byId('reference-level');
const referenceOrder = byId('reference-order');
const referenceSourceOrder = byId('reference-source-order');
const referenceResults = byId('reference-results');
let referenceCategory;

function renderReferenceResults(selectedName = '', parentName = '') {
  if (typeof selectedName !== 'string') selectedName = '';
  const normalizeName = name => name.trim().replaceAll("’", "'").toLowerCase();
  const selected = normalizeName(selectedName);
  const terms = referenceSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searchableText = entry => [entry.name, entry.subtitle, entry.text, entry.rulesTemplate?.content.textContent, entry.extraRules?.content.textContent, entry.use?.join(" "),
    entry.table?.rows.flat().join(" "), ...(entry.groups ?? []),
    ...(entry.features ?? []).map(feature => feature.title), ...(entry.highlights ?? []).map(([, text]) => text)].join(' ').toLowerCase();
  const records = referenceCatalogs[referenceCategory].flatMap(entry => {
    if (referenceGroup.value && !entry.groups?.includes(referenceGroup.value)) return [];
    if (referenceLevel.value && entry.level !== referenceLevel.value) return [];
    if (selected) {
      if (parentName && entry.name !== parentName) return [];
      if (normalizeName(entry.name) === selected) return [{entry, matchingSubclasses: []}];
      const matchingSubclasses = (entry.subclasses ?? []).filter(subclass => normalizeName(subclass.name) === selected);
      return matchingSubclasses.length ? [{entry, matchingSubclasses}] : [];
    }
    const text = searchableText(entry);
    const parentMatches = terms.every(term => text.includes(term));
    const matchingSubclasses = terms.length ? (entry.subclasses ?? []).filter(subclass => {
      const childText = searchableText(subclass);
      return terms.some(term => childText.includes(term) && !text.includes(term)) &&
        terms.every(term => text.includes(term) || childText.includes(term));
    }) : [];
    if (!parentMatches && !matchingSubclasses.length) return [];
    return [{entry, matchingSubclasses}];
  }).sort((left, right) => left.entry.name.localeCompare(right.entry.name));

  byId('reference-count').textContent = records.length
    ? records.length + (records.length === 1 ? ' entry' : ' entries')
    : 'No entries match your search.';
  const makeCard = ({entry, matchingSubclasses}) =>
    referenceCard(entry, matchingSubclasses, Boolean(selected));
  const order = referenceCategory === 'Spells' ? referenceOrder.value : 'alphabetical';
  byId('reference-source-order-label').hidden = order !== 'source';
  if (order === 'alphabetical') {
    referenceResults.replaceChildren(...records.map(makeCard));
    return;
  }

  const byLevel = order === 'level';
  const groups = new Map();
  for (const record of records) {
    const key = byLevel ? record.entry.level : record.entry.source ?? '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  const keys = byLevel ? Object.keys(referenceSpellLevels) :
    [...groups.keys()].filter(Boolean).sort((left, right) => left.localeCompare(right)).concat('');
  const sections = document.createDocumentFragment();
  for (const key of keys) {
    const spells = groups.get(key);
    if (!spells) continue;
    const section = document.createElement('section');
    section.className = 'reference-spell-group';
    const heading = document.createElement('h3');
    heading.textContent = byLevel ? (key === '0' ? 'Cantrips' : referenceSpellLevels[key]) :
      key || 'Source not listed';
    section.append(heading);
    if (order === 'source' && referenceSourceOrder.value === 'level') {
      for (const [level, label] of Object.entries(referenceSpellLevels)) {
        const atLevel = spells.filter(({entry}) => entry.level === level);
        if (!atLevel.length) continue;
        const levelHeading = document.createElement('h4');
        levelHeading.textContent = level === '0' ? 'Cantrips' : label;
        section.append(levelHeading, ...atLevel.map(makeCard));
      }
    } else {
      section.append(...spells.map(makeCard));
    }
    sections.append(section);
  }
  referenceResults.replaceChildren(sections);
}

const featFeatureLinks = {
  spellcasting: 'Spellcasting',
  'pact magic': 'Pact Magic',
  'eldritch invocation': 'Eldritch Invocations',
  'fighting style': 'Fighting Style',
  'battle master maneuvers': 'Combat Superiority',
  'superiority die': 'Combat Superiority',
  metamagic: 'Metamagic',
  'sorcery points': 'Font of Magic'
};

function showFeatFeature(feature, trigger) {
  const dialog = document.createElement('dialog');
  dialog.className = 'panel feat-feature-dialog';
  const heading = document.createElement('h2');
  heading.id = 'feat-feature-heading';
  heading.textContent = feature;
  dialog.setAttribute('aria-labelledby', heading.id);

  const description = document.createElement('p');
  description.textContent = feature === 'Combat Superiority' ?
    subclassUse['Battle Master'][1] : classFeatureDescription(feature);

  const form = document.createElement('form');
  form.method = 'dialog';
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.autofocus = true;
  form.append(close);
  dialog.append(heading, description, form);

  if (feature === 'Eldritch Invocations') {
    form.before(byId('warlock-invocations').content.cloneNode(true));
  }
  if (feature === 'Fighting Style') {
    const styles = document.createElement('ul');
    for (const style of [
      'Archery · +2 to ranged weapon attack rolls.',
      'Defense · +1 AC while wearing armor.',
      'Dueling · +2 damage when wielding one melee weapon in one hand and no other weapon.',
      'Great Weapon Fighting · With a qualifying two-handed or versatile melee weapon held in both hands, reroll a weapon damage die showing 1 or 2 and keep the new roll.',
      'Protection · While wielding a shield, react to impose disadvantage when a creature you can see attacks someone else within 5 feet of you.',
      'Two-Weapon Fighting · Add your ability modifier to the damage of the bonus-action attack.'
    ]) {
      const item = document.createElement('li');
      item.textContent = style;
      styles.append(item);
    }
    form.before(styles);
  }
  dialog.addEventListener('close', () => {
    dialog.remove();
    trigger.focus();
  }, {once: true});
  document.body.append(dialog);
  dialog.showModal();
}

function appendFeatFeatureLinks(container, text) {
  const terms = /\b(?:Spellcasting|Pact Magic|eldritch invocation|Fighting Style|Battle Master maneuvers|superiority die|Metamagic|sorcery points)\b/gi;
  let end = 0;
  for (const match of text.matchAll(terms)) {
    container.append(text.slice(end, match.index));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'feat-feature-link';
    button.textContent = match[0];
    button.setAttribute('aria-haspopup', 'dialog');
    button.onclick = () => showFeatFeature(featFeatureLinks[match[0].toLowerCase()], button);
    container.append(button);
    end = match.index + match[0].length;
  }
  container.append(text.slice(end));
}

function referenceCard(entry, matchingSubclasses = [], expanded = false) {
  const card = document.createElement('details');
  card.className = 'feature-entry reference-result';
  const summary = document.createElement('summary');
  const title = document.createElement('span');
  title.textContent = entry.name;
  summary.append(title);
  if (entry.subtitle) {
    const meta = document.createElement('small');
    meta.textContent = entry.subtitle;
    summary.append(meta);
  }
  const id = referenceIds.get(entry);
  summary.append(referenceBookmark(id));
  card.append(summary);
  // Populate longer descriptions only when the entry is opened.
  function populate() {
    if (!card.open) return;
    card.removeEventListener('toggle', populate);
    const actions = document.createElement('div');
    actions.className = 'reference-detail-actions';
    actions.append(referenceBookmark(id));
    card.append(actions);
    if (entry.text) {
      const body = document.createElement('p');
      body.className = 'profile-entry-text';
      if (entry.feat) appendFeatFeatureLinks(body, entry.text);
      else body.textContent = entry.text;
      card.append(body);
    }
    if (entry.table && entry.rulesTemplate?.id !== 'arcana-domain-rules') {
      card.append(renderSubclassTable(entry.table));
    }
    if (entry.rulesTemplate) card.append(entry.rulesTemplate.content.cloneNode(true));
    if (!entry.rulesTemplate && entry.use) {
      const heading = document.createElement('h4');
      heading.textContent = entry.use[0];
      const body = document.createElement('p');
      body.textContent = entry.use[1];
      card.append(heading, body);
    }
    if (!entry.rulesTemplate && entry.highlights?.length) {
      const heading = document.createElement('h4');
      heading.textContent = 'Features by class level';
      const list = document.createElement('ul');
      for (const [level, text] of entry.highlights) {
        const item = document.createElement('li');
        const milestone = document.createElement('strong');
        milestone.textContent = 'Level ' + level;
        item.append(milestone, ' · ' + text);
        list.append(item);
      }
      card.append(heading, list);
    }
    if (entry.extraRules) card.append(entry.extraRules.content.cloneNode(true));
    if (entry.subclasses?.length) {
      const section = document.createElement('section');
      section.className = 'reference-subclasses';
      const heading = document.createElement('h3');
      heading.textContent = 'Subclasses';
      section.append(heading);
      const subclasses = matchingSubclasses.length ? matchingSubclasses : entry.subclasses;
      for (const subclass of subclasses) {
        section.append(referenceCard(subclass, [], matchingSubclasses.length > 0));
      }
      card.append(section);
    }
    if ((!entry.rulesTemplate && entry.features?.length) || entry.choices?.length) {
      const list = document.createElement('ul');
      for (const feature of entry.features ?? []) {
        const row = document.createElement('li');
        const detail = document.createElement('details');
        const heading = document.createElement('summary');
        const body = document.createElement('p');
        heading.textContent = 'Level ' + feature.rank + ' · ' + feature.title;
        body.textContent = classFeatureDescription(feature.title);
        detail.append(heading, body);
        row.append(detail);
        list.append(row);
      }
      for (const choice of entry.choices ?? []) {
        const row = document.createElement('li');
        row.textContent = choice;
        list.append(row);
      }
      card.append(list);
    }
    if (referenceCategory === 'Classes' ||
        (referenceCategory === 'Ancestries' && entry.name === 'Aarakocra')) addSpellPopovers(card);
  }
  card.addEventListener('toggle', populate);
  card.open = expanded || matchingSubclasses.length > 0;
  if (card.open) populate();
  return card;
}

function renderSubclassTable({caption, heads, rows, note}) {
  const container = document.createElement('div');
  const scroll = document.createElement('div');
  scroll.className = 'subclass-table-scroll';
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', caption);
  const table = document.createElement('table');
  table.className = 'subclass-progression-table';
  table.createCaption().textContent = caption;
  const head = table.createTHead().insertRow();
  for (const label of heads) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    head.append(th);
  }
  const body = table.createTBody();
  for (const [label, ...values] of rows) {
    const row = body.insertRow();
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = label;
    row.append(th);
    for (const value of values) row.insertCell().textContent = value;
  }
  scroll.append(table);
  const text = document.createElement('p');
  text.textContent = note;
  container.append(scroll, text);
  return container;
}

function chooseReferenceCategory(category) {
  referenceCategory = category;
  for (const button of referenceButtons) button.setAttribute('aria-pressed', String(button.dataset.category === category));
  const groups = [...new Set(referenceCatalogs[category].flatMap(entry => entry.groups ?? []))].sort();
  byId('reference-group-label').hidden = !groups.length;
  byId('reference-group-label').firstElementChild.textContent = category === 'Items' ? 'Item category' : 'Class';
  referenceGroup.replaceChildren(new Option(category === 'Items' ? 'All categories' : 'All classes', ''),
    ...groups.map(group => new Option(group, group)));
  byId('reference-level-label').hidden = category !== 'Spells';
  byId('reference-order-label').hidden = category !== 'Spells';
  referenceLevel.value = '';
  referenceSearch.value = '';
  referenceSearch.placeholder = category === 'Classes' ? 'Search classes or subclasses' : 'Search ' + category.toLowerCase();
  renderReferenceResults();
}

referenceLevel.replaceChildren(new Option('All levels', ''),
  ...Object.entries(referenceSpellLevels).map(([level, label]) => new Option(label, level)));
for (const button of referenceButtons) button.onclick = () => chooseReferenceCategory(button.dataset.category);
referenceSearch.addEventListener('input', renderReferenceResults);
referenceGroup.addEventListener('change', renderReferenceResults);
referenceLevel.addEventListener('change', renderReferenceResults);
referenceOrder.addEventListener('change', renderReferenceResults);
referenceSourceOrder.addEventListener('change', renderReferenceResults);
const referenceParams = new URLSearchParams(location.search);
const initialCategory = referenceParams.get('category');
chooseReferenceCategory(Object.hasOwn(referenceCatalogs, initialCategory) ? initialCategory : 'Classes');
const initialGroup = referenceParams.get('group');
if ([...referenceGroup.options].some(option => option.value === initialGroup)) referenceGroup.value = initialGroup;
const initialLevel = referenceParams.get('level');
if (referenceCategory === 'Spells' && [...referenceLevel.options].some(option => option.value === initialLevel)) {
  referenceLevel.value = initialLevel;
}
const initialEntry = referenceParams.get('entry') ?? '';
renderReferenceResults(initialEntry, referenceParams.get('parent') ?? '');
const destination = document.getElementById(location.hash.slice(1));
if (destination && referenceResults.contains(destination)) {
  for (let node = destination; node && node !== referenceResults; node = node.parentElement) {
    if (node instanceof HTMLDetailsElement) node.open = true;
  }
  requestAnimationFrame(() => destination.scrollIntoView());
}
