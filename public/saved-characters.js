const localCharacterKey = storageKey + '-local-character';
byId('current-character-name').textContent = 'Current sheet · ' + (sheet.fields.name?.trim() || 'Unnamed character');
const characterList = byId('cloud-character-list');
const saveCharacter = byId('save-cloud-character');
const copyCharacter = byId('copy-cloud-character');
const openCharacter = byId('open-cloud-character');
const newCharacter = byId('new-cloud-character');
const characterStatus = byId('cloud-character-status');
const archivedList = byId('archived-character-list');
const archiveCharacter = byId('archive-character');
const restoreCharacter = byId('restore-character');
const accountList = byId('account-character-list');
const openAccountCharacter = byId('open-account-character');

let currentLocalCharacter = null;
try { currentLocalCharacter = JSON.parse(localStorage.getItem(localCharacterKey)); }
catch { /* The current sheet can still be saved as a new character. */ }
copyCharacter.hidden = !currentLocalCharacter;
let characterRequestPending = false;
let characterDatabase;

function openCharacterDatabase() {
  characterDatabase ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('wayfarer-saved-characters', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('characters', {keyPath: 'id'});
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        characterDatabase = undefined;
      };
      resolve(request.result);
    };
    request.onerror = () => reject(new Error('Could not open saved characters in this browser.'));
  }).catch(error => {
    characterDatabase = undefined;
    throw error;
  });
  return characterDatabase;
}

async function characterStore(mode, operation) {
  const database = await openCharacterDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('characters', mode);
    const request = operation(transaction.objectStore('characters'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(new Error(
      transaction.error?.name === 'QuotaExceededError' ? 'This browser has run out of space to save characters.' :
        'Could not access saved characters in this browser.'
    ));
  });
}

function attachLocalCharacter(record, snapshot) {
  currentLocalCharacter = record ? {id: record.id, signature: snapshotSignature(snapshot)} : null;
  if (record) localStorage.setItem(localCharacterKey, JSON.stringify(currentLocalCharacter));
  else localStorage.removeItem(localCharacterKey);
  copyCharacter.hidden = !record;
}

function showCharacterOptions(select, records, selected = '') {
  select.replaceChildren(new Option('Choose a character', ''));
  for (const record of records) select.add(new Option(record.name, record.id));
  select.value = selected;
  if (select.selectedIndex < 0) select.value = '';
}

async function refreshCharacterList(selected = characterList.value || currentLocalCharacter?.id) {
  const records = await characterStore('readonly', store => store.getAll());
  records.sort((left, right) => right.updatedAt - left.updatedAt);
  const active = records.filter(record => record.archived !== true);
  const archived = records.filter(record => record.archived === true);
  showCharacterOptions(characterList, active, selected);
  showCharacterOptions(archivedList, archived, archivedList.value);
  byId('archive-empty').hidden = archived.length > 0;
  byId('archive-controls').hidden = archived.length === 0;
  if (!records.length) characterStatus.textContent = 'No characters saved in this browser yet.';
}

function updateCharacterActions() {
  openCharacter.disabled = archiveCharacter.disabled = characterRequestPending || !characterList.value;
  restoreCharacter.disabled = characterRequestPending || !archivedList.value;
  openAccountCharacter.disabled = characterRequestPending || !accountList.value;
}

async function runCharacterRequest(work) {
  if (characterRequestPending) return;
  characterRequestPending = true;
  const controls = [saveCharacter, copyCharacter, newCharacter, characterList, archivedList, accountList];
  for (const control of controls) control.disabled = true;
  updateCharacterActions();
  try { await work(); }
  catch (error) { characterStatus.textContent = error.message; }
  finally {
    characterRequestPending = false;
    for (const control of controls) control.disabled = false;
    updateCharacterActions();
  }
}

async function changeCharacterArchive(id, archived) {
  const previous = await characterStore('readwrite', store => {
    const request = store.get(id);
    request.onsuccess = () => {
      if (request.result) store.put({...request.result, archived});
    };
    return request;
  });
  if (!previous) throw new Error('This saved character is unavailable.');
  await refreshCharacterList(archived ? '' : id);
  characterStatus.textContent = previous.name + (archived ? ' moved to Archived Characters.' : ' restored to Saved Characters.');
}

