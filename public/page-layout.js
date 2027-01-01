(() => {
  const nav = document.querySelector('nav.tabs');
  const main = document.querySelector('main');
  const storageKey = 'folio-page-layout:' + document.body.dataset.page;
  const orientationQuery = matchMedia('(orientation: landscape)');
  const currentOrientation = () => orientationQuery.matches ? 'landscape' : 'portrait';
  let orientation = currentOrientation();
  const layouts = new Map();
  const orientationKey = mode => storageKey + ':' + mode;
  const sections = new Map();
  const zones = new Map();
  const sizes = new Map();
  const locks = new Map();
  const grids = [...main.querySelectorAll('.dashboard, .columns, .checks, .dashboard > aside')];
  const gridSizes = new Map();
  const sharedHandles = new Map();
  const scrollArea = main.closest('.sheet-scroll') ?? document.scrollingElement;

  for (const panel of main.querySelectorAll('.panel')) {
    if (panel.classList.contains('identity') || panel.parentElement.closest('.panel')) continue;
    let title = panel.querySelector(':scope > h2, :scope > summary, :scope > div > h2');
    if (!title && panel.getAttribute('aria-label')) {
      title = document.createElement('h2');
      title.className = 'layout-only-title';
      title.textContent = panel.getAttribute('aria-label');
      panel.prepend(title);
    }
    if (!title) continue;
    const key = panel.id || title.id || title.textContent.trim();
    if (sections.has(key)) continue;
    sections.set(key, panel);
    panel.dataset.layoutSection = key;
    title.dataset.layoutHandle = '';
    title.tabIndex = title.matches('summary') ? 0 : -1;
    const parent = panel.parentElement;
    if (!zones.has(parent)) zones.set(parent, document.createComment('section layout'));
    panel.after(zones.get(parent));
    for (const edge of ['top', 'right', 'bottom', 'left']) {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'page-layout-resize-handle';
      handle.dataset.resizeEdge = edge;
      handle.setAttribute('aria-label', 'Resize ' + title.textContent.trim() + ' from the ' + edge);
      handle.title = 'Drag the ' + edge + ' edge or use the arrow keys';
      (panel.matches('details') ? title : panel).append(handle);
      handle.addEventListener('pointerdown', event => startResize(event, panel, edge));
      handle.addEventListener('keydown', event => resizeWithKeyboard(event, panel, edge));
    }
    const lockControls = document.createElement('span');
    lockControls.className = 'page-layout-locks';
    for (const kind of ['size', 'position']) {
      const lock = document.createElement('button');
      lock.type = 'button';
      lock.dataset.layoutLock = kind;
      lock.setAttribute('aria-label', 'Lock ' + title.textContent.trim() + ' ' + kind);
      lock.addEventListener('click', () => {
        if (!main.classList.contains('editing-page-layout')) return;
        const key = panel.dataset.layoutSection;
        const next = {...locks.get(key), [kind]: !isLocked(panel, kind)};
        if (next.size || next.position) locks.set(key, next);
        else locks.delete(key);
        renderLocks(panel);
        saveOrder();
      });
      lockControls.append(lock);
    }
    (panel.matches('details') ? title : panel).append(lockControls);
    renderLocks(panel);
  }
  if (sections.size < 2) return;
  for (const grid of grids.filter(grid => grid.matches('.dashboard, .columns'))) {
    if (!zones.has(grid)) {
      const anchor = document.createComment('spanning sections');
      grid.append(anchor);
      zones.set(grid, anchor);
    }
  }
  function addAcrossZone(parent, label) {
    if (!parent) return;
    const across = document.createElement('div');
    across.className = 'sheet page-layout-across';
    const drop = document.createElement('div');
    drop.className = 'page-layout-across-drop';
    drop.textContent = label;
    const anchor = document.createComment('across columns');
    across.append(drop, anchor);
    parent.append(across);
    zones.set(across, anchor);
  }

  addAcrossZone(main.querySelector('.dashboard'),
    'Drop here to span the columns beside the narrow sections');
  addAcrossZone(main.querySelector('.dashboard > .checks'),
    'Drop here to span both narrow columns');
  const zoneParents = [...zones.keys()];

  function isLocked(panel, kind) {
    return Boolean(locks.get(panel.dataset.layoutSection)?.[kind]);
  }

  function renderLocks(panel) {
    const size = isLocked(panel, 'size');
    const position = isLocked(panel, 'position');
    panel.toggleAttribute('data-layout-size-locked', size);
    panel.toggleAttribute('data-layout-position-locked', position);
    for (const button of panel.querySelectorAll('[data-layout-lock]')) {
      const kind = button.dataset.layoutLock;
      const locked = isLocked(panel, kind);
      button.textContent = (locked ? '🔒 ' : '🔓 ') + (kind === 'size' ? 'Size' : 'Position');
      button.setAttribute('aria-pressed', String(locked));
      button.title = (locked ? 'Unlock ' : 'Lock ') + kind;
    }
    for (const handle of panel.querySelectorAll('.page-layout-resize-handle')) handle.disabled = size;
  }

  function clearResizeFollowers(panel) {
    const key = panel.dataset.layoutSection;
    for (const [anchor, size] of sizes) {
      if (!size.followers?.length) continue;
      if (anchor === key) delete size.followers;
      else size.followers = size.followers.filter(follower => follower.key !== key);
    }
  }

  function resizeSettingsAfterMove(panel) {
    if (isLocked(panel, 'size')) {
      const size = sizes.get(panel.dataset.layoutSection);
      if (size?.span) {
        const parent = panel.parentElement;
        applySize(panel, {...size, originZone: zoneParents.indexOf(parent),
          originIndex: [...parent.children].filter(item => item.hasAttribute('data-layout-section')).indexOf(panel)});
      }
    } else applySize(panel, null);
  }

  function currentOrder() {
    return [...zones.keys()].map(parent => [...parent.children]
      .flatMap(panel => panel.matches('.page-layout-pair') ? [...panel.children] : [panel])
      .filter(panel => panel.hasAttribute('data-layout-section'))
      .map(panel => panel.dataset.layoutSection));
  }

  function currentPairs() {
    return [...main.querySelectorAll('.page-layout-pair')].map(row => ({
      sections: [...row.children].map(panel => panel.dataset.layoutSection),
      width: Number.parseFloat(row.style.getPropertyValue('--pair-left')),
      arrangement: row.dataset.halfArrangement,
      sharedSplit: row.hasAttribute('data-shared-split') || undefined,
      inlineSize: Number.parseFloat(row.style.inlineSize),
      offset: Number.parseFloat(row.style.marginInlineStart)
    }));
  }

  function unpair(row) {
    if (row?.matches('.page-layout-pair')) row.replaceWith(...row.children);
  }

  function groupSections(panels, width, layout = {}) {
    if (panels.some(panel => !panel) || new Set(panels).size !== panels.length || !Number.isFinite(width)) return;
    const [first] = panels;
    for (const panel of panels) unpair(panel.parentElement);
    if (!zones.has(first.parentElement)) return;
    const row = document.createElement('div');
    row.className = 'page-layout-pair';
    row.toggleAttribute('data-shared-split', layout.sharedSplit === true);
    row.style.setProperty('--pair-left', Math.max(layout.sharedSplit ? 0 : 10, Math.min(layout.sharedSplit ? 100 : 90, width)) + '%');
    if (['width', 'left', 'right'].includes(layout.arrangement)) row.dataset.halfArrangement = layout.arrangement;
    if (Number.isFinite(layout.inlineSize) && Number.isFinite(layout.offset)) {
      const offset = Math.max(0, Math.min(100, layout.offset));
      row.style.inlineSize = Math.max(0, Math.min(100 - offset, layout.inlineSize)) + '%';
      row.style.marginInlineStart = offset + '%';
    }
    if (layout.sharedSplit) row.style.setProperty('--shared-split', width / 100);
    first.before(row);
    row.append(...panels);
  }

  function restorePairs(pairs) {
    for (const pair of Array.isArray(pairs) ? pairs : []) {
      if (!Array.isArray(pair?.sections) || ![2, 3].includes(pair.sections.length)) continue;
      const panels = pair.sections.map(key => sections.get(key));
      const parent = panels[0]?.parentElement;
      if (zones.has(parent) && panels.every(panel => panel?.parentElement === parent)) {
        groupSections(panels, pair.width, pair);
      }
    }
  }

  function restore(order) {
    if (!Array.isArray(order) || order.length > zones.size || !order.every(Array.isArray)) return;
    for (const row of main.querySelectorAll('.page-layout-pair')) unpair(row);
    const seen = new Set();
    [...zones.values()].forEach((anchor, index) => {
      for (const key of order[index] ?? []) {
        if (!sections.has(key) || seen.has(key)) continue;
        seen.add(key);
        anchor.before(sections.get(key));
      }
    });
  }

  const defaultOrder = currentOrder();
  function readLayout(mode, migrate = false) {
    if (layouts.has(mode)) return layouts.get(mode);
    try {
      const saved = localStorage.getItem(orientationKey(mode));
      if (saved !== null) return JSON.parse(saved);
      if (!migrate || localStorage.getItem(orientationKey(mode === 'portrait' ? 'landscape' : 'portrait')) !== null) return null;
      const previous = localStorage.getItem(storageKey);
      if (previous === null) return null;
      const layout = JSON.parse(previous);
      layouts.set(mode, layout);
      localStorage.setItem(orientationKey(mode), previous);
      return layout;
    } catch {
      return layouts.get(mode) ?? null;
    }
  }

  function clearLayout() {
    restore(defaultOrder);
    locks.clear();
    for (const panel of sections.values()) {
      applySize(panel, null);
      renderLocks(panel);
    }
    for (const grid of grids) {
      applyGridSize(grid, 2, null);
      applyGridSize(grid, 3, null);
    }
  }

  function applyLayout(saved) {
    restore(Array.isArray(saved) ? saved : saved?.order);
    for (const [key, tracks] of Object.entries(saved?.gridSizes ?? {})) {
      const [index, count] = key.split(':').map(Number);
      if (grids[index] && [2, 3].includes(count) && Array.isArray(tracks) &&
          tracks.length === count && tracks.every(width => Number.isFinite(width) && width > 0)) {
        applyGridSize(grids[index], count, tracks);
      }
    }
    for (const [key, size] of Object.entries(saved?.sizes ?? {})) {
      if (sections.has(key) && (size?.width === null || Number.isFinite(size?.width)) && Number.isFinite(size?.height)) {
        const panel = sections.get(key);
        if (size.span) restoreSpanOrigin(panel, size);
        applySize(panel, size);
      }
    }
    restorePairs(saved?.pairs);
    for (const [key, state] of Object.entries(saved?.locks ?? {})) {
      if (!sections.has(key) || !(state?.size === true || state?.position === true)) continue;
      locks.set(key, {size: state.size === true, position: state.position === true});
      renderLocks(sections.get(key));
    }
  }
  applyLayout(readLayout(orientation, true));

  const gear = document.createElement('button');
  gear.type = 'button';
  gear.className = 'settings-gear page-layout-gear';
  gear.textContent = '⚙';
  gear.setAttribute('aria-pressed', 'false');
  gear.setAttribute('aria-label', 'Rearrange page sections');
  gear.title = 'Rearrange page sections';
  nav.append(gear);
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'quiet page-layout-reset';
  reset.textContent = 'Reset Layout';
  reset.hidden = true;
  gear.before(reset);
  reset.addEventListener('click', () => {
    if (!main.classList.contains('editing-page-layout')) return;
    finishDrag(true);
    finishResize(true);
    clearLayout();
    saveOrder('Default layout restored.');
  });

  const hint = document.createElement('p');
  hint.className = 'wrap page-layout-hint';
  hint.textContent = 'Drag a section title to move it. Drop at a highlighted edge to match height beside a section or width above or below it. Drag an edge to resize one section or drag the gap to resize both. Use Alt + ↑ or ↓ on a title, or the arrow keys on a resize handle.';
  hint.hidden = true;
  nav.after(hint);
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  hint.after(status);

  let drag;
  let resize;
  let preventClick = false;
  function saveOrder(message = 'Page layout saved.') {
    reflowSpanningSections();
    const layout = {
      order: currentOrder(), sizes: Object.fromEntries(sizes), gridSizes: Object.fromEntries(gridSizes),
      pairs: currentPairs(), locks: Object.fromEntries(locks)
    };
    layouts.set(orientation, layout);
    try {
      localStorage.setItem(orientationKey(orientation), JSON.stringify(layout));
      status.textContent = message;
    } catch {
      status.textContent = 'The layout could not be saved. Changes apply for this visit.';
    }
  }

  gear.onclick = () => {
    finishResize(false);
    const editing = !main.classList.contains('editing-page-layout');
    main.classList.toggle('editing-page-layout', editing);
    updateSharedHandles();
    gear.setAttribute('aria-pressed', String(editing));
    gear.title = editing ? 'Finish rearranging page sections' : 'Rearrange page sections';
    gear.setAttribute('aria-label', gear.title);
    hint.hidden = !editing;
    reset.hidden = !editing;
    for (const title of main.querySelectorAll('[data-layout-handle]')) {
      if (!title.matches('summary')) title.tabIndex = editing ? 0 : -1;
    }
  };

  function move(panel, target, after) {
    if (isLocked(panel, 'position') || panel === target || panel.parentElement === target.parentElement &&
        (after ? target.nextElementSibling === panel : target.previousElementSibling === panel)) return;
    unpair(panel.parentElement);
    const destination = target.closest('.page-layout-pair') ?? target;
    if (after) destination.after(panel);
    else destination.before(panel);
    resizeSettingsAfterMove(panel);
  }

  function dropPortion(edge, bounds, x, y) {
    const beside = edge === 'left' || edge === 'right';
    const fraction = beside ? (y - bounds.top) / bounds.height : (x - bounds.left) / bounds.width;
    if (fraction < .25) return 'start';
    if (fraction > .75) return 'end';
    return 'full';
  }

  function complementaryHalf(panel, target, edge, part) {
    if (part === 'full') return null;
    const targetKey = target.dataset.layoutSection;
    const beside = edge === 'left' || edge === 'right';
    const zone = target.parentElement.closest('.page-layout-pair')?.parentElement ?? target.parentElement;
    for (const candidate of sections.values()) {
      if (candidate === panel || candidate === target || candidate.hidden ||
          isLocked(candidate, 'size') || isLocked(candidate, 'position')) continue;
      const match = sizes.get(candidate.dataset.layoutSection)?.halfSnap;
      if (!match || match.target !== targetKey) continue;
      const parent = candidate.parentElement;
      if (beside) {
        if (parent !== target.parentElement || !parent.matches('.page-layout-pair') || parent.children.length !== 2) continue;
        if (match.edge === edge && match.part !== part) return {candidate, arrangement: edge};
        if ((edge === 'left' && match.edge === 'right') || (edge === 'right' && match.edge === 'left')) {
          const minimum = 21 * parseFloat(getComputedStyle(document.documentElement).fontSize) + 24;
          if (zone.clientWidth >= minimum) return {candidate, arrangement: 'opposite'};
        }
      } else if (match.edge === edge && match.part !== part && parent === zone) {
        const sibling = edge === 'top' ? 'previousElementSibling' : 'nextElementSibling';
        const neighbor = target[sibling] === panel ? panel[sibling] : target[sibling];
        if (neighbor === candidate) return {candidate, arrangement: 'width'};
      }
    }
    return null;
  }

  function horizontalDrop(panel, x, y, target) {
    const compact = matchMedia('(max-width: 720px)').matches;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const minimumPairWidth = (compact ? 17 : 18) * rem + 12;
    for (const candidate of target ? [target] : sections.values()) {
      const parent = candidate.parentElement;
      const zone = parent.matches('.page-layout-pair') ? parent.parentElement : parent;
      if (candidate === panel || candidate.hidden || isLocked(candidate, 'size') || isLocked(candidate, 'position') || candidate.dataset.layoutSpan || !zones.has(zone)) continue;
      const bounds = candidate.getBoundingClientRect();
      const column = parent.getBoundingClientRect();
      if (!bounds.height || y < bounds.top || y > bounds.bottom || zone.clientWidth < minimumPairWidth) continue;
      const sideSpace = minimumPairWidth / 2 + 6;
      const outsideRight = x > bounds.right && x < column.right && column.right - bounds.right >= sideSpace;
      const outsideLeft = x < bounds.left && x > column.left && bounds.left - column.left >= sideSpace;
      if (zone === parent && (outsideRight || outsideLeft)) {
        const share = bounds.width / parent.clientWidth * 100;
        return outsideRight ? {candidate, edge: 'right', width: share} : {candidate, edge: 'left', width: 100 - share};
      }
      const atRightEdge = x >= bounds.right - 28 && x <= bounds.right;
      const atLeftEdge = x >= bounds.left && x <= bounds.left + 28;
      if (!target || (!atRightEdge && !atLeftEdge)) continue;
      const edge = atRightEdge ? 'right' : 'left';
      const distance = Math.abs(x - bounds[edge]);
      if (y >= bounds.top && y <= bounds.bottom &&
          distance <= Math.min(y - bounds.top, bounds.bottom - y)) {
        const part = dropPortion(edge, bounds, x, y);
        if (zone === parent || complementaryHalf(panel, candidate, edge, part)) return {candidate, edge, width: 50};
      }
    }
    return null;
  }

  function emptyColumnDrop(panel, x, y) {
    return zoneParents.find(parent => {
      if (!parent.matches('.sheet') || parent.matches('.page-layout-across, .checks') ||
          parent === panel.parentElement || !grids.includes(parent.parentElement)) return false;
      const bounds = parent.getBoundingClientRect();
      const grid = parent.parentElement.getBoundingClientRect();
      return x > bounds.left && x < bounds.right && y >= bounds.top && y < grid.bottom && y >= bounds.bottom - 1;
    });
  }

  function betweenSectionsDrop(panel, x, y) {
    for (const row of main.querySelectorAll('.page-layout-pair')) {
      const children = [...row.children];
      if (children.length !== 2 || children.includes(panel) || row.clientWidth < 360 ||
          children.some(section => isLocked(section, 'size') || isLocked(section, 'position'))) continue;
      const [left, right] = children.map(section => section.getBoundingClientRect());
      if (x >= left.right && x <= right.left && y >= Math.max(left.top, right.top) &&
          y < Math.min(left.bottom, right.bottom)) {
        return {candidate: children[1], edge: 'left', sections: [children[0], panel, children[1]]};
      }
    }
    for (const parent of zoneParents) {
      const panels = [...parent.children].filter(section =>
        section !== panel && !section.hidden && section.hasAttribute('data-layout-section'));
      for (let index = 1; index < panels.length; index++) {
        const above = panels[index - 1].getBoundingClientRect();
        const below = panels[index].getBoundingClientRect();
        if (above.height && below.height && y >= above.bottom && y <= below.top &&
            x >= Math.max(above.left, below.left) && x < Math.min(above.right, below.right)) {
          return {candidate: panels[index], edge: 'top'};
        }
      }
    }
    return null;
  }

  function placeAtPointer() {
    const {panel, x, y} = drag;
    if (drag.sideDrop) {
      delete drag.sideDrop.candidate.dataset.layoutDropEdge;
      delete drag.sideDrop.candidate.dataset.layoutDropPart;
    }
    drag.sideDrop = null;
    const hit = document.elementFromPoint(x, y);
    const across = hit?.closest('.page-layout-across-drop')?.parentElement;
    if (across) {
      if (panel.parentElement !== across) {
        unpair(panel.parentElement);
        zones.get(across).before(panel);
        resizeSettingsAfterMove(panel);
      }
      return;
    }
    const target = hit?.closest('[data-layout-section]');
    let proposed = target ? horizontalDrop(panel, x, y, target) :
      betweenSectionsDrop(panel, x, y) ?? horizontalDrop(panel, x, y);
    if (!proposed && target && target !== panel) {
      const bounds = target.getBoundingClientRect();
      const reach = Math.min(24, bounds.height / 4);
      if (y <= bounds.top + reach) proposed = {candidate: target, edge: 'top'};
      else if (y >= bounds.bottom - reach) proposed = {candidate: target, edge: 'bottom'};
    }
    if (proposed && (['top', 'bottom'].includes(proposed.edge) || !isLocked(panel, 'size'))) {
      const {candidate, edge} = proposed;
      proposed.part = dropPortion(edge, candidate.getBoundingClientRect(), x, y);
      drag.sideDrop = proposed;
      candidate.dataset.layoutDropEdge = edge;
      if (proposed.part !== 'full' && !isLocked(panel, 'size')) candidate.dataset.layoutDropPart = proposed.part;
      return;
    }
    if (!target) {
      const destination = emptyColumnDrop(panel, x, y);
      if (destination) {
        unpair(panel.parentElement);
        zones.get(destination).before(panel);
        resizeSettingsAfterMove(panel);
      }
      return;
    }
    if (target === panel) return;
    const rect = target.getBoundingClientRect();
    // In the same column, wait until the pointer crosses the target midpoint.
    const after = y > rect.top + rect.height / 2;
    if (target.parentElement === panel.parentElement) {
      const following = Boolean(panel.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (after !== following) return;
    }
    move(panel, target, after);
  }

  function scrollDuringDrag() {
    if (!drag?.ghost) return;
    const bounds = scrollArea === document.scrollingElement ? {top: 0, bottom: innerHeight} :
      scrollArea.getBoundingClientRect();
    const edge = 70;
    const direction = drag.y < bounds.top + edge ? -1 : drag.y > bounds.bottom - edge ? 1 : 0;
    if (direction) {
      const previous = scrollArea.scrollTop;
      scrollArea.scrollTop += direction * 14;
      if (previous !== scrollArea.scrollTop) placeAtPointer();
    }
    drag.frame = requestAnimationFrame(scrollDuringDrag);
  }

  main.addEventListener('pointerdown', event => {
    const title = event.target.closest('[data-layout-handle]');
    if (drag || resize || event.button !== 0 || !event.isPrimary || !title ||
        !main.classList.contains('editing-page-layout') ||
        event.target.closest('a, button, input, select, textarea, label')) return;
    const panel = title.closest('[data-layout-section]');
    if (isLocked(panel, 'position')) return;
    drag = {panel, title, id: event.pointerId,
      startX: event.clientX, startY: event.clientY};
  });

  document.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!drag.ghost) {
      if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 6) return;
      drag.order = currentOrder();
      drag.pairs = currentPairs();
      drag.originalSize = sizes.get(drag.panel.dataset.layoutSection);
      main.setPointerCapture(event.pointerId);
      drag.ghost = document.createElement('span');
      drag.ghost.className = 'page-layout-drag-label';
      drag.ghost.textContent = drag.title.textContent.trim();
      drag.ghost.setAttribute('aria-hidden', 'true');
      document.body.append(drag.ghost);
      drag.panel.classList.add('layout-dragging');
      scrollDuringDrag();
    }
    const {clientWidth, clientHeight} = document.documentElement;
    const left = Math.max(0, Math.min(drag.x + 12, clientWidth - drag.ghost.offsetWidth));
    const top = Math.max(0, Math.min(drag.y + 12, clientHeight - drag.ghost.offsetHeight));
    drag.ghost.style.transform = 'translate(' + left + 'px, ' + top + 'px)';
    placeAtPointer();
  });

  function finishDrag(cancel) {
    if (!drag) return;
    const {panel, id, ghost, frame, order, originalSize, pairs, sideDrop} = drag;
    drag = undefined;
    if (main.hasPointerCapture(id)) main.releasePointerCapture(id);
    if (!ghost) return;
    cancelAnimationFrame(frame);
    panel.classList.remove('layout-dragging');
    ghost.remove();
    if (sideDrop) {
      delete sideDrop.candidate.dataset.layoutDropEdge;
      delete sideDrop.candidate.dataset.layoutDropPart;
    }
    if (cancel) {
      restore(order);
      applySize(panel, originalSize);
      restorePairs(pairs);
      reflowSpanningSections();
    } else {
      if (sideDrop) {
        const {candidate, edge, part, sections: pairSections, width} = sideDrop;
        const half = part !== 'full';
        const halfSnap = half ? {target: candidate.dataset.layoutSection, edge, part} : undefined;
        const companion = isLocked(panel, 'size') ? null : complementaryHalf(panel, candidate, edge, part);
        if (companion) {
          const peer = companion.candidate;
          const firstHalf = part === 'start' ? panel : peer;
          const secondHalf = part === 'start' ? peer : panel;
          const bounds = candidate.getBoundingClientRect();
          const originalPeer = sizes.get(peer.dataset.layoutSection);
          unpair(panel.parentElement);
          if (companion.arrangement === 'width') {
            const parent = peer.parentElement;
            const column = parent.getBoundingClientRect();
            if (firstHalf === panel) peer.before(panel);
            else peer.after(panel);
            applySize(panel, {width: null, height: originalSize?.height ?? 0, halfSnap});
            applySize(peer, {width: null, height: originalPeer?.height ?? 0, halfSnap: originalPeer.halfSnap});
            groupSections([firstHalf, secondHalf], 50, {arrangement: 'width',
              inlineSize: bounds.width / parent.clientWidth * 100,
              offset: (bounds.left - column.left) / parent.clientWidth * 100});
          } else {
            unpair(candidate.parentElement);
            if (companion.arrangement === 'opposite') {
              const ordered = edge === 'left' ? [panel, candidate, peer] : [peer, candidate, panel];
              candidate.before(ordered[0]);
              candidate.after(ordered[2]);
              groupSections(ordered, 33);
            } else {
              groupSections([candidate, firstHalf, secondHalf], 50, {arrangement: edge});
            }
            const gutter = companion.arrangement === 'opposite' ? 0 : 12;
            const height = Math.max(0, (candidate.getBoundingClientRect().height - gutter) / 2);
            applySize(peer, {width: null, height, halfSnap: originalPeer.halfSnap});
            applySize(panel, {width: null, height, halfSnap});
            if (companion.arrangement === 'opposite') {
              for (const [item, match] of [[peer, originalPeer.halfSnap], [panel, halfSnap]]) {
                if (match.part !== 'end') continue;
                const target = candidate.getBoundingClientRect();
                const rect = item.getBoundingClientRect();
                applySize(item, {width: null, height, halfSnap: match, offsetY: Math.max(0, target.bottom - rect.bottom)});
              }
            }
          }
        } else if (edge === 'top' || edge === 'bottom') {
          move(panel, candidate, edge === 'bottom');
          if (!isLocked(panel, 'size')) {
            const bounds = candidate.getBoundingClientRect();
            resizeBy(panel, bounds.width / (half ? 2 : 1), originalSize?.height ?? 0);
            const size = sizes.get(panel.dataset.layoutSection);
            if (size) {
              if (half) applySize(panel, {...size, halfWidth: true});
              const rect = panel.getBoundingClientRect();
              const left = part === 'end' ? bounds.right - rect.width : bounds.left;
              const parent = panel.parentElement.getBoundingClientRect();
              const fittedLeft = Math.max(parent.left, Math.min(left, parent.right - rect.width));
              applySize(panel, {...size, halfWidth: half, halfSnap, offsetX: fittedLeft - rect.left});
            }
          }
        } else {
          applySize(panel, null);
          if (edge === 'left' && !pairSections) {
            unpair(panel.parentElement);
            candidate.before(panel);
          }
          groupSections(pairSections ?? (edge === 'left' ? [panel, candidate] : [candidate, panel]), width ?? 33);
          const bounds = candidate.getBoundingClientRect();
          const size = {width: null, height: bounds.height / (half ? 2 : 1), halfSnap};
          applySize(panel, size);
          const rect = panel.getBoundingClientRect();
          if (rect.right <= bounds.left || rect.left >= bounds.right) {
            const top = part === 'end' ? Math.max(bounds.top, bounds.bottom - rect.height) : bounds.top;
            applySize(panel, {...size, offsetY: top - rect.top});
          }
        }
      }
      if (JSON.stringify(order) !== JSON.stringify(currentOrder()) ||
          JSON.stringify(pairs) !== JSON.stringify(currentPairs())) clearResizeFollowers(panel);
      saveOrder();
    }
    preventClick = true;
    setTimeout(() => { preventClick = false; }, 0);
  }

  document.addEventListener('pointerup', event => {
    if (event.pointerId === drag?.id) finishDrag(false);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    document.addEventListener(type, event => {
      // Touch starts with implicit capture on the title. Moving capture to main
      // can emit lostpointercapture on that title while the drag is still active.
      if (event.pointerId === drag?.id && (type !== 'lostpointercapture' || event.target === main)) {
        finishDrag(true);
      }
    });
  }
  main.addEventListener('click', event => {
    if (preventClick) {
      event.stopPropagation();
      event.preventDefault();
    }
  }, true);

  function applySize(panel, size) {
    delete panel.dataset.layoutSpan;
    delete panel.dataset.layoutCustomWidth;
    delete panel.dataset.layoutHalfWidth;
    delete panel.dataset.layoutSharedHeight;
    const key = panel.dataset.layoutSection;
    if (size) {
      const width = size.width === null ? null : Math.max(0, Math.min(100, size.width));
      const height = Math.max(0, size.height);
      const {span, originZone, originIndex, freeWidth, offsetX = 0, offsetY = 0, followers, halfWidth, halfSnap, sharedHeight} = size;
      sizes.set(key, {width, height, span, originZone, originIndex, freeWidth, offsetX, offsetY, followers, halfWidth, halfSnap, sharedHeight});
      if (sharedHeight) panel.dataset.layoutSharedHeight = '';
      if (halfWidth) panel.dataset.layoutHalfWidth = '';
      panel.style.setProperty('--section-edge-x', offsetX + 'px');
      panel.style.setProperty('--section-edge-y', offsetY + 'px');
      if (['all', 'two', 'first-two', 'free'].includes(span)) panel.dataset.layoutSpan = span;
      if (width === null) panel.style.removeProperty('--section-width');
      else panel.style.setProperty('--section-width', width + '%');
      panel.style.setProperty('--section-min-height', height + 'px');
    } else {
      sizes.delete(key);
      panel.style.removeProperty('--section-width');
      panel.style.removeProperty('--section-edge-x');
      panel.style.removeProperty('--section-edge-y');
      panel.style.removeProperty('--section-min-height');
    }
  }

  function applyGridSize(grid, count, tracks) {
    const key = grids.indexOf(grid) + ':' + count;
    const property = '--section-tracks-' + count;
    if (!tracks) {
      gridSizes.delete(key);
      grid.style.removeProperty(property);
      return;
    }
    gridSizes.set(key, tracks);
    grid.style.setProperty(property, tracks.map(width => 'minmax(0, ' + width + 'fr)').join(' '));
  }

  function resizeBy(panel, width, height) {
    const parent = panel.parentElement;
    const style = getComputedStyle(parent);
    const space = parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (space > 0) applySize(panel, {width: width / space * 100, height});
  }

  function spanResizeContext(panel) {
    const saved = sizes.get(panel.dataset.layoutSection);
    const grid = grids.find(item => item.matches('.dashboard, .columns') && item.contains(panel));
    if (!grid) return null;
    const style = getComputedStyle(grid);
    const tracks = style.gridTemplateColumns.trim().split(/\s+/).map(Number.parseFloat);
    const count = tracks.length;
    if (count < 2 || tracks.some(width => !Number.isFinite(width) || width <= 0)) return null;
    const parent = panel.parentElement;

    const originZone = saved?.span ? saved.originZone : zoneParents.indexOf(parent);
    const originIndex = saved?.span ? saved.originIndex :
      [...parent.children].filter(item => item.hasAttribute('data-layout-section')).indexOf(panel);
    const origin = zoneParents[originZone];
    if (!origin) return null;
    const startsInFirstColumn = origin.matches('.checks > .page-layout-across');
    if (origin.classList.contains('page-layout-across') && !startsInFirstColumn) return null;
    const total = grid.clientWidth;
    const gap = Number.parseFloat(style.columnGap) || 0;
    let edge = grid.getBoundingClientRect().left + grid.clientLeft + Number.parseFloat(style.paddingLeft);
    const originLeft = origin.getBoundingClientRect().left;
    const columnIndex = tracks.findIndex(width => {
      const contains = originLeft < edge + width + 2;
      edge += width + gap;
      return contains;
    });
    const index = Math.max(0, columnIndex);
    const start = Math.min(index, count - 2);
    const twoWidth = tracks[start] + gap + tracks[start + 1];
    const column = origin === grid ? tracks[index] : origin.clientWidth;
    return {grid, count, total, column, twoWidth, originZone, originIndex, startsInFirstColumn};
  }

  function columnWidthContext(panel) {
    if (panel.parentElement.matches('.page-layout-pair')) return null;
    const saved = sizes.get(panel.dataset.layoutSection);
    const span = saved?.span;
    for (let column = panel; column !== main && column.parentElement; column = column.parentElement) {
      const grid = column.parentElement;
      if (!grids.includes(grid)) continue;
      const first = column === panel ? panel :
        [...column.querySelectorAll('[data-layout-section]')].find(item => !item.hidden && item.getClientRects().length);
      if (first !== panel) return null;
      if (span && !grid.matches('.dashboard, .columns')) continue;
      const style = getComputedStyle(grid);
      const tracks = style.gridTemplateColumns.trim().split(/\s+/).map(Number.parseFloat);
      if (tracks.length < 2 || tracks.some(width => !Number.isFinite(width) || width <= 0)) continue;
      const gap = Number.parseFloat(style.columnGap) || 0;
      const bounds = column.getBoundingClientRect();
      let edge = grid.getBoundingClientRect().left + grid.clientLeft + Number.parseFloat(style.paddingLeft);
      const index = tracks.findIndex(width => {
        const match = bounds.left >= edge - 2 && bounds.left < edge + width;
        edge += width + gap;
        return match;
      });
      if (index < 0 || (!span && bounds.width > tracks[index] + 2)) continue;
      if (column === panel && [...grid.children].some(item => {
        if (item === panel || !item.hasAttribute('data-layout-section') || item.hidden) return false;
        const rect = item.getBoundingClientRect();
        return rect.height > 0 && rect.top < bounds.top - 2 && Math.abs(rect.left - bounds.left) < 2;
      })) return null;
      const count = span === 'two' || span === 'first-two' ? 2 : 1;
      if (span === 'all' || span === 'free' || count === tracks.length) return null;
      const start = span === 'first-two' ? 0 : Math.min(index, tracks.length - count);
      return {grid, tracks, gap, start, count, span,
        previous: gridSizes.get(grids.indexOf(grid) + ':' + tracks.length)};
    }
    return null;
  }

  function resizedColumnTracks(tracks, start, count, change) {
    const minimum = Math.min(144, ...tracks);
    const inside = index => index >= start && index < start + count;
    const room = group => tracks.reduce((sum, width, index) =>
      sum + (inside(index) === group ? width - minimum : 0), 0);
    const growing = change > 0;
    const shrinkRoom = room(!growing);
    const transfer = Math.min(Math.abs(change), shrinkRoom);
    if (!transfer) return tracks;
    const growTotal = tracks.reduce((sum, width, index) => sum + (inside(index) === growing ? width : 0), 0);
    return tracks.map((width, index) => inside(index) === growing ?
      width + transfer * width / growTotal :
      width - transfer * (width - minimum) / shrinkRoom);
  }

  function setLeadingColumnWidth(context, width) {
    const {grid, tracks, gap, start, count} = context;
    const current = tracks.slice(start, start + count).reduce((sum, track) => sum + track, gap * (count - 1));
    applyGridSize(grid, tracks.length, resizedColumnTracks(tracks, start, count, width - current));
  }

  function restoreSpanOrigin(panel, {originZone, originIndex}) {
    const parent = zoneParents[originZone];
    if (!parent || panel.parentElement === parent) return;
    const siblings = [...parent.children].filter(item => item.hasAttribute('data-layout-section'));
    (siblings[originIndex] ?? zones.get(parent)).before(panel);
  }

  function resizeWithSpan(panel, width, height, context, delta, columns, matchWidth = false) {
    if (matchMedia('(max-width: 720px)').matches) {
      const fittedHeight = Math.min(height, scrollArea.clientHeight);
      const saved = sizes.get(panel.dataset.layoutSection);
      // A vertical resize keeps the saved desktop span. A width edit uses the
      // visible single column, even when the section previously spanned columns.
      if (!delta && saved?.span) applySize(panel, {...saved, height: fittedHeight});
      else resizeBy(panel, width, fittedHeight);
      return;
    }
    if (!context || !delta) {
      const saved = sizes.get(panel.dataset.layoutSection);
      if (columns && delta) {
        setLeadingColumnWidth(columns, width);
        applySize(panel, {width: 100, height});
      } else if (saved?.span) applySize(panel, {...saved, height});
      else resizeBy(panel, width, height);
      return;
    }
    const {count, total, column, twoWidth, originZone, originIndex, startsInFirstColumn} = context;
    const requested = Math.min(width, total);
    const snapDistance = matchWidth ? 0 : 12;
    const twoColumns = startsInFirstColumn ? 'first-two' : 'two';
    let span;
    if (requested >= total - snapDistance) span = 'all';
    else if (count > 2 && Math.abs(requested - twoWidth) <= snapDistance) span = twoColumns;
    else if (requested > column + snapDistance) span = 'free';
    const localWidth = Math.abs(requested - column) <= snapDistance ? column : requested;

    if (columns && !span && !columns.span) setLeadingColumnWidth(columns, localWidth);
    else if (columns) applyGridSize(columns.grid, columns.tracks.length, columns.previous);

    if (span || (columns && !columns.span)) {
      applySize(panel, {width: 100, height, span, originZone, originIndex,
        freeWidth: span === 'free' ? requested / total : undefined});
    } else {
      restoreSpanOrigin(panel, context);
      resizeBy(panel, localWidth, height);
    }
  }

  function resizeReferences(panel) {
    return [...sections.values()].filter(candidate => candidate !== panel && !candidate.hidden)
      .map(candidate => ({candidate, bounds: candidate.getBoundingClientRect()}))
      .filter(({bounds}) => bounds.width > 0 && bounds.height > 0);
  }

  function alignedResizeEdge(edge, proposed, references) {
    const horizontal = edge === 'left' || edge === 'right';
    const parallelEdges = horizontal ? ['left', 'right'] : ['top', 'bottom'];
    let closest = null;
    let distance = 9;
    for (const {candidate, bounds} of references) {
      const gap = horizontal ? Math.max(bounds.top - proposed.bottom, proposed.top - bounds.bottom, 0) :
        Math.max(bounds.left - proposed.right, proposed.left - bounds.right, 0);
      if (gap > 40) continue;
      for (const targetEdge of parallelEdges) {
        const delta = bounds[targetEdge] - proposed[edge];
        if (Math.abs(delta) >= distance) continue;
        distance = Math.abs(delta);
        closest = {candidate, edge: targetEdge, delta};
      }
    }
    return closest;
  }

  function resizeFollowers(panel, bounds) {
    const followers = [];
    for (const [key, candidate] of sections) {
      if (candidate === panel || candidate.hidden) continue;
      const rect = candidate.getBoundingClientRect();
      const gap = rect.top - bounds.bottom;
      if (rect.width > 0 && rect.height > 0 && gap >= -1 && gap <= 20 &&
          rect.left < bounds.right && rect.right > bounds.left) {
        followers.push({key, gap: Math.max(0, gap)});
      }
    }
    return followers;
  }

  function reflowSpanningSections(priority) {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    for (const row of main.querySelectorAll('[data-half-arrangement="left"], [data-half-arrangement="right"]')) {
      row.toggleAttribute('data-half-fits', row.clientWidth >= 17 * rem + 12);
    }
    for (const row of main.querySelectorAll('[data-shared-split]')) {
      row.toggleAttribute('data-shared-split-fits', row.clientWidth >= 18 * rem + 12);
    }
    const panels = [...main.querySelectorAll('[data-layout-section]')];
    for (const panel of panels) {
      panel.style.removeProperty('--section-push');
      panel.style.removeProperty('--section-span-width');
      panel.style.removeProperty('--section-span-offset');
    }

    for (const panel of panels) {
      const span = panel.dataset.layoutSpan;
      if (!span || panel.hidden) continue;
      const grid = grids.find(item => item.matches('.dashboard, .columns') && item.contains(panel));
      if (!grid) continue;
      const style = getComputedStyle(grid);
      const tracks = style.gridTemplateColumns.trim().split(/\s+/).map(Number.parseFloat);
      if (tracks.length < 2 || tracks.some(width => !Number.isFinite(width) || width <= 0)) continue;
      const gap = Number.parseFloat(style.columnGap) || 0;
      const left = grid.getBoundingClientRect().left + grid.clientLeft + Number.parseFloat(style.paddingLeft);
      const starts = tracks.map((_, index) =>
        left + tracks.slice(0, index).reduce((sum, width) => sum + width + gap, 0));
      const panelLeft = panel.getBoundingClientRect().left - (sizes.get(panel.dataset.layoutSection)?.offsetX ?? 0);
      const origin = starts.findLastIndex(start => start <= panelLeft + 2);
      const start = span === 'all' || span === 'first-two' ? 0 :
        Math.min(Math.max(0, origin), tracks.length - 2);
      const end = span === 'all' ? tracks.length - 1 : start + 1;
      const rightEdge = starts.at(-1) + tracks.at(-1);
      const available = rightEdge - left;
      const freeWidth = sizes.get(panel.dataset.layoutSection)?.freeWidth;
      const width = span === 'free' && Number.isFinite(freeWidth) ?
        Math.min(available, Math.max(0, freeWidth * available)) : starts[end] + tracks[end] - starts[start];
      const position = span === 'free' ? Math.max(left, Math.min(panelLeft, rightEdge - width)) : starts[start];
      panel.style.setProperty('--section-span-width', width + 'px');
      panel.style.setProperty('--section-span-offset', position - panelLeft + 'px');
    }

    const remaining = panels.filter(panel => !panel.hidden);
    const placed = [];
    while (remaining.length) {
      // A push can change the position of other sections in the same column.
      // Measure again before picking the next section in visual order.
      const entries = remaining.map(panel => ({panel, rect: panel.getBoundingClientRect()}));
      entries.sort((left, right) => left.rect.top - right.rect.top ||
        Number(right.panel === priority) - Number(left.panel === priority) ||
        Number(Boolean(right.panel.dataset.layoutSpan)) - Number(Boolean(left.panel.dataset.layoutSpan)));
      const [{panel, rect: bounds}, ...neighbors] = entries;
      remaining.splice(remaining.indexOf(panel), 1);
      if (!bounds.width || !bounds.height) continue;
      placed.push(panel);
      for (const {key, gap} of sizes.get(panel.dataset.layoutSection)?.followers ?? []) {
        const follower = sections.get(key);
        if (!remaining.includes(follower) || !Number.isFinite(gap)) continue;
        const rect = follower.getBoundingClientRect();
        if (!rect.width || rect.left >= bounds.right || rect.right <= bounds.left) continue;
        let top = bounds.bottom + gap;
        for (const other of placed) {
          const occupied = other.getBoundingClientRect();
          if (occupied.left < rect.right && occupied.right > rect.left) top = Math.max(top, occupied.bottom + gap);
        }
        const pushed = Number.parseFloat(follower.style.getPropertyValue('--section-push')) || 0;
        follower.style.setProperty('--section-push', pushed + top - rect.top + 'px');
      }
      for (const {panel: neighbor} of neighbors) {
        const rect = neighbor.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.left >= bounds.right || rect.right <= bounds.left ||
            rect.top >= bounds.bottom || rect.bottom <= bounds.top) continue;
        const pushed = Number.parseFloat(neighbor.style.getPropertyValue('--section-push')) || 0;
        neighbor.style.setProperty('--section-push', pushed + bounds.bottom + 12 - rect.top + 'px');
      }
    }
    updateSharedHandles();
  }

  function updateSharedHandles() {
    const editing = main.classList.contains('editing-page-layout');
    const panels = editing ? [...sections.values()].filter(panel => !isLocked(panel, 'size'))
      .map(panel => ({panel, rect: panel.getBoundingClientRect()}))
      .filter(({rect}) => rect.width && rect.height) : [];
    const origin = main.getBoundingClientRect();
    const active = new Set();
    for (const {panel, rect} of panels) {
      for (const {panel: peer, rect: next} of panels) {
        if (panel === peer) continue;
        const horizontalGap = next.left - rect.right;
        const verticalGap = next.top - rect.bottom;
        const top = Math.max(rect.top, next.top);
        const left = Math.max(rect.left, next.left);
        const height = Math.min(rect.bottom, next.bottom) - top;
        const width = Math.min(rect.right, next.right) - left;
        const horizontal = horizontalGap >= 0 && horizontalGap <= 24 && height >= 24;
        const vertical = verticalGap >= 0 && verticalGap <= 24 && width >= 24;
        if (!horizontal && !vertical) continue;

        const row = panel.parentElement;
        const pair = horizontal && row === peer.parentElement &&
          row.matches('.page-layout-pair') && row.children.length === 2 &&
          row.clientWidth >= 18 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize) + 12;
        const columns = horizontal && !pair ? columnWidthContext(panel) : null;
        const neighbor = columns ? columnWidthContext(peer) : null;
        if (horizontal && !pair && (!neighbor || columns.grid !== neighbor.grid ||
            columns.count !== 1 || neighbor.count !== 1 || columns.start + 1 !== neighbor.start ||
            Math.abs(rect.width - columns.tracks[columns.start]) > 2 ||
            Math.abs(next.width - columns.tracks[neighbor.start]) > 2)) continue;
        if (vertical && (row !== peer.parentElement ||
            Math.abs(rect.left - next.left) > 2 || Math.abs(rect.right - next.right) > 2)) continue;

        const key = JSON.stringify([panel.dataset.layoutSection, peer.dataset.layoutSection, horizontal]);
        active.add(key);
        let handle = sharedHandles.get(key);
        if (!handle) {
          handle = document.createElement('button');
          handle.type = 'button';
          handle.className = 'page-layout-divider';
          handle.dataset.axis = horizontal ? 'width' : 'height';
          handle.setAttribute('aria-label', 'Resize ' + panel.dataset.layoutSection + ' and ' + peer.dataset.layoutSection);
          handle.addEventListener('pointerdown', event => {
            if (!event.isPrimary || event.button !== 0 || drag || resize) return;
            event.preventDefault();
            handle.focus({preventScroll: true});
            main.setPointerCapture(event.pointerId);
            resize = {...sharedResizeState(handle.divider), panel, id: event.pointerId,
              edge: horizontal ? 'right' : 'bottom', x: event.clientX, y: event.clientY};
          });
          handle.addEventListener('keydown', event => {
            const moves = horizontal ? {ArrowLeft: -16, ArrowRight: 16} : {ArrowUp: -16, ArrowDown: 16};
            if (!moves[event.key] || drag || resize) return;
            event.preventDefault();
            sharedResizeState(handle.divider).adjust(moves[event.key]);
            saveOrder();
          });
          main.append(handle);
          sharedHandles.set(key, handle);
        }
        handle.divider = {panel, peer, rect, next, horizontal, row: pair ? row : null, columns};
        Object.assign(handle.style, {
          left: (horizontal ? rect.right + horizontalGap / 2 - 6 : left + 6) - origin.left + 'px',
          top: (horizontal ? top + 6 : rect.bottom + verticalGap / 2 - 6) - origin.top + 'px',
          width: (horizontal ? 12 : width - 12) + 'px',
          height: (horizontal ? height - 12 : 12) + 'px'
        });
      }
    }
    for (const [key, handle] of sharedHandles) {
      if (active.has(key)) continue;
      handle.remove();
      sharedHandles.delete(key);
    }
  }

  function sharedResizeState({panel, peer, rect, next, horizontal, row, columns}) {
    const panels = [panel, peer];
    const original = panels.map(item => sizes.get(item.dataset.layoutSection));
    const before = horizontal ? [rect.width, next.width] : [rect.height, next.height];
    const pairWidth = row?.style.getPropertyValue('--pair-left');
    const pairSplit = row?.hasAttribute('data-shared-split');
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const minimum = before.map(value => Math.min(value, (horizontal ? 9 : 6) * rem));
    return {
      adjust(movement) {
        const change = Math.max(minimum[0] - before[0], Math.min(movement, before[1] - minimum[1]));
        if (row) {
          row.setAttribute('data-shared-split', '');
          const fraction = (before[0] + change) / (before[0] + before[1]);
          row.style.setProperty('--pair-left', fraction * 100 + '%');
          row.style.setProperty('--shared-split', fraction);
        } else if (columns) {
          const tracks = [...columns.tracks];
          tracks[columns.start] += change;
          tracks[columns.start + 1] -= change;
          applyGridSize(columns.grid, tracks.length, tracks);
        } else {
          const heights = [before[0] + change, before[1] - change];
          panels.forEach((item, index) => applySize(item, {
            width: null, ...original[index], height: heights[index], sharedHeight: true
          }));
        }
        reflowSpanningSections();
      },
      restoreShared() {
        if (row) {
          row.style.setProperty('--pair-left', pairWidth);
          row.toggleAttribute('data-shared-split', pairSplit);
          row.toggleAttribute('data-shared-split-fits', pairSplit);
          row.style.setProperty('--shared-split', Number.parseFloat(pairWidth) / 100);
        } else if (columns) {
          applyGridSize(columns.grid, columns.tracks.length, columns.previous);
        } else {
          panels.forEach((item, index) => applySize(item, original[index]));
        }
        reflowSpanningSections();
      }
    };
  }

  function startResize(event, panel, edge) {
    if (drag || resize || isLocked(panel, 'size') || !event.isPrimary ||
        (event.pointerType === 'mouse' && event.button !== 0) ||
        !main.classList.contains('editing-page-layout')) return;
    event.preventDefault();
    main.setPointerCapture(event.pointerId);
    if (event.pointerType !== 'touch') event.currentTarget.focus({preventScroll: true});
    const before = panel.getBoundingClientRect();
    const span = spanResizeContext(panel);
    resize = {panel, edge, id: event.pointerId, x: event.clientX, y: event.clientY,
      before, size: sizes.get(panel.dataset.layoutSection),
      span, columns: columnWidthContext(panel), order: currentOrder(), pairs: currentPairs(), references: resizeReferences(panel)};
    panel.classList.add('layout-resizing');
  }

  function finishResize(cancel) {
    if (!resize) return;
    const {panel, id, size, changed, order, columns, pairs, guides, restoreShared} = resize;
    resize = undefined;
    if (main.hasPointerCapture(id)) main.releasePointerCapture(id);
    panel.classList.remove('layout-resizing');
    for (const {candidate} of Object.values(guides ?? {})) delete candidate.dataset.layoutDropEdge;
    if (cancel && restoreShared) restoreShared();
    else if (cancel) {
      restore(order);
      if (columns) applyGridSize(columns.grid, columns.tracks.length, columns.previous);
      applySize(panel, size);
      restorePairs(pairs);
      reflowSpanningSections();
    } else if (changed) saveOrder();
  }

  function resizeFromEdge(state, movement) {
    const {panel, edge, before, span, columns} = state;
    const previous = sizes.get(panel.dataset.layoutSection);
    if (edge === 'bottom') state.followers ??= resizeFollowers(panel, before);
    const horizontal = edge === 'left' || edge === 'right';
    const leading = edge === 'left' || edge === 'top';
    const width = horizontal ? Math.max(1, before.width + movement * (leading ? -1 : 1)) : before.width;
    const height = horizontal ? before.height : Math.max(1, before.height + movement * (leading ? -1 : 1));
    const left = edge === 'left' ? before.right - width : before.left;
    const top = edge === 'top' ? before.bottom - height : before.top;
    for (const {candidate} of Object.values(state.guides ?? {})) delete candidate.dataset.layoutDropEdge;
    // Use the pointer's unsnapped position and the starting reference edges.
    // Reflow can move neighbors, so feeding their live positions back in would
    // let a guide follow the pointer and keep the section attached.
    const guide = alignedResizeEdge(edge, {left, top, right: left + width, bottom: top + height},
      state.references);
    state.guides = guide ? {edge: guide} : {};
    if (guide) guide.candidate.dataset.layoutDropEdge = guide.edge;
    const requested = Math.max(1, (horizontal ? width : height) +
      (guide?.delta ?? 0) * (leading ? -1 : 1));
    const bounds = main.getBoundingClientRect();
    const style = getComputedStyle(main);
    const minLeft = bounds.left + Number.parseFloat(style.paddingLeft);
    const maxRight = bounds.right - Number.parseFloat(style.paddingRight);
    const room = edge === 'left' ? before.right - minLeft : maxRight - before.left;
    const desiredWidth = horizontal ? Math.max(1, Math.min(requested, room)) : width;
    const desiredHeight = horizontal ? height :
      edge === 'top' ? Math.min(requested, before.bottom - bounds.top) : requested;
    if (horizontal) {
      panel.parentElement.removeAttribute('data-shared-split');
      panel.parentElement.removeAttribute('data-shared-split-fits');
      resizeWithSpan(panel, desiredWidth, desiredHeight, span, desiredWidth - before.width, columns, true);
    } else {
      const height = matchMedia('(max-width: 720px)').matches ?
        Math.min(desiredHeight, scrollArea.clientHeight) : desiredHeight;
      applySize(panel, {width: 100, ...previous, height, sharedHeight: false, followers: state.followers ?? previous?.followers});
    }
    reflowSpanningSections(panel);

    const rect = panel.getBoundingClientRect();
    const size = sizes.get(panel.dataset.layoutSection);
    if (!size) return;
    const fixedLeft = edge === 'left' ? before.right - rect.width : before.left;
    const targetLeft = Math.max(minLeft, Math.min(fixedLeft, maxRight - rect.width));
    const targetTop = Math.max(bounds.top, edge === 'top' ? before.bottom - rect.height : before.top);
    applySize(panel, {...size, followers: size.followers ?? previous?.followers,
      offsetX: size.offsetX + targetLeft - rect.left,
      offsetY: size.offsetY + targetTop - rect.top});
    reflowSpanningSections(panel);
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerId !== resize?.id) return;
    const horizontal = resize.edge === 'left' || resize.edge === 'right';
    const movement = horizontal ? event.clientX - resize.x : event.clientY - resize.y;
    if (!resize.changed && Math.abs(movement) < 4) return;
    resize.changed = true;
    if (resize.adjust) resize.adjust(movement);
    else resizeFromEdge(resize, movement);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    document.addEventListener(type, event => {
      if (event.pointerId === resize?.id && (type !== 'lostpointercapture' || event.target === main)) {
        finishResize(type !== 'pointerup');
      }
    });
  }

  function resizeWithKeyboard(event, panel, edge) {
    if (!main.classList.contains('editing-page-layout') || isLocked(panel, 'size')) return;
    const moves = edge === 'left' || edge === 'right' ?
      {ArrowLeft: -16, ArrowRight: 16} : {ArrowUp: -16, ArrowDown: 16};
    const movement = moves[event.key];
    if (!movement && !['Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const span = spanResizeContext(panel);
    const before = panel.getBoundingClientRect();
    if (movement) {
      const state = {panel, edge, before, span, columns: columnWidthContext(panel), references: []};
      resizeFromEdge(state, movement);
      for (const {candidate} of Object.values(state.guides)) delete candidate.dataset.layoutDropEdge;
    } else if (event.key === 'End' && span) {
      resizeWithSpan(panel, span.total, before.height, span, 1);
    } else if (event.key === 'Home') {
      const saved = sizes.get(panel.dataset.layoutSection);
      if (saved?.span) restoreSpanOrigin(panel, saved);
      applySize(panel, null);
    }
    event.target.focus({preventScroll: true});
    saveOrder();
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && resize) {
      finishResize(true);
      return;
    }
    if (event.key === 'Escape' && drag) {
      finishDrag(true);
      return;
    }
    const title = event.target.closest('[data-layout-handle]');
    if (!title || !event.altKey || !main.classList.contains('editing-page-layout') ||
        !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const visible = [...main.querySelectorAll('[data-layout-section]')].filter(panel => !panel.hidden);
    const panel = title.closest('[data-layout-section]');
    const after = event.key === 'ArrowDown';
    const target = visible[visible.indexOf(panel) + (after ? 1 : -1)];
    if (target) {
      move(panel, target, after);
      clearResizeFollowers(panel);
      title.focus();
      saveOrder();
    }
  });
  orientationQuery.addEventListener('change', () => {
    const next = currentOrientation();
    if (next === orientation) return;
    finishDrag(true);
    finishResize(true);
    orientation = next;
    clearLayout();
    applyLayout(readLayout(orientation));
    reflowSpanningSections();
  });
  const layoutObserver = new ResizeObserver(() => reflowSpanningSections(resize?.panel));
  layoutObserver.observe(main);
  for (const panel of sections.values()) layoutObserver.observe(panel);
  reflowSpanningSections();
})();
