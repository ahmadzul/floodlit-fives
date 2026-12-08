// Keyboard and mouse: move with WASD or arrows, aim with the pointer,
// pass, shoot, tackle, switch — every verb on its own key.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    pointer: { x: 900, y: 368, down: false },
    aimFromMouse: false,
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = ((event.clientX - rect.left) / rect.width) * 1280;
    input.pointer.y = ((event.clientY - rect.top) / rect.height) * 720;
    input.aimFromMouse = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    input.pointer.down = true;
    if (event.button === 0) input.pressed.add('mouse-pass');
    if (event.button === 2) input.pressed.add('mouse-shoot');
  });
  window.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export function sprinting(input) {
  return input.keys.has('shift');
}

export function shootHeld(input) {
  return input.keys.has('k') || input.keys.has('x');
}

export function takePress(input, ...names) {
  for (const name of names) {
    if (input.pressed.has(name)) {
      input.pressed.delete(name);
      return true;
    }
  }
  return false;
}

export function endFrame(input) {
  input.pressed.clear();
}
