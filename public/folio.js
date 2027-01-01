const identity = byId('identity');
const identityFields = [
  ['Character Name', 'name'], ['Class', 'class'], ['Ancestry', 'ancestry'],
  ['Total Level', 'level'], ['Background', 'background']
];
function createIdentitySelector(id, key, initialValue, onChange) {
  const title = key === 'ancestry' ? 'Ancestry' : 'Background';
  const names = key === 'ancestry' ? Object.keys(ancestryInformation) :
    Object.keys(backgroundSkills).map(name => name.replace(/\b[a-z]/g, letter => letter.toUpperCase()));
  names.sort((left, right) => left.localeCompare(right));
  const select = document.createElement('select');
  select.id = id;
  const custom = document.createElement('input');
  custom.type = 'text';
  custom.placeholder = 'Custom ' + key;
  custom.setAttribute('aria-label', 'Custom ' + key);
  const customValue = 'custom:';
  const value = () => select.value === customValue ? custom.value.trim() : select.value;
  function updateCustom() {
    custom.hidden = select.value !== customValue;
    custom.disabled = custom.hidden;
    custom.required = !custom.hidden;
  }
  function setValue(saved) {
    const existing = saved?.trim() ?? '';
    const known = names.find(name => name.toLowerCase() === existing.toLowerCase());
    select.replaceChildren(new Option('Choose ' + title.toLowerCase(), ''),
      ...names.map(name => new Option(name, name)));
    if (existing && !known) select.add(new Option(existing, existing));
    select.add(new Option('Enter custom ' + key + '…', customValue));
    select.value = known ?? existing;
    custom.value = '';
    updateCustom();
  }
  select.addEventListener('change', () => {
    updateCustom();
    if (!custom.hidden) custom.focus();
    else onChange?.(value());
  });
  custom.addEventListener('change', () => {
    if (value()) onChange?.(value());
  });
  setValue(initialValue);
  return {select, custom, value, setValue};
}

const sheetIdentitySelectors = {};
for (const [title, key] of identityFields) {
  if (key === 'ancestry' || key === 'background') {
    const box = document.createElement('div');
    box.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = key;
    label.textContent = title;
    const picker = createIdentitySelector(key, key, sheet.fields[key], value => {
      const previous = sheet.fields;
      sheet.fields = {...previous, [key]: value};
      if (!save({requireCurrent: true})) sheet.fields = previous;
      picker.setValue(sheet.fields[key]);
      picker.select.dispatchEvent(new Event('identity-selection-change'));
    });
    sheetIdentitySelectors[key] = picker;
    box.append(label, picker.select, picker.custom);
    identity.append(box);
  } else if (key === 'level') field(identity, title, key, 'number', 1, 1);
  else field(identity, title, key, 'text');
}

const level = byId('level');
setupCharacterClasses();
level.max = 20;

const identitySummary = document.createElement('dl');
identitySummary.className = 'identity-fields identity-summary';
const editIdentity = document.createElement('button');
editIdentity.type = 'button';
editIdentity.className = 'quiet identity-edit';
editIdentity.setAttribute('aria-controls', 'identity');
identity.before(identitySummary);
identity.after(editIdentity);

function showIdentity(editing) {
  editIdentity.textContent = editing ? 'Done' : '⚙︎';
  editIdentity.title = editing ? 'Finish editing character details' : 'Edit character details';
  editIdentity.setAttribute('aria-label', editIdentity.title);
  editIdentity.setAttribute('aria-expanded', String(editing));
  identity.hidden = !editing;
  identitySummary.hidden = editing;
  if (editing) {
    byId('name').focus();
    return;
  }
  identitySummary.replaceChildren();
  for (const [title, key] of identityFields) {
    const item = document.createElement('div');
    const label = document.createElement('dt');
    const value = document.createElement('dd');
    label.textContent = title;
    const classes = sheet.fields.classes;
    value.textContent = (key === 'class' && classes?.length
      ? classes.map(row => row.name + ' ' + row.level).join(' / ')
      : String(sheet.fields[key] ?? (key === 'level' ? level.value : '')).trim()) || '—';
    item.append(label, value);
    identitySummary.append(item);
  }
}

editIdentity.addEventListener('click', () => showIdentity(identity.hidden));
showIdentity(false);

function checkModifier(score, proficient, savingThrow = false, skill = '') {
  const modifier = adjustedAbilityModifier(sheet.fields, score.id, score.value);
  const bonus = proficient ? proficiencyBonus(level.value) : 0;
  if (modifier === null || bonus === null) return null;
  const itemBonus = savingThrow
    ? [...new Set(activeWondrousItems().map(({effect}) => effect))]
      .reduce((total, effect) => total + (effect.saves ?? 0), 0)
    : 0;
  const expertiseBonus = proficient && skill && earnedExpertiseChoices().has(skill) ? bonus : 0;
  const characterBonus = modifier + bonus + expertiseBonus + itemBonus +
    (savingThrow ? abilityAdjustment(sheet.fields, score.id + 'SaveAdjustment') : 0);
  const form = sheet.fields.activeWildShape;
  const beastBonus = savingThrow ? form?.saves?.[score.id] : form?.skills?.[skill.toLowerCase()];
  if (!Number.isInteger(beastBonus)) return characterBonus;
  return proficient ? Math.max(characterBonus, beastBonus) : beastBonus;
}

