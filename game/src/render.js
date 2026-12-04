import { FIELD, SHIP, PLANET_COUNT, STORM, COLORS } from './config.js';

// Local mulberry32 hash for deterministic starfield & nebula generation without Math.random
function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Text wrapping helper: splits text into lines of at most maxLines, wrapping by words
function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const testLine = currentLine ? currentLine + ' ' + word : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
      if (lines.length >= maxLines) break;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }
  // If we truncated and have more words, add ellipsis to the last line if possible
  if (lines.length >= maxLines && lines.length < words.length) {
    // optional: could append '…'
  }
  return lines;
}

export function drawGame(ctx, world) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);

  // 1. Background
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // 2. Starfield (130 deterministic stars + 3 soft nebula blobs)
  drawStarfield(ctx, world.time);
  drawNebulas(ctx);

  // 3. Star (Layered radial glow + bright core)
  drawStar(ctx, world.star, world.time);

  // 4. Orbit guide / scan proximity ring
  // Draw a faint dotted ring at SHIP.scanRange + planet.r around the nearest unsurveyed planet only when ship within 1.6x that range
  if (world.phase === 'play' && world.scanTarget) {
    const p = world.scanTarget;
    const range = SHIP.scanRange + p.r;
    const dx = world.ship.x - p.x;
    const dy = world.ship.y - p.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= range * 1.6 && !p.surveyed) {
      ctx.save();
      ctx.strokeStyle = COLORS.data;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Crystals
  for (const cr of world.crystals) {
    drawCrystal(ctx, cr);
  }

  // 6. Asteroids
  for (const ast of world.asteroids) {
    drawAsteroid(ctx, ast);
  }

  // 7. Planets
  for (const p of world.planets) {
    drawPlanet(ctx, p, world);
  }

  // 8. Bolts
  for (const b of world.bolts) {
    drawBolt(ctx, b);
  }

  // 9. Ship
  if (world.phase !== 'title') {
    drawShip(ctx, world.ship, world.time);
  } else {
    // On title screen, parked ship
    drawShip(ctx, world.ship, world.time, true);
  }

  // 10. Storm
  drawStorm(ctx, world.storm, world.time);

  // 11. HUD / Overlays
  if (world.phase === 'play') {
    drawHUD(ctx, world);
  } else if (world.phase === 'title') {
    drawTitleScreen(ctx, world.time);
  } else if (world.phase === 'won') {
    drawHUD(ctx, world);
    drawWonScreen(ctx, world);
  } else if (world.phase === 'over') {
    drawHUD(ctx, world);
    drawOverScreen(ctx, world);
  }

  ctx.restore();
}

