// Visual effects for VOWEL HEIST: streak milestone slams and the solve flash. Drawing
// only — no rules here. Effects live in a persistent layer outside #app, so a screen
// re-render never wipes a slam mid-flight, and a staged screenshot can catch one.
const MILESTONES = { 3: 'ON FIRE!', 5: 'UNSTOPPABLE!', 8: 'LEGENDARY!' };

/** The slam a streak earns, or null: 3 in a row is ON FIRE!, 5 UNSTOPPABLE!, 8 LEGENDARY! */
export function milestoneLabel(streak) {
  return MILESTONES[streak] ?? null;
}

function fxLayer() {
  return document.getElementById('fx');
}

/** A big text slam in the middle of the screen: pops in, holds, fades, then leaves. */
export function slam(label) {
  const layer = fxLayer();
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'slam';
  el.textContent = label;
  el.setAttribute('aria-hidden', 'true');
  layer.appendChild(el);
  window.setTimeout(() => el.remove(), 1300);
}

/** A short gold pulse over the whole play area when a word is recovered. */
export function solveFlash() {
  const layer = fxLayer();
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'solve-flash';
  el.setAttribute('aria-hidden', 'true');
  layer.appendChild(el);
  window.setTimeout(() => el.remove(), 700);
}

/** Clear every effect now: the staged end-of-game scene uses it so the summary is clean. */
export function clearFx() {
  const layer = fxLayer();
  if (layer) layer.innerHTML = '';
}