function saveSheetLocally(copy) {
  runCharacterRequest(async () => {
    if (localStorage.getItem(storageKey) !== savedSnapshot) {
      throw new Error('The current sheet changed in another tab. Reload before saving.');
    }
    const snapshot = savedSnapshot ?? JSON.stringify(sheet);
    const record = {
      id: (copy ? null : currentLocalCharacter?.id) ?? crypto.randomUUID(),
      name: sheet.fields.name?.trim() || 'Unnamed character',
      snapshot,
      updatedAt: Date.now()
    };
    const previous = await characterStore('readwrite', store => {
      const request = store.get(record.id);
      request.onsuccess = () => store.put({...record, archived: request.result?.archived === true});
      return request;
    });
    attachLocalCharacter(record, snapshot);
    await refreshCharacterList(record.id);
    characterStatus.textContent = previous?.archived === true
      ? 'Saved in Archived Characters.' : 'Saved in this browser.';
  });
}

function replaceLocalCharacter(snapshot, record, hpRoll) {
  const current = localStorage.getItem(storageKey);
  if (current && snapshotSignature(current) !== currentLocalCharacter?.signature &&
      !window.confirm('Replace the current sheet? Click Cancel if you want to save it first.')) return;
  try {
    localStorage.setItem(storageKey, snapshot);
  } catch (error) {
    if (error.name !== 'QuotaExceededError') throw error;
    throw new Error('This browser does not have enough storage to open that character. Your current sheet is still saved.');
  }
  attachLocalCharacter(record, snapshot);
  sessionStorage.removeItem(historyKey);
  try {
    if (hpRoll) sessionStorage.setItem(startingHpRollKey, JSON.stringify({...hpRoll, signature: snapshotSignature(snapshot)}));
    else sessionStorage.removeItem(startingHpRollKey);
  } catch {}
  window.location.assign('index.html');
}

async function previousAccountSave(path = '') {
  const response = await fetch('/api/characters' + path, {cache: 'no-store'});
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('Sign in to open previous account saves.');
  }
  return response.json();
}

accountList.closest('details').addEventListener('toggle', event => {
  if (event.target.open) runCharacterRequest(async () => {
    showCharacterOptions(accountList, await previousAccountSave());
    characterStatus.textContent = '';
  });
});
accountList.addEventListener('change', updateCharacterActions);
openAccountCharacter.onclick = () => runCharacterRequest(async () => {
  const record = await previousAccountSave('/' + accountList.value);
  replaceLocalCharacter(JSON.stringify(record.sheet), null);
});

runCharacterRequest(refreshCharacterList);
characterList.addEventListener('change', updateCharacterActions);
archivedList.addEventListener('change', updateCharacterActions);
archiveCharacter.onclick = () => runCharacterRequest(async () => {
  await changeCharacterArchive(characterList.value, true);
  byId('character-archive').open = true;
  byId('character-archive').querySelector('summary').focus();
});
restoreCharacter.onclick = async () => {
  const id = archivedList.value;
  await runCharacterRequest(() => changeCharacterArchive(id, false));
  if (characterList.value === id) characterList.focus();
};
saveCharacter.onclick = () => saveSheetLocally(false);
copyCharacter.onclick = () => saveSheetLocally(true);
openCharacter.onclick = () => runCharacterRequest(async () => {
  const record = await characterStore('readonly', store => store.get(characterList.value));
  if (!record || record.archived === true) {
    await refreshCharacterList();
    throw new Error('Choose an active saved character to open.');
  }
  replaceLocalCharacter(record.snapshot, record);
});
const statDialog = byId('stat-assignment');
const statMethod = byId('stat-method');
const creationClass = byId('creation-class');
const creationLevel = byId('creation-level');
const creationHpMethod = byId('creation-hp-method');
const creationHitPoints = byId('creation-hit-points');
const creationHpDetails = byId('creation-hp-details');
const classRequirements = byId('creation-class-requirements');
const startingClassSaves = {
  Artificer: ['CON', 'INT'],
  Barbarian: ['STR', 'CON'],
  Bard: ['DEX', 'CHA'],
  Cleric: ['WIS', 'CHA'],
  Druid: ['INT', 'WIS'],
  Fighter: ['STR', 'CON'],
  Monk: ['STR', 'DEX'],
  Paladin: ['WIS', 'CHA'],
  Ranger: ['STR', 'DEX'],
  Rogue: ['DEX', 'INT'],
  Sorcerer: ['CON', 'CHA'],
  Warlock: ['WIS', 'CHA'],
  Wizard: ['INT', 'WIS']
};
const classPrimaryAbilities = {
  Artificer: 'INT',
  Barbarian: 'STR',
  Bard: 'CHA',
  Cleric: 'WIS',
  Druid: 'WIS',
  Fighter: 'STR or DEX',
  Monk: 'DEX and WIS',
  Paladin: 'STR and CHA',
  Ranger: 'DEX and WIS',
  Rogue: 'DEX',
  Sorcerer: 'CHA',
  Warlock: 'CHA',
  Wizard: 'INT'
};
for (const name of classMulticlassRequirements.keys()) {
  creationClass.add(new Option(name + ' · ' + classPrimaryAbilities[name], name));
}