const abilityPanel = byId('abilities');
const editAbilities = byId('edit-abilities');
editAbilities.addEventListener('click', () => {
  const editing = editAbilities.getAttribute('aria-pressed') !== 'true';
  editAbilities.setAttribute('aria-pressed', String(editing));
  for (const editor of abilityPanel.querySelectorAll('.ability-adjustments')) editor.hidden = !editing;
});

sheet.saveProficiencies ??= {};
for (const [short, name] of Object.entries({STR:'Strength',DEX:'Dexterity',CON:'Constitution',INT:'Intelligence',WIS:'Wisdom',CHA:'Charisma'})) {
  const pair = document.createElement('div');
  pair.className = 'ability-pair';
  abilityPanel.append(pair);
  const {box, input} = field(pair, short, short, 'number', 10, 1);
  box.classList.add('ability');
  input.setAttribute('aria-label', 'Base ' + name + ' score');
  const modifier = document.createElement('output');
  modifier.htmlFor = short;
  modifier.setAttribute('aria-label', name + ' modifier');
  const adjustedScore = document.createElement('span');
  adjustedScore.className = 'adjusted-ability-score';
  box.append(adjustedScore, modifier);
  const abilityRoll = document.createElement('button');
  abilityRoll.type = 'button';
  abilityRoll.textContent = short;
  abilityRoll.setAttribute('aria-label', 'Roll ' + name + ' check');
  abilityRoll.addEventListener('click', () => showD20Roll(abilityRoll, name + ' check', adjustedAbilityModifier(sheet.fields, short, input.value)));
  box.querySelector('label').replaceWith(abilityRoll);

  const savingThrow = document.createElement('div');
  savingThrow.className = 'saving-throw';
  const saveRoll = document.createElement('button');
  saveRoll.type = 'button';
  saveRoll.textContent = 'Save';
  saveRoll.setAttribute('aria-label', 'Roll ' + name + ' saving throw');
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.id = short + '-save-proficient';
  check.checked = sheet.saveProficiencies[short] === true;
  check.setAttribute('aria-label', name + ' saving throw proficiency');
  saveRoll.addEventListener('click', () => showD20Roll(saveRoll, name + ' saving throw', checkModifier(input, check.checked, true)));
  const bonus = document.createElement('output');
  bonus.htmlFor = [short, level.id, check.id].join(' ');
  bonus.setAttribute('aria-label', name + ' saving throw bonus');
  savingThrow.append(saveRoll, bonus, check);
  pair.append(savingThrow);

  const editor = document.createElement('div');
  editor.className = 'ability-adjustments';
  editor.hidden = true;
  for (const [suffix, title] of [['ScoreAdjustment', 'Score adjustment'], ['SaveAdjustment', 'Save adjustment']]) {
    const key = short + suffix;
    const label = document.createElement('label');
    label.textContent = title;
    const adjustment = document.createElement('input');
    adjustment.type = 'number';
    adjustment.step = '1';
    adjustment.value = abilityAdjustment(sheet.fields, key);
    adjustment.setAttribute('aria-label', name + ' ' + title.toLowerCase());
    adjustment.addEventListener('change', () => {
      const previous = sheet.fields;
      const amount = adjustment.value === '' ? 0 : adjustment.valueAsNumber;
      if (adjustment.validity.valid && Number.isSafeInteger(amount)) {
        sheet.fields = {...previous, [key]: amount};
        if (save({requireCurrent: true})) {
          input.dispatchEvent(new Event('ability-adjustment', {bubbles: true}));
        } else {
          sheet.fields = previous;
        }
      }
      adjustment.value = abilityAdjustment(sheet.fields, key);
    });
    label.append(adjustment);
    editor.append(label);
  }
  pair.append(editor);

  function updateSave() {
    bonus.textContent = signedBonus(checkModifier(input, check.checked, true));
  }
  function updateAbility() {
    modifier.textContent = signedBonus(adjustedAbilityModifier(sheet.fields, short, input.value));
    const total = adjustedAbilityScore(sheet.fields, short, input.value);
    const beast = wildShapeAbility(sheet.fields, short) !== undefined;
    input.hidden = beast;
    adjustedScore.hidden = !beast && (total === '' || total === numericValue(input.value));
    adjustedScore.textContent = (beast ? 'Beast score ' : 'Adjusted score ') + total;
    check.indeterminate = !check.checked && Number.isInteger(sheet.fields.activeWildShape?.saves?.[short]);
    updateSave();
  }
  input.addEventListener('input', updateAbility);
  input.addEventListener('ability-adjustment', updateAbility);
  document.addEventListener('wild-shape-change', updateAbility);
  level.addEventListener('input', updateSave);
  check.addEventListener('change', () => {
    sheet.saveProficiencies[short] = check.checked;
    save();
    updateAbility();
  });
  updateAbility();
}

