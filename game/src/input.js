// Keyboard + mouse input for Embervale. The game reads a plain state object
// each frame; nothing here knows about the game rules.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false, worldX: 0, worldY: 0 };

  const keyName = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    return k;
  };

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyName(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
  });

  const updateMouse = (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  };
  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', (e) => {
    updateMouse(e);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    keys,
    mouse,
    // True while the key is held down.
    down(...names) {
      return names.some((n) => keys.has(n));
    },
    // True only on the frame the key went down. Consumed by endFrame().
    hit(...names) {
      return names.some((n) => pressed.has(n));
    },
    // True only on the frame the mouse was clicked. Consumed by endFrame().
    click() {
      return mouse.clicked;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
