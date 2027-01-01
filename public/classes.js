function featureRulesTitle(title) {
  return title.split(' · ')[0].replace(/ \([^)]*\)$/, '').replace(/ improvements?$/i, '')
    .replace(/[’‘]/g, "'").toLowerCase();
}

function classRulesByFeature(classKey) {
  const template = byId(classKey.replaceAll(' ', '-') + '-class-rules');
  const rules = new Map();
  for (const entry of template?.content.children ?? []) {
    if (!entry.matches('details')) continue;
    const summary = entry.querySelector(':scope > summary');
    if (!summary) continue;
    const children = [...entry.children].filter(child => child !== summary);
    rules.set(featureRulesTitle(summary.textContent.trim()), children);
    for (const heading of entry.querySelectorAll(':scope > h5')) {
      // Nested features can have their own sheet entry, such as Cleric's Turn Undead.
      const section = [];
      for (let child = heading.nextElementSibling; child && !child.matches('h5'); child = child.nextElementSibling) {
        section.push(child);
      }
      if (section.length) rules.set(featureRulesTitle(heading.textContent.trim()), section);
    }
  }
  return rules;
}

function addFeatureTableDropdowns(body) {
  for (const table of body.querySelectorAll('table')) {
    const wrapper = table.parentElement.closest('.subclass-table-scroll');
    const title = table.caption?.textContent.trim()
      || wrapper?.getAttribute('aria-label') || 'Feature table';
    const dropdown = document.createElement('details');
    dropdown.className = 'feature-entry feature-table-dropdown';
    const summary = document.createElement('summary');
    summary.textContent = title;
    summary.setAttribute('aria-haspopup', 'dialog');

    const dialog = document.createElement('dialog');
    dialog.className = 'panel feat-feature-dialog feature-table-dialog';
    dialog.setAttribute('aria-label', title);
    const scroll = document.createElement('div');
    scroll.className = 'feature-table-scroll';
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', title);
    const form = document.createElement('form');
    form.method = 'dialog';
    const close = document.createElement('button');
    close.textContent = 'Close';
    close.autofocus = true;

    const placement = wrapper?.childElementCount === 1 ? wrapper : table;
    placement.replaceWith(dropdown);
    scroll.append(table);
    form.append(close);
    dialog.append(scroll, form);
    dropdown.append(summary, dialog);
    dropdown.addEventListener('toggle', () => {
      if (dropdown.open && dropdown.isConnected && !dialog.open) dialog.showModal();
    });
    dialog.addEventListener('close', () => {
      dropdown.open = false;
      summary.focus();
    });
  }
}

function appendFeatureRules(entry, rules) {
  const body = document.createElement('div');
  body.className = 'feature-rules';
  body.append(...rules.map(node => node.cloneNode(true)));
  addSpellPopovers(body);
  addFeatureTableDropdowns(body);
  entry.append(body);
}

function appendSwappedSpells(feature, spells) {
  if (!spells.length) return;
  const list = document.createElement('ul');
  list.className = 'feature-spell-swaps';
  list.setAttribute('aria-label', 'Swapped spells');
  function spellName(name) {
    const reference = spellReferenceEntry(name);
    return reference ? makeSpellReferenceButton(name, reference) : name;
  }
  for (const spell of spells) {
    const item = document.createElement('li');
    const original = document.createElement('span');
    original.className = 'feature-spell-original';
    original.append('(Originally ', spellName(spell.swapOriginal), ')');
    item.append(spellName(spell.name), original);
    list.append(item);
  }
  feature.append(list);
}

function mountSubclassSpellSwap(feature, source, title, spells) {
  const entries = spells.filter(spell => spell.swap).map(spell => ({name: spell.name, ...spell.swap}));
  if (!entries.length) return;
  const controls = document.createElement('div');
  controls.className = 'feature-edit-controls';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiet';
  button.textContent = 'Swap spell';
  button.setAttribute('aria-haspopup', 'dialog');
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  controls.append(button, ' ', status);
  feature.append(controls);

  button.addEventListener('click', async () => {
    const swap = await chooseLevelReplacement(title + ' · Replace a spell?', entries, 'Cancel');
    if (!swap) return;
    const previous = sheet.fields;
    const current = characterSpellGrants(previous).spells.find(spell =>
      spell.learnedFrom === source && spell.swap?.key === swap.entry.key &&
      spell.swap.usedKey === swap.entry.usedKey && spell.swap.options.some(option => option.name === swap.name));
    if (!current) {
      status.textContent = 'This swap is no longer available.';
      return;
    }
    const {key, usedKey} = current.swap;
    sheet.fields = {...previous, spellGrantChoices: {
      ...previous.spellGrantChoices, [key]: swap.name, [usedKey]: 'used'
    }};
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      status.textContent = 'The swap could not be saved.';
      return;
    }
    renderClassFeatures();
    document.dispatchEvent(new Event('feat-spells-change'));
    document.querySelector('#class-feature-entries [data-feature="' +
      CSS.escape(feature.dataset.feature) + '"] > summary')?.focus();
  });
}