const dexterity = byId('DEX');
const armorOptions = ['ac', 'acAlternate2', 'acAlternate3'];
const activeArmor = armorOptions.includes(sheet.activeArmor) ? sheet.activeArmor : armorOptions[0];
for (const [index, key] of armorOptions.entries()) {
  let box, value;
  if (index === 0) {
    box = document.createElement('div');
    box.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = key;
    label.className = 'base-armor-label';
    label.textContent = 'Base Armor';
    value = document.createElement('output');
    value.id = key;
    value.htmlFor = dexterity.id;
    value.className = 'number-field base-armor-value';
    box.append(label, value);
    byId('armor-options').append(box);
  } else {
    const slot = field(byId('armor-options'), 'Armor Class ' + (index + 1), key, 'number', '', 0);
    box = slot.box;
    value = slot.input;
    box.querySelector('label').className = 'sr-only';
    const {box: labelBox, input: labelInput} = field(box, 'Label for Armor Class ' + (index + 1), key + 'Label', 'text');
    labelBox.querySelector('label').className = 'sr-only';
    labelInput.placeholder = 'Label';
    box.prepend(labelBox);
  }
  const select = document.createElement('input');
  select.type = 'radio';
  select.name = 'active-armor';
  select.value = key;
  select.checked = key === activeArmor;
  select.setAttribute('aria-label', index === 0 ? 'Use Base Armor' : 'Use Armor Class ' + (index + 1));
  select.addEventListener('change', () => {
    sheet.activeArmor = key;
    save();
  });
  value.addEventListener('click', () => {
    if (!select.checked) select.click();
  });
  box.append(select);
}

function updateBaseArmor() {
  const dex = adjustedAbilityModifier(sheet.fields, 'DEX', dexterity.value);
  const equipped = (sheet.equipmentReferences ?? []).filter(item => item.equipped === true);
  const nameOf = item => (item.catalogItem ?? item.title ?? '').trim().toLowerCase();
  const armor = equipped.filter(item => armorRules.has(nameOf(item)));
  const options = armor.length ? armor : [null];
  const available = options.flatMap(item => {
    const [base, cap] = item ? armorRules.get(nameOf(item)) : [10, Infinity];
    const ac = base + equipmentMagicBonus(item, 'ac');
    return cap === null ? [ac] : dex === null ? [] : [ac + Math.min(dex, cap)];
  });
  const shield = equipped.some(item => nameOf(item) === 'shield') ? 2 : 0;
  const otherBonuses = equipped.reduce((total, item) =>
    total + (armorRules.has(nameOf(item)) ||
      (wondrousItem(item)?.unarmoredAc && (armor.length || shield))
      ? 0 : equipmentMagicBonus(item, 'ac')), 0);
  const applied = new Set();
  const wondrousBonus = activeWondrousItems().reduce((total, {item, effect}) => {
    if (applied.has(effect)) return total;
    applied.add(effect);
    if (item.magicBonusTarget === 'ac' && item.magicBonusAmount) return total;
    return total + (effect.ac ?? 0) + (!armor.length && !shield ? (effect.unarmoredAc ?? 0) : 0);
  }, 0);
  byId('ac').textContent = available.length
    ? Math.max(...available) + shield + otherBonuses + wondrousBonus : '—';
}
dexterity.addEventListener('input', updateBaseArmor);
dexterity.addEventListener('ability-adjustment', updateBaseArmor);
updateBaseArmor();

const ancestryResistances = new Map([
  ['aasimar', ['Necrotic', 'Radiant']],
  ['aasimar (protector)', ['Necrotic', 'Radiant']],
  ['aasimar (scourge)', ['Necrotic', 'Radiant']],
  ['aasimar (fallen)', ['Necrotic', 'Radiant']],
  ['dwarf (hill)', ['Poison']], ['dwarf (mountain)', ['Poison']],
  ['duergar', ['Poison']], ['halfling (stout)', ['Poison']], ['tiefling', ['Fire']],
  ['genasi (air)', ['Lightning']], ['genasi (fire)', ['Fire']], ['genasi (water)', ['Acid']],
  ['githyanki', ['Psychic']], ['githzerai', ['Psychic']], ['goliath', ['Cold']],
  ['sea elf', ['Cold']], ['shadar-kai', ['Necrotic']], ['triton', ['Cold']],
  ['warforged', ['Poison']], ['yuan-ti', ['Poison']]
]);
const subclassResistances = new Map([
  ['forge domain', [6, ['Fire']]], ['psi warrior', [10, ['Psychic']]],
  ['oath of the ancients', [7, ['Damage from spells']]],
  ['oathbreaker', [15, ['Bludgeoning, piercing, and slashing from nonmagical weapons']]],
  ['storm sorcery', [6, ['Lightning', 'Thunder']]], ['the celestial', [1, ['Radiant']]],
  ['the great old one', [10, ['Psychic']]], ['the fathomless', [6, ['Cold']]],
  ['school of abjuration', [14, ['Damage from spells']]], ['school of necromancy', [10, ['Necrotic']]]
]);
const resistanceSpells = new Map([
  ['shadow of moil', ['Radiant']],
  ['investiture of flame', ['Cold']], ['investiture of ice', ['Fire']],
  ['investiture of stone', ['Bludgeoning, piercing, and slashing from nonmagical attacks']],
  ['primordial ward', ['Acid', 'Cold', 'Fire', 'Lightning', 'Thunder']],
  ['blade ward', ['Bludgeoning, piercing, and slashing from weapon attacks']]
]);

