/**
 * 8BitDo Triple-Mode Gamepad Manager
 * Handles mode detection, trigger scavenging, and deadzones behind the scenes.
 */

const MAP_X = {
  name: "X-MODE (Xbox)",
  A: 0, B: 1, X: 2, Y: 3, L1: 4, R1: 5, L2_BTN: 6, R2_BTN: 7, 
  L2_AXIS: 2, R2_AXIS: 5, L4: 16, R4: 17, Pl: 14, Pr: 15, 
  LX: 0, LY: 1, RX: 2, RY: 3, L3: 8, R3: 9,
  D_UP: 12, D_DOWN: 13, D_LEFT: 14, D_RIGHT: 15,
  SELECT: 8, START: 9, HOME: 10
};

const MAP_D = {
  name: "D-MODE",
  A: 0, B: 1, X: 3, Y: 4, L1: 6, R1: 7, L2_AXIS: 4, R2_AXIS: 3, 
  L4: 16, R4: 17, Pl: 5, Pr: 2, LX: 0, LY: 1, RX: 2, RY: 5, 
  L3: 10, R3: 11, HAT: 9, SELECT: 10, START: 11, HOME: 12, STAR: 13
};

const MAP_S = {
  name: "S-MODE (Switch)",
  A: 1, B: 0, X: 3, Y: 2, L1: 4, R1: 5, L2_BTN: 6, R2_BTN: 7, 
  L4: 16, R4: 17, Pl: 14, Pr: 15, LX: 0, LY: 1, RX: 2, RY: 3, 
  L3: 10, R3: 11, D_UP: 12, D_DOWN: 13, D_LEFT: 14, D_RIGHT: 15, 
  SELECT: 8, START: 9, HOME: 12
};

class GamepadManager {
  constructor() {
    this.currentMap = MAP_X;
    this.rawGP = null;
    this.state = null;
  }

  update() {
    let gamepads = navigator.getGamepads();
    this.rawGP = null;

    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i]) {
        this.rawGP = gamepads[i];
        break;
      }
    }

    if (!this.rawGP) return null;

    this._autoDetectMode(this.rawGP);
    this.state = this._parseRawData(this.rawGP);
    return this.state;
  }

  rumble(intensity = 0.5, duration = 150) {
    if (this.rawGP && this.rawGP.vibrationActuator) {
      this.rawGP.vibrationActuator.playEffect("dual-rumble", {
        startDelay: 0,
        duration: duration,
        strongMagnitude: intensity,
        weakMagnitude: intensity
      }).catch(() => {});
    }
  }

  _autoDetectMode(gp) {
    let id = gp.id.toLowerCase();
    if (id.includes("pro controller") || id.includes("057e") || id.includes("nintendo")) {
      this.currentMap = MAP_S;
    } else if (id.includes("xbox") || id.includes("xinput") || id.includes("standard gamepad")) {
      this.currentMap = MAP_X;
    } else {
      this.currentMap = MAP_D;
    }
  }

  _parseRawData(gp) {
    let m = this.currentMap;
    let d = { up: false, down: false, left: false, right: false };
    let l2Val = 0, r2Val = 0;

    // D-Pad Logic
    if (m.name === "D-MODE") {
      let h = gp.axes[m.HAT];
      if (h !== undefined) {
        if (h < -0.5 || (h > 0.8 && h <= 1.05)) d.up = true;
        if (h > -0.85 && h < -0.1) d.right = true;
        if (h > -0.25 && h < 0.5) d.down = true;
        if (h > 0.3 && h <= 1.05) d.left = true;
      }
    } else {
      d.up = gp.buttons[m.D_UP]?.pressed || false;
      d.down = gp.buttons[m.D_DOWN]?.pressed || false;
      d.left = gp.buttons[m.D_LEFT]?.pressed || false;
      d.right = gp.buttons[m.D_RIGHT]?.pressed || false;
    }

    // Trigger Logic
    if (m.name === "D-MODE") {
      l2Val = this._clamp((gp.axes[m.L2_AXIS] + 1) / 2);
      r2Val = this._clamp((gp.axes[m.R2_AXIS] + 1) / 2);
    } else {
      let bL = gp.buttons[m.L2_BTN]?.value || 0;
      let bR = gp.buttons[m.R2_BTN]?.value || 0;
      let aL = gp.axes[m.L2_AXIS] || 0;
      let aR = gp.axes[m.R2_AXIS] || 0;

      let normAL = aL < -0.1 ? (aL + 1) / 2 : aL;
      let normAR = aR < -0.1 ? (aR + 1) / 2 : aR;

      l2Val = (bL > 0 && bL < 1) ? bL : normAL;
      r2Val = (bR > 0 && bR < 1) ? bR : normAR;

      l2Val = this._applyDeadzone(this._clamp(l2Val));
      r2Val = this._applyDeadzone(this._clamp(r2Val));
    }

    const btn = (index) => gp.buttons[index]?.pressed || false;

    return {
      mode: m.name,
      a: btn(m.A), b: btn(m.B), x: btn(m.X), y: btn(m.Y),
      l1: btn(m.L1), r1: btn(m.R1),
      l2: l2Val, r2: r2Val,
      l3: btn(m.L3), r3: btn(m.R3),
      l4: btn(m.L4), r4: btn(m.R4),
      pl: btn(m.Pl), pr: btn(m.Pr),
      sel: btn(m.SELECT), str: btn(m.START),
      dpad: d,
      ls: { x: this._applyDeadzone(gp.axes[m.LX]), y: this._applyDeadzone(gp.axes[m.LY]) },
      rs: { x: this._applyDeadzone(gp.axes[m.RX]), y: this._applyDeadzone(gp.axes[m.RY]) }
    };
  }

  _clamp(val) { return Math.max(0, Math.min(1, val)); }
  
  // 1% Micro-deadzone tailored for Hall Effect sticks
  _applyDeadzone(val, threshold = 0.01) { return Math.abs(val) < threshold ? 0 : val; }
}