function drawStarfield(ctx, time) {
  ctx.save();
  for (let i = 0; i < 130; i++) {
    const rand = mulberry32(i + 1);
    const x = rand() * FIELD.width;
    const y = rand() * FIELD.height;
    const r = rand() > 0.75 ? 2 : 1;
    const speed = 0.5 + rand() * 2;
    const alpha = 0.2 + 0.5 * Math.abs(Math.sin(time * speed + i * 1.7));
    ctx.fillStyle = COLORS.star;
    ctx.globalAlpha = alpha;
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

function drawNebulas(ctx) {
  ctx.save();
  const nebulas = [
    { x: 200, y: 150, r: 260, color1: 'rgba(90, 40, 160, 0.12)', color2: 'rgba(5, 9, 20, 0)' },
    { x: 760, y: 380, r: 320, color1: 'rgba(20, 120, 160, 0.10)', color2: 'rgba(5, 9, 20, 0)' },
    { x: 480, y: 280, r: 280, color1: 'rgba(100, 30, 120, 0.08)', color2: 'rgba(5, 9, 20, 0)' }
  ];
  for (const neb of nebulas) {
    const grad = ctx.createRadialGradient(neb.x, neb.y, 10, neb.x, neb.y, neb.r);
    grad.addColorStop(0, neb.color1);
    grad.addColorStop(1, neb.color2);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStar(ctx, star, time) {
  ctx.save();
  const pulse = Math.sin(time * 1.5) * 2;
  const r = star.r + pulse;

  // Layered radial glow
  const grad = ctx.createRadialGradient(star.x, star.y, 2, star.x, star.y, r * 3.5);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, '#ffe28a');
  grad.addColorStop(0.6, 'rgba(255, 140, 40, 0.25)');
  grad.addColorStop(1, 'rgba(5, 9, 20, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(star.x, star.y, r * 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Bright core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(star.x, star.y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlanet(ctx, p, world) {
  ctx.save();

  // 1. Planet body circle
  ctx.fillStyle = p.type.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();

  // 2. Darker crescent / shading arc offset toward bottom-right
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = p.type.dark;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  // Offset circle for crescent shading
  ctx.arc(p.x + p.r * 0.45, p.y + p.r * 0.45, p.r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Surface marks (2-3 small darker ellipses/arcs from seedJitter)
  ctx.save();
  ctx.clip();
  ctx.fillStyle = p.type.dark;
  ctx.globalAlpha = 0.4;
  const rand = mulberry32(Math.floor(p.seedJitter * 100000));
  const markCount = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < markCount; i++) {
    const mx = p.x + (rand() - 0.5) * (p.r * 1.1);
    const my = p.y + (rand() - 0.5) * (p.r * 1.1);
    const mr = p.r * 0.35 * (0.6 + rand() * 0.6);
    ctx.beginPath();
    ctx.ellipse(mx, my, mr, mr * 0.5, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Thin atmosphere rim in lighter alpha of same colour
  ctx.strokeStyle = p.type.color;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r + 1, 0, Math.PI * 2);
  ctx.stroke();

  // 5. Name label above planet & type label under
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = p.surveyed ? COLORS.good : COLORS.text;
  ctx.fillText(p.name, p.x, p.y - p.r - 12);

  ctx.font = '9px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(p.type.label, p.x, p.y - p.r - 2);

  // 6. Surveyed check ring
  if (p.surveyed) {
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y + p.r + 14, 7, 0, Math.PI * 2);
    ctx.stroke();

    // Check mark
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x - 3, p.y + p.r + 14);
    ctx.lineTo(p.x - 1, p.y + p.r + 17);
    ctx.lineTo(p.x + 3, p.y + p.r + 11);
    ctx.stroke();
  }

  // 7. Scanning progress arc when world.scanTarget === p and scan between 0 and 1
  if (world.phase === 'play' && world.scanTarget === p && p.scan > 0 && p.scan < 1 && !p.surveyed) {
    // Thick progress arc around planet
    ctx.strokeStyle = COLORS.data;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.scan));
    ctx.stroke();

    // 'SCANNING' + percent under planet (below type label)
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.data;
    const pct = Math.floor(p.scan * 100);
    ctx.fillText('SCANNING ' + pct + '%', p.x, p.y + p.r + 26);
  }

  ctx.restore();
}

function drawAsteroid(ctx, ast) {
  ctx.save();
  ctx.translate(ast.x, ast.y);
  ctx.rotate(ast.rot);

  ctx.fillStyle = COLORS.asteroid;
  ctx.strokeStyle = COLORS.asteroidDark;
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  const count = ast.verts.length;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const rad = ast.r * ast.verts[i];
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCrystal(ctx, cr) {
  ctx.save();
  ctx.translate(cr.x, cr.y);
  // Rotation from crystal.t
  ctx.rotate(cr.t * 2);

  const size = 7;
  ctx.fillStyle = COLORS.crystal;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.7, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.7, 0);
  ctx.closePath();
  ctx.fill();

  // White core dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBolt(ctx, b) {
  ctx.save();
  ctx.fillStyle = COLORS.bolt;
  // Draw a glowing 4px circle with a halo
  const grad = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 6);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.5, COLORS.bolt);
  grad.addColorStop(1, 'rgba(174, 252, 255, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShip(ctx, ship, time, forceVisible = false) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Invulnerability blink check
  if (!forceVisible && ship.invuln > 0) {
    const blinkSlice = Math.floor(time / 0.08) % 2;
    if (blinkSlice !== 0) {
      ctx.restore();
      return;
    }
  }

  // Engine flame when thrusting
  if (ship.thrusting && !forceVisible) {
    const flameLen = 10 + Math.abs(Math.sin(time * 30)) * 6;
    ctx.fillStyle = '#ffaa33';
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius - 2, 0);
    ctx.lineTo(-SHIP.radius - flameLen, -4);
    ctx.lineTo(-SHIP.radius - flameLen * 0.5, 0);
    ctx.lineTo(-SHIP.radius - flameLen, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffee55';
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius, 0);
    ctx.lineTo(-SHIP.radius - flameLen * 0.6, -2);
    ctx.lineTo(-SHIP.radius - flameLen * 0.3, 0);
    ctx.lineTo(-SHIP.radius - flameLen * 0.6, 2);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: sleek arrow-skiff path (nose at +x) filled COLORS.ship
  ctx.fillStyle = COLORS.ship;
  ctx.strokeStyle = '#4ad5ee';
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 4, 0); // Nose tip
  ctx.lineTo(-SHIP.radius * 0.8, -SHIP.radius * 0.75); // Left wing
  ctx.lineTo(-SHIP.radius * 0.4, 0); // Rear indentation
  ctx.lineTo(-SHIP.radius * 0.8, SHIP.radius * 0.75); // Right wing
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit dot (COLORS.shipCore)
  ctx.fillStyle = COLORS.shipCore;
  ctx.beginPath();
  ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStorm(ctx, storm, time) {
  if (storm.state === 'warn') {
    // Pulsing amber warning strip along left edge
    const alpha = 0.3 + 0.3 * Math.sin(time * 12);
    ctx.save();
    ctx.fillStyle = '#ffb74d';
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, 0, 10, FIELD.height);
    ctx.restore();

    // Text at top centre under HUD
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffb74d';
    ctx.fillText('⚠ SOLAR STORM INBOUND', FIELD.width / 2, 54);
    ctx.restore();
  } else if (storm.state === 'active') {
    ctx.save();
    const bandWidth = 90;
    const bandMin = storm.x - bandWidth / 2;

    // Gradient fill
    const grad = ctx.createLinearGradient(bandMin, 0, bandMin + bandWidth, 0);
    grad.addColorStop(0, 'rgba(255, 140, 40, 0)');
    grad.addColorStop(0.3, 'rgba(255, 140, 40, 0.35)');
    grad.addColorStop(0.5, 'rgba(255, 200, 80, 0.55)');
    grad.addColorStop(0.7, 'rgba(255, 140, 40, 0.35)');
    grad.addColorStop(1, 'rgba(255, 140, 40, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(bandMin, 0, bandWidth, FIELD.height);

    // Brighter core line down the middle of the band
    ctx.strokeStyle = '#fff0a0';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(storm.x, 0);
    ctx.lineTo(storm.x, FIELD.height);
    ctx.stroke();

    // Streak particles (short diagonal lines) deterministic from index and world.time
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 18; i++) {
      const rand = mulberry32(i + Math.floor(time * 10) * 99);
      const sx = bandMin + rand() * bandWidth;
      const sy = (rand() * FIELD.height + time * 300) % FIELD.height;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 12, sy + 18);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawHUD(ctx, world) {
  ctx.save();

  // 1. Top bar: translucent COLORS.panel strip 34px tall with 1px COLORS.panelEdge bottom border
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, FIELD.width, 34);

  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 34.5);
  ctx.lineTo(FIELD.width, 34.5);
  ctx.stroke();

  // Top Bar Left: 'SCORE 012340' (padded to 6) in bold 15px
  const scoreStr = String(Math.floor(world.score)).padStart(6, '0');
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText('SCORE ' + scoreStr, 16, 22);

  // Top Bar Centre: three resource readouts with small drawn icons: cyan diamond + DATA n, violet hex + ISO n, gold triangle + RELIC n
  const centerX = FIELD.width / 2;
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';

  // Data
  ctx.save();
  ctx.translate(centerX - 130, 17);
  ctx.fillStyle = COLORS.data;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(4, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText('DATA ' + world.resources.data, 9, 4);
  ctx.restore();

  // Isotope
  ctx.save();
  ctx.translate(centerX - 15, 17);
  ctx.fillStyle = COLORS.isotope;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const hx = Math.cos(angle) * 5;
    const hy = Math.sin(angle) * 5;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText('ISO ' + world.resources.isotope, 9, 4);
  ctx.restore();

  // Relic
  ctx.save();
  ctx.translate(centerX + 105, 17);
  ctx.fillStyle = COLORS.relic;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(5, 4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText('RELIC ' + world.resources.relic, 9, 4);
  ctx.restore();

  // Top Bar Right: 'CHARTED n/7' with surveyedCount and PLANET_COUNT
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'right';
  ctx.fillText('CHARTED ' + world.surveyedCount + '/' + PLANET_COUNT, FIELD.width - 16, 22);

  // 2. Bottom-left: two bars 150x9 with labels 'HULL' and 'FUEL'
  // Hull bar: COLORS.good above 35, COLORS.danger below
  const barX = 16;
  const barYBase = FIELD.height - 32;

  // Hull bar
  ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.textAlign = 'left';
  ctx.fillText('HULL', barX, barYBase - 3);

  ctx.fillStyle = 'rgba(5, 9, 20, 0.6)';
  ctx.fillRect(barX, barYBase, 150, 9);
  const hullRatio = Math.max(0, Math.min(1, world.hull / 100));
  ctx.fillStyle = world.hull > 35 ? COLORS.good : COLORS.danger;
  ctx.fillRect(barX, barYBase, 150 * hullRatio, 9);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barYBase, 150, 9);

  // Fuel bar
  const fuelYBase = FIELD.height - 13;
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('FUEL', barX, fuelYBase - 3);

  ctx.fillStyle = 'rgba(5, 9, 20, 0.6)';
  ctx.fillRect(barX, fuelYBase, 150, 9);
  const fuelRatio = Math.max(0, Math.min(1, world.fuel / 100));
  ctx.fillStyle = '#ffb74d'; // amber fuel bar
  ctx.fillRect(barX, fuelYBase, 150 * fuelRatio, 9);
  ctx.strokeRect(barX, fuelYBase, 150, 9);

  // 3. Bottom-right: DISCOVERY LOG panel
  // width 300, translucent panel with edge, heading 'DISCOVERY LOG' in 10px dimText, then last 6 log entries
  const logWidth = 300;
  const logHeight = 112;
  const logX = FIELD.width - logWidth - 16;
  const logY = FIELD.height - logHeight - 12;

  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(logX, logY, logWidth, logHeight);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(logX, logY, logWidth, logHeight);

  // Heading
  ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', logX + 10, logY + 16);

  // Last 6 log entries, newest last, 11px, wrapped to at most 2 lines each
  const recentLogs = world.log.slice(-6);
  let curY = logY + 31;
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';

  for (const entry of recentLogs) {
    // color by kind: info COLORS.text, find COLORS.data, warn '#ffb74d', good COLORS.good
    if (entry.kind === 'find') ctx.fillStyle = COLORS.data;
    else if (entry.kind === 'warn') ctx.fillStyle = '#ffb74d';
    else if (entry.kind === 'good') ctx.fillStyle = COLORS.good;
    else ctx.fillStyle = COLORS.text;

    const wrappedLines = wrapText(ctx, entry.text, logWidth - 20, 2);
    for (const line of wrappedLines) {
      if (curY < logY + logHeight - 4) {
        ctx.fillText(line, logX + 10, curY);
        curY += 13;
      }
    }
  }

  ctx.restore();
}

