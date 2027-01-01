const diceWindow = byId('dice-window');
const diceHistory = byId('dice-history');
const diceMessage = byId('dice-message');
const diceLayoutKey = 'wayfarer-dice-layout';
const diceEdge = 12;
let diceLayout = {mode: 'floating'};
let lastRollButton;

try {
  const saved = JSON.parse(localStorage.getItem(diceLayoutKey));
  if (['floating', 'top', 'bottom', 'left', 'right'].includes(saved?.mode)) diceLayout = saved;
} catch {
  // Positioning also works with browser storage disabled.
}

function saveDiceLayout() {
  try { localStorage.setItem(diceLayoutKey, JSON.stringify(diceLayout)); } catch {}
}

const diceDockDivider = document.createElement('div');
diceDockDivider.id = 'dice-dock-divider';
diceDockDivider.tabIndex = 0;
diceDockDivider.setAttribute('role', 'separator');
diceDockDivider.setAttribute('aria-label', 'Resize shared dice dock');
diceDockDivider.setAttribute('aria-valuemin', '25');
diceDockDivider.setAttribute('aria-valuemax', '75');
document.body.append(diceDockDivider);
let diceDockSplit = 50;
function updateDiceDockSplit(value) {
  diceDockSplit = Math.max(25, Math.min(75, Math.round(value)));
  const root = document.documentElement;
  root.style.setProperty('--dice-dock-split', diceDockSplit + '%');
  diceDockDivider.setAttribute('aria-valuenow', String(diceDockSplit));
}
try { updateDiceDockSplit(Number(localStorage.getItem('wayfarer-dice-dock-split')) || 50); }
catch { updateDiceDockSplit(50); }
function saveDiceDockSplit() {
  try { localStorage.setItem('wayfarer-dice-dock-split', String(diceDockSplit)); } catch {}
}
function syncDiceDockDivider() {
  const picker = byId('dice-picker');
  const edge = diceWindow.dataset.placement;
  const shared = !diceWindow.hidden && picker?.open && edge !== 'floating' && edge === picker.dataset.placement;
  diceDockDivider.dataset.edge = shared ? edge : '';
  if (shared) diceDockDivider.setAttribute('aria-orientation', edge === 'top' || edge === 'bottom' ? 'vertical' : 'horizontal');
}
diceDockDivider.addEventListener('pointerdown', event => {
  if (event.isPrimary && event.button === 0) diceDockDivider.setPointerCapture(event.pointerId);
});
diceDockDivider.addEventListener('pointermove', event => {
  if (!diceDockDivider.hasPointerCapture(event.pointerId)) return;
  const vertical = diceDockDivider.getAttribute('aria-orientation') === 'vertical';
  const root = document.documentElement;
  updateDiceDockSplit(100 * (vertical ? event.clientX / root.clientWidth : event.clientY / root.clientHeight));
});
diceDockDivider.addEventListener('lostpointercapture', saveDiceDockSplit);
diceDockDivider.addEventListener('keydown', event => {
  const vertical = diceDockDivider.getAttribute('aria-orientation') === 'vertical';
  const change = { [vertical ? 'ArrowLeft' : 'ArrowUp']: -5, [vertical ? 'ArrowRight' : 'ArrowDown']: 5 }[event.key];
  if (!change) return;
  event.preventDefault();
  updateDiceDockSplit(diceDockSplit + change);
  saveDiceDockSplit();
});

function positionDiceWindow() {
  const root = document.documentElement;
  root.dataset.diceDock = diceWindow.hidden ? '' : diceWindow.dataset.placement;
  syncDiceDockDivider();
  const rect = diceWindow.getBoundingClientRect();
  root.style.setProperty('--dice-dock-space', rect.height + 2 * diceEdge + 'px');
  if (diceWindow.hidden || diceLayout.mode !== 'floating' || !Number.isFinite(diceLayout.x) ||
      !Number.isFinite(diceLayout.y)) return;

  const x = Math.max(diceEdge, Math.min(diceLayout.x, root.clientWidth - rect.width - diceEdge));
  const y = Math.max(diceEdge, Math.min(diceLayout.y, root.clientHeight - rect.height - diceEdge));
  diceWindow.style.inset = y + 'px auto auto ' + x + 'px';
}

