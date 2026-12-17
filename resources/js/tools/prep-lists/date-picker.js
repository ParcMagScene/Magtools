// Calendrier des dates de listes : vues mois et semaine, plusieurs jours sélectionnables.
// Le champ texte reste modifiable à la main ; le calendrier lit et écrit le même format
// (28-29/11/2026, 04/12/2026, 28/11/2026-01/12/2026…).

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const pad = (value) => String(value).padStart(2, '0');
const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const dateFromKey = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, month - 1, day);
};
const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const startOfWeek = (date) => addDays(date, -((date.getDay() + 6) % 7));
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const fullDateLabel = (date) => capitalize(date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));

/** Lit les dates d'un champ texte (jour seul, plage, plusieurs groupes séparés par des virgules). */
function parseDates(value) {
    const dates = new Set();
    const text = String(value ?? '');
    const makeDate = (year, month, day) => {
        const fullYear = year < 100 ? 2000 + year : year;
        const date = new Date(fullYear, month - 1, day);
        return date.getFullYear() === fullYear && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
    };
    const addRange = (start, end) => {
        if (!start || !end || start > end) {
            return;
        }
        for (let cursor = start, guard = 0; cursor <= end && guard < 62; cursor = addDays(cursor, 1), guard += 1) {
            dates.add(keyOf(cursor));
        }
    };
    // Plages complètes (28/11/2026-01/12/2026), plages dans un mois (28-29/11/2026) puis jours seuls.
    for (const match of text.matchAll(/\b(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2,4})\s*(?:-|–|—|au)\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2,4})/gi)) {
        addRange(makeDate(Number(match[3]), Number(match[2]), Number(match[1])), makeDate(Number(match[6]), Number(match[5]), Number(match[4])));
    }
    for (const match of text.matchAll(/\b(\d{1,2})\s*(?:-|–|—|et|au)\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2,4})/gi)) {
        const year = Number(match[4]);
        const month = Number(match[3]);
        addRange(makeDate(year, month, Number(match[1])), makeDate(year, month, Number(match[2])));
    }
    for (const match of text.matchAll(/\b(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2,4})/gi)) {
        const date = makeDate(Number(match[3]), Number(match[2]), Number(match[1]));
        if (date) {
            dates.add(keyOf(date));
        }
    }
    return dates;
}

/** Écrit les jours sélectionnés au format des listes : 28-29/11/2026, 04/12/2026, etc. */
function formatDates(keys) {
    const dates = [...keys].map(dateFromKey).sort((a, b) => a - b);
    if (!dates.length) {
        return '';
    }
    const groups = [];
    let start = dates[0];
    let previous = dates[0];
    const flush = () => {
        const startText = `${pad(start.getDate())}/${pad(start.getMonth() + 1)}/${start.getFullYear()}`;
        if (keyOf(start) === keyOf(previous)) {
            groups.push(startText);
        } else if (start.getMonth() === previous.getMonth() && start.getFullYear() === previous.getFullYear()) {
            groups.push(`${pad(start.getDate())}-${pad(previous.getDate())}/${pad(start.getMonth() + 1)}/${start.getFullYear()}`);
        } else {
            groups.push(`${startText}-${pad(previous.getDate())}/${pad(previous.getMonth() + 1)}/${previous.getFullYear()}`);
        }
    };
    for (let index = 1; index < dates.length; index += 1) {
        const next = dates[index];
        if (keyOf(addDays(previous, 1)) === keyOf(next)) {
            previous = next;
            continue;
        }
        flush();
        start = next;
        previous = next;
    }
    flush();
    return groups.join(', ');
}

let activeClose = null;