function earnedSubclassFeatures(name, level) {
  const reference = byId(name.toLowerCase().replaceAll(' ', '-') + '-rules');
  const features = [];
  const overview = [];
  let current;
  for (const node of reference?.content.children ?? []) {
    if (node.matches('h4, details')) {
      const heading = node.matches('details') ? node.querySelector(':scope > summary') : node;
      const match = heading?.textContent.trim().match(/^(.+?) · (?:.+? )?level (\d+)$/i);
      if (match) {
        current = {title: match[1], rank: Number(match[2]), content: []};
        features.push(current);
        if (node.matches('details')) {
          current.content.push(...[...node.children].filter(child => child !== heading));
        }
        continue;
      }
      if (heading?.textContent.trim() === 'Subclass Features') continue;
    }
    (current?.content ?? overview).push(node);
  }

  if (features.length) return {overview, features: features.filter(feature => feature.rank <= level)};

  const milestones = [...(subclassHighlights[name] ?? []), ...(subclassAdditionalMilestones[name] ?? [])]
    .filter(([rank]) => rank <= level)
    .sort(([left], [right]) => left - right)
    .map(([rank, description]) => {
      const body = document.createElement('p');
      body.textContent = description;
      return {rank, title: 'Subclass feature', content: [body]};
    });
  return {overview, features: milestones};
}

function pinnedFeatureRail(sourceEntry) {
  const sibling = sourceEntry.nextElementSibling;
  if (sibling?.classList.contains('pinned-feature-entries')) return sibling;

  const rail = document.createElement('div');
  rail.className = 'pinned-feature-entries';
  sourceEntry.after(rail);
  return rail;
}

function clearPinnedFeatures(owner) {
  for (const card of document.querySelectorAll('#features .pinned-feature-entries > [data-pin-owner]')) {
    if (card.dataset.pinOwner === owner || card.dataset.pinOwner.startsWith(owner + ':')) card.remove();
  }
}

function mountFeaturePin(card, id, owner, sourceEntry) {
  const title = card.querySelector(':scope > summary');
  const anchor = document.createComment('feature location');
  card.before(anchor);
  card.dataset.pinOwner = owner;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiet feature-edit-controls feature-pin';
  const toggle = document.createElement('span');
  toggle.className = 'feature-pin-control';
  toggle.append(button);
  title.after(toggle);
  function place(pinned) {
    button.textContent = pinned ? 'Unpin' : 'Pin';
    button.setAttribute('aria-pressed', String(pinned));
    if (pinned) pinnedFeatureRail(sourceEntry).append(card);
    else anchor.after(card);
  }
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const previous = sheet.fields;
    const pins = new Set(previous.pinnedFeatures ?? []);
    const pinning = !pins.has(id);
    if (pinning) pins.add(id);
    else pins.delete(id);
    sheet.fields = {...previous, pinnedFeatures: [...pins]};
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      return;
    }
    place(pinning);
    if (!pinning) {
      for (let parent = card.parentElement; parent; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
    }
    button.focus();
  });
  place((sheet.fields.pinnedFeatures ?? []).includes(id));
}

