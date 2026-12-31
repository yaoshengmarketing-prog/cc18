const STORAGE_KEY = 'cc18.library.v1';
const groups = {favorite: '收藏作品', watched: '已看作品', follow: '關注演員'};
const isValid = (entry) => Object.hasOwn(groups, entry?.kind) && typeof entry.title === 'string'
  && (entry.kind === 'follow' ? /^\/actresses\/cc18-tv-actor-\d+\/$/u : /^\/works\/[a-z0-9-]+\/$/u).test(entry.href);

const read = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries)) throw new Error('Invalid library');
  return entries.filter(isValid);
};
const write = (entries) => localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
const action = document.querySelector('[data-local-library]');
const display = document.querySelector('[data-local-library-list]');
const status = document.querySelector('[data-library-status]');

function refresh() {
  const list = read();
  if (action) for (const button of action.querySelectorAll('[data-save-kind]')) {
    const active = list.some(({kind, href}) => kind === button.dataset.saveKind && href === action.dataset.href);
    button.disabled = false;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('primary', active);
    button.classList.toggle('secondary', !active);
  }
  if (display) {
    for (const [kind, label] of Object.entries(groups)) {
      const section = display.querySelector(`[data-library-group="${kind}"]`);
      const entries = list.filter((entry) => entry.kind === kind);
      section.querySelector('h2').textContent = `${label}（${entries.length}）`;
      section.querySelector('p').hidden = entries.length > 0;
      section.querySelector('ul').replaceChildren(...entries.map(({href, title}) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = href;
        link.textContent = title;
        li.append(link);
        return li;
      }));
    }
    for (const control of display.querySelectorAll('button')) control.disabled = !list.length;
  }
}

function run(callback) {
  try {
    status.textContent = '';
    callback();
  } catch {
    status.textContent = '無法讀寫本機清單。請檢查瀏覽器的網站儲存設定。';
  }
}

action?.addEventListener('click', ({target}) => {
  const button = target.closest('[data-save-kind]');
  if (!button) return;
  run(() => {
    const entry = {kind: button.dataset.saveKind, href: action.dataset.href, title: action.dataset.title};
    if (!isValid(entry)) return;
    const list = read();
    const exists = list.some(({kind, href}) => kind === entry.kind && href === entry.href);
    write(exists ? list.filter(({kind, href}) => kind !== entry.kind || href !== entry.href) : [...list, entry]);
    refresh();
    status.textContent = exists ? '已移出本機清單。' : '已加入本機清單。';
  });
});

display?.querySelector('[data-library-export]')?.addEventListener('click', () => run(() => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(read(), null, 2)], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cc18-saved.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}));
display?.querySelector('[data-library-clear]')?.addEventListener('click', () => run(() => {
  if (!confirm('清除這個瀏覽器的全部 CC18 收藏、已看與關注紀錄？')) return;
  localStorage.removeItem(STORAGE_KEY);
  refresh();
  status.textContent = '已清除本機清單。';
}));
window.addEventListener('storage', ({key}) => {
  if (key === STORAGE_KEY || key === null) run(refresh);
});
run(refresh);