function updateCreationClass() {
  const sides = classHitDice.get(creationClass.value.toLowerCase());
  creationHitPoints.hidden = !sides;
  creationLevel.disabled = !sides;
  const hpMethod = creationHpMethod.value;
  const hpRule = hpMethod === 'first-max' ? 'Take ' + sides + ' HP at 1st level, then roll 1d' + sides + ' at each later level.' :
    (hpMethod === 'roll' ? 'Roll 1d' + sides : 'Take ' + sides + ' HP') + ' per level.';
  creationHpDetails.textContent = sides
    ? hpRule + ' Add your Constitution modifier to each level (minimum 1 HP per level).'
    : '';
  const requirement = classMulticlassRequirements.get(creationClass.value);
  classRequirements.hidden = !requirement;
  classRequirements.textContent = requirement
    ? 'No minimum scores for your starting class. Multiclassing requires ' + requirement + '.'
    : '';
}
creationClass.addEventListener('change', updateCreationClass);
creationHpMethod.addEventListener('change', updateCreationClass);
const creationBackground = byId('creation-background');
const customBackground = byId('custom-background');
const customBackgroundOption = creationBackground.options[1];
for (const name of Object.keys(backgroundSkills).sort()) {
  const title = name.replace(/\b[a-z]/g, letter => letter.toUpperCase());
  creationBackground.add(new Option(title, title), customBackgroundOption);
}

function updateCreationBackground() {
  const custom = creationBackground.value === 'custom';
  byId('custom-background-label').hidden = !custom;
  customBackground.disabled = !custom;
  customBackground.required = custom;
}
creationBackground.addEventListener('change', updateCreationBackground);

const creationAncestry = byId('creation-ancestry');
const creationWindCaller = byId('creation-wind-caller');
const customAncestry = byId('custom-ancestry');
// Use fixed bonuses for legacy core options and flexible bonuses for revised lineages.
const ancestryBonuses = new Map([
  ['Dragonborn', '+2 Strength, +1 Charisma'],
  ['Dwarf (Hill)', '+2 Constitution, +1 Wisdom'],
  ['Dwarf (Mountain)', '+2 Constitution, +2 Strength'],
  ['Elf (High)', '+2 Dexterity, +1 Intelligence'],
  ['Elf (Wood)', '+2 Dexterity, +1 Wisdom'],
  ['Elf (Drow)', '+2 Dexterity, +1 Charisma'],
  ['Gnome (Forest)', '+2 Intelligence, +1 Dexterity'],
  ['Gnome (Rock)', '+2 Intelligence, +1 Constitution'],
  ['Half-Elf', '+2 Charisma, +1 to two other abilities of your choice'],
  ['Half-Orc', '+2 Strength, +1 Constitution'],
  ['Halfling (Lightfoot)', '+2 Dexterity, +1 Charisma'],
  ['Halfling (Stout)', '+2 Dexterity, +1 Constitution'],
  ['Human', '+1 to each ability'],
  ['Tiefling', '+2 Charisma, +1 Intelligence'],
  ['Aasimar (Protector)', '+2 Charisma, +1 Wisdom'],
  ['Aasimar (Scourge)', '+2 Charisma, +1 Constitution'],
  ['Aasimar (Fallen)', '+2 Charisma, +1 Strength'],
  ['Grung', '+2 Dexterity, +1 Constitution'],
  ['Leonin', '+2 Constitution, +1 Strength'],
  ['Loxodon', '+2 Constitution, +1 Wisdom'],
  ['Vedalken', '+2 Intelligence, +1 Wisdom'],
  ['Warforged', '+2 Constitution, +1 to another ability of your choice'],
  ['Custom Lineage', '+2 to one ability of your choice'],
  ['custom', 'Use the bonuses for your custom ancestry']
]);
const flexibleAncestryBonus = '+2 to one ability and +1 to another, or +1 to three different abilities';