function renderClassFeatures() {
  const list = byId('class-feature-entries');
  if (!list) return;
  const openEntries = new Set([...list.querySelectorAll('details[data-feature][open]')]
    .map(entry => entry.dataset.feature));
  clearPinnedFeatures('classes');
  const artificerReference = byId('artificer-reference');
  const classes = characterClasses(sheet.fields);
  const entries = document.createDocumentFragment();

  function addEntry(key, title, parent = entries) {
    const entry = document.createElement('details');
    entry.className = 'feature-entry';
    entry.dataset.feature = key;
    entry.open = openEntries.has(key);
    const summary = document.createElement('summary');
    summary.textContent = title;
    entry.append(summary);
    parent.append(entry);
    return entry;
  }

  function addNotes(entry, key) {
    const savedNotes = sheet.fields.classFeatureNotes ?? {};
    const preview = document.createElement('p');
    preview.className = 'profile-entry-text';
    preview.textContent = savedNotes[key] ?? '';
    preview.hidden = !preview.textContent;
    const form = document.createElement('form');
    form.className = 'feature-edit-controls';
    const label = document.createElement('label');
    label.textContent = 'Feature details';
    const notes = document.createElement('textarea');
    notes.rows = 4;
    notes.value = preview.textContent;
    label.append(notes);
    const submit = document.createElement('button');
    submit.textContent = 'Save details';
    form.append(label, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const previous = sheet.fields.classFeatureNotes;
      sheet.fields.classFeatureNotes = {...previous, [key]: notes.value.trim()};
      if (!save()) {
        sheet.fields.classFeatureNotes = previous;
        return;
      }
      preview.textContent = sheet.fields.classFeatureNotes[key];
      preview.hidden = !preview.textContent;
    });
    entry.append(preview, form);
  }

  function editClass(entry, index, selector, title, alwaysVisible = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = alwaysVisible ? 'quiet' : 'quiet feature-edit-controls';
    button.textContent = title;
    button.addEventListener('click', () => {
      if (byId('identity').hidden) document.querySelector('.identity-edit')?.click();
      byId('class').closest('.character-classes')?.querySelectorAll('.character-class-row')[index]
        ?.querySelector(selector)?.focus();
    });
    entry.append(button);
  }

  const startingFeat = sheet.fields.advancementChoices?.[startingFeatMilestone];
  if (startingFeat?.feat) {
    const entry = addEntry(startingFeatMilestone, 'Free starting feat');
    entry.open ||= !startingFeat.featChoices;
    mountAdvancement(entry, entry.firstElementChild, startingFeatMilestone);
  }

  for (const [index, row] of classes.entries()) {
    const key = row.name.trim().toLowerCase();
    const entry = addEntry('class-' + key, 'Class · ' + row.name);
    entry.style.setProperty('--feature-title-color', featureTitleColor(index + 2));
    mountFeatureSkills(entry, entry.firstElementChild, 'Class · ' + row.name,
      'class:' + (index ? 'added:' : 'first:') + key);
    const details = document.createElement('p');
    const die = classHitDice.get(key);
    details.textContent = 'Level ' + row.level + (die ? ' · Hit Die d' + die : '');
    entry.append(details);
    const features = earnedClassFeatures(key, Number(row.level));
    const referenceRules = classRulesByFeature(key);
    if (features.length) {
      const featureList = document.createElement('ul');
      featureList.className = 'earned-class-features';
      featureList.setAttribute('aria-label', row.name + ' class features');
      for (const {rank, title} of features) {
        const item = document.createElement('li');
        const feature = document.createElement('details');
        feature.className = 'feature-entry';
        const heading = document.createElement('summary');
        heading.textContent = 'Level ' + rank + ' · ' + title;
        const featureKey = 'class:' + key + ':' + rank + ':' + title;
        feature.dataset.feature = featureKey;
        feature.open = openEntries.has(featureKey);
        feature.append(heading);
        const rules = referenceRules.get(featureRulesTitle(title));
        if (rules?.length) appendFeatureRules(feature, rules);
        else {
          const description = document.createElement('p');
          description.textContent = classFeatureDescription(title);
          feature.append(description);
        }
        if (key === 'sorcerer' && featureRulesTitle(title) === 'metamagic') {
          const [start, end] = {3: [0, 2], 10: [2, 3], 17: [3, 4]}[rank];
          const selections = (sheet.fields.metamagicSelections ?? []).slice(start, end).filter(Boolean);
          if (selections.length) heading.textContent += ' (' + selections.join(', ') + ')';
          const link = document.createElement('a');
          link.href = 'spellcasting.html#metamagic';
          link.textContent = selections.length < end - start ? 'Choose Metamagic options' : 'Edit Metamagic options';
          feature.append(link);
        }
        if (['Spellcasting', 'Pact Magic'].includes(title)) {
          const spells = (sheet.spellbook ?? []).filter(spell =>
            spell.swapOriginal && spell.learnedFrom?.trim().toLowerCase() === key);
          appendSwappedSpells(feature, spells);
        }
        if (title === 'Expertise') mountExpertiseChoices(feature, heading, key, rank);
        if (title === 'Ability Score Improvement') {
          const advancementKey = key + ':' + rank;
          const pending = !sheet.fields.advancementChoices?.[advancementKey];
          feature.dataset.feature = advancementKey;
          feature.open = pending || openEntries.has(advancementKey);
          if (pending) entry.open = true;
          mountAdvancement(feature, heading, advancementKey);
        }
        item.append(feature);
        featureList.append(item);
        mountFeaturePin(feature, featureKey, 'classes', entry);
      }
      entry.append(featureList);
    }
    addNotes(entry, 'class:' + key);
    editClass(entry, index, 'select', 'Edit ' + row.name + ' class');
    if (key === 'artificer' && artificerReference) entry.append(artificerReference);
    if (typeof mountClassFeatureDetails === 'function') {
      mountClassFeatureDetails(entry, 'class:' + key);
    }

    const [unlockLevel] = subclassRule(row.name) ?? [Infinity];
    if (row.level < unlockLevel) continue;
    const subclassEntry = addEntry('subclass-' + key,
      'Subclass · ' + (row.subclass || row.name), entry);
    subclassEntry.style.setProperty('--feature-title-color', featureTitleColor(index + 5));
    const subclassDetails = document.createElement('p');
    subclassDetails.textContent = row.subclass
      ? row.name + ' subclass'
      : 'Choose a ' + row.name + ' subclass.';
    subclassEntry.append(subclassDetails);
    if (row.subclass) {
      const featureKey = 'subclass:' + key + ':' + row.subclass;
      const {overview, features} = earnedSubclassFeatures(row.subclass, Number(row.level));
      if (overview.length) appendFeatureRules(subclassEntry, overview);
      const spellFeature = key === 'sorcerer' ? subclassSpellSwapRules.get(row.subclass)?.label : undefined;
      const subclassSpells = spellFeature
        ? characterSpellGrants(sheet.fields).spells.filter(spell => spell.learnedFrom === row.subclass)
        : [];
      if (subclassSpells.length && !features.some(feature => feature.title === spellFeature)) {
        features.push({rank: unlockLevel, title: spellFeature, content: []});
      }
      for (const [index, feature] of features.entries()) {
        const detail = addEntry(featureKey + ':' + feature.rank + ':' + index,
          'Level ' + feature.rank + ' · ' + feature.title, subclassEntry);
        appendFeatureRules(detail, feature.content);
        if (feature.title === spellFeature) {
          appendSwappedSpells(detail, subclassSpells.filter(spell => spell.swapOriginal));
          mountSubclassSpellSwap(detail, row.subclass, spellFeature, subclassSpells);
        }
        mountFeaturePin(detail, detail.dataset.feature, 'classes', subclassEntry);
      }
      addNotes(subclassEntry, featureKey);
      if (typeof mountClassFeatureDetails === 'function') {
        mountClassFeatureDetails(subclassEntry, featureKey);
      }
    }
    editClass(subclassEntry, index, '.character-casting-subclass',
      (row.subclass ? 'Change ' : 'Choose ') + row.name + ' subclass', !row.subclass);
  }
  if (artificerReference && !entries.contains(artificerReference)) list.after(artificerReference);
  list.replaceChildren(entries);
  document.dispatchEvent(new Event('feature-skills-change'));
}

