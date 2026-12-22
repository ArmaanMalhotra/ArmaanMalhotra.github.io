// Keep bookmarks to the original launch page working after the portfolio redesign.
if (['#launch', '#fun-zone', '#ground-stations', '#payloads', '#flight-log'].includes(location.hash)) {
  location.replace('launch.html' + location.hash);
}
const filters = document.querySelector('#filters');
if (filters) {
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const selected = event.target.closest('button');
    if (!selected) return;
    for (const button of filters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    const category = selected.dataset.filter;
    const rows = Array.from(document.querySelectorAll('#work article'));
    rows.forEach(row => { row.hidden = category !== 'all' && row.dataset.category !== category; });
    const total = rows.filter(row => !row.hidden).length;
    document.querySelector('#count').textContent = total + (total === 1 ? ' project' : ' projects');
  });
}