function updateAncestryChoice() {
  const windCaller = creationAncestry.value === 'Aarakocra';
  byId('creation-wind-caller-label').hidden = !windCaller;
  creationWindCaller.disabled = !windCaller;
  creationWindCaller.required = windCaller;
  if (!windCaller) creationWindCaller.value = '';
  const custom = creationAncestry.value === 'custom';
  byId('custom-ancestry-label').hidden = !custom;
  customAncestry.disabled = !custom;
  customAncestry.required = custom;
  const bonus = byId('ancestry-bonuses');
  bonus.hidden = !creationAncestry.value;
  bonus.textContent = creationAncestry.value
    ? 'Ancestry bonuses · ' + (ancestryBonuses.get(creationAncestry.value) ?? flexibleAncestryBonus)
    : '';
}
creationAncestry.addEventListener('change', () => {
  ancestryAllocations = {};
  updateAncestryChoice();
  for (const cell of statScores.children) renderAncestryControl(cell);
  updateStatAssignment();
});
const statScores = byId('stat-scores');
const statProgress = byId('stat-progress');
const createWithStats = byId('create-with-stats');
const rollStats = byId('roll-stats');
const statAbilities = [
  ['STR', 'Strength'], ['DEX', 'Dexterity'], ['CON', 'Constitution'],
  ['INT', 'Intelligence'], ['WIS', 'Wisdom'], ['CHA', 'Charisma']
];
for (const option of creationAncestry.options) {
  const ancestry = option.value;
  if (!ancestry) continue;
  let bonus = ancestryBonuses.get(ancestry) ?? 'Choose +2/+1 or +1/+1/+1';
  if (ancestry === 'custom') bonus = 'Enter your own bonuses';
  for (const [key, ability] of statAbilities) bonus = bonus.replace(ability, key);
  // Preserve the stored ancestry name when the option originally has no value attribute.
  option.value = ancestry;
  option.textContent += ' · ' + bonus;
}

const standardArray = [15, 14, 13, 12, 10, 8];
const pointCosts = [0, 1, 2, 3, 4, 5, 7, 9];
let rolledScores = [];
const rerollThreshold = 71;

let ancestryAllocations = {};
const fixedAncestryBonuses = new Map([...ancestryBonuses].map(([ancestry, description]) => {
  const bonuses = {};
  for (const [key, ability] of statAbilities) {
    if (ancestry === 'Human') bonuses[key] = 1;
    else {
      const match = description.match(new RegExp('\\+(\\d+) ' + ability + '\\b'));
      if (match) bonuses[key] = Number(match[1]);
    }
  }
  return [ancestry, bonuses];
}));

function ancestryBonusPatterns(ancestry) {
  if (ancestry === 'Half-Elf') return [[1, 1]];
  if (ancestry === 'Warforged') return [[1]];
  if (ancestry === 'Custom Lineage') return [[2]];
  if (ancestry && !ancestryBonuses.has(ancestry)) return [[2, 1], [1, 1, 1]];
  return [];
}

function assignedBaseScore(control) {
  if (control.value === '') return undefined;
  const choice = Number(control.value);
  if (statMethod.value === 'point' || statMethod.value === 'custom') return choice;
  return statMethod.value === 'standard' ? standardArray[choice] : rolledScores[choice]?.total;
}