function addedClassHitDice(fields, classes) {
  const previous = characterClasses(fields);
  const previousLevels = previous.reduce((total, row) => total + Number(row.level), 0);
  const assignedLevels = previous.length ? previousLevels :
    (numericValue(fields.maxHp ?? '') >= 1 ? Number(fields.level ?? 1) : 0);
  const gained = classes.reduce((total, row) => total + Number(row.level), 0) - assignedLevels;
  if (!(gained > 0)) return [];

  return classes.flatMap(row => {
    const name = row.name.trim().toLowerCase();
    const existing = previous.find(entry => entry.name.trim().toLowerCase() === name);
    const sides = classHitDice.get(name);
    const count = Number(row.level) - Number(existing?.level ?? 0);
    return sides && count > 0 ? Array.from({length: count}, () => ({name: row.name, sides})) : [];
  }).slice(-gained);
}

function chooseLevelUpHp(dice, modifier) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'panel feat-feature-dialog';
    const title = document.createElement('h2');
    title.id = 'level-up-hp-title';
    title.textContent = 'Hit points for new levels';
    dialog.setAttribute('aria-labelledby', title.id);
    const summary = document.createElement('p');
    const counts = new Map();
    for (const {name, sides} of dice) {
      const label = name + ' (d' + sides + ')';
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    summary.textContent = [...counts].map(([label, count]) => count + ' × ' + label).join(', ') +
      ' · CON ' + signedBonus(modifier) + ' per level';
    const form = document.createElement('form');
    form.method = 'dialog';
    const max = document.createElement('button');
    max.value = 'max';
    max.textContent = 'Take max HP';
    max.autofocus = true;
    const roll = document.createElement('button');
    roll.value = 'roll';
    roll.textContent = 'Roll HP per level';
    const cancel = document.createElement('button');
    cancel.className = 'quiet';
    cancel.value = 'cancel';
    cancel.textContent = 'Cancel level change';
    form.append(max, roll, cancel);
    dialog.append(title, summary, form);
    dialog.addEventListener('close', () => {
      const method = dialog.returnValue;
      dialog.remove();
      if (method !== 'max' && method !== 'roll') {
        resolve(null);
        return;
      }
      const rolls = dice.map(({sides}) => method === 'max' ? sides : Math.floor(Math.random() * sides) + 1);
      const gain = rolls.reduce((total, die) => total + Math.max(1, die + modifier), 0);
      const breakdown = rolls.map((die, index) => dice[index].name + ' d' + dice[index].sides + ' (' + die + ')')
        .join(', ') + ' · CON ' + signedBonus(modifier) + ' per level · Minimum 1 HP per level';
      resolve({gain, rolls, method, breakdown});
    }, {once: true});
    document.body.append(dialog);
    dialog.showModal();
  });
}

function chooseLevelReplacement(title, entries, cancelLabel = 'Skip this level') {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'panel feat-feature-dialog';
    dialog.setAttribute('aria-label', title);
    const form = document.createElement('form');
    form.method = 'dialog';
    const heading = document.createElement('h2');
    heading.textContent = title;
    const before = document.createElement('select');
    const after = document.createElement('select');
    const fromLabel = document.createElement('label');
    const toLabel = document.createElement('label');
    fromLabel.append('Replace', before);
    toLabel.append('With', after);
    before.add(new Option('Choose an existing option', ''));
    for (const [index, entry] of entries.entries()) {
      before.add(new Option(entry.name, String(index)));
    }
    const apply = document.createElement('button');
    apply.value = 'apply';
    apply.textContent = 'Confirm replacement';
    const skip = document.createElement('button');
    skip.className = 'quiet';
    skip.value = 'skip';
    skip.textContent = cancelLabel;
    function updateReplacement() {
      after.replaceChildren(new Option('Choose a replacement', ''));
      for (const option of entries[before.value]?.options ?? []) {
        after.add(new Option(option.name, option.name));
      }
      after.disabled = !before.value;
      apply.disabled = !after.value;
    }
    before.addEventListener('change', updateReplacement);
    after.addEventListener('change', () => { apply.disabled = !after.value; });
    updateReplacement();
    form.append(heading, fromLabel, toLabel, apply, skip);
    dialog.append(form);
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'apply' ? {entry: entries[before.value], name: after.value} : null);
    }, {once: true});
    document.body.append(dialog);
    dialog.showModal();
  });
}

