import Alpine from 'alpinejs';
import { initDatePickers } from './tools/prep-lists/date-picker.js';

/**
 * Interrupteur de l'admin (Visible, Dispo…) : bascule tout de suite, sans recharger la page
 * (la page ne remonte plus en haut). Le formulaire est envoyé normalement si le réseau échoue.
 */
Alpine.data('adminSwitch', (initial, dimRow = false) => ({
    on: initial,
    busy: false,

    async toggle(form) {
        if (this.busy) {
            return;
        }
        this.busy = true;
        const previous = this.on;
        this.on = !this.on;
        this.dim(form);

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                body: new FormData(form),
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            this.on = (await response.json()).on;
            this.dim(form);
        } catch {
            this.on = previous;
            form.submit();
        } finally {
            this.busy = false;
        }
    },

    dim(form) {
        if (dimRow) {
            form.closest('tr, [data-admin-row]')?.classList.toggle('opacity-50', !this.on);
        }
    },
}));

/**
 * Bouton « Supprimer » de l'admin : demande confirmation, supprime puis retire la ligne
 * sans recharger la page. Le formulaire est envoyé normalement si le réseau échoue.
 */
Alpine.data('adminDelete', (question) => ({
    busy: false,

    async remove(form) {
        if (this.busy || !window.confirm(question)) {
            return;
        }
        this.busy = true;
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                body: new FormData(form),
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            form.closest('tr, [data-admin-row]')?.remove();
        } catch {
            form.submit();
        } finally {
            this.busy = false;
        }
    },
}));

window.Alpine = Alpine;

Alpine.start();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initDatePickers());
} else {
    initDatePickers();
}

// Formulaires marqués data-keep-scroll : après l'envoi, la page revient là où on était
// au lieu de remonter tout en haut.
const scrollKey = `scroll:${location.pathname}${location.search}`;
try {
    const saved = sessionStorage.getItem(scrollKey);
    if (saved !== null) {
        sessionStorage.removeItem(scrollKey);
        window.addEventListener('load', () => window.scrollTo(0, Number(saved)));
    }
} catch {
    // Stockage indisponible : la page s'ouvre simplement en haut.
}
document.addEventListener('submit', (event) => {
    if (event.target.closest('[data-keep-scroll]')) {
        try {
            sessionStorage.setItem(scrollKey, String(window.scrollY));
        } catch {
            // Rien à faire.
        }
    }
});
