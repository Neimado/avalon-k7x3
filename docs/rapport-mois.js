/* Avalon - Rapport de Bataille, vue mensuelle : rang de chaque chevalier à la fin de chaque semaine du mois */
(function () {
    const AV = window.AV, $ = AV.$, esc = AV.esc, C = AV.C;
    if (!AV.DATA) return;

    const PALETTE = ['#60a5fa', '#f87171', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#fb923c', '#a3e635', '#e879f9',
        '#2dd4bf', '#facc15', '#818cf8', '#fb7185', '#4ade80', '#38bdf8', '#f59e0b', '#c084fc', '#e2e8f0', '#f97316'];
    // une couleur fixe par chevalier (ordre alphabétique), identique d'un mois à l'autre
    const ORDRE = AV.joueurs.map(j => j.pseudo).sort((a, b) => a.localeCompare(b, 'fr'));
    const couleur = (p) => { const i = ORDRE.indexOf(p); return i < PALETTE.length ? PALETTE[i] : `hsl(${(i * 137.5) % 360}, 70%, 62%)`; };

    // Rang à la fin de la semaine qui finit le dimanche S (relevé des 7 derniers jours seulement)
    const rangFin = (j, S) => { const x = AV.rangAu(j, S, 6); return x ? x.rang : null; };
    const dimanches = AV.dimanchesRang();

    function donnees(M) {
        const semaines = dimanches.filter(S => AV.moisCle(S) === M && AV.joueurs.some(j => rangFin(j, S) !== null));
        const lignes = AV.joueurs.map(j => {
            const v = semaines.map(S => rangFin(j, S));
            const i0 = v.findIndex(x => x !== null);
            if (i0 < 0) return null;
            const d = v.map((x, i) => { const p = rangFin(j, AV.addJ(semaines[i], -7)); return x !== null && p !== null ? p - x : null; });
            let i1 = v.length - 1; while (v[i1] === null) i1--;
            const depart = rangFin(j, AV.addJ(semaines[i0], -7));
            const base = depart !== null ? depart : v[i0];
            return { j, v, d, rang: v[i1], gain: base - v[i1] };
        }).filter(Boolean).sort((a, b) => a.rang - b.rang || a.j.pseudo.localeCompare(b.j.pseudo, 'fr'));
        return { M, semaines, lignes };
    }
    const mois = [...new Set(dimanches.map(S => AV.moisCle(S)))].filter(M => donnees(M).lignes.length).sort();
    const cle = (S) => `${AV.fmtCourt(AV.addJ(S, -6))} au ${AV.fmtCourt(S)}`;

    function tableau(D) {
        $('sm-thead').innerHTML = `<tr><th>Chevalier</th>${D.semaines.map((S, i) => `<th>Sem. ${i + 1}<small>${AV.fmtCourt(S)}</small></th>`).join('')}<th>Bilan<small>du mois</small></th></tr>`;
        $('sm-tbody').innerHTML = D.lignes.map(l => `<tr><td><a href="${AV.lienProfil(l.j.pseudo)}">${esc(l.j.pseudo)}</a></td>${l.v.map((x, i) => {
            if (x === null) return '<td class="vide">-</td>';
            return l.d[i] > 0 ? `<td class="up"><i class="fa-solid fa-caret-up"></i>${x}<small> +${l.d[i]}</small></td>` : `<td>${x}</td>`;
        }).join('')}<td class="bilan${l.gain > 0 ? ' plus' : ''}">${l.gain > 0 ? '+' + l.gain : l.gain === 0 ? '=' : '-'}</td></tr>`).join('');
    }

    // ---------- Graphique interactif ----------
    function graphique(D) {
        const labels = D.semaines.map((S, i) => [`Sem. ${i + 1}`, AV.fmtCourt(S)]);
        const tous = D.lignes.flatMap(l => l.v).filter(x => x !== null);
        const datasets = D.lignes.map(l => { const c = couleur(l.j.pseudo); return { label: l.j.pseudo, data: l.v, _c: c, borderColor: c, backgroundColor: c, borderWidth: 2.5,
            pointRadius: 4, pointHoverRadius: 7, pointHitRadius: 14, tension: 0.25, spanGaps: true, _l: l }; });
        const maj = (chart, idx) => {
            chart.$idx = idx;
            chart.data.datasets.forEach((d, i) => { const f = idx < 0 || i === idx; d.borderColor = f ? d._c : d._c + '33'; d.backgroundColor = d.borderColor; d.borderWidth = i === idx ? 4.5 : 2.5; });
            chart.update('none');
        };
        $('sm-wrapper').hidden = !D.lignes.length;
        AV.chart('mois', 'sm-chart', { type: 'line', data: { labels, datasets },
            options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'nearest', intersect: true },
                onHover: (e, els, chart) => { const idx = els.length ? els[0].datasetIndex : -1; if (idx !== (chart.$idx === undefined ? -1 : chart.$idx)) maj(chart, idx); },
                plugins: { legend: { position: 'bottom', labels: { color: C.SLATE, boxWidth: 12, boxHeight: 12, padding: 10, usePointStyle: false } },
                    tooltip: { callbacks: {
                        title: (it) => `Semaine du ${cle(D.semaines[it[0].dataIndex])}`,
                        label: (c) => {
                            const l = c.dataset._l, d = l.d[c.dataIndex];
                            return `${c.dataset.label} : #${c.parsed.y}` + (d > 0 ? `  ▲ +${d} place${d > 1 ? 's' : ''}` : d === 0 ? '  (stable)' : '');
                        },
                        afterLabel: (c) => { const l = c.dataset._l; return l.gain > 0 ? `Bilan du mois : +${l.gain} places` : ''; } } } },
                scales: { y: AV.axeRang(tous.length ? tous : [1]), x: { grid: { color: C.GRID }, ticks: { color: C.SLATE } } } } });
    }

    // ---------- Image à télécharger : graphique dessiné directement (nette quelle que soit la taille de l'écran) ----------
    function imageGraphique(D, W, H) {
        const K = 2, c = document.createElement('canvas'); c.width = W * K; c.height = H * K;
        const x = c.getContext('2d'); x.scale(K, K);
        const tous = D.lignes.flatMap(l => l.v).filter(v => v !== null);
        const mn = Math.min(...tous), mx = Math.max(...tous), m = Math.max(2, Math.round((mx - mn) * 0.12)), lo = Math.max(1, mn - m), hi = mx + m;
        const nl = Math.ceil(D.lignes.length / 5), hLeg = nl * 24 + 10;
        const g = { l: 62, r: 24, t: 14, b: 56 + hLeg }, pw = W - g.l - g.r, ph = H - g.t - g.b;
        const px = (i) => g.l + (D.semaines.length === 1 ? pw / 2 : (i * pw) / (D.semaines.length - 1)), py = (r) => g.t + ((r - lo) / (hi - lo)) * ph;
        x.font = '500 14px Inter, sans-serif'; x.textBaseline = 'middle';
        const pas = Math.max(1, Math.round((hi - lo) / 5));
        for (let v = Math.ceil(lo / pas) * pas; v <= hi; v += pas) { x.strokeStyle = 'rgba(255,255,255,0.07)'; x.beginPath(); x.moveTo(g.l, py(v)); x.lineTo(W - g.r, py(v)); x.stroke(); x.fillStyle = '#94a3b8'; x.textAlign = 'right'; x.fillText('#' + v, g.l - 10, py(v)); }
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        D.semaines.forEach((S, i) => { x.fillStyle = '#94a3b8'; x.fillText(`Sem. ${i + 1}`, px(i), H - hLeg - 28); x.fillStyle = '#64748b'; x.font = '400 12px Inter, sans-serif'; x.fillText(AV.fmtCourt(S), px(i), H - hLeg - 10); x.font = '500 14px Inter, sans-serif'; });
        D.lignes.forEach(l => {
            const col = couleur(l.j.pseudo); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 2.6; x.lineJoin = 'round'; x.beginPath(); let debut = true;
            l.v.forEach((v, i) => { if (v === null) return; if (debut) { x.moveTo(px(i), py(v)); debut = false; } else x.lineTo(px(i), py(v)); }); x.stroke();
            l.v.forEach((v, i) => { if (v === null) return; x.beginPath(); x.arc(px(i), py(v), 4, 0, 7); x.fill(); });
        });
        D.lignes.forEach((l, i) => {
            const lx = g.l + (i % 5) * (pw / 5), ly = H - hLeg + 8 + Math.floor(i / 5) * 24;
            x.fillStyle = couleur(l.j.pseudo); x.fillRect(lx, ly, 12, 12); x.fillStyle = '#cbd5e1'; x.textAlign = 'left'; x.font = '500 14px Inter, sans-serif'; x.fillText(l.j.pseudo, lx + 18, ly + 11, pw / 5 - 26);
        });
        return c;
    }

    function afficher(M) {
        const D = donnees(M), i = mois.indexOf(M);
        const gagnants = D.lignes.filter(l => l.gain > 0).sort((a, b) => b.gain - a.gain || a.rang - b.rang), total = gagnants.reduce((s, l) => s + l.gain, 0);
        const enCours = D.semaines.length && D.semaines[D.semaines.length - 1] > AV.ref;
        $('sm-titre').textContent = AV.libMois(M);
        $('sm-sub').textContent = `${D.lignes.length} chevalier${D.lignes.length > 1 ? 's' : ''} · ${D.semaines.length} semaine${D.semaines.length > 1 ? 's' : ''}${enCours ? ' · mois en cours' : ''}`;
        AV.pager('sm-prev', 'sm-next', mois[i - 1], mois[i + 1], (v) => '#stats/mois/' + v);
        const mvp = gagnants[0];
        AV.cartes($('sm-cards'), [
            { icone: 'fa-crown', titre: 'MVP du mois', valeur: mvp ? mvp.j.pseudo : '-', sub: mvp ? `+${mvp.gain} places` : 'à venir', href: mvp ? AV.lienProfil(mvp.j.pseudo) : '', or: true, cls: 'up' },
            { icone: 'fa-arrow-trend-up', titre: 'En progression', valeur: `${gagnants.length} / ${D.lignes.length}`, sub: AV.plur(gagnants.length, 'chevalier en hausse', 'chevaliers en hausse') },
            { icone: 'fa-people-group', titre: 'Gagné ensemble', valeur: `+${total}`, sub: 'places sur le mois' }]);
        AV.podium($('sm-podium'), gagnants.map(l => ({ pseudo: l.j.pseudo, valeur: `+${l.gain}`, sub: `#${l.rang}` })));
        $('sm-podium-wrap').hidden = !gagnants.length;
        graphique(D); tableau(D);
        $('sm-share').onclick = () => AV.partager && AV.partager({
            titre: 'Rapport de Bataille', sous: `Bilan de ${AV.libMois(M)}`, fichier: `rapport-mois-${M}`,
            tuiles: [{ l: 'MVP', v: mvp ? `${mvp.j.pseudo} +${mvp.gain}` : '-' }, { l: 'En hausse', v: `${gagnants.length}/${D.lignes.length}` }, { l: 'Gagné ensemble', v: `+${total}` }],
            canvas: imageGraphique(D, 1000, 560),
            tableau: { entetes: ['Chevalier', ...D.semaines.map((S, k) => `S${k + 1} · ${AV.fmtCourt(S)}`), 'Bilan'],
                lignes: D.lignes.map(l => [l.j.pseudo, ...l.v.map((v, k) => (v === null ? '-' : { t: `${v}${l.d[k] > 0 ? ' +' + l.d[k] : ''}`, up: l.d[k] > 0 })), { t: l.gain > 0 ? '+' + l.gain : l.gain === 0 ? '=' : '-', up: l.gain > 0, or: true }]) } });
    }

    const arch = [...mois].reverse().map(M => {
        const D = donnees(M), tot = D.lignes.filter(l => l.gain > 0).reduce((s, l) => s + l.gain, 0);
        return { annee: M.slice(0, 4), titre: AV.libMois(M), sous: `${D.lignes.length} chevalier${D.lignes.length > 1 ? 's' : ''} · ${D.semaines.length} semaine${D.semaines.length > 1 ? 's' : ''}`,
            badge: tot > 0 ? `+${tot} places` : '', href: '#stats/mois/' + M, haystack: AV.norm(`${AV.textesMois(M)}`) };
    });
    if (arch.length) AV.archive($('sm-archive'), arch, 'Rechercher un mois...');

    AV.rapportMois = (M) => {
        const defaut = mois.filter(m => m <= AV.moisCle(AV.ref)).pop() || mois[mois.length - 1];
        const cible = mois.includes(M) ? M : defaut, vide = !cible;
        $('sm-contenu').hidden = vide; $('sm-aucun').hidden = !vide;
        if (!vide) afficher(cible);
        return { page: 'page-stats-mois', nav: 'page-stats' };
    };
})();
