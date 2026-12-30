// Keep panels mounted so CSS can smoothly reverse an in-progress transition.
let activeDialog;
let opener;

export function openDialog(dialog) {
  if (!dialog || dialog === activeDialog) return;
  if (activeDialog) closeDialog(activeDialog);
  activeDialog = dialog;
  opener = document.activeElement;
  dialog.inert = false;
  dialog.setAttribute('aria-hidden', 'false');
  dialog.classList.add('is-open');
  document.querySelector(`[aria-controls="${dialog.id}"]`)?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  dialog.querySelector('button')?.focus({ preventScroll: true });
  document.addEventListener('keydown', handleKeys);
}

export function closeDialog(dialog) {
  if (!dialog || dialog !== activeDialog) return;
  document.removeEventListener('keydown', handleKeys);
  document.body.style.overflow = '';
  dialog.classList.remove('is-open');
  document.querySelector(`[aria-controls="${dialog.id}"]`)?.setAttribute('aria-expanded', 'false');
  dialog.inert = true;
  opener?.focus({ preventScroll: true });
  dialog.setAttribute('aria-hidden', 'true');
  opener = activeDialog = null;
}

function handleKeys(event) {
  if (event.key === 'Escape') {
    closeDialog(activeDialog);
    return;
  }
  if (event.key !== 'Tab') return;
  const controls = [...activeDialog.querySelectorAll('a[href],button,input,textarea,select')]
    .filter(el => !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (!activeDialog.contains(document.activeElement) ||
      document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
