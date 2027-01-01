const attackList = byId('attack-reference-entries');
const editAttacks = byId('edit-attacks');
let editingAttacks = false;
const nat20Modes = byId('nat-20-settings').querySelectorAll('[data-nat-20-mode]');
const nat20Descriptions = byId('nat-20-description').querySelectorAll('[data-nat-20-description]');
const nat20Status = byId('nat-20-status');

function updateNat20Mode() {
  const mode = sheet.fields.nat20Mode === 'brutal' ? 'brutal' : 'normal';
  for (const button of nat20Modes) {
    button.setAttribute('aria-pressed', String(button.getAttribute('data-nat-20-mode') === mode));
  }
  for (const description of nat20Descriptions) {
    description.hidden = description.getAttribute('data-nat-20-description') !== mode;
  }
}

for (const button of nat20Modes) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const previous = sheet.fields;
    sheet.fields = {...previous, nat20Mode: button.getAttribute('data-nat-20-mode')};
    const saved = save({requireCurrent: true});
    if (!saved) sheet.fields = previous;
    nat20Status.hidden = saved;
    nat20Status.textContent = saved ? '' : 'Could not save the critical hit setting. Reload the sheet and try again.';
    updateNat20Mode();
  });
}
updateNat20Mode();

editAttacks.addEventListener('click', () => {
  editingAttacks = !editingAttacks;
  byId('nat-20-settings').hidden = !editingAttacks;
  if (editingAttacks) updateNat20Mode();
  editAttacks.setAttribute('aria-pressed', String(editingAttacks));
  attackList.classList.toggle('editing-attacks', editingAttacks);
  for (const button of attackList.querySelectorAll('.attack-roll')) {
    updateAttackButtonLabel(button);
  }
});

function updateAttackButtonLabel(button) {
  const name = button.textContent;
  button.setAttribute('aria-label', editingAttacks ? 'Edit ' + name + ' attack' : 'Roll ' + name + ' attack');
}
const spellPicker = byId('attack-spell');
const attackAdd = byId('attack-add');
const attackAddToggle = attackAdd.querySelector('summary');
const spellbook = sheet.spellbook ??= [];
const attacks = sheet.attackReferences ??= [];
function weaponAbilityModifier(weapon) {
  const strength = adjustedAbilityModifier(sheet.fields, 'STR');
  const dexterity = adjustedAbilityModifier(sheet.fields, 'DEX');
  return weapon.ability === 'finesse'
    ? Math.max(strength ?? -Infinity, dexterity ?? -Infinity)
    : weapon.ability === 'DEX' ? dexterity : strength;
}

function weaponAttackBonus(weapon, proficient) {
  const modifier = weaponAbilityModifier(weapon);
  const proficiency = proficient ? proficiencyBonus(sheet.fields.level ?? 1) : 0;
  return modifier === null || !Number.isFinite(modifier) || proficiency === null ? '' : signedBonus(modifier + proficiency);
}

const weaponUpdates = [];

function weaponPicker() {
  const category = document.createElement('select');
  const picker = document.createElement('select');
  category.add(new Option('Choose a category', ''));
  for (const name of Object.keys(weaponGroups)) category.add(new Option(name, name));

  function updateWeapons() {
    const group = category.value;
    picker.disabled = !group;
    const choices = Object.keys(weaponGroups[group] ?? {});
    picker.replaceChildren(new Option(group ? 'Choose a weapon' : 'Choose a category first', ''),
      ...choices.map(name => new Option(name, name)));
  }
  category.addEventListener('change', updateWeapons);
  updateWeapons();
  return {category, picker};
}

function attackRollButton(name, getModifier, getDamage, damageSettings) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'attack-roll';
  button.textContent = name;
  updateAttackButtonLabel(button);
  button.addEventListener('click', event => {
    event.preventDefault();
    const card = button.closest('.weapon-attack');
    if (editingAttacks && card) {
      card.open = true;
      card.querySelector('.attack-editor input, .attack-editor button')?.focus();
      return;
    }
    const die = showD20Roll(button, name + ' attack', getModifier());
    if (die !== undefined) {
      const {formula, modifier = 0, damageType, additionalEffect} = getDamage();
      showDamageActions(name, formula, modifier, die === 20, damageType, damageSettings.extraDamage, damageSettings.extraDamageType, undefined, false, additionalEffect);
    }
  });
  return button;
}