function classSpellLevelUpOptions(spellbook, row, rank) {
  const key = row.name.trim().toLowerCase();
  const startingRank = key === 'ranger' ? 2 : 1;
  const replacesCantrip = key === 'artificer' || (
    ['bard', 'cleric', 'druid', 'sorcerer', 'warlock'].includes(key) &&
    abilityImprovementLevels(key).includes(rank)
  );
  const replacesLeveledSpell = ['bard', 'ranger', 'sorcerer', 'warlock'].includes(key) && rank > startingRank;
  if (!replacesCantrip && !replacesLeveledSpell) return [];
  const ceiling = key === 'ranger' ? Math.ceil(rank / 4) :
    Math.min(key === 'warlock' ? 5 : 9, Math.ceil(rank / 2));
  const spells = spellbook.filter(spell => !spell.featMilestone && !spell.featureGrant &&
    spell.learnedFrom?.trim().toLowerCase() === key);
  const known = new Set(spells.map(spell => grantSpellKey(spell.name ?? '')));
  const records = spellCatalog.filter(record =>
    record.classes?.includes(key) && !known.has(grantSpellKey(record.name)));
  return [true, false].flatMap(cantrip => {
    if (cantrip ? !replacesCantrip : !replacesLeveledSpell) return [];
    const eligible = spell => cantrip ? Number(spell.level) === 0 :
      Number(spell.level) > 0 && Number(spell.level) <= ceiling;
    const options = records.filter(eligible);
    return options.length ? spells.filter(eligible).map(spell => ({name: spell.name, spell, options})) : [];
  });
}

async function collectLevelReplacements(classes, row, startingLevel, {subclassOnly = false} = {}) {
  const spellGrantChoices = {...sheet.fields.spellGrantChoices};
  const knownInfusions = [...(sheet.fields.knownInfusions ?? [])];
  const spellbook = [...(sheet.spellbook ?? [])];
  const key = row.name.trim().toLowerCase();
  let changedGrants = false;
  let changedInfusions = false;
  let changedSpells = false;
  for (let rank = Math.max(2, startingLevel + 1); rank <= row.level; rank++) {
    const title = row.name + ' level ' + rank;
    if (!subclassOnly && key === 'artificer' && rank >= 3) {
      const options = artificerInfusionOptions
        .filter(option => option.level <= rank && !knownInfusions.includes(option.name));
      const entries = knownInfusions.flatMap((name, index) => name ? [{name, index, options}] : []);
      if (options.length && entries.length) {
        const swap = await chooseLevelReplacement(title + ' · Replace an infusion?', entries);
        if (swap) {
          knownInfusions[swap.entry.index] = swap.name;
          changedInfusions = true;
        }
      }
    }
    if (!subclassOnly) {
      for (const cantrip of [false, true]) {
        const entries = classSpellLevelUpOptions(spellbook, row, rank)
          .filter(entry => (Number(entry.spell.level) === 0) === cantrip);
        if (!entries.length) continue;
        const swap = await chooseLevelReplacement(
          title + (cantrip ? ' · Replace a class cantrip?' : ' · Replace a class spell?'), entries);
        if (swap) {
          const record = swap.entry.options.find(option => option.name === swap.name);
          const {classes: lists, ...spell} = record;
          spellbook[spellbook.indexOf(swap.entry.spell)] = {
            ...spell, prepared: false, learnedFrom: row.name,
            swapOriginal: swap.entry.spell.swapOriginal ?? swap.entry.spell.name
          };
          changedSpells = true;
        }
      }
    }
    if (key !== 'sorcerer' || !subclassSpellSwapRules.has(row.subclass)) continue;
    const atLevel = classes.map(entry => entry.name === row.name ? {...entry, level: rank} : entry);
    const {spells} = characterSpellGrants({...sheet.fields, classes: atLevel, spellGrantChoices});
    const entries = spells.filter(spell => spell.learnedFrom === row.subclass && spell.swap)
      .map(spell => ({name: spell.name, ...spell.swap}));
    if (entries.length) {
      const swap = await chooseLevelReplacement(title + ' · Replace a ' + entries[0].label + ' spell?', entries);
      if (swap) spellGrantChoices[swap.entry.key] = swap.name;
      spellGrantChoices[entries[0].usedKey] = swap ? 'used' : 'skipped';
      changedGrants = true;
    }
  }
  return {
    ...(changedSpells ? {spellbook} : {}),
    fields: {
      ...(changedGrants ? {spellGrantChoices} : {}),
      ...(changedInfusions ? {knownInfusions, activeInfusions:
        (sheet.fields.activeInfusions ?? []).filter(name => knownInfusions.includes(name))} : {})
    }
  };
}