function applyDiceLayout() {
  diceWindow.dataset.placement = diceLayout.mode;
  applyFloatingSize(diceWindow, diceLayout);
  diceWindow.style.removeProperty('inset');
  positionDiceWindow();
  diceHistory.scrollTop = 0;
}

function setDockOrder(pickerFirst) {
  document.documentElement.classList.toggle('dice-picker-first', pickerFirst);
  try { localStorage.setItem('wayfarer-dice-picker-first', String(pickerFirst)); } catch {}
}

function diceDockTarget(x, y, width, height, other) {
  if (other && x >= other.rect.left && x <= other.rect.right &&
      y >= other.rect.top && y <= other.rect.bottom) return other.mode;
  const edges = [['top', y], ['bottom', height - y], ['left', x], ['right', width - x]];
  const [mode, distance] = edges.reduce((nearest, edge) => edge[1] < nearest[1] ? edge : nearest);
  return distance <= 40 ? mode : 'floating';
}

function enableDiceTitleDrag(panel, layout, apply, position, save) {
  const title = panel.querySelector('.dice-roll-header h2');
  let drag;
  title.tabIndex = 0;
  title.title = 'Drag to move or dock. Use arrow keys to dock and Escape to float.';
  title.addEventListener('keydown', event => {
    const mode = {ArrowUp: 'top', ArrowDown: 'bottom', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'floating'}[event.key];
    if (!mode || (mode === 'floating' && layout.mode === 'floating')) return;
    event.preventDefault();
    event.stopPropagation();
    layout.mode = mode;
    apply();
    save();
  });
  title.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const rect = panel.getBoundingClientRect();
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, rect, moved: false};
    title.setPointerCapture(event.pointerId);
  });
  title.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      panel.classList.add('dice-title-dragging');
      layout.mode = 'floating';
      apply();
    }
    const rect = panel.getBoundingClientRect();
    layout.x = event.clientX - Math.min(drag.x - drag.rect.left, rect.width / 2);
    layout.y = event.clientY - (drag.y - drag.rect.top);
    position();
  });
  title.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId || !drag.moved) return;
    const picker = byId('dice-picker');
    const otherPanel = panel === diceWindow ? picker : diceWindow;
    const otherOpen = otherPanel === diceWindow ? !diceWindow.hidden : otherPanel?.open;
    const otherMode = otherPanel?.dataset.placement;
    const other = otherOpen && otherMode !== 'floating' ?
      {mode: otherMode, rect: otherPanel.getBoundingClientRect()} : null;
    const {clientWidth, clientHeight} = document.documentElement;
    layout.mode = diceDockTarget(event.clientX, event.clientY, clientWidth, clientHeight, other);
    if (other && layout.mode === other.mode) {
      const horizontal = layout.mode === 'top' || layout.mode === 'bottom';
      const before = horizontal ? event.clientX < (other.rect.left + other.rect.right) / 2 :
        event.clientY < (other.rect.top + other.rect.bottom) / 2;
      setDockOrder(panel === picker ? before : !before);
    }
    apply();
    save();
  });
  title.addEventListener('lostpointercapture', () => {
    drag = undefined;
    panel.classList.remove('dice-title-dragging');
  });
}

try {
  document.documentElement.classList.toggle('dice-picker-first',
    localStorage.getItem('wayfarer-dice-picker-first') === 'true');
} catch {}

function applyFloatingSize(panel, layout) {
  const custom = layout.mode === 'floating' && Number.isFinite(layout.width) && Number.isFinite(layout.height);
  panel.classList.toggle('dice-custom-size', custom);
  if (custom) {
    panel.style.setProperty('--dice-float-width', layout.width + 'px');
    panel.style.setProperty('--dice-float-height', layout.height + 'px');
  }
}

