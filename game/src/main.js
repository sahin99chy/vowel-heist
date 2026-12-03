// Boot: ?shot=start|play|end|lightning (with &seed=N) stages that scene instead of running
// the game, renders it once and sets window.__shotReady for a screenshot. Otherwise the menu
// opens and the player plays with keyboard and mouse.
import { createController } from './controller.js';
import { attachControls } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const app = document.getElementById('app');
const controller = createController(app);
attachControls(app, controller.handlers);

if (shot) {
  stageShot(shot, controller, seed);
  // Paint twice, as the starter does, so the frame is settled before the capture.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
} else {
  controller.showMenu();
}