function createPicker(input, wrapper, toggle) {
    const panel = document.createElement('div');
    panel.className = 'fixed z-[100] hidden max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-600 dark:bg-slate-800';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Calendrier');
    document.body.appendChild(panel);

    let selected = new Set();
    let anchor = new Date();
    let view = 'month';
    let isOpen = false;
    let internalUpdate = false;

    const dayClass = (date, inMonth, tall = false) => {
        const key = keyOf(date);
        const base = tall
            ? 'flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-orange-400'
            : 'flex h-9 items-center justify-center rounded-lg text-sm transition focus:outline-none focus:ring-2 focus:ring-orange-400';
        if (selected.has(key)) {
            return `${base} bg-orange-500 font-semibold text-white hover:bg-orange-600`;
        }
        if (key === keyOf(new Date())) {
            return `${base} font-semibold text-orange-600 ring-1 ring-orange-400 hover:bg-orange-50 dark:text-orange-300 dark:hover:bg-slate-700`;
        }
        if (!inMonth) {
            return `${base} text-slate-300 hover:bg-slate-100 dark:text-slate-600 dark:hover:bg-slate-700`;
        }
        return `${base} text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700`;
    };

    const dayButton = (date, inMonth, tall = false) => {
        const key = keyOf(date);
        const pressed = selected.has(key) ? 'true' : 'false';
        const content = tall
            ? `<span class="text-[10px] font-semibold uppercase tracking-wide opacity-70">${WEEKDAYS[(date.getDay() + 6) % 7]}</span><span class="text-base font-semibold">${date.getDate()}</span><span class="text-[10px] opacity-70">${MONTHS[date.getMonth()]}</span>`
            : String(date.getDate());
        return `<button type="button" data-date="${key}" aria-label="${fullDateLabel(date)}" aria-pressed="${pressed}" class="${dayClass(date, inMonth, tall)}">${content}</button>`;
    };

    const title = () => {
        if (view === 'week') {
            const start = startOfWeek(anchor);
            const end = addDays(start, 6);
            if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
                return capitalize(`${start.getDate()} – ${end.getDate()} ${MONTHS_LONG[start.getMonth()]} ${end.getFullYear()}`);
            }
            return capitalize(`${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`);
        }
        return capitalize(`${MONTHS_LONG[anchor.getMonth()]} ${anchor.getFullYear()}`);
    };

    const render = () => {
        const focusedDate = panel.contains(document.activeElement) ? document.activeElement.dataset.date : null;
        let cells = '';
        if (view === 'week') {
            const start = startOfWeek(anchor);
            cells = Array.from({ length: 7 }, (_, index) => dayButton(addDays(start, index), true, true)).join('');
        } else {
            const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
            const start = addDays(first, -((first.getDay() + 6) % 7));
            cells = Array.from({ length: 42 }, (_, index) => {
                const date = addDays(start, index);
                return dayButton(date, date.getMonth() === anchor.getMonth());
            }).join('');
        }
        const selectedCount = selected.size;
        panel.innerHTML = `
            <div class="flex items-center justify-between gap-2">
                <button type="button" data-nav="-1" aria-label="Période précédente" class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-orange-400">‹</button>
                <div class="text-sm font-semibold text-slate-900 dark:text-white">${title()}</div>
                <button type="button" data-nav="1" aria-label="Période suivante" class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-orange-400">›</button>
            </div>
            <div class="mt-2 flex items-center justify-between gap-2">
                <div class="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-700">
                    <button type="button" data-view="month" data-selected="${view === 'month'}" class="rounded-md px-2.5 py-1 text-xs font-semibold text-slate-500 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:text-slate-300 dark:data-[selected=true]:bg-slate-600 dark:data-[selected=true]:text-white">Mois</button>
                    <button type="button" data-view="week" data-selected="${view === 'week'}" class="rounded-md px-2.5 py-1 text-xs font-semibold text-slate-500 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:text-slate-300 dark:data-[selected=true]:bg-slate-600 dark:data-[selected=true]:text-white">Semaine</button>
                </div>
                <span class="text-xs text-slate-500 dark:text-slate-400">${selectedCount ? `${selectedCount} jour${selectedCount > 1 ? 's' : ''}` : 'Aucune date'}</span>
            </div>
            <div class="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                ${WEEKDAYS.map((day) => `<span>${day}</span>`).join('')}
            </div>
            <div class="mt-1 grid grid-cols-7 gap-1">${cells}</div>
            <div class="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                <button type="button" data-action="today" class="rounded-lg px-2 py-1 text-xs font-semibold text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-slate-700">Aujourd'hui</button>
                <div class="flex items-center gap-1">
                    <button type="button" data-action="clear" class="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700">Effacer</button>
                    <button type="button" data-action="close" class="rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700">Fermer</button>
                </div>
            </div>
        `;
        if (focusedDate) {
            panel.querySelector(`[data-date="${focusedDate}"]`)?.focus();
        }
        if (isOpen) {
            position();
        }
    };

    const position = () => {
        const rect = toggle.getBoundingClientRect();
        const width = Math.min(312, window.innerWidth - 16);
        panel.style.width = `${width}px`;
        const height = panel.offsetHeight;
        const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
        let top = rect.bottom + 6;
        if (top + height > window.innerHeight - 8) {
            top = Math.max(8, rect.top - height - 6);
        }
        panel.style.left = `${left}px`;
        panel.style.top = `${top}px`;
    };

    const firstSelected = () => {
        const first = [...selected].sort()[0];
        return first ? dateFromKey(first) : null;
    };

    const commit = () => {
        const next = formatDates(selected);
        if (input.value === next) {
            return;
        }
        internalUpdate = true;
        input.value = next;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        internalUpdate = false;
    };

    const onPointerDown = (event) => {
        if (!panel.contains(event.target) && !wrapper.contains(event.target)) {
            close();
        }
    };
    const onKeyDown = (event) => {
        if (event.key === 'Escape') {
            close();
            toggle.focus();
        }
    };

    const open = () => {
        if (isOpen) {
            return;
        }
        activeClose?.();
        activeClose = close;
        selected = parseDates(input.value);
        anchor = firstSelected() ?? new Date();
        isOpen = true;
        panel.classList.remove('hidden');
        toggle.setAttribute('aria-expanded', 'true');
        render();
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', position);
        window.addEventListener('scroll', position, true);
    };

    function close() {
        if (!isOpen) {
            return;
        }
        isOpen = false;
        panel.classList.add('hidden');
        toggle.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', position);
        window.removeEventListener('scroll', position, true);
        if (activeClose === close) {
            activeClose = null;
        }
    }

    toggle.addEventListener('click', () => (isOpen ? close() : open()));

    panel.addEventListener('click', (event) => {
        const day = event.target.closest('[data-date]');
        if (day) {
            const key = day.dataset.date;
            if (selected.has(key)) {
                selected.delete(key);
            } else {
                const candidate = new Set(selected);
                candidate.add(key);
                if (formatDates(candidate).length > (input.maxLength > 0 ? input.maxLength : 60)) {
                    return;
                }
                selected.add(key);
            }
            commit();
            render();
            return;
        }
        const nav = event.target.closest('[data-nav]');
        if (nav) {
            const step = Number(nav.dataset.nav);
            anchor = view === 'week'
                ? addDays(anchor, step * 7)
                : new Date(anchor.getFullYear(), anchor.getMonth() + step, 1);
            render();
            return;
        }
        const viewButton = event.target.closest('[data-view]');
        if (viewButton) {
            view = viewButton.dataset.view;
            render();
            return;
        }
        const action = event.target.closest('[data-action]');
        if (!action) {
            return;
        }
        if (action.dataset.action === 'today') {
            anchor = new Date();
            render();
        } else if (action.dataset.action === 'clear') {
            selected.clear();
            commit();
            render();
        } else if (action.dataset.action === 'close') {
            close();
        }
    });

    input.addEventListener('input', () => {
        if (internalUpdate || !isOpen) {
            return;
        }
        selected = parseDates(input.value);
        const first = firstSelected();
        if (first) {
            anchor = first;
        }
        render();
    });
}

export function initDatePickers(root = document) {
    root.querySelectorAll('input[data-date-picker]').forEach((input) => {
        if (input.dataset.datePickerReady) {
            return;
        }
        const wrapper = input.closest('[data-date-picker-wrap]');
        const toggle = wrapper?.querySelector('[data-date-picker-toggle]');
        if (!wrapper || !toggle) {
            return;
        }
        input.dataset.datePickerReady = '1';
        createPicker(input, wrapper, toggle);
    });
}
