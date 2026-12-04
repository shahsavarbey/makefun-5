import { FIELD, STEP, SHIP, HULL_MAX, FUEL_MAX, FUEL_BURN, FUEL_IDLE, PLANET_COUNT, ASTEROID_COUNT, ASTEROID_DAMAGE, CRYSTAL_FUEL, STORM, SCORE, PLANET_TYPES, NAME_A, NAME_B, NAME_SUFFIX } from './config.js';
import { Rng } from './random.js';

const FLAVOR = {
  ember: [
    'Oceans of slow lava under a cracked crust.',
    'Rivers of glowing magma carve glowing canyons.',
    'Violent vulcanism tears the burning surface apart.'
  ],
  frost: [
    'Endless plains of glittering blue glaciers.',
    'Searing cold winds howling across frozen tundra.',
    'Deep sub-surface cryo-oceans capped in thick ice.'
  ],
  verdant: [
    'Vast sprawling canopies of bioluminescent flora.',
    'Dense tropical jungles teeming with exotic spores.',
    'Whispering forests under a pale violet sky.'
  ],
  crystal: [
    'Towering monoliths of resonant crystalline quartz.',
    'Prismatic spires refracting blinding stellar light.',
    'Vast subterranean geode caves pulsing with energy.'
  ],
  ruins: [
    'Silent metallic megastructures left by an unknown kin.',
    'Crumbling monoliths bearing long-forgotten star charts.',
    'A dormant orbital station derelict in high orbit.'
  ]
};

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    const rng = new Rng(this.seed);
    this.phase = 'title';
    this.time = 0;
    this.playTime = 0;
    this.star = { x: FIELD.width * 0.5, y: FIELD.height * 0.52, r: 26 };

    // Build planets with shuffled type cycle
    this.planets = [];
    const typePool = [];
    for (let i = 0; i < PLANET_COUNT; i++) {
      if (typePool.length === 0) {
        // shuffle a copy of PLANET_TYPES
        const copy = [...PLANET_TYPES];
        for (let j = copy.length - 1; j > 0; j--) {
          const k = rng.int(0, j);
          const temp = copy[j];
          copy[j] = copy[k];
          copy[k] = temp;
        }
        typePool.push(...copy);
      }
      const type = typePool.pop();

      // unique name
      let name = '';
      let attempts = 0;
      while (attempts < 100) {
        const candidate = rng.pick(NAME_A) + rng.pick(NAME_B) + rng.pick(NAME_SUFFIX);
        if (!this.planets.some(p => p.name === candidate)) {
          name = candidate;
          break;
        }
        attempts++;
      }
      if (!name) name = 'Planet ' + (i + 1);

      // radius
      const r = rng.range(20, 34);

      // position with rejection sampling
      let px = 0, py = 0;
      let placed = false;
      for (let trial = 0; trial < 1000; trial++) {
        px = rng.range(70, FIELD.width - 70);
        py = rng.range(110, FIELD.height - 60);

        // check star distance
        const dxStar = px - this.star.x;
        const dyStar = py - this.star.y;
        if (Math.sqrt(dxStar * dxStar + dyStar * dyStar) < r + this.star.r + 150) {
          continue;
        }

        // check ship start distance (bottom centre: FIELD.width/2, FIELD.height - 70)
        const shipStartX = FIELD.width / 2;
        const shipStartY = FIELD.height - 70;
        const dxShip = px - shipStartX;
        const dyShip = py - shipStartY;
        if (Math.sqrt(dxShip * dxShip + dyShip * dyShip) < 90 + r) {
          continue;
        }

        // check other planets
        let ok = true;
        for (const other of this.planets) {
          const dx = px - other.x;
          const dy = py - other.y;
          if (Math.sqrt(dx * dx + dy * dy) < r + other.r + 118) {
            ok = false;
            break;
          }
        }
        if (ok) {
          placed = true;
          break;
        }
      }

      if (!placed) {
        px = FIELD.width * 0.2 + (i / PLANET_COUNT) * FIELD.width * 0.6;
        py = FIELD.height * 0.3;
      }

      const flavorList = FLAVOR[type.key] || ['A mysterious uncharted world.'];
      const flavor = rng.pick(flavorList);

      const yields = {
        data: rng.int(type.data[0], type.data[1]),
        isotope: rng.int(type.isotope[0], type.isotope[1]),
        relic: rng.chance(type.relicChance) ? 1 : 0
      };

      this.planets.push({
        id: i,
        name,
        type,
        x: px,
        y: py,
        r,
        surveyed: false,
        scan: 0,
        yields,
        flavor,
        seedJitter: rng.next()
      });
    }

    this.ship = {
      x: FIELD.width / 2,
      y: FIELD.height - 70,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      thrusting: false,
      invuln: 0,
      boltTimer: 0
    };

    // Asteroids
    this.asteroids = [];
    const shipStartX = FIELD.width / 2;
    const shipStartY = FIELD.height - 70;
    for (let i = 0; i < ASTEROID_COUNT; i++) {
      let ax = 0, ay = 0, ar = 0;
      let ok = false;
      for (let trial = 0; trial < 200; trial++) {
        ax = rng.range(40, FIELD.width - 40);
        ay = rng.range(40, FIELD.height - 40);
        ar = rng.range(9, 20);
        const dx = ax - shipStartX;
        const dy = ay - shipStartY;
        if (Math.sqrt(dx * dx + dy * dy) >= 120 + ar) {
          ok = true;
          break;
        }
      }
      if (!ok) {
        ax = rng.range(50, FIELD.width - 50);
        ay = rng.range(50, FIELD.height * 0.5);
      }

      const speed = rng.range(6, 20);
      const angle = rng.range(0, Math.PI * 2);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const rot = rng.range(0, Math.PI * 2);
      const spin = rng.range(-1.5, 1.5);
      const vertCount = rng.int(8, 10);
      const verts = [];
      for (let v = 0; v < vertCount; v++) {
        verts.push(rng.range(0.75, 1.15));
      }

      this.asteroids.push({
        x: ax,
        y: ay,
        vx,
        vy,
        r: ar,
        rot,
        spin,
        verts
      });
    }

    this.bolts = [];
    this.crystals = [];
    this.hull = HULL_MAX;
    this.fuel = FUEL_MAX;
    this.score = 0;
    this.resources = { data: 0, isotope: 0, relic: 0 };
    this.surveyedCount = 0;
    this.log = [];
    this.storm = { state: 'calm', timer: STORM.firstAt, x: -80 };
    this.stormTick = 0;
    this.scanTarget = null;
    this.events = [];
    this.rng = rng;
  }

  addLog(text, kind) {
    this.log.push({ t: this.playTime, text, kind });
    if (this.log.length > 9) {
      this.log.shift();
    }
  }

  start() {
    if (this.phase === 'title') {
      this.phase = 'play';
      const orderNames = this.planets.map(p => p.name).join(', ');
      this.addLog('Survey the ' + PLANET_COUNT + ' worlds of this system.', 'info');
      this.addLog('Watch for solar storms — shelter by a planet.', 'info');
    }
  }

  damage(amount) {
    if (this.ship.invuln > 0 || this.phase !== 'play') return;
    this.hull -= amount;
    this.ship.invuln = SHIP.invulnTime;
    this.events.push('hit');
    if (this.hull <= 0) {
      this.hull = 0;
      this.phase = 'over';
      this.events.push('lose');
    }
  }

  update(dt, input) {
    this.time += dt;

    if (this.phase === 'title' || this.phase === 'won' || this.phase === 'over') {
      // Drift asteroids slowly
      for (const ast of this.asteroids) {
        ast.x += ast.vx * dt;
        ast.y += ast.vy * dt;
        ast.rot += ast.spin * dt;
        const margin = 30;
        if (ast.x < -margin) ast.x = FIELD.width + margin;
        else if (ast.x > FIELD.width + margin) ast.x = -margin;
        if (ast.y < -margin) ast.y = FIELD.height + margin;
        else if (ast.y > FIELD.height + margin) ast.y = -margin;
      }
      return;
    }

    if (this.phase === 'play') {
      this.playTime += dt;
      if (this.ship.invuln > 0) this.ship.invuln -= dt;
      if (this.ship.boltTimer > 0) this.ship.boltTimer -= dt;

      // Movement & Fuel
      const axis = input.axis || { x: 0, y: 0 };
      const nonZeroAxis = axis.x !== 0 || axis.y !== 0;
      this.ship.thrusting = nonZeroAxis;

      let accel = SHIP.accel;
      if (this.fuel <= 0) {
        accel = 0.25 * SHIP.accel;
      }

      if (nonZeroAxis) {
        // normalize axis if needed or just use directly
        const len = Math.sqrt(axis.x * axis.x + axis.y * axis.y);
        const nx = len > 0 ? axis.x / len : 0;
        const ny = len > 0 ? axis.y / len : 0;
        this.ship.vx += nx * accel * dt;
        this.ship.vy += ny * accel * dt;
      }

      // Drag
      this.ship.vx -= this.ship.vx * SHIP.drag * dt;
      this.ship.vy -= this.ship.vy * SHIP.drag * dt;

      // Clamp speed
      const speed = Math.sqrt(this.ship.vx * this.ship.vx + this.ship.vy * this.ship.vy);
      if (speed > SHIP.maxSpeed) {
        this.ship.vx = (this.ship.vx / speed) * SHIP.maxSpeed;
        this.ship.vy = (this.ship.vy / speed) * SHIP.maxSpeed;
      }

      // Integrate position
      this.ship.x += this.ship.vx * dt;
      this.ship.y += this.ship.vy * dt;

      // Keep ship inside FIELD minus its radius
      const rShip = SHIP.radius;
      if (this.ship.x < rShip) {
        this.ship.x = rShip;
        this.ship.vx = 0;
      } else if (this.ship.x > FIELD.width - rShip) {
        this.ship.x = FIELD.width - rShip;
        this.ship.vx = 0;
      }
      if (this.ship.y < rShip) {
        this.ship.y = rShip;
        this.ship.vy = 0;
      } else if (this.ship.y > FIELD.height - rShip) {
        this.ship.y = FIELD.height - rShip;
        this.ship.vy = 0;
      }

      // Angle
      if (speed > 12) {
        this.ship.angle = Math.atan2(this.ship.vy, this.ship.vx);
      }

      // Fuel burn
      let burn = FUEL_IDLE * dt;
      if (nonZeroAxis) {
        burn += FUEL_BURN * dt;
      }
      this.fuel = Math.max(0, this.fuel - burn);

      // Bolts
      if (input.fire && this.ship.boltTimer <= 0 && this.fuel > 0) {
        const noseX = this.ship.x + Math.cos(this.ship.angle) * (SHIP.radius + 4);
        const noseY = this.ship.y + Math.sin(this.ship.angle) * (SHIP.radius + 4);
        const bvx = Math.cos(this.ship.angle) * SHIP.boltSpeed + this.ship.vx;
        const bvy = Math.sin(this.ship.angle) * SHIP.boltSpeed + this.ship.vy;
        this.bolts.push({
          x: noseX,
          y: noseY,
          vx: bvx,
          vy: bvy,
          life: 0.9
        });
        this.ship.boltTimer = SHIP.boltCooldown;
        this.fuel = Math.max(0, this.fuel - 0.4);
        this.events.push('shoot');
      }

      // Update bolts
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0 || b.x < 0 || b.x > FIELD.width || b.y < 0 || b.y > FIELD.height) {
          this.bolts.splice(i, 1);
          continue;
        }

        // Bolt vs asteroid
        let hitAsteroid = false;
        for (let j = this.asteroids.length - 1; j >= 0; j--) {
          const ast = this.asteroids[j];
          const dx = b.x - ast.x;
          const dy = b.y - ast.y;
          if (Math.sqrt(dx * dx + dy * dy) < ast.r + 3) {
            // Remove bolt and asteroid
            this.bolts.splice(i, 1);
            hitAsteroid = true;
            this.asteroids.splice(j, 1);
            this.score += SCORE.asteroid;
            this.events.push('hit');

            // Spawn 2 crystals
            for (let c = 0; c < 2; c++) {
              const angle = this.rng.range(0, Math.PI * 2);
              const spd = this.rng.range(15, 35);
              this.crystals.push({
                x: ast.x + this.rng.range(-6, 6),
                y: ast.y + this.rng.range(-6, 6),
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                amount: CRYSTAL_FUEL,
                t: 0
              });
            }

            // 40% chance of +1 isotope
            if (this.rng.chance(0.4)) {
              this.resources.isotope += 1;
              this.addLog('Isotope fragment recovered.', 'find');
            }
            break;
          }
        }
        if (hitAsteroid) continue;
      }

      // Asteroids drift and wrap around with 30px margin
      for (const ast of this.asteroids) {
        ast.x += ast.vx * dt;
        ast.y += ast.vy * dt;
        ast.rot += ast.spin * dt;
        const margin = 30;
        if (ast.x < -margin) ast.x = FIELD.width + margin;
        else if (ast.x > FIELD.width + margin) ast.x = -margin;
        if (ast.y < -margin) ast.y = FIELD.height + margin;
        else if (ast.y > FIELD.height + margin) ast.y = -margin;

        // Asteroid vs ship
        const dx = this.ship.x - ast.x;
        const dy = this.ship.y - ast.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < ast.r + SHIP.radius - 2) {
          this.damage(ASTEROID_DAMAGE);
          // Knock ship away at speed 180
          const pushAngle = dist > 0 ? Math.atan2(dy, dx) : this.rng.range(0, Math.PI * 2);
          this.ship.vx = Math.cos(pushAngle) * 180;
          this.ship.vy = Math.sin(pushAngle) * 180;

          // Push asteroid slightly away
          ast.vx -= Math.cos(pushAngle) * 20;
          ast.vy -= Math.sin(pushAngle) * 20;
        }
      }

      // Crystals drift, age, pickup
      for (let i = this.crystals.length - 1; i >= 0; i--) {
        const cr = this.crystals[i];
        cr.t += dt;
        cr.x += cr.vx * dt;
        cr.y += cr.vy * dt;
        cr.vx *= Math.max(0, 1 - 0.5 * dt);
        cr.vy *= Math.max(0, 1 - 0.5 * dt);

        const dx = this.ship.x - cr.x;
        const dy = this.ship.y - cr.y;
        if (Math.sqrt(dx * dx + dy * dy) < SHIP.radius + 10) {
          this.fuel = Math.min(FUEL_MAX, this.fuel + cr.amount);
          this.score += SCORE.crystal;
          this.events.push('pickup');
          this.crystals.splice(i, 1);
        }
      }

      // Scanning: find nearest unsurveyed planet within SHIP.scanRange + planet.r
      let nearestUnsurveyed = null;
      let minDist = Infinity;
      for (const p of this.planets) {
        if (p.surveyed) continue;
        const dx = this.ship.x - p.x;
        const dy = this.ship.y - p.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= SHIP.scanRange + p.r) {
          if (d < minDist) {
            minDist = d;
            nearestUnsurveyed = p;
          }
        }
      }

      this.scanTarget = nearestUnsurveyed;

      // Advance scan if target exists
      if (this.scanTarget) {
        this.scanTarget.scan += dt / SHIP.scanTime;
        if (this.scanTarget.scan >= 1) {
          this.scanTarget.scan = 1;
          this.scanTarget.surveyed = true;
          this.surveyedCount += 1;
          this.score += SCORE.survey;

          this.resources.data += this.scanTarget.yields.data;
          this.resources.isotope += this.scanTarget.yields.isotope;
          this.resources.relic += this.scanTarget.yields.relic;

          this.addLog('Charted ' + this.scanTarget.name + ' — ' + this.scanTarget.flavor, 'find');
          if (this.scanTarget.yields.relic > 0) {
            this.addLog('Relic recovered from ' + this.scanTarget.name + '.', 'good');
          }
          this.events.push('scan');

          // 50% chance to spawn a crystal near the planet
          if (this.rng.chance(0.5)) {
            const angle = this.rng.range(0, Math.PI * 2);
            const dist = this.scanTarget.r + this.rng.range(10, 25);
            const cx = this.scanTarget.x + Math.cos(angle) * dist;
            const cy = this.scanTarget.y + Math.sin(angle) * dist;
            const spd = this.rng.range(10, 25);
            this.crystals.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd,
              amount: CRYSTAL_FUEL,
              t: 0
            });
          }

          // Check win condition
          if (this.surveyedCount >= PLANET_COUNT) {
            this.score += Math.round(this.hull) * SCORE.winBonusHull + Math.round(this.fuel) * SCORE.winBonusFuel;
            this.phase = 'won';
            this.events.push('win');
          }
        }
      }

      // Storm logic
      this.storm.timer -= dt;
      if (this.storm.state === 'calm') {
        if (this.storm.timer <= 0) {
          this.storm.state = 'warn';
          this.storm.timer = STORM.warnTime;
          this.addLog('Solar storm approaching — take shelter by a planet.', 'warn');
          this.events.push('warn');
        }
      } else if (this.storm.state === 'warn') {
        if (this.storm.timer <= 0) {
          this.storm.state = 'active';
          this.storm.timer = STORM.duration;
          this.storm.x = -80;
        }
      } else if (this.storm.state === 'active') {
        this.storm.x += (FIELD.width + 160) * dt / STORM.duration;
        const bandMin = this.storm.x - 45;
        const bandMax = this.storm.x + 45;

        // Check if ship is inside the band
        if (this.ship.x >= bandMin && this.ship.x <= bandMax) {
          // Check if sheltered by ANY planet (surveyed or not)
          let sheltered = false;
          for (const p of this.planets) {
            const dx = this.ship.x - p.x;
            const dy = this.ship.y - p.y;
            if (Math.sqrt(dx * dx + dy * dy) <= p.r + STORM.shelterPad) {
              sheltered = true;
              break;
            }
          }

          if (!sheltered) {
            this.stormTick += dt;
            if (this.stormTick >= 0.25) {
              this.stormTick = 0;
              // Raw hull reduction bypassing invulnerability
              this.hull -= STORM.damagePerSec * 0.25;
              this.events.push('stormhit');
              if (this.hull <= 0) {
                this.hull = 0;
                this.phase = 'over';
                this.events.push('lose');
              }
            }
          }
        }

        if (this.storm.timer <= 0) {
          this.storm.state = 'calm';
          this.storm.timer = STORM.interval;
          this.addLog('The storm has passed.', 'info');
        }
      }
    }
  }
}
