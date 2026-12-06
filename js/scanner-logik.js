/* ==========================================================================
   NAME-FIRST ERFASSUNGS-, LIVE-SUCHE & SPEICHER-LOGIK (OHNE BARCODE)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const artikelNameInput = document.getElementById('eingabe-artikelname');
    const mhdInput = document.getElementById('eingabe-mhd');
    const kategorieSelect = document.getElementById('eingabe-kategorie');
    const speichernButton = document.getElementById('schaltflaeche-mhd-speichern');
    const resetButton = document.getElementById('schaltflaeche-erfassung-reset');
    const aktiveArtikelBehaelter = document.getElementById('behälter-aktive-artikel');

    // Autovervollständigungs-Box für Artikelnamen dynamisch erstellen
    let vorschlagBox = document.getElementById('artikel-vorschlaege-box');
    if (!vorschlagBox && artikelNameInput && artikelNameInput.parentNode) {
        artikelNameInput.parentNode.style.position = 'relative';
        vorschlagBox = document.createElement('div');
        vorschlagBox.id = 'artikel-vorschlaege-box';
        vorschlagBox.style.cssText = 'position: absolute; top: 100%; left: 0; right: 0; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 0 0 8px 8px; max-height: 180px; overflow-y: auto; z-index: 1000; box-shadow: 0 4px 6px rgba(0,0,0,0.1); display: none;';
        artikelNameInput.parentNode.appendChild(vorschlagBox);
    }

    function istAngemeldet() {
        const session = sessionStorage.getItem('kik_app_lizenz');
        if (!session) return false;
        try {
            const daten = JSON.parse(session);
            return Boolean(daten && daten.rolle);
        } catch (e) {
            return false;
        }
    }

    // Eingabefelder mit sauberem Styling und Schutz vor Tastatur-Autokorrektur versehen
    [artikelNameInput, mhdInput].forEach(el => {
        if (el) {
            el.style.width = '100%';
            el.style.boxSizing = 'border-box';
            el.style.padding = '12px';
            el.style.fontSize = '1rem';
            el.style.border = '1px solid #CBD5E1';
            el.style.borderRadius = '8px';
            el.style.background = '#F8FAFC';
            el.style.outline = 'none';

            el.setAttribute('type', 'search');
            el.setAttribute('autocomplete', 'off');
            el.setAttribute('autocorrect', 'off');
            el.setAttribute('autocapitalize', 'off');
            el.setAttribute('spellcheck', 'false');
            el.setAttribute('data-lpignore', 'true');
            el.setAttribute('data-1p-ignore', 'true');
        }
    });

    // LIVE-SUCHE / AUTOVERVOLLSTÄNDIGUNG FÜR ARTIKELNAMEN
    if (artikelNameInput) {
        artikelNameInput.addEventListener('input', async (e) => {
            const eingabe = e.target.value.trim();
            
            if (eingabe.length < 2) {
                if (vorschlagBox) vorschlagBox.style.display = 'none';
                return;
            }

            if (!window.supabaseVerbindung || !window.supabaseVerbindung.client) return;

            try {
                const { data, error } = await window.supabaseVerbindung.client
                    .from('artikel')
                    .select('id, artikelname, kategorie')
                    .ilike('artikelname', `%${eingabe}%`)
                    .limit(5);

                if (error || !data || data.length === 0) {
                    if (vorschlagBox) vorschlagBox.style.display = 'none';
                    return;
                }

                vorschlagBox.innerHTML = '';
                data.forEach(item => {
                    const div = document.createElement('div');
                    div.style.cssText = 'padding: 10px 12px; cursor: pointer; border-bottom: 1px solid #F1F5F9; font-size: 0.9rem; color: #1E293B; background: #FFFFFF; display: flex; justify-content: space-between; align-items: center;';
                    div.innerHTML = `<span><strong>${item.artikelname}</strong></span> <span style="font-size: 0.75rem; color: #0D9488; background: #F0FDFA; padding: 2px 6px; border-radius: 4px;">${item.kategorie || 'Süßigkeiten'}</span>`;
                    
                    div.addEventListener('mouseover', () => div.style.background = '#F8FAFC');
                    div.addEventListener('mouseout', () => div.style.background = '#FFFFFF');
                    div.addEventListener('click', () => {
                        artikelNameInput.value = item.artikelname;
                        if (kategorieSelect && item.kategorie) {
                            kategorieSelect.value = item.kategorie;
                        }
                        if (vorschlagBox) vorschlagBox.style.display = 'none';
                        if (mhdInput) mhdInput.focus();
                    });
                    vorschlagBox.appendChild(div);
                });
                vorschlagBox.style.display = 'block';
            } catch (err) {
                if (vorschlagBox) vorschlagBox.style.display = 'none';
            }
        });

        // Bei Klick außerhalb die Vorschlagsbox schließen
        document.addEventListener('click', (e) => {
            if (vorschlagBox && !artikelNameInput.contains(e.target) && !vorschlagBox.contains(e.target)) {
                vorschlagBox.style.display = 'none';
            }
        });
    }

    function erfassungZuruecksetzen() {
        if (artikelNameInput) artikelNameInput.value = '';
        if (mhdInput) mhdInput.value = '';
        if (vorschlagBox) vorschlagBox.style.display = 'none';
        if (artikelNameInput) artikelNameInput.focus();
    }

    if (resetButton) {
        resetButton.addEventListener('click', erfassungZuruecksetzen);
    }

    // MHD Formatierung (TT.MM.JJ)
    if (mhdInput) {
        mhdInput.setAttribute('inputmode', 'numeric');
        mhdInput.setAttribute('maxlength', '8');

        mhdInput.addEventListener('input', (e) => {
            let wert = e.target.value.replace(/\D/g, '');
            if (wert.length > 6) wert = wert.slice(0, 6);

            let formatiert = '';
            if (wert.length > 0) formatiert = wert.substring(0, 2);
            if (wert.length >= 3) formatiert += '.' + wert.substring(2, 4);
            if (wert.length >= 5) formatiert += '.' + wert.substring(4, 6);
            e.target.value = formatiert;
        });
    }

    function istGueltigesKalenderdatum(tagStr, monatStr, jahrStr) {
        const tag = parseInt(tagStr, 10);
        const monat = parseInt(monatStr, 10);
        const jahr = parseInt(jahrStr, 10);

        if (monat < 1 || monat > 12 || tag < 1 || tag > 31) return false;

        const testDatum = new Date(jahr, monat - 1, tag);
        return (
            testDatum.getFullYear() === jahr &&
            testDatum.getMonth() === monat - 1 &&
            testDatum.getDate() === tag
        );
    }

    if (speichernButton) {
        speichernButton.addEventListener('click', async () => {
            if (!istAngemeldet()) {
                alert('Zugriff verweigert: Bitte zuerst anmelden.');
                return;
            }

            const artikelName = artikelNameInput ? artikelNameInput.value.trim() : '';
            const mhdRoh = mhdInput ? mhdInput.value.trim() : '';

            if (!artikelName) {
                alert('Bitte gib einen Artikelnamen ein.');
                if (artikelNameInput) artikelNameInput.focus();
                return;
            }

            if (!mhdRoh || mhdRoh.length < 8) {
                alert('Bitte gib ein gültiges MHD im Format TT.MM.JJ ein.');
                if (mhdInput) mhdInput.focus();
                return;
            }

            let mhdDatum = mhdRoh;
            if (mhdRoh.includes('.')) {
                const teile = mhdRoh.split('.');
                if (teile.length === 3) {
                    const tag = teile[0].padStart(2, '0');
                    const monat = teile[1].padStart(2, '0');
                    let jahr = teile[2];
                    if (jahr.length === 2) jahr = '20' + jahr;

                    if (!istGueltigesKalenderdatum(tag, monat, jahr)) {
                        alert(`Das Datum "${mhdRoh}" existiert nicht im Kalender. Bitte prüfe Tag und Monat!`);
                        if (mhdInput) mhdInput.focus();
                        return;
                    }

                    mhdDatum = `${jahr}-${monat}-${tag}`;
                }
            }

            if (!/^\d{4}-\d{2}-\d{2}$/.test(mhdDatum)) {
                alert('Ungültiges Datumsformat! Bitte im Format TT.MM.JJ eingeben.');
                return;
            }

            await datenInSupabaseSpeichern(artikelName, mhdDatum);
        });
    }

    // ARTIKEL IN DATENBANK PRÜFEN / ANLEGEN & MHD SPEICHERN
    async function datenInSupabaseSpeichern(artikelName, mhdDatum) {
        if (!istAngemeldet()) return;
        if (!window.supabaseVerbindung || !window.supabaseVerbindung.client) {
            alert('Datenbankverbindung nicht bereit.');
            return;
        }

        const gewaehlteKategorie = kategorieSelect ? kategorieSelect.value : 'Süßigkeiten';

        try {
            let artikelId;

            // Prüfen, ob der Artikelname bereits in der Datenbank existiert (Case-Insensitive)
            let { data: vorhandenerArtikel, error: suchFehler } = await window.supabaseVerbindung.client
                .from('artikel')
                .select('*')
                .ilike('artikelname', artikelName)
                .limit(1);

            if (suchFehler) throw suchFehler;

            if (vorhandenerArtikel && vorhandenerArtikel.length > 0) {
                artikelId = vorhandenerArtikel[0].id;
            } else {
                // Artikel existiert noch nicht -> Neu anlegen
                const { data: neuerArtikel, error: insertFehler } = await window.supabaseVerbindung.client
                    .from('artikel')
                    .insert([{ 
                        artikelname: artikelName, 
                        kategorie: gewaehlteKategorie 
                    }])
                    .select();

                if (insertFehler) throw insertFehler;
                artikelId = neuerArtikel[0].id;
            }

            await eintragInSupabaseSpeichern(artikelId, mhdDatum);

        } catch (err) {
            alert('Fehler beim Speichern des Artikels: ' + err.message);
        }
    }

    async function eintragInSupabaseSpeichern(artikelId, mhdDatum) {
        if (!istAngemeldet()) return;
        try {
            const lizenz = JSON.parse(sessionStorage.getItem('kik_app_lizenz'));
            const filialeId = lizenz.filiale_id || 'Zentrale';
            const personalnummer = lizenz.personalnummer || '';

            // Prüfen, ob genau dieser Artikel mit diesem MHD in dieser Filiale schon aktiv ist
            const { data: doppelteEintraege, error: pruefFehler } = await window.supabaseVerbindung.client
                .from('mhd_eintraege')
                .select('*')
                .eq('artikel_id', artikelId)
                .eq('mhd_datum', mhdDatum)
                .eq('filiale_id', filialeId)
                .eq('status', 'aktiv');

            if (pruefFehler) throw pruefFehler;

            if (doppelteEintraege && doppelteEintraege.length > 0) {
                let deutschesDatum = mhdDatum;
                if (mhdDatum && mhdDatum.includes('-')) {
                    const teile = mhdDatum.split('-');
                    if (teile.length === 3) deutschesDatum = `${teile[2]}.${teile[1]}.${teile[0]}`;
                }
                alert(`⚠️ DOPPELTER EINTRAG!\n\nDieser Artikel mit dem MHD ${deutschesDatum} wurde in dieser Filiale bereits erfasst und ist aktiv.`);
                return;
            }

            const { error: mhdFehler } = await window.supabaseVerbindung.client
                .from('mhd_eintraege')
                .insert([{
                    artikel_id: artikelId,
                    mhd_datum: mhdDatum,
                    status: 'aktiv',
                    filiale_id: filialeId,
                    personalnummer: personalnummer
                }]);

            if (mhdFehler) throw mhdFehler;

            alert('✅ MHD-Eintrag erfolgreich gespeichert!');
            erfassungZuruecksetzen();
            aktiveFilialArtikelLaden();

            if (typeof window.artikelLaden === 'function') {
                window.artikelLaden();
            }

        } catch (err) {
            alert('Fehler beim Speichern des MHD-Eintrags: ' + err.message);
        }
    }

    async function aktiveFilialArtikelLaden() {
        if (!aktiveArtikelBehaelter || !istAngemeldet() || !window.supabaseVerbindung) return;

        aktiveArtikelBehaelter.innerHTML = '<div style="padding: 12px; text-align: center; color: #6C757D;">Lade anstehende Filial-Artikel...</div>';

        try {
            const { data: eintraege, error } = await window.supabaseVerbindung.client
                .from('mhd_eintraege')
                .select('*, artikel(artikelname, kategorie)')
                .eq('status', 'aktiv');

            if (error) throw error;

            if (!eintraege || eintraege.length === 0) {
                aktiveArtikelBehaelter.innerHTML = '<div class="liste-karte" style="justify-content: center; color: #6C757D;">Keine Artikel im Reduzierungs-Zeitraum.</div>';
                return;
            }

            const heute = new Date();
            heute.setHours(0, 0, 0, 0);

            const relevanteEintraege = eintraege.filter(item => {
                if (!item.mhd_datum) return false;
                const mhdDatum = new Date(item.mhd_datum);
                const vorlaufDatum = new Date(mhdDatum);
                vorlaufDatum.setMonth(vorlaufDatum.getMonth() - 1);
                vorlaufDatum.setHours(0, 0, 0, 0);
                return heute >= vorlaufDatum;
            });

            if (relevanteEintraege.length === 0) {
                aktiveArtikelBehaelter.innerHTML = '<div class="liste-karte" style="justify-content: center; color: #6C757D;">Keine Artikel im Reduzierungs-Zeitraum (1 Monat Vorlauf).</div>';
                return;
            }

            aktiveArtikelBehaelter.innerHTML = '';
            relevanteEintraege.forEach(item => {
                const artikelName = item.artikel ? item.artikel.artikelname : 'Unbekannter Artikel';
                
                let deutschesDatum = item.mhd_datum;
                if (item.mhd_datum && item.mhd_datum.includes('-')) {
                    const teile = item.mhd_datum.split('-');
                    if (teile.length === 3) deutschesDatum = `${teile[2]}.${teile[1]}.${teile[0]}`;
                }

                const element = document.createElement('div');
                element.className = 'liste-karte';
                element.style.cssText = 'flex-direction: column; align-items: stretch; gap: 8px;';

                element.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div class="liste-karte-titel">${artikelName}</div>
                        <span class="badge-status badge-aktiv" style="background: #FFF3CD; color: #856404;">MHD: ${deutschesDatum}</span>
                    </div>
                    <div style="display: flex; gap: 6px; margin-top: 4px;">
                        <button class="btn-aktions-bearbeiten btn-status-setzen" data-id="${item.id}" data-status="reduziert" style="flex: 1; background: #FFF3CD; color: #856404;">🏷️ Reduzieren</button>
                        <button class="btn-aktions-bearbeiten btn-status-setzen" data-id="${item.id}" data-status="verkauft" style="flex: 1; background: #D4EDDA; color: #155724;">✅ Verkauft</button>
                        <button class="btn-aktions-loeschen btn-status-setzen" data-id="${item.id}" data-status="entsorgt" style="flex: 1;">🗑️ Entsorgt</button>
                    </div>
                `;
                aktiveArtikelBehaelter.appendChild(element);
            });

            document.querySelectorAll('.btn-status-setzen').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    if (!istAngemeldet()) return;
                    const id = e.target.getAttribute('data-id');
                    const neuerStatus = e.target.getAttribute('data-status');

                    const { error: updateError } = await window.supabaseVerbindung.client
                        .from('mhd_eintraege')
                        .update({ status: neuerStatus })
                        .eq('id', id);

                    if (!updateError) {
                        aktiveFilialArtikelLaden();
                        if (typeof window.artikelLaden === 'function') {
                            window.artikelLaden();
                        }
                    }
                });
            });

        } catch (err) {
            aktiveArtikelBehaelter.innerHTML = '<div style="color: #DC3545; text-align: center;">Fehler beim Laden der Artikel.</div>';
        }
    }

    window.aktiveFilialArtikelLaden = aktiveFilialArtikelLaden;

    document.querySelectorAll('.nav-schaltflaeche').forEach(btn => {
        btn.addEventListener('click', () => {
            setTimeout(() => {
                if (typeof aktiveFilialArtikelLaden === 'function') aktiveFilialArtikelLaden();
                if (typeof window.artikelLaden === 'function') window.artikelLaden();
            }, 100);
        });
    });

    if (istAngemeldet()) {
        aktiveFilialArtikelLaden();
    }
});
// ENDE