function characterResistances(fields, equipment) {
  const resistances = new Map();
  function add(values) {
    for (const value of values ?? []) {
      const label = value.trim();
      if (label) resistances.set(label.toLowerCase(), label);
    }
  }
  if (!fields.activeWildShape) {
    add(ancestryResistances.get(fields.ancestry?.trim().toLowerCase()));
    for (const entry of characterClasses(fields)) {
      const subclass = entry.subclass?.trim().toLowerCase();
      const rule = subclassResistances.get(subclass);
      if (rule && Number(entry.level) >= rule[0] && !(subclass === 'forge domain' && Number(entry.level) >= 17)) {
        add(rule[1]);
      }
    }
    for (const item of equipment ?? []) {
      if (item.equipped !== true || item.attuned !== true) continue;
      const name = (item.catalogItem ?? item.title ?? '').trim().toLowerCase();
      if (name === 'brooch of shielding') add(['Force']);
      const type = name.match(/^(?:ring|armor) of (acid|cold|fire|force|lightning|necrotic|poison|psychic|radiant|thunder) resistance$/)?.[1];
      if (type) add([type[0].toUpperCase() + type.slice(1)]);
    }
  }
  const active = (fields.activeSpells ?? []).map(spell => spell.name);
  if (fields.concentrating === true && fields.concentration) active.push(fields.concentration);
  for (const name of active) add(resistanceSpells.get(name?.trim().toLowerCase()));
  add(typeof fields.additionalResistances === 'string' ? fields.additionalResistances.split(/\r?\n/) : []);
  return [...resistances.values()];
}

const {input: additionalResistances} = field(byId('combat-resistance-settings'),
  'Additional resistances (one per line)', 'additionalResistances', 'area');
additionalResistances.rows = 2;
function updateResistances() {
  const values = characterResistances(sheet.fields, sheet.equipmentReferences);
  byId('combat-resistance-list').textContent = values.join(' · ') || 'None listed';
}
additionalResistances.addEventListener('input', updateResistances);
byId('ancestry').addEventListener('identity-selection-change', updateResistances);
byId('level').addEventListener('input', updateResistances);
document.addEventListener('feat-spells-change', updateResistances);

const concentrating = byId('concentrating');
const concentrationName = byId('concentration-spell');
const {input: concentrationInput} = field(byId('concentration-details'), 'Spell or effect', 'concentration', 'text');

function updateConcentrationSummary() {
  concentrationName.textContent = concentrationInput.value.trim();
  concentrationName.hidden = !concentrating.checked || !concentrationName.textContent;
  updateResistances();
}

concentrationInput.addEventListener('input', updateConcentrationSummary);
concentrating.checked = sheet.fields.concentrating === true;
concentrating.addEventListener('change', () => {
  const previous = sheet.fields.concentrating;
  sheet.fields.concentrating = concentrating.checked;
  if (!save()) {
    sheet.fields.concentrating = previous;
    concentrating.checked = previous === true;
  }
  updateConcentrationSummary();
});
updateConcentrationSummary();

const initiative = byId('initiative');
const initiativeProficient = byId('initiative-proficient');
initiativeProficient.checked = sheet.fields.initiativeProficient === true;

function initiativeModifier() {
  return checkModifier(dexterity, initiativeProficient.checked);
}

function updateInitiative() {
  initiative.textContent = signedBonus(initiativeModifier());
}

const initiativeRoll = byId('initiative-roll');
initiativeRoll.addEventListener('click', () => showD20Roll(initiativeRoll, 'Initiative', initiativeModifier()));

document.addEventListener('wild-shape-change', updateInitiative);
dexterity.addEventListener('input', updateInitiative);
dexterity.addEventListener('ability-adjustment', updateInitiative);
level.addEventListener('input', updateInitiative);
initiativeProficient.addEventListener('change', () => {
  sheet.fields.initiativeProficient = initiativeProficient.checked;
  save();
  updateInitiative();
});
updateInitiative();
function splitSpeed(value) {
  const match = value.trim().replace('−', '-').match(/^(\d+(?:\.\d*)?|\.\d+)(\s*[+-]\s*(?:\d+(?:\.\d*)?|\.\d+))?$/);
  if (!match) return null;
  const [, base, modifier = ''] = match;
  if (!Number.isFinite(Number(base) + Number(modifier.replace(/\s/g, '')))) return null;
  return [base, modifier];
}

const legacySpeed = sheet.fields.speed ?? '';
const legacyModifier = Number(sheet.fields.speedModifier ?? 0);
const initialSpeed = legacySpeed && Number.isFinite(legacyModifier) && legacyModifier !== 0
  ? legacySpeed + (legacyModifier < 0 ? ' - ' : ' + ') + Math.abs(legacyModifier)
  : legacySpeed;