function damageSummary(base, settings) {
  const extra = [settings.extraDamage?.trim(), settings.extraDamageType?.trim()];
  return [base, extra[0] ? extra.filter(Boolean).join(' ') : ''].filter(Boolean).join(' + ') || '—';
}

function additionalDamageEditor(settings, updateSummary, persist) {
  const fields = document.createElement('div');
  fields.className = 'attack-fields';
  for (const [key, title, placeholder] of [
    ['extraDamage', 'Additional damage', 'e.g. 1d6'],
    ['extraDamageType', 'Additional damage type', 'e.g. Fire']
  ]) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.value = settings[key] ?? '';
    input.placeholder = placeholder;
    input.addEventListener('input', () => {
      settings[key] = input.value.trim();
      updateSummary();
      persist();
    });
    label.append(title, input);
    fields.append(label);
  }
  return fields;
}

function equipmentWeaponName(equipment) {
  const name = (equipment.catalogItem ?? equipment.title ?? '').trim().toLowerCase();
  return [...weaponStats.keys()].find(weapon => weapon.toLowerCase() === name);
}

function isEquipmentWeapon(equipment, weaponName = equipmentWeaponName(equipment)) {
  return equipment.isWeapon ?? Boolean(weaponName);
}

function equippedWeaponAttacks() {
  const entries = [];
  for (const equipment of sheet.equipmentReferences ?? []) {
    if (equipment.equipped !== true) continue;
    const weaponName = equipmentWeaponName(equipment);
    if (isEquipmentWeapon(equipment, weaponName)) {
      entries.push({entry: equipment.weaponAttack ?? {}, equipment, weaponName});
    }
  }
  return entries;
}

