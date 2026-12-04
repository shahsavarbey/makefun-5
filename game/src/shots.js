import { STEP, FIELD } from './config.js';

export function stageShot(name, world) {
  world.reset();

  const idle = { axis: { x: 0, y: 0 }, fire: false };

  function autopilot(world, tx, ty) {
    const dx = tx - world.ship.x;
    const dy = ty - world.ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      return { axis: { x: 0, y: 0 }, fire: false };
    }
    const ax = dx !== 0 ? Math.sign(dx) : 0;
    const ay = dy !== 0 ? Math.sign(dy) : 0;
    return { axis: { x: ax, y: ay }, fire: false };
  }

  function run(world, seconds, targetFn) {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i++) {
      const [tx, ty] = targetFn(world);
      const input = autopilot(world, tx, ty);
      world.update(STEP, input);
    }
  }

  function surveyOne(world, planet) {
    const maxSteps = Math.round(12 / STEP);
    for (let i = 0; i < maxSteps; i++) {
      if (planet.surveyed) break;
      const input = autopilot(world, planet.x, planet.y);
      world.update(STEP, input);
    }
  }

  if (name === 'title') {
    // leave phase 'title'; advance world.update(STEP, idle) 30 steps
    for (let i = 0; i < 30; i++) {
      world.update(STEP, idle);
    }
    return;
  }

  if (name === 'survey') {
    world.start();
    surveyOne(world, world.planets[0]);
    // Target world.planets[1] and run until scan is between 0.45 and 0.7 (stop as soon as scan >= 0.5)
    const p1 = world.planets[1];
    const maxSteps = Math.round(20 / STEP);
    for (let i = 0; i < maxSteps; i++) {
      if (p1.surveyed || p1.scan >= 0.5) break;
      const input = autopilot(world, p1.x, p1.y);
      world.update(STEP, input);
    }
    return;
  }

  if (name === 'storm') {
    world.start();
    surveyOne(world, world.planets[0]);
    surveyOne(world, world.planets[1]);
    world.storm.state = 'active';
    world.storm.timer = 3;
    world.storm.x = world.ship.x;
    world.ship.x = FIELD.width * 0.3;
    world.ship.y = FIELD.height * 0.4;
    world.ship.vx = 10;
    world.ship.vy = 5;
    for (let i = 0; i < 20; i++) {
      world.update(STEP, idle);
    }
    return;
  }

  if (name === 'charted') {
    world.start();
    // Survey every planet in order until phase becomes 'won' (guard 90 simulated seconds total)
    const maxSteps = Math.round(90 / STEP);
    let planetIndex = 0;
    for (let i = 0; i < maxSteps; i++) {
      if (world.phase === 'won') break;
      while (planetIndex < world.planets.length && world.planets[planetIndex].surveyed) {
        planetIndex++;
      }
      if (planetIndex >= world.planets.length) {
        // If all surveyed but phase not won yet, idle until win
        world.update(STEP, idle);
      } else {
        const p = world.planets[planetIndex];
        const input = autopilot(world, p.x, p.y);
        world.update(STEP, input);
      }
    }
    // Run 15 idle steps so the win screen settles
    for (let i = 0; i < 15; i++) {
      world.update(STEP, idle);
    }
    return;
  }
}