const {box: speedBox, input: speed} = field(byId('combat'), 'Base Speed (ft.)', 'speedExpression', 'number', initialSpeed, 0, {splitValue: splitSpeed});
speed.placeholder = 'e.g. 30 + 10';
speed.title = 'Enter base speed with an optional modifier, such as 30 + 10.';
const speedLabel = document.createElement('label');
speedLabel.htmlFor = 'speedTotal';
speedLabel.textContent = 'Current Speed';
const speedTotal = document.createElement('output');
speedTotal.id = 'speedTotal';
speedTotal.htmlFor = speed.id;
speedBox.prepend(speedLabel, speedTotal);

const movementEffects = document.createElement('output');
movementEffects.className = 'equipment-stat';
speedBox.append(movementEffects);

function updateSpeed() {
  const form = sheet.fields.activeWildShape;
  if (form) {
    const speeds = form.stats?.[2];
    speedTotal.textContent = speeds ? speeds.split(', ').map(part => part + ' ft.').join(' · ') : '—';
    movementEffects.hidden = true;
    return;
  }
  const ancestry = sheet.fields.ancestry?.trim().toLowerCase();
  const grung = ancestry === 'grung';
  const aarakocra = ancestry === 'aarakocra';
  const defaultSpeed = grung ? '25' : aarakocra ? '30' : '';
  const parts = splitSpeed(speed.value.trim() || defaultSpeed);
  const effects = activeWondrousItems().map(({effect}) => effect);
  const minimum = Math.max(0, ...effects.map(effect => effect.walkingSpeed ?? 0));
  let walking = '';
  if (parts) {
    const [base, modifier] = parts;
    const total = Math.max(0, Math.max(Number(base), minimum) + Number(modifier.replace(/\s/g, '')));
    walking = Number(total.toPrecision(15)) + ' ft.';
  } else if (!speed.value.trim() && minimum) {
    walking = minimum + ' ft.';
  }
  speedTotal.textContent = walking || '—';
  const notes = new Set(effects.map(effect => effect.flight).filter(Boolean));
  if (grung && !effects.some(effect => effect.climbingSpeed)) notes.add('Climb 25 ft.');
  if (aarakocra && walking) {
    const flightBlocked = (sheet.equipmentReferences ?? []).some(item => {
      const name = (item.catalogItem ?? item.title ?? '').trim().toLowerCase();
      const armor = armorRules.get(name);
      return item.equipped === true && armor && armor[1] !== Infinity;
    });
    notes.add(flightBlocked ? 'Wing flight unavailable in medium or heavy armor' : 'Fly ' + walking);
  }
  if (walking && effects.some(effect => effect.climbingSpeed)) notes.add('Climb ' + walking);
  if (walking && effects.some(effect => effect.flightMatchesWalk)) notes.add('Boots flight ' + walking + ' when used');
  if (effects.some(effect => effect.darkvision)) notes.add('Darkvision 60 ft. or +60 ft. to existing range');
  movementEffects.hidden = !notes.size;
  movementEffects.textContent = [...notes].join(' · ');
}
speed.addEventListener('input', updateSpeed);
byId('ancestry').addEventListener('identity-selection-change', updateSpeed);
updateSpeed();
const vitals = byId('vitals');
const {box: currentHpBox, input: currentHp} = field(vitals, 'Current HP', 'hp', 'number', '', 0, {
  onCommit(input) {
    const maximum = effectiveMaxHp(sheet.fields);
    if (Number.isFinite(maximum) && maximum >= 1 && numericValue(input.value) > maximum) {
      input.value = String(maximum);
    }
    sheet.fields.hp = input.value;
    save();
  },
  onSubtract(current, damage) {
    const temporary = sheet.fields.activeWildShape ? 0 : numericValue(tempHp.value);
    if (!Number.isFinite(temporary) || temporary <= 0 || damage === 0) return current - damage;
    const absorbed = Math.min(temporary, damage);
    const remaining = String(Number((temporary - absorbed).toPrecision(15)));
    // Current HP's input event saves both values as a single undoable edit.
    tempHp.value = remaining;
    sheet.fields.tempHp = remaining;
    return current - (damage - absorbed);
  }
});
const {box: maxHpBox, input: baseMaxHp} = field(vitals, 'Max HP', 'maxHp', 'number', '', 1);
const maxHpTotal = document.createElement('output');
maxHpTotal.className = 'equipment-stat';
maxHpTotal.htmlFor = 'maxHp CON level';
maxHpBox.append(maxHpTotal);
function updateMaxHp() {
  const effective = effectiveMaxHp(sheet.fields);
  const adjusted = Number.isFinite(effective) && effective !== numericValue(baseMaxHp.value);
  maxHpTotal.hidden = !adjusted;
  maxHpTotal.textContent = adjusted ? 'With equipment ' + effective : '';
}
for (const input of [baseMaxHp, level, byId('CON')]) input.addEventListener('input', updateMaxHp);
byId('CON').addEventListener('ability-adjustment', updateMaxHp);
updateMaxHp();
const {box: tempHpBox, input: tempHp} = field(vitals, 'Temp HP', 'tempHp', 'number', '', 0);
const {box: beastHpBox, input: beastHp} = field(vitals, 'Beast HP', 'wildShapeHp', 'number', '', undefined, {
  deferInput: true,
  onCommit(input) {
    const form = sheet.fields.activeWildShape;
    if (!form) return;
    const previous = sheet.fields.wildShapeHp ?? String(form.stats?.[1] ?? '');
    const hp = numericValue(input.value);
    if (!Number.isFinite(hp)) {
      input.value = previous;
      return;
    }
    if (hp <= 0) {
      const returnFocus = document.activeElement === input;
      if (!setActiveWildShape(null, {overflowDamage: -hp, focusHeading: false})) {
        input.value = previous;
        return;
      }
      if (returnFocus) currentHp.focus();
      return;
    }
    const maximum = numericValue(input.max);
    input.value = String(Number.isFinite(maximum) ? Math.min(hp, maximum) : hp);
    const fields = sheet.fields;
    sheet.fields = {...fields, wildShapeHp: input.value};
    if (!save({requireCurrent: true})) {
      sheet.fields = fields;
      input.value = previous;
    }
  }
});
const beastHpLabel = beastHpBox.querySelector('label');
const currentHpLabel = currentHpBox.querySelector('label');
const armorChoices = byId('armor-options');
const beastArmor = document.createElement('output');
beastArmor.className = 'number-field base-armor-value';
armorChoices.after(beastArmor);
const baseSpeedLabel = speedBox.querySelector('label[for="speedExpression"]');

