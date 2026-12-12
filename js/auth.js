/* ==========================================================================
   LIZENZ- & AKTIVIERUNGSLOGIK (INKL. TAGESZEIT-BEGRÜSSUNG & SPERRPRÜFUNG)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const ansichtAktivierung = document.getElementById('ansicht-aktivierung');
    const schrittLogin = document.getElementById('auth-schritt-login');
    const schrittCode = document.getElementById('auth-schritt-code');
    const schrittTlReg = document.getElementById('auth-schritt-tl-registrierung');
    const schrittBlReg = document.getElementById('auth-schritt-bl-registrierung');
    const schrittMaReg = document.getElementById('auth-schritt-ma-registrierung');

    const btnLoginAbsenden = document.getElementById('schaltflaeche-login-absenden');
    const btnZuAktivierung = document.getElementById('schaltflaeche-zu-aktivierung');
    const btnZuLogin = document.getElementById('schaltflaeche-zu-login');

    const btnAktivieren = document.getElementById('schaltflaeche-aktivieren');
    const eingabeSchluessel = document.getElementById('eingabe-aktivierungsschluessel');

    const btnTlRegistrieren = document.getElementById('schaltflaeche-tl-registrieren');
    const btnBlRegistrieren = document.getElementById('schaltflaeche-bl-registrieren');
    const btnMaRegistrieren = document.getElementById('schaltflaeche-ma-registrieren');

    const benutzerAnzeige = document.getElementById('benutzer-anzeige');
    const viewSwitcher = document.getElementById('admin-view-switcher');
    const fussNavigation = document.getElementById('fuss-navigation');

    const bearbeitenKarte = document.getElementById('tl-mitarbeiter-bearbeiten-karte');
    const bearbeitenIdInput = document.getElementById('tl-bearbeiten-id');
    const bearbeitenNameInput = document.getElementById('tl-bearbeiten-name');
    const btnMaSpeichern = document.getElementById('schaltflaeche-ma-speichern');
    const btnMaAbbrechen = document.getElementById('schaltflaeche-ma-abbrechen');

    let temporaererLizenzSpeicher = null;

    function istEintragGesperrt(datensatz) {
        if (!datensatz) return false;
        if (datensatz.gesperrt === true || datensatz.ist_gesperrt === true) return true;
        if (datensatz.aktiv === false || datensatz.ist_aktiv === false) return true;
        if (typeof datensatz.status === 'string') {
            const st = datensatz.status.trim().toLowerCase();
            if (st === 'gesperrt' || st === 'deaktiviert' || st === 'inaktiv' || st === 'blocked') {
                return true;
            }
        }
        // Bei eingelösten Nutzer-/Schlüssel-Einträgen wird 'benutzt = false' als deaktiviert/gesperrt gewertet
        if (datensatz.benutzt === false && datensatz.personalnummer) {
            return true;
        }
        return false;
    }

    function wendeThemaAn(themaName) {
        const gewaehltesThema = localStorage.getItem('kik_app_theme') || themaName || 'tuerkis';
        if (typeof window.themaSetzen === 'function') {
            window.themaSetzen(gewaehltesThema);
        } else {
            document.body.setAttribute('data-theme', gewaehltesThema);
            localStorage.setItem('kik_app_theme', gewaehltesThema);
        }
    }

    function alleAppAnsichtenSperren() {
        document.querySelectorAll('.app-ansicht').forEach(ansicht => {
            if (ansicht.id !== 'ansicht-aktivierung') {
                ansicht.classList.remove('aktiv');
                ansicht.classList.add('ausblenden');
                ansicht.style.display = 'none';
            }
        });
        if (fussNavigation) {
            fussNavigation.style.display = 'none';
        }
    }

    function zeigeAuthSchritt(schrittElement) {
        alleAppAnsichtenSperren();

        if (ansichtAktivierung) {
            ansichtAktivierung.classList.remove('ausblenden');
            ansichtAktivierung.classList.add('aktiv');
            ansichtAktivierung.style.display = 'flex';
        }

        [schrittLogin, schrittCode, schrittTlReg, schrittBlReg, schrittMaReg].forEach(el => {
            if (el) {
                el.style.display = 'none';
                el.classList.add('ausblenden');
            }
        });

        if (schrittElement) {
            schrittElement.style.display = 'flex';
            schrittElement.classList.remove('ausblenden');
        }
    }

    function zeigeAktivierung(hinweisMeldung = '') {
        localStorage.removeItem('kik_app_lizenz');
        sessionStorage.removeItem('kik_app_lizenz');
        window.aktuellerBenutzer = null;
        zeigeAuthSchritt(schrittLogin);
        if (benutzerAnzeige) benutzerAnzeige.textContent = 'Nicht angemeldet';
        if (hinweisMeldung) {
            alert(hinweisMeldung);
        }
    }

    if (btnZuAktivierung) {
        btnZuAktivierung.addEventListener('click', () => zeigeAuthSchritt(schrittCode));
    }
    if (btnZuLogin) {
        btnZuLogin.addEventListener('click', () => zeigeAuthSchritt(schrittLogin));
    }

    if (btnLoginAbsenden) {
        btnLoginAbsenden.addEventListener('click', async () => {
            const persnrInput = document.getElementById('login-persnr');
            const pinInput = document.getElementById('login-pin');

            const personalnummer = persnrInput ? persnrInput.value.trim() : '';
            const pin = pinInput ? pinInput.value.trim() : '';

            if (!personalnummer || !pin) {
                alert('Bitte Personalnummer und PIN eingeben.');
                return;
            }

            try {
                if (!window.supabaseVerbindung || !window.supabaseVerbindung.client) {
                    alert('Datenbankverbindung nicht bereit.');
                    return;
                }

                const { data, error } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .select('*')
                    .eq('personalnummer', personalnummer)
                    .eq('pin', pin);

                if (error || !data || data.length === 0) {
                    alert('Ungültige Personalnummer oder falscher PIN!');
                    return;
                }

                const lizenz = data[0];

                if (istEintragGesperrt(lizenz)) {
                    alert('Dieser Zugang ist gesperrt oder deaktiviert. Bitte wende dich an die Leitung oder den Admin.');
                    return;
                }

                const aktivesThema = localStorage.getItem('kik_app_theme') || lizenz.thema || 'tuerkis';

                const lizenzInfo = {
                    id: lizenz.id,
                    name: lizenz.bezeichnung || 'Benutzer',
                    rolle: lizenz.rolle,
                    filiale_id: lizenz.filiale_id || '',
                    bezirk_id: lizenz.bezirk_id || null,
                    personalnummer: lizenz.personalnummer,
                    pin: lizenz.pin,
                    schluessel: lizenz.schluessel_code,
                    thema: aktivesThema
                };

                sessionStorage.setItem('kik_app_lizenz', JSON.stringify(lizenzInfo));
                sessionStorage.removeItem('kik_aktive_ansicht');

                if (persnrInput) persnrInput.value = '';
                if (pinInput) pinInput.value = '';

                alert(`Erfolgreich angemeldet als: ${lizenzInfo.name} (${lizenzInfo.rolle})`);
                initialisiereAppSession(lizenzInfo);

            } catch (err) {
                console.error('Login-Fehler:', err);
                alert('Fehler bei der Anmeldung: ' + err.message);
            }
        });
    }

    async function pruefeAktivierung() {
        localStorage.removeItem('kik_app_lizenz');
        const gespeicherteLizenz = sessionStorage.getItem('kik_app_lizenz');

        if (!gespeicherteLizenz) {
            zeigeAktivierung();
            return;
        }

        try {
            const lizenzData = JSON.parse(gespeicherteLizenz);
            if (!lizenzData || !lizenzData.rolle) {
                throw new Error('Ungültige Lizenz-Struktur im Speicher.');
            }

            if (lizenzData.id && window.supabaseVerbindung && window.supabaseVerbindung.client) {
                const { data, error } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .select('*')
                    .eq('id', lizenzData.id)
                    .limit(1);

                if (!error && data && data.length > 0 && istEintragGesperrt(data[0])) {
                    zeigeAktivierung('Dein Zugang wurde gesperrt oder deaktiviert.');
                    return;
                }
            }

            initialisiereAppSession(lizenzData);
        } catch (err) {
            console.error('Fehler beim Laden der Session, setze zurück:', err);
            sessionStorage.removeItem('kik_app_lizenz');
            zeigeAktivierung();
        }
    }

    if (btnAktivieren) {
        btnAktivieren.addEventListener('click', async () => {
            const schluesselCode = eingabeSchluessel ? eingabeSchluessel.value.trim() : '';

            if (!schluesselCode) {
                alert('Bitte gib einen Aktivierungsschlüssel ein.');
                return;
            }

            try {
                if (!window.keyManager) {
                    alert('KeyManager nicht bereit.');
                    return;
                }

                const ergebnis = await window.keyManager.pruefeKey(schluesselCode);

                if (!ergebnis.gueltig) {
                    alert(ergebnis.fehler);
                    return;
                }

                const lizenz = ergebnis.lizenz;
                if (istEintragGesperrt(lizenz)) {
                    alert('Dieser Aktivierungsschlüssel ist gesperrt oder deaktiviert.');
                    return;
                }

                temporaererLizenzSpeicher = lizenz;

                if (lizenz.rolle === 'Teamleitung') {
                    zeigeAuthSchritt(schrittTlReg);
                    return;
                }

                if (lizenz.rolle === 'Bezirksleitung') {
                    zeigeAuthSchritt(schrittBlReg);
                    return;
                }

                if (lizenz.rolle === 'Mitarbeiter') {
                    zeigeAuthSchritt(schrittMaReg);
                    return;
                }

            } catch (err) {
                console.error('Aktivierungsfehler:', err);
                alert('Fehler bei der Aktivierung: ' + err.message);
            }
        });
    }

    if (btnTlRegistrieren) {
        btnTlRegistrieren.addEventListener('click', async () => {
            const filialnummerEl = document.getElementById('tl-reg-filialnummer');
            const standortEl = document.getElementById('tl-reg-standort');
            const nameEl = document.getElementById('tl-reg-name');
            const personalnummerEl = document.getElementById('tl-reg-persnr');
            const pinEl = document.getElementById('tl-reg-pin');

            const filialnummer = filialnummerEl ? filialnummerEl.value.trim().replace(/^FIL-/i, '') : '';
            const standort = standortEl ? standortEl.value.trim() : '';
            const name = nameEl ? nameEl.value.trim() : '';
            const personalnummer = personalnummerEl ? personalnummerEl.value.trim() : '';
            const pin = pinEl ? pinEl.value.trim() : '';

            if (!filialnummer || !standort || !name || !personalnummer || !pin) {
                alert('Bitte fülle Filialnummer, Standort, Name, Personalnummer und PIN aus.');
                return;
            }

            if (personalnummer.length !== 6) {
                alert('Die Personalnummer muss genau 6-stellig sein.');
                return;
            }

            if (pin.length !== 4) {
                alert('Die PIN muss genau 4-stellig sein.');
                return;
            }

            const vollerFilialName = `${filialnummer} ${standort}`;
            const aktivesThema = localStorage.getItem('kik_app_theme') || 'tuerkis';
            const bezirkId = temporaererLizenzSpeicher && temporaererLizenzSpeicher.bezirk_id
                ? temporaererLizenzSpeicher.bezirk_id
                : null;

            try {
                const { data: bestehendeFiliale } = await window.supabaseVerbindung.client
                    .from('filialen')
                    .select('id')
                    .eq('filial_code', filialnummer);

                if (bestehendeFiliale && bestehendeFiliale.length > 0) {
                    alert(`Die Filialnummer "${filialnummer}" ist bereits im System registriert!`);
                    return;
                }

                const filialePayload = { name: standort, filial_code: filialnummer };
                if (bezirkId) filialePayload.bezirk_id = bezirkId;

                const { error: filialeError } = await window.supabaseVerbindung.client
                    .from('filialen')
                    .insert([filialePayload]);

                if (filialeError) throw filialeError;

                const mitarbeiterKeyCode = window.keyManager.generiereSicherenKey();
                const maKeyPayload = {
                    schluessel_code: mitarbeiterKeyCode,
                    bezeichnung: `Mitarbeiter-Key für ${vollerFilialName}`,
                    rolle: 'Mitarbeiter',
                    filiale_id: filialnummer,
                    ist_einmalig: false,
                    benutzt: false,
                    thema: aktivesThema
                };
                if (bezirkId) maKeyPayload.bezirk_id = bezirkId;

                const { error: maKeyError } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .insert([maKeyPayload]);

                if (maKeyError) throw maKeyError;

                if (temporaererLizenzSpeicher && temporaererLizenzSpeicher.id && temporaererLizenzSpeicher.ist_einmalig) {
                    await window.keyManager.loeseEinmalKeyEin(temporaererLizenzSpeicher.id);
                }

                const tlPayload = {
                    schluessel_code: window.keyManager.generiereSicherenKey(),
                    bezeichnung: name,
                    rolle: 'Teamleitung',
                    filiale_id: filialnummer,
                    ist_einmalig: false,
                    benutzt: true,
                    personalnummer: personalnummer,
                    pin: pin,
                    thema: aktivesThema
                };
                if (bezirkId) tlPayload.bezirk_id = bezirkId;

                const { data: tlInsertData, error: tlInsertError } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .insert([tlPayload])
                    .select();

                if (tlInsertError) throw tlInsertError;

                const lizenzInfo = {
                    id: tlInsertData && tlInsertData[0] ? tlInsertData[0].id : undefined,
                    name: name,
                    rolle: 'Teamleitung',
                    filiale_id: filialnummer,
                    filialname: vollerFilialName,
                    bezirk_id: bezirkId,
                    personalnummer: personalnummer,
                    pin: pin,
                    thema: aktivesThema
                };

                sessionStorage.setItem('kik_app_lizenz', JSON.stringify(lizenzInfo));
                sessionStorage.removeItem('kik_aktive_ansicht');
                alert(`Filiale "${vollerFilialName}" (Filial-Nr. ${filialnummer}) erfolgreich eingerichtet!`);
                initialisiereAppSession(lizenzInfo);

            } catch (err) {
                console.error('Fehler bei der Filial-Registrierung:', err);
                alert('Fehler bei der Einrichtung: ' + err.message);
            }
        });
    }

    if (btnBlRegistrieren) {
        btnBlRegistrieren.addEventListener('click', async () => {
            const nameEl = document.getElementById('bl-reg-name');
            const personalnummerEl = document.getElementById('bl-reg-persnr');
            const pinEl = document.getElementById('bl-reg-pin');

            const name = nameEl ? nameEl.value.trim() : '';
            const personalnummer = personalnummerEl ? personalnummerEl.value.trim() : '';
            const pin = pinEl ? pinEl.value.trim() : '';

            if (!name || !personalnummer || !pin) {
                alert('Bitte fülle alle Felder aus.');
                return;
            }

            const aktivesThema = localStorage.getItem('kik_app_theme') || 'tuerkis';
            const bezirkId = temporaererLizenzSpeicher && temporaererLizenzSpeicher.bezirk_id
                ? temporaererLizenzSpeicher.bezirk_id
                : null;

            try {
                if (temporaererLizenzSpeicher && temporaererLizenzSpeicher.id && temporaererLizenzSpeicher.ist_einmalig) {
                    await window.keyManager.loeseEinmalKeyEin(temporaererLizenzSpeicher.id);
                }

                const blPayload = {
                    schluessel_code: window.keyManager.generiereSicherenKey(),
                    bezeichnung: name,
                    rolle: 'Bezirksleitung',
                    ist_einmalig: false,
                    benutzt: true,
                    personalnummer: personalnummer,
                    pin: pin,
                    thema: aktivesThema
                };
                if (bezirkId) blPayload.bezirk_id = bezirkId;

                const { data: blInsertData, error: blInsertError } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .insert([blPayload])
                    .select();

                if (blInsertError) throw blInsertError;

                const lizenzInfo = {
                    id: blInsertData && blInsertData[0] ? blInsertData[0].id : undefined,
                    name: name,
                    rolle: 'Bezirksleitung',
                    bezirk_id: bezirkId,
                    personalnummer: personalnummer,
                    pin: pin,
                    thema: aktivesThema
                };

                sessionStorage.setItem('kik_app_lizenz', JSON.stringify(lizenzInfo));
                sessionStorage.removeItem('kik_aktive_ansicht');
                alert(`Bezirksleitung "${name}" erfolgreich eingerichtet!`);
                initialisiereAppSession(lizenzInfo);

            } catch (err) {
                console.error('Fehler bei der BL-Registrierung:', err);
                alert('Fehler: ' + err.message);
            }
        });
    }

    if (btnMaRegistrieren) {
        btnMaRegistrieren.addEventListener('click', async () => {
            const nameEl = document.getElementById('ma-reg-name');
            const personalnummerEl = document.getElementById('ma-reg-persnr');
            const pinEl = document.getElementById('ma-reg-pin');

            const name = nameEl ? nameEl.value.trim() : '';
            const personalnummer = personalnummerEl ? personalnummerEl.value.trim() : '';
            const pin = pinEl ? pinEl.value.trim() : '';

            if (!name || !personalnummer || !pin) {
                alert('Bitte fülle alle Felder aus.');
                return;
            }

            if (personalnummer.length !== 6) {
                alert('Die Personalnummer muss genau 6-stellig sein.');
                return;
            }

            if (pin.length !== 4) {
                alert('Die PIN muss genau 4-stellig sein.');
                return;
            }

            const aktivesThema = localStorage.getItem('kik_app_theme') || 'tuerkis';
            let neuerEintragId = undefined;

            try {
                if (!window.supabaseVerbindung || !window.supabaseVerbindung.client) {
                    alert('Datenbankverbindung nicht bereit.');
                    return;
                }

                if (temporaererLizenzSpeicher) {
                    const neuerPersönlicherCode = window.keyManager.generiereSicherenKey();
                    const maPayload = {
                        schluessel_code: neuerPersönlicherCode,
                        bezeichnung: name,
                        rolle: 'Mitarbeiter',
                        filiale_id: temporaererLizenzSpeicher.filiale_id,
                        ist_einmalig: true,
                        benutzt: true,
                        personalnummer: personalnummer,
                        pin: pin,
                        thema: aktivesThema
                    };
                    if (temporaererLizenzSpeicher.bezirk_id) {
                        maPayload.bezirk_id = temporaererLizenzSpeicher.bezirk_id;
                    }

                    const { data: insertData, error } = await window.supabaseVerbindung.client
                        .from('lizenz_schluessel')
                        .insert([maPayload])
                        .select();

                    if (error) throw error;
                    if (insertData && insertData[0]) neuerEintragId = insertData[0].id;
                }

                const lizenzInfo = {
                    id: neuerEintragId,
                    name: name,
                    rolle: 'Mitarbeiter',
                    filiale_id: temporaererLizenzSpeicher ? temporaererLizenzSpeicher.filiale_id : '',
                    bezirk_id: temporaererLizenzSpeicher ? temporaererLizenzSpeicher.bezirk_id || null : null,
                    personalnummer: personalnummer,
                    pin: pin,
                    schluessel: temporaererLizenzSpeicher ? temporaererLizenzSpeicher.schluessel_code : '',
                    thema: aktivesThema
                };

                sessionStorage.setItem('kik_app_lizenz', JSON.stringify(lizenzInfo));
                sessionStorage.removeItem('kik_aktive_ansicht');
                alert(`Mitarbeiter-Profil "${name}" erfolgreich eingerichtet!`);
                initialisiereAppSession(lizenzInfo);

            } catch (err) {
                console.error('Fehler bei der Mitarbeiter-Registrierung:', err);
                alert('Fehler: ' + err.message);
            }
        });
    }

    function initialisiereAppSession(lizenz) {
        window.aktuellerBenutzer = lizenz;
        window.aktiveSimulierteRolle = lizenz.rolle;

        if (benutzerAnzeige) {
            benutzerAnzeige.innerHTML = `👑 <strong>${lizenz.name}</strong> (${lizenz.rolle})`;
        }

        const begruessungsText = document.getElementById('begruessungs-text');
        const begruessungsEmoji = document.getElementById('begruessungs-emoji');
        if (begruessungsText && lizenz.name) {
            const stunde = new Date().getHours();
            let gruessung = 'Guten Abend';
            let emoji = '🌙';

            if (stunde >= 5 && stunde < 11) {
                gruessung = 'Guten Morgen';
                emoji = '☀️';
            } else if (stunde >= 11 && stunde < 14) {
                gruessung = 'Mahlzeit';
                emoji = '🍽️';
            } else if (stunde >= 14 && stunde < 18) {
                gruessung = 'Schönen Nachmittag';
                emoji = '☕';
            }

            begruessungsText.textContent = `${gruessung}, ${lizenz.name}!`;
            if (begruessungsEmoji) {
                begruessungsEmoji.textContent = emoji;
            }
        }

        if (ansichtAktivierung) {
            ansichtAktivierung.style.display = 'none';
            ansichtAktivierung.classList.remove('aktiv');
            ansichtAktivierung.classList.add('ausblenden');
        }

        if (fussNavigation) {
            fussNavigation.style.display = 'flex';
        }

        oberflaecheAnRolleAnpassen(lizenz.rolle);

        let gemerkteAnsicht = sessionStorage.getItem('kik_aktive_ansicht') || 'ansicht-startseite';
        const wirksameRolle = window.aktiveSimulierteRolle || lizenz.rolle;

        // Bezirksleitung darf keinen Barcode-Scanner / keine Artikel-Erfassung nutzen
        if (wirksameRolle === 'Bezirksleitung' && gemerkteAnsicht === 'ansicht-suche') {
            gemerkteAnsicht = 'ansicht-startseite';
            sessionStorage.setItem('kik_aktive_ansicht', gemerkteAnsicht);
        }

        const ansichten = document.querySelectorAll('.app-ansicht');
        ansichten.forEach(ansicht => {
            if (ansicht.id === 'ansicht-aktivierung') return;
            if (ansicht.id === gemerkteAnsicht) {
                ansicht.classList.remove('ausblenden');
                ansicht.classList.add('aktiv');
                ansicht.style.display = 'flex';
            } else {
                ansicht.classList.remove('aktiv');
                ansicht.classList.add('ausblenden');
                ansicht.style.display = 'none';
            }
        });

        const navSchaltflaechen = document.querySelectorAll('.nav-schaltflaeche');
        navSchaltflaechen.forEach(btn => {
            if (btn.getAttribute('data-ziel') === gemerkteAnsicht) {
                btn.classList.add('aktiv');
            } else {
                btn.classList.remove('aktiv');
            }
        });

        wendeThemaAn(lizenz.thema || 'tuerkis');

        if (wirksameRolle !== 'Bezirksleitung') {
            if (typeof window.aktiveFilialArtikelLaden === 'function') {
                window.aktiveFilialArtikelLaden();
            }
            if (typeof window.artikelLaden === 'function') {
                window.artikelLaden();
            }
        }

        if (lizenz.rolle === 'Bezirksleitung' || wirksameRolle === 'Bezirksleitung') {
            if (typeof window.blFilialenLaden === 'function') {
                window.blFilialenLaden();
            }
        }

        if (lizenz.rolle === 'Teamleitung') {
            teamleiterDashboardLaden(lizenz.filiale_id);
            teamleiterMitarbeiterLaden(lizenz.filiale_id);
        }

        if (lizenz.rolle === 'Master-Admin' && viewSwitcher) {
            viewSwitcher.classList.remove('ausblenden');
            viewSwitcher.style.display = 'inline-block';
            viewSwitcher.value = 'Master-Admin';

            if (!viewSwitcher.dataset.bound) {
                viewSwitcher.dataset.bound = 'true';
                viewSwitcher.addEventListener('change', (e) => {
                    const gewaehlteRolle = e.target.value;
                    window.aktiveSimulierteRolle = gewaehlteRolle;
                    oberflaecheAnRolleAnpassen(gewaehlteRolle);
                });
            }
        }
    }

    async function teamleiterDashboardLaden(filialId) {
        const keyAnzeige = document.getElementById('tl-mitarbeiter-key-anzeige');
        const kopierBtn = document.getElementById('schaltflaeche-tl-key-kopieren');
        const qrBild = document.querySelector('.qr-code-bild');
        const btnQrDrucken = document.getElementById('schaltflaeche-tl-qr-drucken');

        if (!keyAnzeige) return;
        keyAnzeige.textContent = 'Lade Code...';

        if (!filialId) {
            keyAnzeige.textContent = 'Keine Filiale zugewiesen';
            return;
        }

        if (!window.supabaseVerbindung || !window.supabaseVerbindung.client) {
            keyAnzeige.textContent = 'Datenbank nicht verbunden';
            return;
        }

        try {
            const sauberFilialId = filialId.toString().trim();
            const schluessel = await window.supabaseVerbindung.datenAbrufen('lizenz_schluessel');

            let maKey = schluessel.find(k =>
                k.filiale_id &&
                k.filiale_id.toString().trim().toLowerCase() === sauberFilialId.toLowerCase() &&
                k.rolle === 'Mitarbeiter' &&
                !k.ist_einmalig
            );

            if (!maKey) {
                const neuerKeyCode = window.keyManager.generiereSicherenKey();
                const aktivesThema = localStorage.getItem('kik_app_theme') || 'tuerkis';

                const { data: neuerKeyData, error: insertError } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .insert([{
                        schluessel_code: neuerKeyCode,
                        bezeichnung: `Mitarbeiter-Key für ${sauberFilialId}`,
                        rolle: 'Mitarbeiter',
                        filiale_id: sauberFilialId,
                        ist_einmalig: false,
                        benutzt: false,
                        thema: aktivesThema
                    }])
                    .select();

                if (!insertError && neuerKeyData && neuerKeyData.length > 0) {
                    maKey = neuerKeyData[0];
                } else {
                    maKey = { schluessel_code: neuerKeyCode };
                }
            }

            const aktuellerCode = maKey.schluessel_code;
            keyAnzeige.textContent = aktuellerCode;

            const basisUrl = window.location.origin + window.location.pathname;
            const magischeUrl = `${basisUrl}?key=${encodeURIComponent(aktuellerCode)}`;
            const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(magischeUrl)}`;

            if (qrBild) {
                qrBild.src = qrApiUrl;
            }

            if (kopierBtn) {
                kopierBtn.onclick = () => {
                    navigator.clipboard.writeText(aktuellerCode);
                    alert(`Mitarbeiter-Key kopiert:\n${aktuellerCode}`);
                };
            }

            if (btnQrDrucken) {
                btnQrDrucken.onclick = () => {
                    const printWindow = window.open('', '_blank');
                    printWindow.document.write(`
                        <html>
                        <head>
                            <title>MHD Scanner-App - QR-Code Aushang (${sauberFilialId})</title>
                            <style>
                                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; color: #0F766E; }
                                h1 { font-size: 28px; margin-bottom: 10px; }
                                p { font-size: 18px; color: #555; margin-bottom: 20px; }
                                .key-hinweis { font-family: monospace; font-size: 20px; font-weight: bold; background: #F1F5F9; padding: 10px 20px; border-radius: 8px; display: inline-block; margin-bottom: 25px; color: #0F172A; }
                                .qr-box { border: 3px dashed #0F766E; display: inline-block; padding: 25px; border-radius: 12px; background: #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
                                img { width: 260px; height: 260px; }
                                .footer { margin-top: 40px; font-size: 15px; font-weight: bold; color: #333; }
                            </style>
                        </head>
                        <body>
                            <h1>MHD Scanner-App – Filiale ${sauberFilialId}</h1>
                            <p>Scanne diesen QR-Code mit deiner Smartphone-Kamera. Dein Filial-Key wird automatisch eingetragen!</p>
                            <div class="key-hinweis">Filial-Key: ${aktuellerCode}</div><br>
                            <div class="qr-box">
                                <img src="${qrApiUrl}" alt="App QR-Code">
                            </div>
                            <div class="footer">Einfach mit Name, Personalnummer & PIN registrieren</div>
                            <script>
                                window.onload = function() { window.print(); };
                            </script>
                        </body>
                        </html>
                    `);
                    printWindow.document.close();
                };
            }

        } catch (err) {
            console.error('Fehler beim Laden/Erstellen des Mitarbeiter-Keys:', err);
            keyAnzeige.textContent = 'Fehler beim Laden';
        }
    }

    async function teamleiterMitarbeiterLaden(filialId) {
        const listeBehaelter = document.getElementById('behaelter-tl-mitarbeiter-liste');
        if (!listeBehaelter) return;

        listeBehaelter.innerHTML = '<div class="lade-text">Lade Mitarbeiter...</div>';

        if (!filialId) {
            listeBehaelter.innerHTML = '<div class="liste-karte" style="justify-content: center; color: #6C757D;">Keine Filial-ID für diesen Teamleiter hinterlegt.</div>';
            return;
        }

        try {
            const schluessel = await window.supabaseVerbindung.datenAbrufen('lizenz_schluessel');
            const saubereFilialId = filialId.toString().trim().toLowerCase();

            const eingelösteKeys = schluessel.filter(k => {
                const kFiliale = k.filiale_id ? k.filiale_id.toString().trim().toLowerCase() : '';
                return kFiliale === saubereFilialId && k.rolle === 'Mitarbeiter' && k.ist_einmalig === true;
            });

            if (eingelösteKeys.length === 0) {
                listeBehaelter.innerHTML = '<div class="liste-karte" style="justify-content: center; color: #6C757D;">Noch keine Mitarbeiter in dieser Filiale registriert.</div>';
                return;
            }

            listeBehaelter.innerHTML = '';
            eingelösteKeys.forEach(item => {
                const saubererName = (item.bezeichnung || 'Mitarbeiter').replace(/\s*\([^)]*\)/g, '').trim();
                const gesperrt = istEintragGesperrt(item);

                const el = document.createElement('div');
                el.className = 'liste-karte';
                el.innerHTML = `
                    <div>
                        <div class="liste-karte-titel">${saubererName} ${gesperrt ? '<span style="color:#DC2626; font-size:0.75rem;">(Gesperrt)</span>' : ''}</div>
                        <div class="liste-karte-untertitel" style="font-size: 0.8rem; color: #6C757D;">Personalnummer: ${item.personalnummer || '---'}</div>
                    </div>
                    <div style="display: flex; gap: 6px;">
                        <button class="btn-aktions-bearbeiten btn-ma-sperren" data-id="${item.id}" data-gesperrt="${gesperrt ? '1' : '0'}">${gesperrt ? '🔓 Entsperren' : '🔒 Sperren'}</button>
                        <button class="btn-aktions-bearbeiten btn-ma-bearbeiten" data-id="${item.id}" data-name="${saubererName}">✏️ Bearbeiten</button>
                        <button class="btn-aktions-loeschen btn-ma-loeschen" data-id="${item.id}">🗑️ Löschen</button>
                    </div>
                `;
                listeBehaelter.appendChild(el);
            });

            document.querySelectorAll('.btn-ma-sperren').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.target.getAttribute('data-id');
                    const istAktuellGesperrt = e.target.getAttribute('data-gesperrt') === '1';
                    const neuerStatus = !istAktuellGesperrt;
                    const { error } = await window.supabaseVerbindung.client
                        .from('lizenz_schluessel')
                        .update({ benutzt: neuerStatus })
                        .eq('id', id);

                    if (!error) {
                        const lizenz = JSON.parse(sessionStorage.getItem('kik_app_lizenz'));
                        teamleiterMitarbeiterLaden(lizenz.filiale_id);
                    } else {
                        alert('Fehler beim Aktualisieren des Status: ' + error.message);
                    }
                });
            });

            document.querySelectorAll('.btn-ma-bearbeiten').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.target.getAttribute('data-id');
                    const name = e.target.getAttribute('data-name');

                    if (bearbeitenKarte && bearbeitenIdInput && bearbeitenNameInput) {
                        bearbeitenIdInput.value = id;
                        bearbeitenNameInput.value = name;
                        bearbeitenKarte.classList.remove('ausblenden');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                });
            });

            document.querySelectorAll('.btn-ma-loeschen').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.target.getAttribute('data-id');
                    if (confirm('Mitarbeiter wirklich aus der Filiale entfernen?')) {
                        const { error } = await window.supabaseVerbindung.client
                            .from('lizenz_schluessel')
                            .delete()
                            .eq('id', id);

                        if (!error) {
                            alert('Mitarbeiter erfolgreich entfernt.');
                            const lizenz = JSON.parse(sessionStorage.getItem('kik_app_lizenz'));
                            teamleiterMitarbeiterLaden(lizenz.filiale_id);
                        } else {
                            alert('Fehler beim Löschen: ' + error.message);
                        }
                    }
                });
            });

        } catch (err) {
            console.error('Fehler beim Laden der Mitarbeiter:', err);
            listeBehaelter.innerHTML = '<div style="color: #DC3545; text-align: center;">Fehler beim Laden der Mitarbeiter.</div>';
        }
    }

    const tlTeamTabBtn = document.getElementById('nav-btn-tl-team');
    if (tlTeamTabBtn) {
        tlTeamTabBtn.addEventListener('click', () => {
            const gespeicherteLizenz = sessionStorage.getItem('kik_app_lizenz');
            if (gespeicherteLizenz) {
                try {
                    const lizenz = JSON.parse(gespeicherteLizenz);
                    if (lizenz.rolle === 'Teamleitung' && lizenz.filiale_id) {
                        teamleiterMitarbeiterLaden(lizenz.filiale_id);
                    }
                } catch (e) {
                    console.error('Fehler beim Laden der Team-Ansicht:', e);
                }
            }
        });
    }

    if (btnMaSpeichern) {
        btnMaSpeichern.addEventListener('click', async () => {
            const id = bearbeitenIdInput.value;
            const neuerName = bearbeitenNameInput.value.trim();

            if (!neuerName) {
                alert('Bitte gib einen Namen ein.');
                return;
            }

            try {
                const { error } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .update({ bezeichnung: neuerName })
                    .eq('id', id);

                if (error) throw error;

                alert('Mitarbeiter erfolgreich aktualisiert!');
                if (bearbeitenKarte) bearbeitenKarte.classList.add('ausblenden');

                const lizenz = JSON.parse(sessionStorage.getItem('kik_app_lizenz'));
                teamleiterMitarbeiterLaden(lizenz.filiale_id);

            } catch (err) {
                alert('Fehler beim Speichern: ' + err.message);
            }
        });
    }

    if (btnMaAbbrechen) {
        btnMaAbbrechen.addEventListener('click', () => {
            if (bearbeitenKarte) bearbeitenKarte.classList.add('ausblenden');
        });
    }

    function oberflaecheAnRolleAnpassen(rolle) {
        const scannerBereich = document.getElementById('bereich-mitarbeiter-scanner');
        const adminZentrale = document.getElementById('bereich-admin-zentrale');
        const blZentrale = document.getElementById('bereich-bl-zentrale');
        const tlZentrale = document.getElementById('bereich-teamleiter-zentrale');

        const adminTabBtn = document.getElementById('nav-btn-admin');
        const tlTeamTabBtn = document.getElementById('nav-btn-tl-team');
        const blFilialenTabBtn = document.getElementById('nav-btn-bl-filialen');
        const sucheTabBtn = document.querySelector('[data-ziel="ansicht-suche"]');

        if (scannerBereich) { scannerBereich.style.display = 'none'; scannerBereich.classList.add('ausblenden'); }
        if (adminZentrale) { adminZentrale.style.display = 'none'; adminZentrale.classList.add('ausblenden'); }
        if (blZentrale) { blZentrale.style.display = 'none'; blZentrale.classList.add('ausblenden'); }
        if (tlZentrale) { tlZentrale.style.display = 'none'; tlZentrale.classList.add('ausblenden'); }

        if (adminTabBtn) { adminTabBtn.style.display = 'none'; adminTabBtn.classList.add('ausblenden'); }
        if (tlTeamTabBtn) { tlTeamTabBtn.style.display = 'none'; tlTeamTabBtn.classList.add('ausblenden'); }
        if (blFilialenTabBtn) { blFilialenTabBtn.style.display = 'none'; blFilialenTabBtn.classList.add('ausblenden'); }
        if (sucheTabBtn) { sucheTabBtn.style.display = 'flex'; sucheTabBtn.classList.remove('ausblenden'); }

        const zielRolle = window.aktiveSimulierteRolle || rolle;

        if (zielRolle === 'Master-Admin') {
            if (adminZentrale) { adminZentrale.style.display = 'block'; adminZentrale.classList.remove('ausblenden'); }
            if (adminTabBtn) { adminTabBtn.style.display = 'flex'; adminTabBtn.classList.remove('ausblenden'); }
        } else if (zielRolle === 'Bezirksleitung') {
            if (blZentrale) { blZentrale.style.display = 'block'; blZentrale.classList.remove('ausblenden'); }
            if (blFilialenTabBtn) { blFilialenTabBtn.style.display = 'flex'; blFilialenTabBtn.classList.remove('ausblenden'); }
            if (sucheTabBtn) { sucheTabBtn.style.display = 'none'; sucheTabBtn.classList.add('ausblenden'); }
            if (typeof window.blFilialenLaden === 'function') {
                window.blFilialenLaden();
            }
        } else if (zielRolle === 'Teamleitung') {
            if (tlZentrale) { tlZentrale.style.display = 'block'; tlZentrale.classList.remove('ausblenden'); }
            if (scannerBereich) { scannerBereich.style.display = 'block'; scannerBereich.classList.remove('ausblenden'); }
            if (tlTeamTabBtn) { tlTeamTabBtn.style.display = 'flex'; tlTeamTabBtn.classList.remove('ausblenden'); }
        } else {
            if (scannerBereich) { scannerBereich.style.display = 'block'; scannerBereich.classList.remove('ausblenden'); }
        }

        if (fussNavigation) {
            fussNavigation.style.display = 'flex';
        }
    }

    pruefeAktivierung();
});