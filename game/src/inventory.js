// inventory.js — the found-items bar: definitions, icons, selection state.
// Items are drawn as tiny inline SVGs so the bar reads at a glance.

export const ITEMS = {
  screwdriver: { name: 'screwdriver', blurb: 'A stubby flat-head screwdriver, warm from under the rug.' },
  fuse: { name: 'fuse', blurb: 'A ceramic fuse, unblown. Something in here is starved of power.' },
  brassKey: { name: 'brass key', blurb: 'A small brass key, stamped with a wave.' },
  tideLog: { name: 'tide log', blurb: 'The keeper\u2019s log. Last entry: \u201CLow water 04:25. Safe remembers the hour the sea lets go.\u201D' },
  ironKey: { name: 'iron key', blurb: 'A heavy iron key. The door\u2019s padlock is its shape exactly.' },
  crank: { name: 'crank', blurb: 'A winch crank, its grip worn smooth. The shutter winch is missing one.' },
};

const ICONS = {
  screwdriver: '<rect x="20" y="6" width="8" height="18" rx="3" fill="#b8542e"/><rect x="22.5" y="24" width="3" height="15" fill="#c8ccd0"/><path d="M21 39h6l-1 5h-4z" fill="#9aa2a8"/>',
  fuse: '<rect x="14" y="10" width="20" height="28" rx="4" fill="#e6ddc8"/><rect x="18" y="6" width="12" height="6" fill="#b98f3e"/><rect x="18" y="36" width="12" height="6" fill="#b98f3e"/><path d="M24 14v20" stroke="#b8542e" stroke-width="3"/>',
  brassKey: '<circle cx="16" cy="16" r="8" fill="none" stroke="#d9ab4a" stroke-width="5"/><path d="M21 21 38 38M32 32l6-2M36 36l5-2" stroke="#d9ab4a" stroke-width="5" stroke-linecap="round"/>',
  tideLog: '<rect x="11" y="7" width="26" height="34" rx="3" fill="#31556b"/><rect x="15" y="7" width="4" height="34" fill="#223d4d"/><path d="M23 16h10M23 22h10M23 28h7" stroke="#e8ddc4" stroke-width="2.4" stroke-linecap="round"/>',
  ironKey: '<circle cx="15" cy="15" r="8" fill="none" stroke="#8f9aa2" stroke-width="5"/><path d="M20 20 39 39M31 31l7-1M36 36l6-1" stroke="#8f9aa2" stroke-width="5" stroke-linecap="round"/>',
  crank: '<circle cx="15" cy="33" r="7" fill="none" stroke="#a8b2b8" stroke-width="5"/><path d="M15 33V15h16" fill="none" stroke="#a8b2b8" stroke-width="5" stroke-linecap="round"/><rect x="28" y="10" width="7" height="16" rx="3" fill="#8a5a33"/>',
};

export function itemIcon(id) {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[id] || ''}</svg>`;
}

export class Inventory {
  constructor(barEl, selectedLabelEl, onSelect) {
    this.barEl = barEl;
    this.selectedLabelEl = selectedLabelEl;
    this.onSelect = onSelect;
    this.held = [];
    this.selected = null;
  }

  has(id) { return this.held.includes(id); }

  add(id) {
    if (!this.has(id)) this.held.push(id);
    this.render();
  }

  remove(id) {
    this.held = this.held.filter((x) => x !== id);
    if (this.selected === id) this.selected = null;
    this.render();
  }

  select(id) {
    this.selected = this.selected === id ? null : id;
    this.render();
    if (this.onSelect) this.onSelect(this.selected);
  }

  clearSelection() { this.selected = null; this.render(); }

  render() {
    const slots = [];
    for (let i = 0; i < 6; i++) {
      const id = this.held[i];
      if (!id) { slots.push('<div class="slot" aria-hidden="true"></div>'); continue; }
      const cls = this.selected === id ? 'slot filled selected' : 'slot filled';
      slots.push(
        `<button type="button" class="${cls}" data-item="${id}" title="${ITEMS[id].name}">` +
        `${itemIcon(id)}<span class="slot-name">${ITEMS[id].name}</span></button>`,
      );
    }
    this.barEl.innerHTML = slots.join('');
    for (const el of this.barEl.querySelectorAll('[data-item]')) {
      el.addEventListener('click', () => this.select(el.dataset.item));
    }
    this.selectedLabelEl.textContent = this.selected
      ? `using: ${ITEMS[this.selected].name}`
      : (this.held.length ? 'click an item to use it' : 'nothing found yet');
  }
}