function renderAncestryControl(cell) {
  const area = cell.querySelector('.stat-ancestry');
  const ancestry = creationAncestry.value;
  area.replaceChildren();
  area.hidden = !ancestry;
  if (!ancestry) return;
  const key = cell.dataset.ability;
  const fixed = fixedAncestryBonuses.get(ancestry)?.[key] ?? 0;
  const patterns = ancestryBonusPatterns(ancestry);
  const label = document.createElement('label');
  label.textContent = 'Ancestry bonus';
  if (fixed || (!patterns.length && ancestry !== 'custom')) {
    const value = document.createElement('span');
    value.textContent = ' +' + fixed;
    label.append(value);
  } else {
    const custom = ancestry === 'custom';
    const control = document.createElement(custom ? 'input' : 'select');
    control.setAttribute('aria-label', key + ' ancestry bonus');
    if (custom) {
      control.type = 'number';
      control.min = '0';
      control.step = '1';
    } else {
      for (const value of [0, ...new Set(patterns.flat())]) control.add(new Option('+' + value, String(value)));
    }
    control.value = String(ancestryAllocations[key] ?? 0);
    control.addEventListener('input', () => {
      ancestryAllocations[key] = Number(control.value);
      updateStatAssignment();
    });
    label.append(control);
  }
  const total = document.createElement('output');
  area.append(label, total);
}

function appendStatControl(label, key) {
  label.querySelector('input, select').classList.add('stat-base-score');
  const cell = document.createElement('div');
  cell.dataset.ability = key;
  const area = document.createElement('div');
  area.className = 'stat-ancestry';
  cell.append(label, area);
  renderAncestryControl(cell);
  statScores.append(cell);
}

function ancestryBonusFor(key) {
  return fixedAncestryBonuses.get(creationAncestry.value)?.[key] ?? ancestryAllocations[key] ?? 0;
}

function updateAncestryTotals() {
  const ancestry = creationAncestry.value;
  const patterns = ancestryBonusPatterns(ancestry);
  const selected = Object.values(ancestryAllocations).filter(Boolean).sort((a, b) => b - a);
  let valid = !patterns.length || patterns.some(pattern => pattern.join() === selected.join());
  for (const cell of statScores.children) {
    const area = cell.querySelector('.stat-ancestry');
    const key = cell.dataset.ability;
    const select = area.querySelector('select');
    if (select) {
      const others = Object.entries(ancestryAllocations).filter(([ability, value]) => ability !== key && value);
      for (const option of select.options) {
        const allocations = [...others.map(([, value]) => value), Number(option.value)].filter(Boolean);
        option.disabled = Number(option.value) !== 0 && option.value !== select.value &&
          !patterns.some(pattern => {
            const remaining = [...pattern];
            return allocations.every(value => {
              const index = remaining.indexOf(value);
              if (index < 0) return false;
              remaining.splice(index, 1);
              return true;
            });
          });
      }
    }
    const custom = area.querySelector('input');
    const output = area.querySelector('output');
    const base = assignedBaseScore(cell.querySelector('.stat-base-score'));
    const total = base === undefined ? undefined : base + ancestryBonusFor(key);
    if (custom && (!custom.validity.valid || !Number.isSafeInteger(ancestryBonusFor(key)))) valid = false;
    if (total !== undefined && !Number.isSafeInteger(total)) valid = false;
    const exceedsAncestryCap = ancestry === 'Aarakocra' && total > 20 && ancestryBonusFor(key) > 0;
    if (exceedsAncestryCap) valid = false;
    if (output) output.textContent = Number.isSafeInteger(total)
      ? 'Total ' + total + (exceedsAncestryCap ? ' (ancestry bonus cannot raise a score above 20)' : '') : '';
  }
  return valid;
}

function rolledScoreTotal() {
  return rolledScores.reduce((sum, roll) => sum + roll.total, 0);
}

function pointBuyOption(score, cost) {
  return new Option(score + ' · ' + cost + (cost === 1 ? ' point' : ' points'), String(score));
}

