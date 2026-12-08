/* ==========================================================================
   THEME-SWITCHER (Zentrale Steuerung aller Themen über css/themen.css)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const themaSelect = document.getElementById('thema-auswahl');
    const standardThema = 'tuerkis';

    function themaSetzen(themaName) {
        const zielThema = themaName || standardThema;
        document.body.setAttribute('data-theme', zielThema);
        localStorage.setItem('kik_app_theme', zielThema);
        if (themaSelect && themaSelect.value !== zielThema) {
            themaSelect.value = zielThema;
        }
    }

    window.themaSetzen = themaSetzen;

    const gespeichertesTheme = localStorage.getItem('kik_app_theme') || standardThema;
    themaSetzen(gespeichertesTheme);

    if (themaSelect) {
        themaSelect.addEventListener('change', (e) => {
            themaSetzen(e.target.value);
        });
    }
});