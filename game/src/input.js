// Controls: one delegated listener on the app, so a re-render never needs rebinding.
// Clicks carry a data-action; the guess form submits on Enter or its Submit button.
// Nothing here knows the rules; it only hands the player's intent to the controller.
export function attachControls(app, handlers) {
  app.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || !app.contains(target)) return;
    const action = target.getAttribute('data-action');
    if (typeof handlers[action] === 'function') handlers[action](target, event);
  });
  app.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.id !== 'guess-form') return;
    const input = form.querySelector('#guess-input');
    if (!input) return;
    const value = input.value;
    input.value = '';
    if (typeof handlers.submit === 'function') handlers.submit(value);
  });
}