function enableFloatingResize(panel, getLayout, position, commit) {
  const content = document.createElement('div');
  content.className = 'dice-panel-content';
  content.append(...panel.childNodes);
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'dice-resize-corner';
  handle.setAttribute('aria-label', 'Resize ' + content.querySelector('h2').textContent);
  handle.title = 'Drag the corner or use arrow keys to resize';
  panel.append(content, handle);
  let drag;
  function resize(rect, widthChange, heightChange) {
    const root = document.documentElement;
    const layout = getLayout();
    const width = Math.max(220, Math.min(rect.width + widthChange, root.clientWidth - 2 * diceEdge));
    const height = Math.max(160, Math.min(rect.height + heightChange, root.clientHeight - 2 * diceEdge));
    Object.assign(layout, {width, height, x: rect.left, y: rect.top});
    applyFloatingSize(panel, layout);
    position();
  }
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const rect = panel.getBoundingClientRect();
    drag = {id: event.pointerId, rect, x: event.clientX, y: event.clientY};
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    resize(drag.rect, event.clientX - drag.x, event.clientY - drag.y);
  });
  handle.addEventListener('lostpointercapture', () => {
    drag = undefined;
    commit();
  });
  handle.addEventListener('keydown', event => {
    const offset = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
    if (!offset) return;
    event.preventDefault();
    resize(panel.getBoundingClientRect(), offset[0] * 16, offset[1] * 16);
    commit();
  });
}

const diceWindowRollModes = document.createElement('div');
diceWindowRollModes.className = 'roll-modes dice-window-roll-modes';
diceWindowRollModes.setAttribute('role', 'group');
diceWindowRollModes.setAttribute('aria-label', 'Dice Roll mode');
diceHistory.before(diceWindowRollModes);
mountRollModeBar(diceWindowRollModes);

enableFloatingResize(diceWindow, () => diceLayout, positionDiceWindow, saveDiceLayout);
enableDiceTitleDrag(diceWindow, diceLayout, applyDiceLayout, positionDiceWindow, saveDiceLayout);
applyDiceLayout();
new ResizeObserver(positionDiceWindow).observe(diceWindow);
window.addEventListener('resize', positionDiceWindow);

byId('dice-close').addEventListener('click', () => {
  diceWindow.hidden = true;
  positionDiceWindow();
  lastRollButton?.focus();
});

function addDiceRoll(name, totalText, breakdown, die, secondaryTotal, additionalEffect, description) {
  const entry = document.createElement('div');
  entry.className = 'dice-history-entry';
  const heading = document.createElement('p');
  heading.className = 'dice-roll-name';
  heading.textContent = name;
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  const total = document.createElement('strong');
  total.textContent = totalText;
  if (die !== undefined) total.dataset.die = die;
  summary.append(total);
  details.append(summary);
  if (description) {
    const text = document.createElement('p');
    text.className = 'profile-entry-text';
    text.textContent = description;
    details.append(text);
  }
  entry.append(heading, details);
  if (secondaryTotal) {
    const result = document.createElement('p');
    result.className = 'dice-roll-outcome';
    result.textContent = secondaryTotal;
    entry.append(result);
  }
  if (additionalEffect) {
    const effect = document.createElement('p');
    effect.className = 'dice-roll-outcome';
    effect.textContent = 'Additional effects · ' + additionalEffect;
    entry.append(effect);
  }
  if (breakdown) {
    const calculation = document.createElement('p');
    calculation.className = 'dice-roll-breakdown';
    calculation.textContent = breakdown;
    entry.append(calculation);
  }
  diceHistory.prepend(entry);
  if (diceHistory.childElementCount > 10) diceHistory.lastElementChild.remove();

  // Wait for follow-up controls to render before scrolling the nested dice panes.
  requestAnimationFrame(() => {
    if (diceWindow.hidden || diceHistory.firstElementChild !== entry) return;
    diceHistory.scrollTop = 0;
    const target = entry.offsetHeight > diceHistory.clientHeight ? summary : entry;
    target.scrollIntoView({block: 'nearest', inline: 'nearest'});
  });
}