function renderWildShapeCombat() {
  const form = sheet.fields.activeWildShape;
  const stats = form?.stats;
  armorChoices.hidden = Boolean(form);
  beastArmor.hidden = !form;
  beastArmor.textContent = stats?.[0] ?? '—';
  speed.hidden = baseSpeedLabel.hidden = Boolean(form);
  updateResistances();
  updateSpeed();
  tempHpBox.hidden = Boolean(form);
  beastHpBox.hidden = !form;
  currentHpLabel.textContent = form ? 'Character HP' : 'Current HP';
  if (form) {
    if (vitals.firstElementChild !== beastHpBox) {
      tempHpBox.before(currentHpBox);
      vitals.prepend(beastHpBox);
    }
    beastHpLabel.textContent = form.name + ' HP';
    beastHp.value = sheet.fields.wildShapeHp ?? stats?.[1] ?? '';
    beastHp.max = stats?.[1] ?? '';
  } else if (vitals.firstElementChild !== currentHpBox) {
    currentHp.value = sheet.fields.hp ?? '';
    beastHp.value = '';
    vitals.prepend(currentHpBox);
    vitals.append(beastHpBox);
  }
}
document.addEventListener('wild-shape-change', renderWildShapeCombat);
renderWildShapeCombat();
const hitDiceControls = byId('hit-dice-controls');
const hitDiceRolls = byId('hit-dice-rolls');
const hitDiceStatus = byId('hit-dice-status');

function updateHitDice() {
  const pool = hitDicePool(sheet.fields).reverse();
  byId('hit-dice-total').textContent = pool.map(([sides, count]) =>
    (count - spentHitDice(sheet.fields, sides, count)) + '/' + count + ' d' + sides
  ).join(' · ') || '—';
  hitDiceControls.hidden = sheet.fields.spendingHitDice !== true;
  const hp = numericValue(byId('hp').value);
  const maxHp = effectiveMaxHp(sheet.fields);
  const modifier = adjustedAbilityModifier(sheet.fields, 'CON', byId('CON').value);
  hitDiceRolls.replaceChildren();
  for (const [index, [sides, count]] of pool.entries()) {
    const spent = spentHitDice(sheet.fields, sides, count);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Spend d' + sides;
    button.disabled = spent >= count || !Number.isFinite(hp) || !Number.isFinite(maxHp) ||
      !Number.isFinite(modifier) || hp >= maxHp;
    button.addEventListener('click', () => {
      const die = 1 + Math.floor(Math.random() * sides);
      const healing = Math.max(0, Math.min(maxHp - hp, die + modifier));
      const previous = sheet.fields;
      sheet.fields = {
        ...previous,
        hp: String(hp + healing),
        hitDiceSpent: {...previous.hitDiceSpent, [sides]: spent + 1}
      };
      if (!save({requireCurrent: true})) {
        sheet.fields = previous;
        hitDiceStatus.textContent = 'Roll could not be saved. Reload if the sheet is open in another tab.';
        return;
      }
      byId('hp').value = sheet.fields.hp;
      hitDiceStatus.textContent = 'd' + sides + ' rolled ' + die + ' (' +
        signedBonus(modifier) + ' CON). Recovered ' + healing + ' HP.';
      updateHitDice();
      const nextButton = hitDiceRolls.children[index];
      const focusTarget = nextButton?.disabled ? byId('hit-dice-done') : nextButton;
      openDiceWindow(focusTarget);
      addDiceRoll('Short rest · Hit Die', '+' + healing + ' HP recovered',
        'd' + sides + ' (' + die + ') · CON ' + signedBonus(modifier) +
        ' · ' + (hp + healing) + '/' + maxHp + ' HP after healing');
      focusTarget?.focus();
    });
    hitDiceRolls.append(button);
  }
}

