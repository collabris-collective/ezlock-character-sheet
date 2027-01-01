function onPageSwipe(onSwipe) {
  let start;
  const passive = {passive: true};
  const editingLayout = () => document.querySelector('main.editing-page-layout');
  document.addEventListener('touchstart', event => {
    start = null;
    if (editingLayout() || event.touches.length !== 1 || event.target.closest(
      'a, button, input, select, textarea, label, summary, [contenteditable], dialog, #dice-window'
    ) || document.querySelector('dialog[open]')) return;

    const touch = event.touches[0];
    // Leave screen-edge gestures available to the browser and operating system.
    if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) return;
    start = {id: touch.identifier, x: touch.clientX, y: touch.clientY};
  }, passive);

  document.addEventListener('touchmove', event => {
    if (!start) return;
    const touch = event.touches[0];
    const horizontal = Math.abs(touch.clientX - start.x);
    const vertical = Math.abs(touch.clientY - start.y);
    if (event.touches.length !== 1 || (vertical > 16 && vertical >= horizontal)) start = null;
  }, passive);

  document.addEventListener('touchcancel', () => { start = null; }, passive);
  document.addEventListener('touchend', event => {
    const origin = start;
    start = null;
    if (!origin || editingLayout() || event.touches.length) return;
    const touch = [...event.changedTouches].find(candidate => candidate.identifier === origin.id);
    if (!touch || window.getSelection()?.toString()) return;

    const horizontal = touch.clientX - origin.x;
    const vertical = touch.clientY - origin.y;
    if (Math.abs(horizontal) < 65 || Math.abs(horizontal) < 1.5 * Math.abs(vertical)) return;
    onSwipe(horizontal < 0 ? 1 : -1);
  }, passive);
}