function setupCharacterClasses() {
  const classNames = [...classMulticlassRequirements.keys()];
  const pendingSubclassLevels = new Map();
  const originalClass = byId('class');
  const group = originalClass.parentElement;
  group.classList.add('character-classes');
  const list = document.createElement('div');
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'quiet';
  add.textContent = 'Add class';
  const hpStatus = document.createElement('p');
  hpStatus.className = 'rest-status';
  hpStatus.setAttribute('role', 'status');
  originalClass.replaceWith(list, add, hpStatus);

  const savedName = (sheet.fields.class ?? '').trim();
  const legacyName = classNames.find(name => name.toLowerCase() === savedName.toLowerCase()) ?? savedName;
  const legacyLevel = proficiencyBonus(level.value) === null ? 1 : Number(level.value);

  function render(pending = false) {
    const saved = sheet.fields.classes ?? (legacyName ? [{name: legacyName, level: legacyLevel}] : []);
    const rows = pending || !saved.length ? [...saved, {name: '', level: legacyLevel}] : saved;
    const total = saved.reduce((sum, row) => sum + row.level, 0);
    level.readOnly = saved.length > 0;
    add.hidden = pending || !saved.length || total >= 20 || classNames.every(name => saved.some(row => row.name === name));
    list.replaceChildren();
    rows.forEach((row, index) => {
      const line = document.createElement('div');
      line.className = 'character-class-row';
      const name = document.createElement('select');
      name.setAttribute('aria-label', 'Class ' + (index + 1));
      if (index === 0) name.id = 'class';
      const available = classNames.filter(choice => !saved.some((other, i) => i !== index && other.name === choice));
      if (row.name && !available.includes(row.name)) available.unshift(row.name);
      name.add(new Option('Choose class', ''));
      for (const choice of available) name.add(new Option(choice, choice));
      name.value = row.name;
      name.options[0].disabled = !!row.name;

      const rank = document.createElement('select');
      rank.setAttribute('aria-label', 'Level for ' + (row.name || 'new class'));
      const maximum = Math.max(1, 20 - total + (row.name ? row.level : 0));
      for (let n = 1; n <= maximum; n++) rank.add(new Option(String(n), String(n)));
      rank.value = String(row.name ? row.level : saved.length ? 1 :
        proficiencyBonus(level.value) === null ? 1 : Number(level.value));
      rank.disabled = !row.name;

      const commitRow = async control => {
        const next = [...saved];
        next[index] = {name: name.value, level: Number(rank.value)};
        if (name.value === row.name && row.subclass) next[index].subclass = row.subclass;
        const updated = next[index];
        const unlockLevel = subclassRule(updated.name)?.[0] ?? Infinity;
        const newlyEligible = !updated.subclass && updated.level >= unlockLevel &&
          (row.name !== updated.name || row.level < unlockLevel);
        const dice = addedClassHitDice(sheet.fields, next);
        const modifier = abilityModifier(baseAbilityScore(sheet.fields, 'CON')) ?? 0;
        const hp = dice.length ? await chooseLevelUpHp(dice, modifier) : undefined;
        if (hp === null) render(pending);
        const start = row.name === updated.name ? Number(row.level) : 0;
        const replacements = hp !== null && updated.level > start ?
          await collectLevelReplacements(next, updated, start) : undefined;
        const committed = hp !== null && commit(next, hp, replacements);
        if (committed && !updated.subclass && updated.level >= unlockLevel && updated.level > start) {
          const pendingStart = pendingSubclassLevels.get(updated.name) ?? start;
          pendingSubclassLevels.set(updated.name, Math.min(pendingStart, start));
        }
        if (committed && newlyEligible) {
          byId('class-subclass-' + index)?.focus();
        } else {
          list.children[index]?.querySelector(control)?.focus();
        }
      };
      name.addEventListener('change', () => commitRow('select'));
      rank.addEventListener('change', () => commitRow('select:nth-child(2)'));
      line.append(name, rank);
      if (saved.length > 1 || (pending && !row.name)) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'quiet';
        remove.textContent = '×';
        remove.setAttribute('aria-label', row.name ? 'Remove ' + row.name : 'Cancel adding class');
        remove.addEventListener('click', () => {
          if (row.name) commit(saved.filter((_, i) => i !== index));
          else render();
          if (add.hidden) list.querySelector('select')?.focus();
          else add.focus();
        });
        line.append(remove);
      }
      list.append(line);
      const [unlockLevel, options] = subclassRule(row.name) ?? [];
      if (row.level >= unlockLevel) {
        const subclass = document.createElement('select');
        subclass.id = 'class-subclass-' + index;
        const customValue = 'custom:';
        const current = row.subclass ?? '';
        subclass.setAttribute('aria-label', row.name + ' subclass');
        subclass.add(new Option('Choose ' + row.name + ' subclass', ''));
        for (const option of options) subclass.add(new Option(option, option));
        if (current && !options.includes(current)) subclass.add(new Option(current, current));
        subclass.add(new Option('Enter custom subclass…', customValue));
        subclass.value = current;
        subclass.className = 'character-casting-subclass';
        const custom = document.createElement('input');
        custom.className = 'character-casting-subclass';
        custom.placeholder = 'Custom subclass name';
        custom.setAttribute('aria-label', row.name + ' custom subclass name');
        custom.hidden = true;

        async function saveSubclass(value) {
          const next = [...saved];
          next[index] = {...row, subclass: value};
          const start = pendingSubclassLevels.get(row.name);
          const replacements = value && start !== undefined ?
            await collectLevelReplacements(next, next[index], start, {subclassOnly: true}) : undefined;
          if (commit(next, undefined, replacements) && value) pendingSubclassLevels.delete(row.name);
          list.children[index]?.querySelector('select.character-casting-subclass')?.focus();
        }
        subclass.addEventListener('change', () => {
          if (subclass.value === customValue) {
            custom.hidden = false;
            custom.focus();
          } else {
            saveSubclass(subclass.value);
          }
        });
        custom.addEventListener('change', () => {
          const value = custom.value.trim();
          if (value) saveSubclass(value);
        });
        custom.addEventListener('keydown', event => {
          if (event.key !== 'Enter' && event.key !== 'Escape') return;
          event.preventDefault();
          if (event.key === 'Enter' && custom.value.trim()) saveSubclass(custom.value.trim());
          else {
            custom.hidden = true;
            subclass.value = current;
            subclass.focus();
          }
        });
        line.append(subclass, custom);
      }
    });
    renderClassFeatures();
    renderFeatureResources();
  }

  function commit(classes, hp, replacements) {
    const previous = {...sheet.fields};
    const previousSpellbook = sheet.spellbook;
    if (replacements?.spellbook) sheet.spellbook = replacements.spellbook;
    Object.assign(sheet.fields, replacements?.fields);
    sheet.fields.classes = classes;
    sheet.fields.class = classes.map(row => row.name).join(' / ');
    sheet.fields.level = String(classes.reduce((sum, row) => sum + row.level, 0));
    if (hp) {
      const maximum = Math.max(0, numericValue(previous.maxHp ?? '') || 0);
      const current = numericValue(previous.hp ?? '');
      sheet.fields.maxHp = String(maximum + hp.gain);
      sheet.fields.hp = String(Math.min(effectiveMaxHp(sheet.fields),
        (Number.isFinite(current) ? current : maximum) + hp.gain));
    }
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      sheet.spellbook = previousSpellbook;
      render();
      return false;
    }
    if (hp) {
      byId('maxHp').value = sheet.fields.maxHp;
      byId('hp').value = sheet.fields.hp;
      hpStatus.textContent = '+' + hp.gain + ' HP' +
        (hp.method === 'roll' ? ' · Hit Die rolls ' + hp.rolls.join(', ') : ' · Maximum per level');
      if (hp.method === 'roll') {
        openDiceWindow();
        addDiceRoll('Level-up HP', '+' + hp.gain + ' HP', hp.breakdown);
      }
    } else hpStatus.textContent = '';
    level.value = sheet.fields.level;
    level.dispatchEvent(new Event('input'));
    render();
    document.dispatchEvent(new Event('feat-spells-change'));
    for (const ability of advancementAbilities) {
      byId(ability)?.dispatchEvent(new Event('ability-adjustment', {bubbles: true}));
    }
    return true;
  }

  add.addEventListener('click', () => {
    render(true);
    list.lastElementChild.querySelector('select').focus();
  });
  level.addEventListener('input', () => {
    if (!level.readOnly) render();
  });
  render();
}


