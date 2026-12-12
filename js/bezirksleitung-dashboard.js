/* ==========================================================================
   BEZIRKSLEITUNG (BL) STEUERUNGSZENTRALE & FILIALEN-REITER
   ========================================================================== */

async function blFilialenLaden() {
    const startListe = document.getElementById('behaelter-bl-filialen-liste');
    const tabListe = document.getElementById('behaelter-bl-tab-filialen-liste');
    const zielBehaelter = [startListe, tabListe].filter(Boolean);

    if (!window.supabaseVerbindung || zielBehaelter.length === 0) return;

    const ladeHtml = '<div style="padding: 12px; text-align: center; color: #6C757D;">Lade Bezirks-Filialen...</div>';
    zielBehaelter.forEach(b => { b.innerHTML = ladeHtml; });

    try {
        const session = JSON.parse(sessionStorage.getItem('kik_app_lizenz') || '{}');
        const bezirkId = session.bezirk_id || null;

        let filialen = await window.supabaseVerbindung.datenAbrufen('filialen') || [];
        const schluessel = await window.supabaseVerbindung.datenAbrufen('lizenz_schluessel') || [];

        if (bezirkId) {
            filialen = filialen.filter(f => f.bezirk_id === null || f.bezirk_id === undefined || String(f.bezirk_id) === String(bezirkId));
        }

        if (filialen.length === 0) {
            const leerHtml = '<div class="liste-karte" style="justify-content: center; color: #6C757D;">Keine Filialen im Bezirk registriert.</div>';
            zielBehaelter.forEach(b => { b.innerHTML = leerHtml; });
            return;
        }

        zielBehaelter.forEach(behaelter => {
            behaelter.innerHTML = '';
            filialen.forEach(item => {
                const zugewiesenerKey = schluessel.find(k =>
                    (k.filiale_id === item.filial_code || String(k.filiale_id) === String(item.id)) &&
                    k.rolle === 'Teamleitung'
                );
                const verantwortlicher = zugewiesenerKey ? zugewiesenerKey.bezeichnung : 'Noch nicht zugeordnet';
                const gesperrt = zugewiesenerKey && zugewiesenerKey.benutzt === false && zugewiesenerKey.personalnummer;

                const el = document.createElement('div');
                el.className = 'liste-karte';
                el.innerHTML = `
                    <div>
                        <div class="liste-karte-titel">${item.name} <span style="font-size: 0.75rem; color: #6C757D;">(${item.filial_code || 'ID: ' + item.id})</span> ${gesperrt ? '<span style="color:#DC2626; font-size:0.75rem;">(TL gesperrt)</span>' : ''}</div>
                        <div class="liste-karte-untertitel">TL: <strong>${verantwortlicher}</strong></div>
                    </div>
                    <div style="display: flex; gap: 6px;">
                        ${zugewiesenenerKey && zugewiesenerKey.personalnummer ? `<button class="btn-aktions-bearbeiten btn-bl-tl-sperren" data-key-id="${zugewiesenenerKey.id}" data-gesperrt="${gesperrt ? '1' : '0'}">${gesperrt ? '🔓 TL entsperren' : '🔒 TL sperren'}</button>` : ''}
                        <button class="btn-aktions-loeschen btn-bl-filiale-loeschen" data-id="${item.id}">🗑️ Löschen</button>
                    </div>
                `;
                behaelter.appendChild(el);
            });
        });

        document.querySelectorAll('.btn-bl-tl-sperren').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const keyId = e.target.getAttribute('data-key-id');
                const istGesperrt = e.target.getAttribute('data-gesperrt') === '1';
                const { error } = await window.supabaseVerbindung.client
                    .from('lizenz_schluessel')
                    .update({ benutzt: istGesperrt })
                    .eq('id', keyId);

                if (!error) blFilialenLaden();
                else alert('Fehler beim Ändern des TL-Status: ' + error.message);
            });
        });

        document.querySelectorAll('.btn-bl-filiale-loeschen').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.getAttribute('data-id');
                if (confirm('Filiale wirklich aus dem Bezirk löschen?')) {
                    const { error } = await window.supabaseVerbindung.client.from('filialen').delete().eq('id', id);
                    if (!error) blFilialenLaden();
                    else alert('Fehler beim Löschen: ' + error.message);
                }
            });
        });

    } catch (err) {
        console.error('Fehler beim Laden der BL-Filialen:', err);
    }
}

window.blFilialenLaden = blFilialenLaden;

document.addEventListener('DOMContentLoaded', () => {
    const blKeyErstellenBtn = document.getElementById('schaltflaeche-bl-key-erstellen');
    if (blKeyErstellenBtn) {
        blKeyErstellenBtn.addEventListener('click', async () => {
            try {
                if (!window.keyManager) throw new Error('KeyManager nicht bereit.');

                const session = JSON.parse(sessionStorage.getItem('kik_app_lizenz') || '{}');
                const bezirkName = session.name || 'Bezirk';

                const erstellterKey = await window.keyManager.erstelleKey({
                    rolle: 'Teamleitung',
                    bezeichnung: `Teamleitung (Bezirk: ${bezirkName})`,
                    filialeId: '',
                    istEinmalig: true
                });

                if (session.bezirk_id && window.supabaseVerbindung && window.supabaseVerbindung.client && erstellterKey && erstellterKey.id) {
                    await window.supabaseVerbindung.client
                        .from('lizenz_schluessel')
                        .update({ bezirk_id: session.bezirk_id })
                        .eq('id', erstellterKey.id);
                }

                navigator.clipboard.writeText(erstellterKey.schluessel_code);

                alert(`Teamleiter-Einmal-Key für Bezirk "${bezirkName}" erstellt & kopiert!\n\nSchlüssel: ${erstellterKey.schluessel_code}\n\nDieser Code wurde in deine Zwischenablage kopiert.`);
                blFilialenLaden();
            } catch (err) {
                alert('Fehler beim Erstellen des Keys: ' + err.message);
            }
        });
    }

    const blFilialenTabBtn = document.getElementById('nav-btn-bl-filialen');
    if (blFilialenTabBtn) {
        blFilialenTabBtn.addEventListener('click', () => {
            blFilialenLaden();
        });
    }

    const gespeicherteLizenz = sessionStorage.getItem('kik_app_lizenz');
    if (gespeicherteLizenz) {
        const lizenz = JSON.parse(gespeicherteLizenz);
        if (lizenz.rolle === 'Bezirksleitung') {
            blFilialenLaden();
        }
    }
});