byId('hit-dice-done').addEventListener('click', () => {
  sheet.fields.spendingHitDice = false;
  if (!save({requireCurrent: true})) {
    sheet.fields.spendingHitDice = true;
    hitDiceStatus.textContent = 'Could not finish the rest. Reload if the sheet is open in another tab.';
    return;
  }
  updateHitDice();
  document.querySelector('.rest-controls button')?.focus();
});
for (const key of ['level', 'hp', 'maxHp', 'CON']) {
  byId(key).addEventListener('input', updateHitDice);
}
byId('CON').addEventListener('ability-adjustment', updateHitDice);
document.addEventListener('wild-shape-change', updateHitDice);
document.addEventListener('sheet-rest', () => {
  hitDiceStatus.textContent = '';
  updateHitDice();
});
updateHitDice();

function updateProficiency() {
  byId('proficiency').textContent = signedBonus(proficiencyBonus(level.value));
}
level.addEventListener('input', updateProficiency);
updateProficiency();

const skills = [
  ['Acrobatics', 'DEX'], ['Animal Handling', 'WIS'], ['Arcana', 'INT'],
  ['Athletics', 'STR'], ['Deception', 'CHA'], ['History', 'INT'],
  ['Insight', 'WIS'], ['Intimidation', 'CHA'], ['Investigation', 'INT'],
  ['Medicine', 'WIS'], ['Nature', 'INT'], ['Perception', 'WIS'],
  ['Performance', 'CHA'], ['Persuasion', 'CHA'], ['Religion', 'INT'],
  ['Sleight of Hand', 'DEX'], ['Stealth', 'DEX'], ['Survival', 'WIS']
];
const passiveSkillList = byId('passive-skill-list');
const passiveSkillSettings = byId('passive-skill-settings');
const passiveSkillGear = byId('edit-passive-skills');
const passiveSkillBonuses = new Map();
const passiveSkillOutputs = new Map();
const extraPassiveSkills = new Set();
const savedPassiveSkills = Array.isArray(sheet.fields.passiveSkills) ? sheet.fields.passiveSkills : [];

function updatePassiveSkill(name) {
  const output = passiveSkillOutputs.get(name);
  if (!output) return;
  const modifier = passiveSkillBonuses.get(name);
  const observant = ['Perception', 'Investigation'].includes(name) && characterClasses(sheet.fields).some(row => {
    const key = row.name.trim().toLowerCase();
    return abilityImprovementLevels(key).some(rank => rank <= row.level &&
      sheet.fields.advancementChoices?.[key + ':' + rank]?.feat === 'Observant');
  });
  output.textContent = Number.isFinite(modifier) ? 10 + modifier + (observant ? 5 : 0) : '—';
}

function renderPassiveSkills() {
  passiveSkillOutputs.clear();
  passiveSkillList.replaceChildren();
  for (const name of ['Perception', ...extraPassiveSkills]) {
    const row = document.createElement('div');
    const label = document.createElement('dt');
    label.textContent = 'Passive ' + name;
    const value = document.createElement('dd');
    row.append(label, value);
    passiveSkillList.append(row);
    passiveSkillOutputs.set(name, value);
    updatePassiveSkill(name);
  }
}

for (const [name] of skills) {
  if (name === 'Perception') continue;
  const label = document.createElement('label');
  label.className = 'check';
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.checked = savedPassiveSkills.includes(name);
  if (check.checked) extraPassiveSkills.add(name);
  label.append(check, ' ' + name);
  passiveSkillSettings.append(label);
  check.addEventListener('change', () => {
    const next = new Set(extraPassiveSkills);
    if (check.checked) next.add(name);
    else next.delete(name);
    const previous = sheet.fields;
    sheet.fields = {...previous, passiveSkills: [...next]};
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      check.checked = extraPassiveSkills.has(name);
      return;
    }
    extraPassiveSkills.clear();
    for (const skill of next) extraPassiveSkills.add(skill);
    renderPassiveSkills();
  });
}
passiveSkillGear.addEventListener('click', () => {
  passiveSkillSettings.hidden = !passiveSkillSettings.hidden;
  passiveSkillGear.setAttribute('aria-expanded', String(!passiveSkillSettings.hidden));
});
renderPassiveSkills();