function updateStatAssignment() {
  const bonusesValid = updateAncestryTotals();
  if (statMethod.value === 'custom') {
    const inputs = [...statScores.querySelectorAll('.stat-base-score')];
    createWithStats.disabled = !bonusesValid || inputs.length !== statAbilities.length ||
      inputs.some(input => !input.validity.valid || !Number.isSafeInteger(input.valueAsNumber));
    return;
  }
  const selects = [...statScores.querySelectorAll('.stat-base-score')];
  const choices = selects.map(select => select.value);
  if (statMethod.value === 'point') {
    const costs = choices.map(choice => pointCosts[Number(choice) - 8]);
    const remaining = 27 - costs.reduce((sum, cost) => sum + cost, 0);
    statProgress.textContent = remaining + ' of 27 points remaining';
    selects.forEach((select, index) => {
      const currentScore = Number(select.value);
      const budget = remaining + costs[index];
      const options = pointCosts.flatMap((cost, offset) => {
        const score = offset + 8;
        if (cost > budget && score !== currentScore) return [];
        return [pointBuyOption(score, cost)];
      });
      select.replaceChildren(...options);
      select.value = String(currentScore);
    });
    createWithStats.disabled = !bonusesValid || remaining !== 0;
    return;
  }
  for (const select of selects) {
    for (const option of select.options) {
      option.disabled = option.value !== '' && option.value !== select.value && choices.includes(option.value);
      option.hidden = option.disabled;
    }
  }
  createWithStats.disabled = !bonusesValid || selects.length !== statAbilities.length ||
    choices.includes('') || new Set(choices).size !== statAbilities.length;
}

function renderStatAssignment() {
  statScores.replaceChildren();
  const method = statMethod.value;
  const total = rolledScoreTotal();
  const needsReroll = rolledScores.length > 0 && total < rerollThreshold;
  rollStats.hidden = method !== 'roll' || (rolledScores.length > 0 && !needsReroll);
  rollStats.textContent = needsReroll ? 'Reroll all six scores' : 'Roll six scores';
  statProgress.textContent = method === 'standard' ? 'Assign each score once: 15, 14, 13, 12, 10, 8.' : '';
  if (method === 'roll') {
    if (!rolledScores.length) {
      statProgress.textContent = 'Roll four dice per score and drop the lowest.';
    } else {
      const scores = rolledScores.map(roll => roll.total).join(', ');
      statProgress.textContent = 'Rolled scores: ' + scores + ' · Total: ' + total + '. ' +
        (needsReroll ? 'Below ' + rerollThreshold + '. Reroll all six or assign these scores.' :
          'Assign each score once.');
    }
  }
  if (method === 'custom') {
    statProgress.textContent = 'Enter a positive whole number for each ability.';
    for (const [key, name] of statAbilities) {
      const label = document.createElement('label');
      label.textContent = name;
      const input = document.createElement('input');
      input.type = 'number';
      input.name = key;
      input.min = '1';
      input.step = '1';
      input.required = true;
      input.addEventListener('input', updateStatAssignment);
      label.append(input);
      appendStatControl(label, key);
    }
    updateStatAssignment();
    return;
  }
  const pointBuy = method === 'point';
  const scores = method === 'standard' ? standardArray : rolledScores;
  if (method && (pointBuy || scores.length)) {
    for (const [key, name] of statAbilities) {
      const label = document.createElement('label');
      label.textContent = name;
      const select = document.createElement('select');
      select.name = key;
      select.required = true;
      if (pointBuy) {
        pointCosts.forEach((cost, index) => {
          select.add(pointBuyOption(index + 8, cost));
        });
      } else {
        select.add(new Option('Choose a score', ''));
        scores.forEach((score, index) => {
          const title = method === 'roll' ? score.total + ' · Roll ' + (index + 1) + ' (' + score.dice.join(', ') + ')' : String(score);
          select.add(new Option(title, String(index)));
        });
      }
      select.addEventListener('change', updateStatAssignment);
      label.append(select);
      appendStatControl(label, key);
    }
  }
  updateStatAssignment();
}