const artificerInfusionOptions = (() => {
  const reference = byId('artificer-infusion-reference');
  if (!reference) return [];
  const options = [];
  for (const entry of reference.querySelectorAll(':scope > details')) {
    const name = entry.querySelector('summary').textContent;
    if (name === 'Replicate Magic Item') {
      let level = 2;
      for (const row of entry.querySelectorAll('h4, p:has(strong)')) {
        if (row.tagName === 'H4') level = Number(row.textContent.match(/\d+$/)[0]);
        const items = row.textContent.split(' · ')[1];
        if (items) {
          for (const item of items.split(', ')) options.push({
            name: 'Replicate Magic Item: ' + item, level,
            description: 'Create a ' + item + ' using this infusion. Artificer level ' + level +
              ' · ' + row.querySelector('strong').textContent + '.'
          });
        }
      }
    } else {
      const requirement = entry.querySelector('strong').textContent.match(/^(\d+)(?:th|st|nd|rd) level/);
      options.push({name, level: requirement ? Number(requirement[1]) : 2, reference: entry});
    }
  }

  return options;
})();

const artificerReference = byId('artificer-reference');
if (artificerReference) {
  const tracker = byId('infusion-resource');
  const activeChoices = byId('active-infusion-choices');
  const knownChoices = byId('known-infusion-choices');
  const editInfusions = byId('edit-infusions');
  const infusionStatus = byId('infusion-choice-status');
  const infusionOptions = artificerInfusionOptions;

  editInfusions.addEventListener('click', () => {
    knownChoices.hidden = !knownChoices.hidden;
    editInfusions.setAttribute('aria-expanded', String(!knownChoices.hidden));
    if (!knownChoices.hidden) knownChoices.querySelector('select')?.focus();
  });

  function confirmInfusion(name, action, trigger, onConfirm) {
    const dialog = document.createElement('dialog');
    dialog.className = 'panel infusion-dialog';
    dialog.setAttribute('aria-labelledby', 'infusion-confirm-heading');
    const heading = document.createElement('h3');
    heading.id = 'infusion-confirm-heading';
    heading.textContent = name;
    dialog.append(heading);
    const option = infusionOptions.find(entry => entry.name === name);
    if (option?.reference) {
      for (const detail of option.reference.children) {
        if (detail.tagName !== 'SUMMARY') dialog.append(detail.cloneNode(true));
      }
    } else if (option?.description) {
      const description = document.createElement('p');
      description.textContent = option.description;
      dialog.append(description);
    }
    const controls = document.createElement('form');
    controls.method = 'dialog';
    const cancel = document.createElement('button');
    cancel.value = 'cancel';
    cancel.textContent = 'Cancel';
    cancel.autofocus = true;
    const confirm = document.createElement('button');
    confirm.value = 'confirm';
    confirm.textContent = action;
    controls.append(cancel, ' ', confirm);
    dialog.append(controls);
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (dialog.returnValue === 'confirm') onConfirm();
      if (trigger.isConnected) trigger.focus();
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  function saveInfusionChoices(known, active) {
    const previous = sheet.fields;
    sheet.fields = {...previous, knownInfusions: known, activeInfusions: active};
    if (save({requireCurrent: true})) return true;
    sheet.fields = previous;
    infusionStatus.hidden = false;
    infusionStatus.textContent = 'Could not save infusions. Reload the sheet and try again.';
    return false;
  }

  function renderInfusionChoices(rank, knownLimit, activeLimit) {
    const known = sheet.fields.knownInfusions ?? [];
    const active = sheet.fields.activeInfusions ?? [];
    const eligible = infusionOptions.filter(option => option.level <= rank).map(option => option.name);
    const availableKnown = known.slice(0, knownLimit).filter(name => eligible.includes(name));
    const summary = byId('infusion-resource-summary');
    summary.textContent = active.length + ' / ' + activeLimit + ' active · ' +
      availableKnown.length + ' / ' + knownLimit + ' known';
    const legacy = sheet.fields.activeInfusedItems;
    if (!sheet.fields.activeInfusions && Number.isSafeInteger(legacy) && legacy > 0) {
      summary.textContent += ' · Previous active count: ' + legacy + '. Select those infusions to transfer your count.';
    }

    activeChoices.replaceChildren();
    if (!availableKnown.length) activeChoices.textContent = 'Use the gear to choose known infusions.';
    for (const name of [...new Set([...availableKnown, ...active])]) {
      const label = document.createElement('label');
      label.className = 'check';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = active.includes(name);
      check.disabled = !check.checked && active.length >= activeLimit;
      check.addEventListener('change', () => {
        const activating = check.checked;
        check.checked = !activating;
        const commit = () => {
          const next = activating ? [...active, name] : active.filter(value => value !== name);
          if (saveInfusionChoices(known, next)) {
            renderInfusionChoices(rank, knownLimit, activeLimit);
            [...activeChoices.querySelectorAll('input')][[...new Set([...availableKnown, ...active])].indexOf(name)]?.focus();
          }
        };
        if (activating) confirmInfusion(name, 'Activate infusion', check, commit);
        else commit();
      });
      label.append(check, name);
      activeChoices.append(label);
    }

    knownChoices.replaceChildren();
    for (let index = 0; index < Math.max(knownLimit, known.length); index++) {
      const label = document.createElement('label');
      label.textContent = 'Known infusion ' + (index + 1);
      const select = document.createElement('select');
      select.add(new Option('Choose an infusion', ''));
      const current = known[index] ?? '';
      if (index < knownLimit) {
        for (const name of eligible) {
          if (!known.includes(name) || current === name) select.add(new Option(name, name));
        }
      }
      if (current && ![...select.options].some(option => option.value === current)) {
        select.add(new Option(current + ' (outside current limit)', current));
      }
      select.value = current;
      select.addEventListener('change', () => {
        const selected = select.value;
        select.value = current;
        const commit = () => {
          const next = [...known];
          next[index] = selected;
          while (next.length && !next.at(-1)) next.pop();
          if (saveInfusionChoices(next, active.filter(name => next.includes(name)))) {
            renderInfusionChoices(rank, knownLimit, activeLimit);
            knownChoices.querySelectorAll('select')[index]?.focus();
          }
        };
        if (selected) confirmInfusion(selected, 'Learn infusion', select, commit);
        else commit();
      });
      label.append(select);
      knownChoices.append(label);
    }
  }

  function renderArtificerReference() {
    const artificer = characterClasses(sheet.fields).find(entry => entry.name.trim().toLowerCase() === 'artificer');
    artificerReference.hidden = !artificer;
    tracker.hidden = !artificer || Number(artificer.level) < 2;
    if (!artificer) return;
    const rank = Number(artificer.level);
    const infusionTier = [2, 6, 10, 14, 18].filter(minimum => rank >= minimum).length;
    const known = infusionTier ? 2 + 2 * infusionTier : 0;
    const infused = infusionTier ? 1 + infusionTier : 0;
    if (infused) renderInfusionChoices(rank, known, infused);
    const cantrips = 2 + Number(rank >= 10) + Number(rank >= 14);
    const slots = spellSlotMaximums({classes: [artificer]}).regular;
    byId('artificer-progression').textContent = [
      'Artificer level ' + rank,
      'Infusions known ' + known,
      'Infused items ' + infused,
      'Cantrips known ' + cantrips,
      'Class spell slots by level ' + slots.join(' / ')
    ].join(' · ');
  }
  document.addEventListener('input', event => {
    if (event.target.id === 'level') renderArtificerReference();
  }, true);
  renderArtificerReference();
}

document.addEventListener('input', event => {
  if (/^(STR|DEX|CON|INT|WIS|CHA)$/.test(event.target.id)) renderFeatureResources();
});
document.addEventListener('ability-adjustment', renderFeatureResources);
