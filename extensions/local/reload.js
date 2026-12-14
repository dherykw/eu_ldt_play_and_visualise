// SPDX-License-Identifier: EUPL-1.2
let active = document.currentScript?.dataset.revision;
let polling = false;
setInterval(async () => {
  if (polling) return;
  polling = true;
  try {
    const response = await fetch('/__pv-dev/revision', { cache: 'no-store' });
    if (!response.ok) return;
    const { revision } = await response.json();
    if (active && active !== revision) location.reload();
    active = revision;
  } catch {
    // The local backend may be restarting with a new module profile.
  } finally {
    polling = false;
  }
}, 700);