function expandableCreationPicker(select, describe, customInput) {
  const label = select.labels[0];
  const picker = document.createElement('details');
  picker.className = 'creation-picker';
  const summary = document.createElement('summary');
  const choices = document.createElement('div');
  choices.className = 'creation-picker-options';
  picker.append(summary, choices);
  select.after(picker);
  select.hidden = true;
  // Submission already validates the assignment method against the score controls.
  select.required = false;
  label.hidden = true;
  const entries = new Map();

  function sync() {
    const customName = select.value === 'custom' ? customInput?.value.trim() : '';
    summary.textContent = label.textContent + ' · ' + (customName || select.selectedOptions[0].textContent);
    for (const [value, {checkbox}] of entries) checkbox.checked = select.value === value;
  }

  for (const option of select.options) {
    if (!option.value) continue;
    const row = document.createElement('div');
    row.className = 'creation-picker-option';
    const details = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = option.textContent;
    const info = document.createElement('p');
    info.textContent = describe(option.value);
    details.append(title, info);
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.setAttribute('aria-label', 'Select ' + option.textContent);
    checkbox.addEventListener('change', () => {
      select.value = checkbox.checked ? option.value : '';
      select.dispatchEvent(new Event('change'));
      if (customInput && select.value === 'custom') {
        customInput.focus();
        return;
      }
      if (document.activeElement === checkbox) summary.focus();
      picker.open = false;
    });
    row.append(details, checkbox);
    if (customInput && option.value === 'custom') {
      const customLabel = customInput.closest('label');
      customLabel.classList.add('creation-picker-custom');
      row.append(customLabel);
    }
    choices.append(row);
    entries.set(option.value, {checkbox, details});
  }
  select.addEventListener('change', sync);
  customInput?.addEventListener('input', sync);
  customInput?.addEventListener('invalid', () => { picker.open = true; });
  picker.addEventListener('toggle', () => {
    if (!picker.open) for (const {details} of entries.values()) details.open = false;
  });
  sync();
  return () => {
    picker.open = false;
    for (const {details} of entries.values()) details.open = false;
    sync();
  };
}

const resetCreationPickers = [
  expandableCreationPicker(creationAncestry, ancestry => ancestryInformation[ancestry] ??
    'Enter a custom ancestry and assign its bonuses.', customAncestry),
  expandableCreationPicker(creationClass, name => {
    const [count, skills] = classSkillChoices[name.toLowerCase()] ?? [];
    return 'Saving throw proficiencies: ' + startingClassSaves[name].join(' and ') + '. ' +
      'Multiclassing requires ' + classMulticlassRequirements.get(name) + '. ' +
      (count ? 'Choose ' + count + ' skill proficiencies from ' +
        (skills ? skills.split('|').join(', ') : 'any skills') + '.' : '');
  }),
  expandableCreationPicker(creationBackground, name => name === 'custom'
    ? 'Enter a custom background. Choose its skill proficiencies on the character sheet.'
    : 'Skill proficiencies: ' + backgroundSkills[name.toLowerCase()].split('|').join(', ') + '.', customBackground),
  expandableCreationPicker(statMethod, method => ({
    standard: 'Assign 15, 14, 13, 12, 10, and 8 once each.',
    point: 'Spend 27 points on scores from 8 to 15.',
    roll: 'Roll 4d6 six times, dropping the lowest die from each roll. Totals below 71 can be rerolled.',
    custom: 'Enter a positive whole number for each ability.'
  })[method])
];

const creationFreeFeat = byId('creation-free-feat');
for (const feat of Object.keys(featDetails).sort((left, right) => left.localeCompare(right))) {
  const prerequisite = featPrerequisites[feat];
  creationFreeFeat.add(new Option(prerequisite ? feat + ' · ' + prerequisite : feat, feat));
}
creationFreeFeat.addEventListener('change', () => creationFreeFeat.setCustomValidity(''));