function openDiceWindow(button) {
  byId('dice-damage-actions').replaceChildren();
  lastRollButton = button;
  diceWindow.hidden = false;
  diceMessage.textContent = '';
  positionDiceWindow();
}

// Recent entries repeat the original control so current modifiers and casting costs are applied.
const recentDiceActions = new Map();

function renderRecentDiceActions() {
  const section = byId('dice-picker-recent');
  if (!section) return;
  const list = section.querySelector('ul');
  const focusedKey = list.contains(document.activeElement) ? document.activeElement.recentDiceKey : null;
  list.replaceChildren();
  for (const [key, entry] of [...recentDiceActions].reverse()) {
    if (entry.source && !entry.source.isConnected) continue;
    const item = document.createElement('li');
    const repeat = document.createElement('button');
    repeat.type = 'button';
    repeat.recentDiceKey = key;
    repeat.textContent = entry.label + ' · ' + entry.result;
    repeat.title = 'Repeat ' + entry.label;
    repeat.addEventListener('click', () => {
      if (entry.source && !entry.source.isConnected) {
        renderRecentDiceActions();
        return;
      }
      entry.repeat();
    });
    item.append(repeat);
    list.append(item);
    if (key === focusedKey) repeat.focus({preventScroll: true});
  }
  section.hidden = !list.childElementCount;
}

function rememberDiceAction(key, label, result, repeat, source) {
  recentDiceActions.delete(key);
  recentDiceActions.set(key, {label, result, repeat, source});
  if (recentDiceActions.size > 5) recentDiceActions.delete(recentDiceActions.keys().next().value);
  renderRecentDiceActions();
}

