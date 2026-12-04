export class Input {
  constructor() {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    this.pressedSet = new Set();
    this._listeners = [];
  }

  attach(target, surface) {
    this.detach();

    const handleKeyDown = (e) => {
      if (!e || !e.code) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      if (!e.repeat) {
        this.pressedSet.add(e.code);
      }
    };

    const handleKeyUp = (e) => {
      if (!e || !e.code) return;
      this.keys.delete(e.code);
    };

    const handleBlur = () => {
      this.keys.clear();
      this.mouse.down = false;
    };

    const updateMousePos = (e) => {
      if (!surface) return;
      if (e.offsetX !== undefined && e.offsetY !== undefined) {
        this.mouse.x = e.offsetX;
        this.mouse.y = e.offsetY;
      } else {
        const rect = surface.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
      }
    };

    const handleMouseMove = (e) => {
      updateMousePos(e);
    };

    const handleMouseDown = (e) => {
      updateMousePos(e);
      this.mouse.down = true;
      this.pressedSet.add('Mouse0');
    };

    const handleMouseUp = () => {
      this.mouse.down = false;
    };

    const handleMouseLeave = () => {
      this.mouse.down = false;
    };

    target.addEventListener('keydown', handleKeyDown);
    target.addEventListener('keyup', handleKeyUp);
    target.addEventListener('blur', handleBlur);

    this._listeners.push(
      [target, 'keydown', handleKeyDown],
      [target, 'keyup', handleKeyUp],
      [target, 'blur', handleBlur]
    );

    if (surface) {
      surface.addEventListener('mousemove', handleMouseMove);
      surface.addEventListener('mousedown', handleMouseDown);
      surface.addEventListener('mouseup', handleMouseUp);
      surface.addEventListener('mouseleave', handleMouseLeave);

      this._listeners.push(
        [surface, 'mousemove', handleMouseMove],
        [surface, 'mousedown', handleMouseDown],
        [surface, 'mouseup', handleMouseUp],
        [surface, 'mouseleave', handleMouseLeave]
      );
    }
  }

  detach() {
    for (const [el, ev, fn] of this._listeners) {
      try {
        el.removeEventListener(ev, fn);
      } catch (_) {}
    }
    this._listeners = [];
  }

  axis() {
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0;
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;

    let x = right - left;
    let y = down - up;

    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
    }
    return { x, y };
  }

  fireHeld() {
    return this.keys.has('Space') || this.mouse.down;
  }

  pressed(code) {
    return this.pressedSet.has(code);
  }

  anyPressed() {
    return this.pressedSet.size > 0;
  }

  endFrame() {
    this.pressedSet.clear();
  }
}