newCharacter.onclick = () => {
  creationFreeFeat.value = '';
  creationFreeFeat.setCustomValidity('');
  rolledScores = [];
  ancestryAllocations = {};
  statMethod.value = '';
  creationClass.value = '';
  creationLevel.value = '1';
  creationHpMethod.value = 'max';
  creationBackground.value = '';
  customBackground.value = '';
  updateCreationBackground();
  updateCreationClass();
  creationAncestry.value = '';
  customAncestry.value = '';
  updateAncestryChoice();
  renderStatAssignment();
  for (const reset of resetCreationPickers) reset();
  statDialog.showModal();
};
statMethod.addEventListener('change', renderStatAssignment);
rollStats.onclick = () => {
  if (rollStats.hidden) return;
  rolledScores = Array.from({length: 6}, () => {
    const dice = Array.from({length: 4}, () => Math.floor(Math.random() * 6) + 1);
    const total = dice.reduce((sum, die) => sum + die, 0) - Math.min(...dice);
    return {dice, total};
  });
  renderStatAssignment();
  if (rollStats.hidden) statScores.querySelector('select')?.focus();
};
byId('cancel-stat-assignment').onclick = () => statDialog.close();
const statAssignmentForm = byId('stat-assignment-form');
statAssignmentForm.addEventListener('input', () => creationFreeFeat.setCustomValidity(''));
statAssignmentForm.onsubmit = event => {
  event.preventDefault();
  updateStatAssignment();
  if (createWithStats.disabled) return;
  const ancestry = creationAncestry.value === 'custom' ? customAncestry.value.trim() : creationAncestry.value;
  if (creationAncestry.value === 'custom' && !ancestry) {
    customAncestry.value = '';
    customAncestry.reportValidity();
    return;
  }
  const background = creationBackground.value === 'custom'
    ? customBackground.value.trim() : creationBackground.value;
  if (creationBackground.value === 'custom' && !background) {
    customBackground.value = '';
    customBackground.reportValidity();
    return;
  }
  const fields = ancestry ? {ancestry} : {};
  if (['Aasimar (Protector)', 'Aasimar (Scourge)', 'Aasimar (Fallen)'].includes(ancestry)) fields.speed = '30';
  if (!creationWindCaller.disabled) {
    fields.speed = '30';
    fields.spellGrantChoices = {'Aarakocra:Spellcasting ability': creationWindCaller.value};
  }
  if (background) fields.background = background;
  if (creationClass.value) {
    fields.class = creationClass.value;
    const level = creationLevel.valueAsNumber;
    fields.classes = [{name: creationClass.value, level}];
    fields.level = String(level);
  }
  for (const control of statScores.querySelectorAll('.stat-base-score')) {
    fields[control.name] = String(assignedBaseScore(control) + ancestryBonusFor(control.name));
  }
  const sides = classHitDice.get(creationClass.value.toLowerCase());
  let hpRoll;
  if (sides) {
    const results = [];
    const constitution = abilityModifier(fields.CON);
    let hitPoints = 0;
    for (let level = 0; level < creationLevel.valueAsNumber; level++) {
      const roll = creationHpMethod.value === 'roll' || (creationHpMethod.value === 'first-max' && level > 0);
      const die = roll ? Math.floor(Math.random() * sides) + 1 : sides;
      hitPoints += Math.max(1, die + constitution);
      results.push({roll, die});
    }
    if (results.some(result => result.roll)) {
      hpRoll = {total: hitPoints, breakdown: results.map(({roll, die}) =>
        roll ? 'd' + sides + ' (' + die + ')' : die + ' (maximum)').join(', ') +
        ' · CON ' + signedBonus(constitution) + ' per level · Minimum 1 HP per level'};
    }
    fields.hp = fields.maxHp = String(hitPoints);
  }
  const feat = creationFreeFeat.value;
  if (feat) {
    if (!eligibleAdvancementFeats(fields, startingFeatMilestone, [], []).includes(feat)) {
      creationFreeFeat.setCustomValidity('This character does not meet the prerequisites for ' + feat + '.');
      creationFreeFeat.reportValidity();
      return;
    }
    fields.advancementChoices = {
      [startingFeatMilestone]: {feat, ...(featDetails[feat].length === 1 ? {featChoices: {}} : {})}
    };
  }
  const character = {fields, references: []};
  const savingThrows = startingClassSaves[creationClass.value];
  if (savingThrows) {
    character.saveProficiencies = Object.fromEntries(savingThrows.map(ability => [ability, true]));
  }
  if (ancestry) {
    const bonuses = Object.fromEntries(statAbilities.map(([key]) => [key, ancestryBonusFor(key)])
      .filter(([, bonus]) => bonus > 0));
    if (Object.keys(bonuses).length) character.ancestryChoices = {name: ancestry, bonuses};
  }
  runCharacterRequest(() => replaceLocalCharacter(JSON.stringify(character), null, hpRoll));
};

if (new URLSearchParams(location.search).get('new') === '1') {
  const url = new URL(location.href);
  url.searchParams.delete('new');
  history.replaceState(history.state, '', url);
  byId('new-cloud-character').click();
}