function mountDicePicker(bar) {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.id = 'open-dice-picker';
  launcher.textContent = 'Dice';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', 'dice-picker');
  const dialog = document.createElement('dialog');
  dialog.className = 'dice-roll dice-picker';
  dialog.id = 'dice-picker';
  dialog.setAttribute('aria-labelledby', 'dice-picker-heading');
  dialog.innerHTML = `<form class="dice-picker-form">
    <div class="dice-roll-header">
      <h2 id="dice-picker-heading">Roll Dice</h2>
      <button type="button" data-close-dice-picker aria-label="Close dice picker">×</button>
    </div>
    <div id="dice-picker-roll-modes" class="roll-modes" role="group" aria-label="Roll Dice mode"></div>
    <div class="dice-picker-dice">
    <label>Die type
      <select name="sides">
        ${[4, 6, 8, 10, 12, 20, 100].map(sides =>
          `<option value="${sides}"${sides === 20 ? ' selected' : ''}>d${sides}</option>`
        ).join('')}
      </select>
    </label>
    <label>Modifier <input type="text" name="modifier" placeholder="+3 or −2" autocomplete="off"
      aria-describedby="dice-picker-modifier-help"></label>
    <span id="dice-picker-modifier-help" class="dice-picker-help">Optional. Enter a whole number, such as +3 or −2.</span>
    </div>
    <div class="dice-picker-submit">
      <label>Number of dice <input type="number" name="count" value="1" min="1" max="100" step="1" required></label>
      <button type="submit">Roll</button>
    </div>
    <output id="dice-picker-result" role="status"></output>
    <section id="dice-picker-recent" aria-labelledby="dice-picker-recent-heading" hidden>
      <h3 id="dice-picker-recent-heading">Recent rolls</h3>
      <ul></ul>
    </section>
  </form>`;
  mountRollModeBar(dialog.querySelector('#dice-picker-roll-modes'));
  const layoutKey = 'wayfarer-dice-picker-layout';
  let layout = {mode: 'floating'};
  try {
    const saved = JSON.parse(localStorage.getItem(layoutKey));
    if (['floating', 'top', 'bottom', 'left', 'right'].includes(saved?.mode)) layout = saved;
  } catch {
    // The picker remains usable without browser storage.
  }
  function saveLayout() {
    try { localStorage.setItem(layoutKey, JSON.stringify(layout)); } catch {}
  }
  function positionPicker() {
    if (!dialog.open || layout.mode !== 'floating' ||
        !Number.isFinite(layout.x) || !Number.isFinite(layout.y)) return;
    const rect = dialog.getBoundingClientRect();
    const root = document.documentElement;
    const x = Math.max(diceEdge, Math.min(layout.x, root.clientWidth - rect.width - diceEdge));
    const y = Math.max(diceEdge, Math.min(layout.y, root.clientHeight - rect.height - diceEdge));
    dialog.style.inset = y + 'px auto auto ' + x + 'px';
  }
  function applyLayout() {
    dialog.dataset.placement = layout.mode;
    syncDiceDockDivider();
    applyFloatingSize(dialog, layout);
    dialog.style.removeProperty('inset');
    positionPicker();
  }
  enableFloatingResize(dialog, () => layout, positionPicker, saveLayout);
  enableDiceTitleDrag(dialog, layout, applyLayout, positionPicker, saveLayout);
  window.addEventListener('resize', positionPicker);
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') dialog.close();
  });
  applyLayout();
  dialog.querySelector('[data-close-dice-picker]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    syncDiceDockDivider();
    launcher.focus();
  });
  launcher.addEventListener('click', () => {
    renderRecentDiceActions();
    if (!dialog.open) dialog.show();
    syncDiceDockDivider();
    positionPicker();
  });
  const form = dialog.querySelector('form');
  const modifierInput = form.elements.modifier;
  const result = dialog.querySelector('#dice-picker-result');
  modifierInput.addEventListener('input', () => modifierInput.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(form);
    const sides = Number(values.get('sides'));
    const count = Number(values.get('count'));
    if (!Number.isInteger(count) || count < 1 || count > 100) return;
    const modifierText = modifierInput.value.trim().replaceAll('−', '-');
    const modifier = modifierText ? Number(modifierText) : 0;
    if ((modifierText && !/^[+-]?\d+$/.test(modifierText)) ||
        !Number.isSafeInteger(modifier) || !Number.isSafeInteger(modifier + count * sides)) {
      modifierInput.setCustomValidity('Enter a positive or negative whole-number modifier, or leave it blank.');
      modifierInput.reportValidity();
      return;
    }
    const notation = count + 'd' + sides;
    const d20 = count === 1 && sides === 20 ? rollD20() : null;
    const dice = d20 ? [d20.die] : Array.from({length: count}, () => Math.floor(Math.random() * sides) + 1);
    const total = dice.reduce((sum, value) => sum + value, modifier);
    const adjustment = modifier ? (modifier < 0 ? ' − ' : ' + ') + Math.abs(modifier) : '';
    const breakdown = (d20?.breakdown ?? notation + ' (' + dice.join(', ') + ')') + adjustment;
    result.textContent = breakdown + ' = ' + total;
    positionPicker();
    openDiceWindow(launcher);
    addDiceRoll(notation, 'Total ' + total, breakdown, d20?.die);
    const label = notation + adjustment;
    rememberDiceAction('manual:' + label, label, String(total), () => {
      form.elements.sides.value = String(sides);
      form.elements.count.value = String(count);
      modifierInput.value = modifierText;
      modifierInput.setCustomValidity('');
      form.requestSubmit();
    });
  });
  bar.append(launcher);
  document.body.append(dialog);
  new ResizeObserver(() => {
    const height = dialog.open ? dialog.getBoundingClientRect().height + 2 * diceEdge : 0;
    document.documentElement.style.setProperty('--dice-picker-dock-space', height + 'px');
  }).observe(dialog);
}

const dicePickerBar = byId('roll-modes');
if (dicePickerBar) mountDicePicker(dicePickerBar);

