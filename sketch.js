let input;
let player = { x: 500, y: 350, size: 40, color: [255, 255, 255] };
let lastPaddleActive = false;

function setup() {
  createCanvas(1000, 1000);
  textAlign(CENTER, CENTER);
  input = new GamepadManager(); // Initialize our clean class
}

function draw() {
  background(15);

  let pad = input.update(); // Get the clean state

  if (pad) {
    updateGame(pad);
    drawVisualizer(pad, input.rawGP);
  } else {
    fill(255);
    textSize(22);
    text("🎮 NO CONTROLLER DETECTED\n1. Set switch to X, D, or S\n2. Press any button to wake up API", width/2, height/2);
  }
}

function updateGame(pad) {
  // Speed is mapped directly to the analog R2 value
  let speed = 5 + (pad.r2 * 15); 
  player.x += pad.ls.x * speed;
  player.y += pad.ls.y * speed;
  player.x = constrain(player.x, 30, width-30);
  player.y = constrain(player.y, 30, height-30);

  // Color changes
  if (pad.a) player.color = [0, 255, 150];
  else if (pad.b) player.color = [255, 100, 50];
  else player.color = [255, 255, 255];

  // Rumble Logic
  let paddleActive = pad.pl || pad.pr || pad.l4 || pad.r4;
  if (paddleActive && !lastPaddleActive) {
    input.rumble(0.7, 150);
  }
  lastPaddleActive = paddleActive;
}

function drawVisualizer(pad, raw) {
  fill(255, 204, 0); textSize(18); 
  text(`ACTIVE MODE: ${pad.mode}`, width/2, 45);
  fill(100); textSize(11); text(raw.id, width/2, 20);

  // Draw Player
  fill(player.color); ellipse(player.x, player.y, player.size);

  // Draw Top Bars (Convert boolean buttons to 1 or 0 for the visual bar height)
  let barY = 80;
  drawBar(50, barY, pad.l4 ? 1 : 0, `L4`, [255, 50, 255]); 
  drawBar(105, barY, pad.pl ? 1 : 0, `Pl`, [180, 100, 255]);
  drawBar(160, barY, pad.l2, `L2 (ANALOG)`, [0, 150, 255]);
  drawBar(215, barY, pad.l1 ? 1 : 0, `L1`, [0, 255, 150]);
  
  drawBar(785, barY, pad.r1 ? 1 : 0, `R1`, [0, 255, 150]);
  drawBar(840, barY, pad.r2, `R2 (ANALOG)`, [0, 150, 255]);
  drawBar(895, barY, pad.pr ? 1 : 0, `Pr`, [180, 100, 255]);
  drawBar(950, barY, pad.r4 ? 1 : 0, `R4`, [255, 50, 255]);

  // Draw Controls
  drawStick(250, 480, pad.ls, pad.l3, `LEFT STICK`);
  drawStick(750, 480, pad.rs, pad.r3, `RIGHT STICK`);
  drawDPad(500, 550, pad.dpad, `D-PAD`);
  drawFaceDiamond(750, 310, pad);
  drawUtility(500, 440, pad.sel, pad.str);
  
  // Pass the raw data just so the grid can still show the underlying indices
  drawGrid(raw, 800); 
}

// --- VISUAL HELPERS ---

function drawFaceDiamond(x, y, pad) {
  let d = 40;
  drawButtonCircle(x, y + d, pad.a, `A`);
  drawButtonCircle(x + d, y, pad.b, `B`);
  drawButtonCircle(x - d, y, pad.x, `X`);
  drawButtonCircle(x, y - d, pad.y, `Y`);
}

function drawButtonCircle(x, y, pr, lbl) {
  stroke(60); fill(pr ? [0, 255, 150] : 30);
  ellipse(x, y, 35);
  noStroke(); fill(pr ? 0 : 200); textSize(10); text(lbl, x, y);
}

function drawUtility(x, y, sel, str) {
  stroke(60);
  fill(sel ? [0, 255, 150] : 30); rect(x - 50, y, 40, 20, 5);
  fill(str ? [0, 255, 150] : 30); rect(x + 10, y, 40, 20, 5);
  noStroke(); fill(200); textSize(10);
  text(`SEL`, x - 30, y - 10); text(`STR`, x + 30, y - 10);
}

function drawGrid(raw, startY) {
  let startX = 100; let gapX = 100; let gapY = 65;
  fill(150); text("--- RAW INDICES (Watch Idx 2 and 5 for Trigger Decimals) ---", width/2, startY - 40);
  raw.buttons.forEach((btn, i) => {
    let col = i % 8; let row = floor(i / 8);
    let x = startX + col * gapX; let y = startY + row * gapY;
    stroke(btn.pressed ? 255 : 60);
    fill(btn.pressed ? [0, 255, 150] : 30);
    rect(x - 45, y - 25, 90, 50, 8);
    noStroke(); fill(btn.pressed ? 0 : 200); textSize(12);
    text(`Idx ${i}`, x, y - 5);
    textSize(9); text(btn.value.toFixed(2), x, y + 12);
  });
}

function drawBar(x, y, val, lbl, col) {
  stroke(60); fill(30); rect(x-20, y, 35, 150, 5);
  noStroke(); fill(col); rect(x-20, y+150, 35, -val*150, 5);
  fill(255); textSize(9); text(lbl, x, y-15);
}

function drawStick(x, y, s, clk, lbl) {
  stroke(60); fill(30); ellipse(x, y, 110);
  fill(clk ? [0, 255, 150] : 200); noStroke();
  ellipse(x + s.x * 45, y + s.y * 45, 25);
  fill(150); textSize(10); text(lbl, x, y+80);
}

function drawDPad(x, y, d, lbl) {
  stroke(60); fill(30);
  rect(x-15, y-45, 30, 90, 4); rect(x-45, y-15, 90, 30, 4);
  noStroke(); fill(0, 255, 150);
  if (d.up) rect(x-10, y-40, 20, 25); if (d.down) rect(x-10, y+15, 20, 25);
  if (d.left) rect(x-40, y-10, 25, 20); if (d.right) rect(x+15, y-10, 25, 20);
  fill(150); textSize(10); text(lbl, x, y+70);
}