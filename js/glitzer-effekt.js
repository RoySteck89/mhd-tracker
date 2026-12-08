/* ==========================================================================
   GLITZER-EFFEKT-ENGINE (Sauber & performant ohne Layout-Blockaden)
   ========================================================================== */

(function () {
    const ZIEL_SELEKTOR = [
        '.app-header',
        '.erfassungs-karte',
        '.karten-bereich',
        '.auth-karte',
        '.profil-kopfkarte',
        '.profil-stat-box',
        '.admin-statistik-karte',
        '.schaltflaeche-primaer',
        '.schaltflaeche-gruen',
        '.btn-profil-gefahr',
        '.view-switcher',
        '.nav-schaltflaeche',
		'.begruessungs-banner'
    ].join(', ');

    const instanzen = new Map();
    let beobachter = null;
    let intervallId = null;

    function istGlitzerThemaAktiv() {
        if (!document.body) return false;
        const thema = document.body.getAttribute('data-theme') || '';
        return thema.endsWith('-glitzer') || thema === 'glitzer';
    }

    function istSichtbar(el) {
        if (!(el instanceof HTMLElement)) return false;
        if (el.id === 'app-splash-screen' || el.closest('#app-splash-screen')) return false;
        if (el.closest('.ausblenden')) return false;

        const ansicht = el.closest('.app-ansicht');
        if (ansicht && !ansicht.classList.contains('aktiv')) return false;

        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return false;

        const rect = el.getBoundingClientRect();
        return rect.width >= 16 && rect.height >= 16;
    }

    function zeichneVierfachStern(ctx, x, y, groesse, alpha, farbe) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = farbe;

        const armLaenge = groesse;
        const armDicke = Math.max(0.55, groesse * 0.13);

        ctx.beginPath();
        ctx.moveTo(x, y - armLaenge);
        ctx.quadraticCurveTo(x + armDicke, y - armDicke, x + armLaenge, y);
        ctx.quadraticCurveTo(x + armDicke, y + armDicke, x, y + armLaenge);
        ctx.quadraticCurveTo(x - armDicke, y + armDicke, x - armLaenge, y);
        ctx.quadraticCurveTo(x - armDicke, y - armDicke, x, y - armLaenge);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    function zeichneFunkelPunkt(ctx, x, y, radius, alpha, farbe) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = farbe;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function erstelleInstanz(el) {
        if (instanzen.has(el)) return;

        const canvas = document.createElement('canvas');
        canvas.className = 'glitzer-overlay-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        el.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        const farben = ['#FFFFFF', '#FFFBEB', '#FEF9C3', '#F0F9FF'];

        const state = {
            el,
            canvas,
            ctx,
            breite: 0,
            hoehe: 0,
            partikel: [],
            letzteZeit: performance.now(),
            rafId: null
        };

        function groesseBerechnen() {
            const rect = el.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            state.breite = Math.max(1, rect.width);
            state.hoehe = Math.max(1, rect.height);

            if (state.breite < 16 || state.hoehe < 16) {
                state.partikel = [];
                return;
            }

            state.canvas.width = Math.round(state.breite * dpr);
            state.canvas.height = Math.round(state.hoehe * dpr);
            state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const istKlein = state.breite < 130 || state.hoehe < 54;
            const flaeche = state.breite * state.hoehe;
            const anzahl = istKlein
                ? Math.max(2, Math.min(5, Math.round(flaeche / 1700)))
                : Math.max(5, Math.min(14, Math.round(flaeche / 7500)));

            state.partikel = Array.from({ length: anzahl }, () => erstellePartikel(state, istKlein, true));
        }

        function erstellePartikel(st, istKlein, startZufaellig = false) {
            const marginX = Math.min(8, st.breite * 0.12);
            const marginY = Math.min(6, st.hoehe * 0.16);
            const spanX = Math.max(4, st.breite - marginX * 2);
            const spanY = Math.max(4, st.hoehe - marginY * 2);

            const istStern = Math.random() < (istKlein ? 0.28 : 0.36);
            const lebensdauer = 0.28 + Math.random() * 0.38;
            const maxStern = istKlein ? 3.5 : 5.5;
            const minStern = istKlein ? 1.9 : 2.5;

            return {
                x: marginX + Math.random() * spanX,
                y: marginY + Math.random() * spanY,
                alter: startZufaellig ? Math.random() * lebensdauer : 0,
                lebensdauer,
                istStern,
                groesse: istStern
                    ? (minStern + Math.random() * (maxStern - minStern))
                    : (0.7 + Math.random() * 1.0),
                farbe: farben[Math.floor(Math.random() * farben.length)]
            };
        }

        function tick(jetzt) {
            if (!istGlitzerThemaAktiv() || !istSichtbar(el)) {
                state.rafId = null;
                return;
            }

            const dt = Math.min(0.05, (jetzt - state.letzteZeit) / 1000);
            state.letzteZeit = jetzt;

            const istKlein = state.breite < 130 || state.hoehe < 54;
            state.ctx.clearRect(0, 0, state.breite, state.hoehe);

            for (let i = 0; i < state.partikel.length; i++) {
                const p = state.partikel[i];
                p.alter += dt;

                if (p.alter >= p.lebensdauer) {
                    state.partikel[i] = erstellePartikel(state, istKlein, false);
                    continue;
                }

                const fortschritt = p.alter / p.lebensdauer;
                const bogen = Math.sin(fortschritt * Math.PI);
                const alpha = Math.pow(bogen, 1.7) * 0.96;

                if (p.istStern) {
                    const aktuelleGroesse = p.groesse * (0.55 + 0.55 * bogen);
                    zeichneVierfachStern(state.ctx, p.x, p.y, aktuelleGroesse, alpha, p.farbe);
                } else {
                    zeichneFunkelPunkt(state.ctx, p.x, p.y, p.groesse, alpha, p.farbe);
                }
            }

            state.rafId = requestAnimationFrame(tick);
        }

        state.groesseBerechnen = groesseBerechnen;
        state.starten = () => {
            if (!istSichtbar(el)) {
                state.stoppen();
                return;
            }
            groesseBerechnen();
            state.letzteZeit = performance.now();
            if (!state.rafId && istGlitzerThemaAktiv()) {
                state.rafId = requestAnimationFrame(tick);
            }
        };
        state.stoppen = () => {
            if (state.rafId) {
                cancelAnimationFrame(state.rafId);
                state.rafId = null;
            }
            if (state.breite > 0 && state.hoehe > 0) {
                state.ctx.clearRect(0, 0, state.breite, state.hoehe);
            }
        };

        instanzen.set(el, state);
        if (istGlitzerThemaAktiv() && istSichtbar(el)) {
            state.starten();
        }
    }

    function elementeSynchronisieren() {
        const gefundene = document.querySelectorAll(ZIEL_SELEKTOR);
        gefundene.forEach((el) => {
            if (!(el instanceof HTMLElement)) return;
            if (!instanzen.has(el)) {
                erstelleInstanz(el);
            }
        });
    }

    function zustandAnwenden() {
        elementeSynchronisieren();
        const aktiv = istGlitzerThemaAktiv();
        instanzen.forEach((st) => {
            if (aktiv && istSichtbar(st.el)) {
                st.starten();
            } else {
                st.stoppen();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        elementeSynchronisieren();
        zustandAnwenden();

        const bodyObserver = new MutationObserver((mutations) => {
            for (const m of mutations) {
                if (m.attributeName === 'data-theme') {
                    zustandAnwenden();
                    break;
                }
            }
        });
        bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });

        beobachter = new MutationObserver(() => {
            if (istGlitzerThemaAktiv()) {
                zustandAnwenden();
            }
        });
        beobachter.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style']
        });

        window.addEventListener('resize', () => {
            if (istGlitzerThemaAktiv()) {
                zustandAnwenden();
            }
        });

        intervallId = setInterval(() => {
            if (istGlitzerThemaAktiv()) {
                zustandAnwenden();
            }
        }, 1500);
    });

    window.glitzerEffektAktualisieren = zustandAnwenden;
})();