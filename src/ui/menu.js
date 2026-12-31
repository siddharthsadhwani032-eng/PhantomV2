const KEY = 'phantom.settings';
export const settings = { quality: 'High', sens: 2, volume: 0.6, invert: false, bob: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY))); } catch {}

export function initMenu(onChange) {
  for (const key of Object.keys(settings)) {
    const el = document.getElementById(key);
    const prop = el.type === 'checkbox' ? 'checked' : 'value';
    el[prop] = settings[key];
    el.addEventListener('input', () => {
      settings[key] = el.type === 'range' ? Number(el[prop]) : el[prop];
      try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
      onChange();
    });
  }
  onChange();
}
