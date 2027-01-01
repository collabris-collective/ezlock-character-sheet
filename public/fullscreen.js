(() => {
  const root = document.documentElement;
  if (window.frameElement?.classList.contains('fullscreen-sheet')) {
    root.classList.add('fullscreen-layout');
    return;
  }

  const nav = document.querySelector('nav.tabs');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiet fullscreen-toggle';
  button.textContent = 'Full screen';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  nav.append(button, status);

  button.addEventListener('click', async () => {
    if (!document.fullscreenEnabled || !root.requestFullscreen) {
      status.textContent = 'Full screen is unavailable in this browser.';
      return;
    }

    const shell = document.createElement('section');
    shell.className = 'fullscreen-shell';
    shell.setAttribute('aria-label', 'Full-screen character sheet');
    const toolbar = document.createElement('div');
    toolbar.className = 'fullscreen-toolbar';
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.className = 'quiet';
    exit.textContent = 'Exit full screen';
    exit.addEventListener('click', () => document.exitFullscreen());
    toolbar.append(exit);
    const frame = document.createElement('iframe');
    frame.className = 'fullscreen-sheet';
    frame.title = 'Ezlock the Everweaver’s Character Sheet';
    frame.src = location.href;
    shell.append(toolbar, frame);
    document.body.append(shell);

    function onFullscreenChange() {
      if (document.fullscreenElement === root) return;
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      // Continue on the page currently open inside the full-screen workspace.
      let destination = location.href;
      try {
        const current = new URL(frame.contentWindow.location.href);
        if (current.origin === location.origin) destination = current.href;
      } catch {}
      shell.remove();
      location.replace(destination);
    }

    button.disabled = true;
    status.textContent = '';
    try {
      await root.requestFullscreen();
      document.addEventListener('fullscreenchange', onFullscreenChange);
      exit.focus();
    } catch {
      shell.remove();
      status.textContent = 'The browser could not enter full screen.';
    } finally {
      button.disabled = false;
    }
  });
})();