function renderAttacks() {
  attackList.replaceChildren();
  weaponUpdates.length = 0;
  const spellAttacks = document.createElement('section');
  const rows = [...attacks.map((entry, index) => ({entry, index})), ...equippedWeaponAttacks()];
  const linkedIds = new Set(attacks.map(entry => entry.spellId).filter(Boolean));
  for (const spell of characterSpellbook()) {
    if (activeFeatSpell(sheet.fields, spell) && isSpellAttack(spell) && !linkedIds.has(spell.id)) {
      rows.push({entry: {}, automaticSpell: spell});
    }
  }
  for (const {entry, index, equipment, weaponName, automaticSpell} of rows) {
    const card = document.createElement('details');
    card.className = 'weapon-attack';
    const legend = document.createElement('summary');
    const spell = automaticSpell ?? (entry.spellId ? spellbook.find(record => record.id === entry.spellId) : null);
    legend.textContent = spell?.name || entry.title || (entry.spellId ? 'Linked spell' : 'Attack');
    card.append(legend);
    const editor = document.createElement('div');
    editor.className = 'attack-editor';
    card.append(editor);
    let sourceUrl = equipment?.url ?? entry.url;
    if (spell) {
      const markedAttack = isSpellAttack(spell);
      const ability = () => spellCastingAbility(sheet.fields, spell);
      const attackBonus = () => spellcastingBonus(ability(), sheet.fields.spellAttackItemBonus, 'spellAttack');
      const damageFormula = () => markedAttack
        ? spell.damage?.trim() || entry.damage || spellDamageAtLevel(spell, Number(spell.level), sheet.fields.level,
          adjustedAbilityModifier(sheet.fields, ability()) ?? 0)[0]?.formula || ''
        : entry.damage ?? '';
      const row = document.createElement('span');
      row.className = 'weapon-attack-row';
      const name = attackRollButton(legend.textContent, attackBonus,
        () => ({
          formula: damageFormula(),
          damageType: markedAttack ? spell.damageType : undefined,
          additionalEffect: spellAttackEffects(spell)
        }), spell);
      const bonusText = document.createElement('span');
      bonusText.className = 'weapon-attack-bonus linked-spell-bonus';
      const damageText = document.createElement('span');
      function updateDamageSummary() {
        const base = [damageFormula().trim(), markedAttack ? spell.damageType : ''].filter(Boolean).join(' ');
        damageText.textContent = damageSummary(base, spell);
        damageText.setAttribute('aria-label', 'Damage ' + damageText.textContent);
      }
      updateDamageSummary();
      row.append(name, bonusText, damageText);
      legend.replaceChildren(row);
      if (!markedAttack) {
        const damageLabel = document.createElement('label');
        damageLabel.textContent = 'Damage / type';
        const damage = document.createElement('input');
        damage.value = entry.damage ?? '';
        damage.placeholder = 'e.g. 2d10 force';
        damage.addEventListener('input', () => {
          entry.damage = damage.value;
          updateDamageSummary();
          save();
        });
        damageLabel.append(damage);
        editor.append(damageLabel);
      }
      editor.append(additionalDamageEditor(spell, updateDamageSummary, save));
      if (spell.level !== '' && spell.level != null) {
        const level = document.createElement('p');
        level.className = 'linked-spell-level';
        level.textContent = String(spell.level) === '0' ? 'Cantrip' : 'Level ' + spell.level;
        card.append(level);
      }
      const stats = document.createElement('p');
      stats.className = 'linked-spell-stats';
      function updateSpellStats() {
        const attack = signedBonus(attackBonus());
        const dc = spellcastingBonus(ability(), sheet.fields.spellDcItemBonus, 'spellDc');
        bonusText.textContent = attack;
        bonusText.setAttribute('aria-label', 'Attack bonus ' + attack);
        stats.textContent = 'Spell attack ' + attack + ' · Save DC ' + (dc === null ? '—' : 8 + dc);
        updateDamageSummary();
      }
      weaponUpdates.push(updateSpellStats);
      updateSpellStats();
      card.append(stats);
      if (spell.notes) {
        const description = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Spell description';
        const text = document.createElement('p');
        text.className = 'profile-entry-text';
        text.textContent = spell.notes;
        description.append(summary, text);
        card.append(description);
      }
      sourceUrl = spellReferenceUrl(spell.name || entry.title);
    } else if (entry.spellId) {
      const unavailable = document.createElement('p');
      unavailable.textContent = 'This spell was removed from the Spells section.';
      card.append(unavailable);
    } else {
      const fields = document.createElement('div');
      fields.className = 'attack-fields';
      const row = document.createElement('span');
      row.className = 'weapon-attack-row';
      const bonus = document.createElement('input');
      const damage = document.createElement('input');
      const weapon = weaponStats.get(weaponName ?? entry.title);
      const attackModifier = () => numericValue(bonus.value) + equipmentMagicBonus(equipment, 'weaponAttack');
      const magicDamage = equipmentMagicBonus(equipment, 'weaponDamage');
      const name = attackRollButton(equipment?.title || weaponName || entry.title || 'Attack',
        attackModifier, () => {
          const modifier = weapon && !entry.damage ? weaponAbilityModifier(weapon) : 0;
          return {formula: damage.value, modifier: (Number.isFinite(modifier) ? modifier : 0) + magicDamage};
        }, entry);
      const bonusText = document.createElement('span');
      bonusText.className = 'weapon-attack-bonus';
      const damageText = document.createElement('span');
      row.append(name, bonusText, damageText);
      legend.replaceChildren(row);
      bonus.title = 'Use =-2 to set a negative attack bonus directly. Clear for the calculated bonus.';
      enableNumericAdjustments(bonus);
      damage.title = 'Clear to restore the weapon’s standard damage.';
      for (const [input, title] of [[bonus, 'Attack bonus'], [damage, 'Damage / type']]) {
        const label = document.createElement('label');
        label.textContent = title;
        label.append(input);
        fields.append(label);
      }
      const proficiencyLabel = document.createElement('label');
      proficiencyLabel.className = 'check';
      const proficient = document.createElement('input');
      proficient.type = 'checkbox';
      proficient.checked = entry.proficient === true;
      proficiencyLabel.append(proficient, ' Proficient with this weapon');

      proficiencyLabel.hidden = !weapon;

      function updateSummary() {
        const attackBonus = bonus.value.trim();
        const numericBonus = attackModifier();
        bonusText.textContent = Number.isFinite(numericBonus) ? signedBonus(numericBonus) : attackBonus || '—';
        bonusText.setAttribute('aria-label', 'Attack bonus ' + bonusText.textContent);
        damageText.textContent = damageSummary([damage.value.trim(), magicDamage ? signedBonus(magicDamage) : ''].filter(Boolean).join(' '), entry);
        damageText.setAttribute('aria-label', 'Damage ' + damageText.textContent);
      }

      function updateWeapon() {
        bonus.value = entry.bonus || (weapon ? weaponAttackBonus(weapon, proficient.checked) : '');
        damage.value = entry.damage || weapon?.damage || '';
        updateSummary();
      }
      weaponUpdates.push(updateWeapon);
      function saveWeaponSettings() {
        if (equipment) equipment.weaponAttack = entry;
        save();
      }

      proficient.addEventListener('change', () => {
        entry.proficient = proficient.checked;
        updateWeapon();
        saveWeaponSettings();
      });
      for (const [key, input] of [['bonus', bonus], ['damage', damage]]) {
        input.addEventListener('input', () => {
          entry[key] = input.value;
          updateSummary();
          saveWeaponSettings();
        });
        input.addEventListener('blur', updateWeapon);
      }
      updateWeapon();
      editor.append(fields, proficiencyLabel, additionalDamageEditor(entry, updateSummary, saveWeaponSettings));
      const referenceBody = equipment?.body ?? entry.body;
      if (referenceBody) {
        const details = document.createElement('details');
        const heading = document.createElement('summary');
        heading.textContent = 'Reference details';
        const text = document.createElement('p');
        text.className = 'profile-entry-text';
        text.textContent = referenceBody;
        details.append(heading, text);
        card.append(details);
      }
    }
    if (sourceUrl) {
      const source = document.createElement('a');
      source.href = spell ? sourceUrl : webUrl(sourceUrl).href;
      if (!spell) {
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
      }
      source.textContent = spell ? 'Spell reference' : 'Open source';
      card.append(source);
    }
    if (automaticSpell) {
      attackList.append(card);
      continue;
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quiet';
    remove.textContent = equipment ? 'Unequip weapon' : 'Remove from attacks';
    remove.onclick = () => {
      if (equipment) {
        equipment.equipped = false;
        if (!save()) {
          equipment.equipped = true;
          return;
        }
        refreshEquipmentEntries();
        updateEquipmentStats();
        attackAddToggle.focus();
        return;
      }
      attacks.splice(index, 1);
      if (!save()) attacks.splice(index, 0, entry);
      renderAttacks();
      attackAddToggle.focus();
    };
    editor.append(remove);
    (spell ? spellAttacks : attackList).append(card);
  }
  if (spellAttacks.childElementCount) {
    const heading = document.createElement('h3');
    heading.textContent = 'Spell Attacks';
    spellAttacks.prepend(heading);
    attackList.append(spellAttacks);
  }
  spellPicker.replaceChildren(new Option('Select a spell', ''));
  for (const [index, spell] of spellbook.entries()) {
    if (!activeFeatSpell(sheet.fields, spell) || isSpellAttack(spell) || linkedIds.has(spell.id)) continue;
    spellPicker.add(new Option((spell.name ?? '').trim() || 'Unnamed spell ' + (index + 1), String(index)));
  }
  const unavailable = spellPicker.options.length === 1;
  spellPicker.disabled = unavailable;
  spellPicker.required = !unavailable;
  byId('link-spell').querySelector('button').disabled = unavailable;
}

function addAttackEntry(entry) {
  attacks.push(entry);
  if (!save()) {
    attacks.pop();
    return false;
  }
  renderAttacks();
  return true;
}

const addWeapon = byId('add-weapon');
const {category: newWeaponCategory, picker: newWeapon} = weaponPicker();
for (const [input, title] of [[newWeaponCategory, 'Weapon category'], [newWeapon, 'Weapon']]) {
  const label = document.createElement('label');
  input.id = input === newWeaponCategory ? 'new-attack-category' : 'new-attack-weapon';
  label.htmlFor = input.id;
  label.textContent = title;
  input.required = true;
  addWeapon.querySelector('button').before(label, input);
}

function closeAttackPicker() {
  attackAdd.open = false;
  attackAddToggle.focus();
}

addWeapon.onsubmit = event => {
  event.preventDefault();
  if (!newWeapon.value || !addAttackEntry({title: newWeapon.value, bonus: '', damage: ''})) return;
  addWeapon.reset();
  newWeaponCategory.dispatchEvent(new Event('change'));
  closeAttackPicker();
};

byId('link-spell').onsubmit = event => {
  event.preventDefault();
  const spell = spellPicker.value === '' ? null : spellbook[Number(spellPicker.value)];
  if (!spell) {
    spellPicker.focus();
    return;
  }
  const previousId = spell.id;
  spell.id ??= crypto.randomUUID();
  if (addAttackEntry({spellId: spell.id})) closeAttackPicker();
  else if (!previousId) delete spell.id;
};

function refreshAttackBonuses() {
  for (const update of weaponUpdates) update();
}
for (const id of ['level', 'abilities']) byId(id).addEventListener('input', refreshAttackBonuses);
byId('abilities').addEventListener('ability-adjustment', refreshAttackBonuses);
const oldNotes = byId('old-attack-notes');
oldNotes.hidden = !sheet.fields.spells?.trim();
oldNotes.querySelector('p').textContent = sheet.fields.spells ?? '';
renderAttacks();

document.addEventListener('wild-shape-change', refreshAttackBonuses);

// Common 2014 beast actions. Entries use fixed stat-block attack bonuses.
const beastAttackCatalog = {
  Baboon: [['Bite', 1, '1d4 - 1 piercing', 'Melee weapon attack · Reach 5 ft. · One target. Use advantage when Pack Tactics applies.']],
  Almiraj: [['Horn', 5, '1d4 + 3 piercing', 'Melee weapon attack · Reach 5 ft. · One target.']],
  Wolf: [['Bite', 4, '2d4 + 2 piercing', 'DC 11 Strength save or fall prone.']],
  'Dire Wolf': [['Bite', 5, '2d6 + 3 piercing', 'DC 13 Strength save or fall prone.']],
  'Brown Bear': [['Bite', 5, '1d8 + 4 piercing'], ['Claws', 5, '2d6 + 4 slashing'], ['Multiattack', null, '', 'Make one Bite and one Claws attack.']],
  'Black Bear': [['Bite', 3, '1d6 + 2 piercing'], ['Claws', 3, '2d4 + 2 slashing'], ['Multiattack', null, '', 'Make one Bite and one Claws attack.']],
  'Polar Bear': [['Bite', 7, '1d8 + 5 piercing'], ['Claws', 7, '2d6 + 5 slashing'], ['Multiattack', null, '', 'Make one Bite and one Claws attack.']],
  Panther: [['Bite', 4, '1d6 + 2 piercing'], ['Claw', 4, '1d4 + 2 slashing']],
  Tiger: [['Bite', 5, '1d10 + 3 piercing'], ['Claw', 5, '1d8 + 3 slashing']],
  Lion: [['Bite', 5, '1d8 + 3 piercing'], ['Claw', 5, '1d6 + 3 slashing']],
  'Giant Wolf Spider': [['Bite', 3, '1d6 + 1 piercing', 'DC 11 Constitution save. Roll 2d6 poison damage separately, halved on success.']],
  'Giant Spider': [['Bite', 5, '1d8 + 3 piercing', 'DC 11 Constitution save. Roll 2d8 poison damage separately, halved on success.'], ['Web', 5, '', 'Recharge 5–6. The target is restrained on a hit.']],
  'Giant Badger': [['Bite', 3, '1d6 + 1 piercing'], ['Claws', 3, '2d4 + 1 slashing'], ['Multiattack', null, '', 'Make one Bite and one Claws attack.']],
  Badger: [['Bite', 2, '1 piercing', 'Melee weapon attack · Reach 5 ft. · One target.']],
  Cat: [['Claws', 0, '1 slashing']],
  Spider: [['Bite', 4, '1 piercing', 'DC 9 Constitution save or take 1d4 poison damage.']],
  'Giant Rat': [['Bite', 4, '1d4 + 2 piercing']],
  'Giant Eagle': [['Beak', 5, '1d6 + 3 piercing'], ['Talons', 5, '2d6 + 3 slashing'], ['Multiattack', null, '', 'Make one Beak and one Talons attack.']],
  Ape: [['Fist', 5, '1d6 + 3 bludgeoning'], ['Rock', 5, '1d6 + 3 bludgeoning', 'Range 25/50 ft.'], ['Multiattack', null, '', 'Make two Fist attacks.']],
  Crocodile: [['Bite', 4, '1d10 + 2 piercing', 'The target is grappled and restrained on a hit. Escape DC 12.']],
  'Riding Horse': [['Hooves', 5, '2d4 + 3 bludgeoning']],
  Velociraptor: [['Bite', 4, '1d6 + 2 piercing'], ['Claws', 4, '1d4 + 2 slashing'], ['Multiattack', null, '', 'Make one Bite and one Claws attack.']]
};
const beastAttacksPanel = byId('beast-attacks');
const beastAttackList = byId('beast-attack-list');
const beastAttackForm = byId('beast-attack-form');
const beastAttackStatus = byId('beast-attack-status');

function beastAttackKey(form) {
  return (form.custom || !wildShapeBeasts.some(beast => beast.name === form.name) ? 'custom:' : 'catalog:') + form.name;
}

function renderBeastAttacks() {
  const form = sheet.fields.activeWildShape;
  beastAttacksPanel.hidden = !form;
  beastAttackList.replaceChildren();
  beastAttackStatus.textContent = '';
  if (!form) return;
  byId('beast-attacks-heading').textContent = form.name + ' Attacks';
  const key = beastAttackKey(form);
  const defaults = key.startsWith('catalog:') && Object.hasOwn(beastAttackCatalog, form.name)
    ? beastAttackCatalog[form.name] : [];
  const custom = sheet.beastAttacks?.[key] ?? [];
  for (const [name, bonus, damage, notes] of [...defaults, ...custom]) {
    const row = document.createElement('li');
    if (bonus === null) {
      row.textContent = name;
    } else {
      row.append(attackRollButton(form.name + ' · ' + name, () => bonus, () => ({formula: damage}), {}));
      row.append(' ' + signedBonus(bonus) + (damage ? ' · ' + damage : ''));
    }
    if (notes) {
      const description = document.createElement('p');
      description.textContent = notes;
      row.append(description);
    }
    beastAttackList.append(row);
  }
  if (!defaults.length && !custom.length) beastAttackStatus.textContent = 'Add attacks from this form’s stat block.';
}

beastAttackForm.addEventListener('submit', event => {
  event.preventDefault();
  const form = sheet.fields.activeWildShape;
  if (!form) return;
  const {attackName, bonus, damage, notes} = beastAttackForm.elements;
  const name = attackName.value.trim();
  const formula = damage.value.trim();
  if (!name || !Number.isSafeInteger(bonus.valueAsNumber) || (formula && !parseDamage(formula).length)) {
    beastAttackStatus.textContent = 'Enter an attack name, a whole-number bonus, and damage like 1d6 + 2 piercing.';
    return;
  }
  const key = beastAttackKey(form);
  const previous = sheet.beastAttacks;
  sheet.beastAttacks = {...previous, [key]: [...(previous?.[key] ?? []), [name, bonus.valueAsNumber, formula, notes.value.trim()]]};
  if (!save({requireCurrent: true})) {
    if (previous === undefined) delete sheet.beastAttacks;
    else sheet.beastAttacks = previous;
    beastAttackStatus.textContent = 'Could not save the beast attack.';
    return;
  }
  beastAttackForm.reset();
  renderBeastAttacks();
  beastAttackStatus.textContent = 'Beast attack added.';
});
document.addEventListener('wild-shape-change', () => {
  beastAttackForm.reset();
  renderBeastAttacks();
});
renderBeastAttacks();

document.addEventListener('feat-spells-change', renderAttacks);

for (const key of ['ancestry', 'background']) byId(key)?.addEventListener('identity-selection-change', renderAttacks);