function drawTitleScreen(ctx, time) {
  ctx.save();
  // Dark overlay alpha 0.45 over system
  ctx.fillStyle = 'rgba(5, 9, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2;

  // Centered Title with cyan glow (shadowBlur)
  ctx.save();
  ctx.shadowColor = COLORS.data;
  ctx.shadowBlur = 18;
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'center';
  ctx.fillText('STARFALL SURVEY', cx, cy - 45);
  ctx.restore();

  // Subtitle
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.textAlign = 'center';
  ctx.fillText('Chart the seven worlds. Bring back what sleeps there.', cx, cy - 12);

  // Instructions line
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('WASD / arrows to fly · SPACE to fire · drift close to a planet to scan it', cx, cy + 22);

  // Pulsing 'CLICK OR PRESS ENTER TO LAUNCH' in 14px COLORS.good (pulse alpha by world.time)
  const pulseAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time * 3));
  ctx.save();
  ctx.globalAlpha = pulseAlpha;
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.good;
  ctx.textAlign = 'center';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', cx, cy + 62);
  ctx.restore();

  ctx.restore();
}

function drawWonScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.65)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2;

  // Panel background
  const pw = 480;
  const ph = 260;
  const px = cx - pw / 2;
  const py = cy - ph / 2;

  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, py, pw, ph);

  ctx.textAlign = 'center';

  // Title 'SYSTEM FULLY CHARTED' 34px COLORS.good
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.good;
  ctx.fillText('SYSTEM FULLY CHARTED', cx, py + 52);

  // Final score
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Final Score: ' + Math.floor(world.score), cx, py + 95);

  // Totals line: 'Data n · Isotopes n · Relics n'
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Data ' + world.resources.data + ' · Isotopes ' + world.resources.isotope + ' · Relics ' + world.resources.relic, cx, py + 132);

  // Hull and fuel bonus included
  ctx.font = 'italic 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.good;
  ctx.fillText('Hull and fuel bonus included.', cx, py + 168);

  // Press R to fly a new system dimText
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Press R to fly a new system', cx, py + 215);

  ctx.restore();
}

function drawOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.75)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2;

  const pw = 440;
  const ph = 230;
  const px = cx - pw / 2;
  const py = cy - ph / 2;

  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, py, pw, ph);

  ctx.textAlign = 'center';

  // 'THE MERIDIAN IS LOST' 34px COLORS.danger
  ctx.font = 'bold 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.danger;
  ctx.fillText('THE MERIDIAN IS LOST', cx, py + 52);

  // Final score
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Final Score: ' + Math.floor(world.score), cx, py + 94);

  // Worlds charted: n/7
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Worlds charted: ' + world.surveyedCount + '/' + PLANET_COUNT, cx, py + 130);

  // Press R to try again
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Press R to try again', cx, py + 180);

  ctx.restore();
}