function showD20Roll(button, name, modifier, description) {
  openDiceWindow(button);
  if (!Number.isFinite(modifier)) {
    diceMessage.textContent = name + ' needs a valid modifier before rolling.';
    return;
  }
  const {die, breakdown} = rollD20();
  const operator = modifier < 0 ? '−' : '+';
  const total = die + modifier;
  addDiceRoll(name, 'Total ' + total, breakdown + ' ' + operator + ' ' +
    Math.abs(modifier) + ' = ' + total, die, undefined, undefined, description);
  rememberDiceAction(button, name, String(total), () => button.click(), button);
  return die;
}

function parseDamage(formula) {
  const terms = formula.trim().replaceAll('−', '-').split(/(?=[+-]\s*\d)/);
  const parsed = terms.map(term => term.trim().match(/^([+-]?)\s*(\d+)(?:\s*d\s*([1-9]\d*))?\s*([a-z][a-z -]*)?$/i));
  if (parsed.some(term => !term)) return [];
  const diceTerms = parsed.map(([, sign, amount, sides, type]) => ({
    sign: sign === '-' ? -1 : 1, amount: Number(amount), sides: Number(sides ?? 0), type: type?.trim()
  }));
  const valid = diceTerms.every(({amount, sides}) =>
    Number.isSafeInteger(amount) && (sides ? amount > 0 && amount <= 100 && sides <= 1000 : amount <= 1000000));
  return valid ? diceTerms : [];
}

function showDamageActions(name, formula, modifier, critical, damageType, extraDamage, extraDamageType, label = 'Roll damage', halfOnSave = false, additionalEffect = '') {
  const actions = byId('dice-damage-actions');
  const [, main, alternate] = formula.match(/^(.*?)\s*\((\d+d\d+) two-handed\)\s*$/i) ?? [];
  const options = [{label, formula: main ?? formula}];
  if (alternate) options.push({label: 'Roll two-handed damage', formula: main.replace(/^\d+d\d+/i, alternate)});

  for (const option of options) {
    const baseTerms = parseDamage(option.formula).map(term => ({...term, type: term.type || damageType}));
    const extraTerms = parseDamage(extraDamage ?? '').map(term => ({...term, type: term.type || extraDamageType}));
    const terms = [...baseTerms, ...extraTerms];
    if (!terms.length) continue;
    const types = [...new Set(terms.map(term => term.type?.toLowerCase()).filter(Boolean))];
    const typeLabel = types.length ? ' (' + types.join(' / ') + ')' : '';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quiet';
    button.textContent = option.label;
    button.addEventListener('click', () => {
      const brutal = critical && sheet.fields.nat20Mode === 'brutal';
      const baseModifier = baseTerms.length ? modifier : 0;
      let total = baseModifier;
      const breakdown = terms.map(({sign, amount, sides, type}, index) => {
        const dice = sides ? Array.from({length: amount * (critical && !brutal ? 2 : 1)},
          () => Math.floor(Math.random() * sides) + 1) : [];
        const maximum = brutal ? amount * sides : 0;
        total += sign * (sides ? dice.reduce((sum, die) => sum + die, maximum) : amount);
        const results = maximum ? maximum + ' max + ' + dice.join(', ') : dice.join(', ');
        const prefix = sign < 0 ? '− ' : index ? '+ ' : '';
        return prefix + (sides ? (dice.length + (maximum ? amount : 0)) + 'd' + sides + ' (' + results + ')' : amount) +
          (type ? ' ' + type : '');
      });
      if (baseModifier) breakdown.splice(baseTerms.length, 0, (baseModifier < 0 ? '− ' : '+ ') + Math.abs(baseModifier));
      const label = brutal ? 'Brutal critical damage ' : critical ? 'Critical damage ' : 'Damage ';
      const fullDamage = Math.max(0, total);
      const savedDamage = halfOnSave ? 'Successful save · ' + Math.floor(fullDamage / 2) + typeLabel : '';
      addDiceRoll(name, label + fullDamage + typeLabel, breakdown.join(' '), undefined, savedDamage, additionalEffect);
    });
    actions.append(button);
  }
}

