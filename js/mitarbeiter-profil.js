/* ==========================================================================
   MODERNES MITARBEITER-PROFIL & MONATS-STATISTIKEN (OHNE SCAN-BEGRIFFE)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
    const profilBehaelter = document.getElementById('behälter-mitarbeiter-statistik');

    if (!profilBehaelter) return;

    async function profilRendern() {
        profilBehaelter.innerHTML = '<div class="lade-text" style="text-align: center; padding: 40px; color: #6C757D;">Lade Profildaten...</div>';

        const gespeicherteLizenz = sessionStorage.getItem('kik_app_lizenz');
        if (!gespeicherteLizenz) {
            profilBehaelter.innerHTML = '<div class="lade-text">Bitte zuerst anmelden.</div>';
            return;
        }

        const benutzer = JSON.parse(gespeicherteLizenz);
        const reinerName = (benutzer.name || 'Benutzer').replace(/\s*\([^)]*\)/g, '').trim();
        const istBezirksleitung = benutzer.rolle === 'Bezirksleitung';

        let standortAnzeige = benutzer.filialname || benutzer.filiale_id || (istBezirksleitung ? 'Bezirk' : 'Zentrale');

        let statistiken = {
            erfassungenMonat: 0,
            reduzierungen: 0,
            zielstatusErfasst: 0,
            monatName: new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
        };

        if (window.supabaseVerbindung && window.supabaseVerbindung.client) {
            try {
                if (benutzer.filiale_id) {
                    const codeSauber = benutzer.filiale_id.toString().trim();
                    const { data: filialDaten, error: filialFehler } = await window.supabaseVerbindung.client
                        .from('filialen')
                        .select('name, filial_code')
                        .eq('filial_code', codeSauber)
                        .limit(1);

                    if (!filialFehler && filialDaten && filialDaten.length > 0) {
                        const f = filialDaten[0];
                        const fCode = (f.filial_code || codeSauber).toString().trim();
                        const fOrt = (f.name || '').toString().trim();
                        standortAnzeige = fOrt ? `${fCode} ${fOrt}` : fCode;
                    }
                } else if (istBezirksleitung && benutzer.bezirk_id) {
                    const { data: bezirkDaten } = await window.supabaseVerbindung.client
                        .from('bezirke')
                        .select('name')
                        .eq('id', benutzer.bezirk_id)
                        .limit(1);

                    if (bezirkDaten && bezirkDaten.length > 0 && bezirkDaten[0].name) {
                        standortAnzeige = bezirkDaten[0].name;
                    }
                }

                let query = window.supabaseVerbindung.client
                    .from('mhd_eintraege')
                    .select('*');

                if (benutzer.personalnummer) {
                    query = query.eq('personalnummer', benutzer.personalnummer);
                }

                const { data: eintraege, error } = await query;

                if (!error && eintraege) {
                    statistiken.erfassungenMonat = eintraege.length;
                    statistiken.reduzierungen = eintraege.filter(e => e.status === 'reduziert').length;
                    statistiken.zielstatusErfasst = eintraege.filter(e => e.status === 'verkauft' || e.status === 'entsorgt').length;
                }
            } catch (err) {
                console.error('Fehler beim Laden der Profil-Statistiken:', err);
            }
        }

        let levelTitel = 'Erfasser-Einsteiger 🥉';
        let fortschrittProzent = Math.min((statistiken.erfassungenMonat / 50) * 100, 100);
        if (statistiken.erfassungenMonat >= 20) {
            levelTitel = 'MHD-Profi 🥈';
            fortschrittProzent = Math.min(((statistiken.erfassungenMonat - 20) / 50) * 100, 100);
        }
        if (statistiken.erfassungenMonat >= 50) {
            levelTitel = 'Master-Checker 🥇';
            fortschrittProzent = 100;
        }

        const basisUrl = window.location.origin + window.location.pathname;
        const qrZielUrl = benutzer.schluessel
            ? `${basisUrl}?key=${encodeURIComponent(benutzer.schluessel)}`
            : basisUrl;
        const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrZielUrl)}`;

        const blQrKarteHtml = istBezirksleitung ? `
            <div class="karten-bereich" style="background: var(--thema-karte-bg, #FFFFFF); border: 1px solid var(--thema-karte-border, #E2E8F0); border-radius: 14px; padding: 18px; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                <div style="font-size: 0.95rem; font-weight: 700; color: var(--thema-text, #1E293B); margin-bottom: 6px;">📱 App-Direktzugriff per QR-Code</div>
                <p style="font-size: 0.82rem; color: var(--thema-text-gedaempft, #64748B); line-height: 1.4; margin: 0 0 12px 0;">
                    Zeige oder drucke diesen QR-Code, um die App direkt auf einem anderen Gerät im Browser zu öffnen.
                </p>
                <div class="qr-code-zentriert" style="text-align: center; margin-bottom: 12px;">
                    <img src="${qrApiUrl}" alt="App QR-Code" class="qr-code-bild" style="width: 160px; height: 160px; border-radius: 8px;">
                </div>
                <button type="button" id="schaltflaeche-bl-qr-drucken" class="schaltflaeche-gruen" style="width: 100%;">
                    🖨️ QR-Code Aushang drucken / anzeigen
                </button>
            </div>
        ` : '';

        profilBehaelter.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 16px; padding: 4px 0 24px 0;">
                
                <!-- KOPFKARTE MIT MODERNEM GRADIENT & GLOW -->
                <div class="profil-kopfkarte" style="background: linear-gradient(135deg, var(--thema-header-bg, var(--thema-primaer-hover)) 0%, var(--thema-primaer) 100%); border-radius: 16px; padding: 24px 20px; color: var(--thema-profil-kopf-text, #FFFFFF); text-align: center; box-shadow: var(--thema-container-schatten, 0 10px 25px rgba(15, 118, 110, 0.25)); position: relative; overflow: hidden;">
                    <div style="position: absolute; top: -30px; right: -30px; width: 100px; height: 100px; background: rgba(255,255,255,0.08); border-radius: 50%; pointer-events: none;"></div>
                    
                    <div style="width: 72px; height: 72px; background: rgba(255,255,255,0.15); backdrop-filter: blur(8px); border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin: 0 auto 12px auto; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                        👑
                    </div>
                    
                    <div style="font-size: 1.35rem; font-weight: 700; letter-spacing: -0.3px; margin-bottom: 4px;">${reinerName}</div>
                    <div style="display: inline-block; background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">${benutzer.rolle}</div>
                    
                    <div style="font-size: 0.8rem; opacity: 0.85; font-weight: 500;">Erfolgsbilanz – ${statistiken.monatName}</div>

                    <!-- Rang & Fortschritt -->
                    <div style="margin-top: 16px; background: rgba(0,0,0,0.15); padding: 10px 14px; border-radius: 10px; text-align: left;">
                        <div style="display: flex; justify-content: space-between; font-size: 0.78rem; font-weight: 600; margin-bottom: 6px;">
                            <span>Rang: ${levelTitel}</span>
                            <span>${statistiken.erfassungenMonat} Erfassungen</span>
                        </div>
                        <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.2); border-radius: 3px; overflow: hidden;">
                            <div style="width: ${fortschrittProzent}%; height: 100%; background: var(--thema-switcher-bg, #34D399); border-radius: 3px; transition: width 0.5s ease;"></div>
                        </div>
                    </div>
                </div>

                ${blQrKarteHtml}

                <!-- STATISTIK-GRID -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div class="profil-stat-box" style="background: var(--thema-karte-bg, #FFFFFF); border: 1px solid var(--thema-karte-border, #E2E8F0); border-radius: 14px; padding: 18px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.02); transition: transform 0.2s;">
                        <div style="font-size: 1.8rem; font-weight: 800; color: var(--thema-primaer, #0F766E); margin-bottom: 2px;">${statistiken.erfassungenMonat}</div>
                        <div style="font-size: 0.78rem; font-weight: 600; color: var(--thema-text-gedaempft, #64748B); text-transform: uppercase; letter-spacing: 0.5px;">Meine Erfassungen</div>
                    </div>
                    <div class="profil-stat-box" style="background: var(--thema-karte-bg, #FFFFFF); border: 1px solid var(--thema-karte-border, #E2E8F0); border-radius: 14px; padding: 18px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                        <div style="font-size: 1.8rem; font-weight: 800; color: var(--thema-primaer-hover, #059669); margin-bottom: 2px;">${statistiken.reduzierungen}</div>
                        <div style="font-size: 0.78rem; font-weight: 600; color: var(--thema-text-gedaempft, #64748B); text-transform: uppercase; letter-spacing: 0.5px;">Reduziert ✓</div>
                    </div>
                </div>

                <!-- ABLAUFTAG-PFLEGE KARTE -->
                <div class="karten-bereich" style="background: var(--thema-karte-bg, #FFFFFF); border: 1px solid var(--thema-karte-border, #E2E8F0); border-radius: 14px; padding: 18px; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <span style="font-size: 0.95rem; font-weight: 700; color: var(--thema-text, #1E293B);">📦 Ablauftag-Pflege</span>
                        <span style="font-size: 0.85rem; font-weight: 700; background: var(--thema-input-bg, #F1F5F9); color: var(--thema-primaer, #0F766E); padding: 3px 8px; border-radius: 6px;">${statistiken.zielstatusErfasst} Artikel</span>
                    </div>
                    <p style="font-size: 0.82rem; color: var(--thema-text-gedaempft, #64748B); line-height: 1.4; margin: 0;">
                        Verkauf / Nicht verkauft erfolgreich am Stichtag verbucht.
                    </p>
                </div>

                <!-- GERÄTE- & BERECHTIGUNGSINFO -->
                <div class="profil-info-liste" style="background: var(--thema-karte-bg, #FFFFFF); border: 1px solid var(--thema-karte-border, #E2E8F0); border-radius: 14px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <div style="padding: 14px 18px; background: var(--thema-input-bg, #F8FAFC); border-bottom: 1px solid var(--thema-karte-border, #E2E8F0); font-size: 0.82rem; font-weight: 700; color: var(--thema-text-gedaempft, #475569); text-transform: uppercase; letter-spacing: 0.5px;">
                        Geräte- & Berechtigungsinfo
                    </div>
                    <div style="display: flex; flex-direction: column;">
                        <div style="display: flex; justify-content: space-between; padding: 12px 18px; border-bottom: 1px solid var(--thema-karte-border, #F1F5F9); font-size: 0.88rem;">
                            <span style="color: var(--thema-text-gedaempft, #64748B);">Standort / Filiale</span>
                            <span style="font-weight: 600; color: var(--thema-text, #1E293B);">${standortAnzeige}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding: 12px 18px; border-bottom: 1px solid var(--thema-karte-border, #F1F5F9); font-size: 0.88rem;">
                            <span style="color: var(--thema-text-gedaempft, #64748B);">Personalnummer</span>
                            <span style="font-weight: 600; color: var(--thema-text, #1E293B);">${benutzer.personalnummer || '---'}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding: 12px 18px; border-bottom: 1px solid var(--thema-karte-border, #F1F5F9); font-size: 0.88rem;">
                            <span style="color: var(--thema-text-gedaempft, #64748B);">Berechtigungsstufe</span>
                            <span style="font-weight: 600; color: var(--thema-primaer, #0F766E);">${benutzer.rolle}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding: 12px 18px; font-size: 0.88rem;">
                            <span style="color: var(--thema-text-gedaempft, #64748B);">Aktivierungs-Key</span>
                            <span style="font-family: monospace; font-weight: 600; color: var(--thema-text-gedaempft, #475569); font-size: 0.8rem;">
                                ${benutzer.schluessel ? benutzer.schluessel.substring(0, 14) + '...' : 'Aktiv'}
                            </span>
                        </div>
                    </div>
                </div>

                <!-- ABMELDEN BUTTON -->
                <div style="margin-top: 4px;">
                    <button id="schaltflaeche-app-abmelden" style="width: 100%; padding: 14px; background: #FEF2F2; color: #DC2626; border: 1px solid #FEE2E2; border-radius: 12px; font-weight: 600; font-size: 0.92rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 2px 4px rgba(220, 38, 38, 0.05); transition: background 0.2s;">
                        🔒 Vom Gerät abmelden (Schichtwechsel)
                    </button>
                </div>

            </div>
        `;

        const btnBlQrDrucken = document.getElementById('schaltflaeche-bl-qr-drucken');
        if (btnBlQrDrucken) {
            btnBlQrDrucken.addEventListener('click', () => {
                const printWindow = window.open('', '_blank');
                if (!printWindow) return;
                printWindow.document.write(`
                    <html>
                    <head>
                        <title>MHD Scanner-App - QR-Code Bezirksleitung (${reinerName})</title>
                        <style>
                            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; color: #0F766E; }
                            h1 { font-size: 28px; margin-bottom: 10px; }
                            p { font-size: 18px; color: #555; margin-bottom: 20px; }
                            .qr-box { border: 3px dashed #0F766E; display: inline-block; padding: 25px; border-radius: 12px; background: #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
                            img { width: 260px; height: 260px; }
                            .footer { margin-top: 40px; font-size: 15px; font-weight: bold; color: #333; }
                        </style>
                    </head>
                    <body>
                        <h1>MHD Scanner-App – ${reinerName}</h1>
                        <p>Scanne diesen QR-Code mit deiner Smartphone-Kamera, um die App im Browser zu öffnen.</p>
                        <div class="qr-box">
                            <img src="${qrApiUrl}" alt="App QR-Code">
                        </div>
                        <div class="footer">Bezirksleitung – ${standortAnzeige}</div>
                        <script>
                            window.onload = function() { window.print(); };
                        </script>
                    </body>
                    </html>
                `);
                printWindow.document.close();
            });
        }

        const abmeldenBtn = document.getElementById('schaltflaeche-app-abmelden');
        if (abmeldenBtn) {
            abmeldenBtn.addEventListener('click', () => {
                sessionStorage.removeItem('kik_app_lizenz');
                sessionStorage.removeItem('kik_aktive_ansicht');
                localStorage.removeItem('kik_app_lizenz');
                location.reload();
            });
        }

        if (typeof window.glitzerEffektAktualisieren === 'function') {
            window.glitzerEffektAktualisieren();
        }
    }

    const profilTabBtn = document.querySelector('[data-ziel="ansicht-profil"]');
    if (profilTabBtn) {
        profilTabBtn.addEventListener('click', profilRendern);
    }

    profilRendern();
});