sheet.skillProficiencies ??= {};
const skillSettings = byId('skill-settings');
const skillOrder = byId('skill-order');
const skillRows = [];
const skillAbilities = [
  ['STR', 'Strength'], ['DEX', 'Dexterity'], ['CON', 'Constitution'],
  ['INT', 'Intelligence'], ['WIS', 'Wisdom'], ['CHA', 'Charisma']
];
for (const [name, ability] of skills) {
  const row = document.createElement('li');
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.id = 'skill-' + name.toLowerCase().replaceAll(' ', '-');
  check.checked = sheet.skillProficiencies[name] === true;

  const marks = document.createElement('span');
  marks.className = 'skill-proficiency-marks';
  const expertise = document.createElement('input');
  expertise.type = 'checkbox';
  expertise.checked = true;
  expertise.disabled = true;
  expertise.className = 'skill-expertise-mark';
  expertise.setAttribute('aria-label', name + ' Expertise (double proficiency)');
  expertise.title = 'Expertise · double proficiency';
  marks.append(check, expertise);

  const roll = document.createElement('button');
  roll.type = 'button';
  roll.setAttribute('aria-label', 'Roll ' + name + ' check');
  roll.textContent = name + ' ';
  const attribute = document.createElement('span');
  attribute.textContent = '(' + ability + ')';
  roll.append(attribute);
  check.setAttribute('aria-label', name + ' proficiency');

  const score = byId(ability);
  const bonus = document.createElement('output');
  bonus.htmlFor = [score.id, check.id, level.id].join(' ');
  bonus.setAttribute('aria-label', name + ' bonus');
  function updateBonus() {
    const source = grantingSkillFeature(name);
    check.checked = Boolean(source) || sheet.skillProficiencies[name] === true;
    check.setAttribute('aria-disabled', String(skillSettings.hidden || Boolean(source)));
    expertise.hidden = !check.checked || !earnedExpertiseChoices().has(name);
    if (source) check.style.setProperty('--feature-title-color', featureTitleColor(source.tone));
    else check.style.removeProperty('--feature-title-color');
    const modifier = checkModifier(score, check.checked, false, name);
    bonus.textContent = signedBonus(modifier);
    passiveSkillBonuses.set(name, modifier);
    updatePassiveSkill(name);
    check.indeterminate = !check.checked && Number.isInteger(sheet.fields.activeWildShape?.skills?.[name.toLowerCase()]);
  }
  roll.addEventListener('click', () => showD20Roll(roll, name, checkModifier(score, check.checked, false, name)));
  score.addEventListener('input', updateBonus);
  score.addEventListener('ability-adjustment', updateBonus);
  document.addEventListener('wild-shape-change', updateBonus);
  document.addEventListener('feature-skills-change', updateBonus);
  level.addEventListener('input', updateBonus);
  check.addEventListener('click', event => {
    if (check.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
  check.addEventListener('change', () => {
    sheet.skillProficiencies[name] = check.checked;
    save();
    document.dispatchEvent(new Event('feature-skills-change'));
  });
  updateBonus();
  row.append(marks, roll, bonus);
  skillRows.push({name, ability, row, attribute, updateBonus});
}

function renderSkillOrder() {
  const container = byId('skill-list');
  const grouped = sheet.fields.skillOrder === 'ability';
  skillOrder.value = grouped ? 'ability' : 'alphabetical';
  container.replaceChildren();
  const ordered = [...skillRows].sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of ordered) entry.attribute.hidden = grouped;

  function appendSkills(entries, label) {
    if (!entries.length) return;
    const list = document.createElement('ul');
    list.className = 'skill-list';
    list.setAttribute('aria-label', label);
    list.append(...entries.map(entry => entry.row));
    container.append(list);
  }

  if (!grouped) {
    appendSkills(ordered, 'Skill checks');
    return;
  }
  for (const [ability, name] of skillAbilities) {
    const entries = ordered.filter(entry => entry.ability === ability);
    if (!entries.length) continue;
    const title = document.createElement('h3');
    title.className = 'skill-ability-heading';
    title.textContent = name;
    container.append(title);
    appendSkills(entries, name + ' skills');
  }
}

const editSkills = byId('edit-skills');
editSkills.addEventListener('click', () => {
  skillSettings.hidden = !skillSettings.hidden;
  editSkills.setAttribute('aria-expanded', String(!skillSettings.hidden));
  for (const {updateBonus} of skillRows) updateBonus();
});
skillOrder.addEventListener('change', () => {
  const previous = sheet.fields;
  sheet.fields = {...previous, skillOrder: skillOrder.value};
  if (!save({requireCurrent: true})) sheet.fields = previous;
  renderSkillOrder();
});
renderSkillOrder();

if (sheet.fields.gear) {
  const notes = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Saved inventory notes';
  notes.append(summary);
  const {input} = field(notes, 'Inventory notes', 'gear', 'area');
  input.rows = 5;
  byId('inventory').append(notes);
}

function updateEquipmentStats() {
  updateResistances();
  for (const ability of ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']) {
    byId(ability).dispatchEvent(new Event('ability-adjustment'));
  }
  updateSpeed();
  renderAttacks();
}

try {
  const storedHpRoll = sessionStorage.getItem(startingHpRollKey);
  if (storedHpRoll) {
    sessionStorage.removeItem(startingHpRollKey);
    const {signature, total, breakdown} = JSON.parse(storedHpRoll);
    if (signature === snapshotSignature(localStorage.getItem(storageKey)) &&
        Number.isFinite(total) && typeof breakdown === 'string') {
      openDiceWindow();
      addDiceRoll('Starting HP', total + ' HP', breakdown);
    }
  }
} catch {
  // A missing or inaccessible session entry does not affect the saved HP.
}
