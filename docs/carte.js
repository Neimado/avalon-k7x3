/* Avalon - carte de chevalier : carte à collectionner téléchargeable, rareté selon les succès */
(function () {
    const AV = window.AV, $ = AV.$;
    const RAR = [
        { min: 23, nom: 'Mythique', c1: '#f472b6', c2: '#7c3aed', txt: '#fdf4ff' },
        { min: 15, nom: 'Légendaire', c1: '#fbbf24', c2: '#b45309', txt: '#fffbeb' },
        { min: 9, nom: 'Épique', c1: '#a78bfa', c2: '#4c1d95', txt: '#f5f3ff' },
        { min: 4, nom: 'Rare', c1: '#38bdf8', c2: '#1e3a8a', txt: '#f0f9ff' },
        { min: 0, nom: 'Commune', c1: '#94a3b8', c2: '#334155', txt: '#f8fafc' }];
    AV.rarete = (n) => RAR.find(r => n >= r.min);

    const ETOILES = { Commune: 1, Rare: 2, 'Épique': 3, 'Légendaire': 4, Mythique: 5 };
    function rr(x, px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
    function etoile(x, cx, cy, R, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R; x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.closePath(); }
    function alea(seed) { let h = 2166136261; for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
    function lettres(x, t, cx, y, esp) { try { x.letterSpacing = esp + 'px'; x.fillText(t, cx + esp / 2, y); x.letterSpacing = '0px'; } catch (e) { x.fillText(t, cx, y); } }

    // Dessin en haute définition (x2) : 600x840 logiques, 1200x1680 pixels
    function dessiner(j, logo) {
        const W = 600, H = 840, K = 2, c = document.createElement('canvas'); c.width = W * K; c.height = H * K;
        const x = c.getContext('2d'); x.scale(K, K); x.imageSmoothingQuality = 'high';
        const s = AV.statsMembre(j), nb = AV.nbSucces(j), R = AV.rarete(nb), tm = AV.titresMois(j.pseudo), rnd = alea(j.pseudo + R.nom);
        // forme de la carte
        x.save(); rr(x, 0, 0, W, H, 34); x.clip();
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, R.c1); g.addColorStop(0.5, R.c2); g.addColorStop(1, R.c1);
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        // reflets "holographiques"
        x.globalAlpha = 0.07; x.fillStyle = '#fff';
        for (let i = -H; i < W + H; i += 30) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 10, 0); x.lineTo(i + 10 - H, H); x.lineTo(i - H, H); x.closePath(); x.fill(); }
        const sh = x.createLinearGradient(0, 0, W, H * 0.7); sh.addColorStop(0.25, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,0.32)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)');
        x.globalAlpha = 1; x.fillStyle = sh; x.fillRect(0, 0, W, H);
        // panneau intérieur
        rr(x, 22, 22, W - 44, H - 44, 22); x.fillStyle = '#0b1220'; x.fill();
        const fond = x.createRadialGradient(W / 2, 215, 20, W / 2, 215, 420); fond.addColorStop(0, 'rgba(255,255,255,0.14)'); fond.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = fond; rr(x, 22, 22, W - 44, H - 44, 22); x.fill();
        // étincelles (placées de façon stable pour chaque chevalier)
        for (let i = 0; i < 46; i++) { const px = 40 + rnd() * (W - 80), py = 40 + rnd() * (H - 80), r = 0.6 + rnd() * 1.6; x.globalAlpha = 0.15 + rnd() * 0.45; x.fillStyle = R.c1; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
        x.globalAlpha = 1;
        // doubles filets dorés
        x.lineWidth = 3; x.strokeStyle = R.c1; rr(x, 22, 22, W - 44, H - 44, 22); x.stroke();
        x.lineWidth = 1; x.globalAlpha = 0.55; rr(x, 32, 32, W - 64, H - 64, 15); x.stroke(); x.globalAlpha = 1;
        [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]].forEach(([qx, qy]) => { x.save(); x.translate(qx, qy); x.rotate(Math.PI / 4); x.fillStyle = R.c1; x.fillRect(-4, -4, 8, 8); x.restore(); });
        // en-tête
        x.textAlign = 'center'; x.fillStyle = R.c1; x.font = '700 24px Cinzel, Georgia, serif'; lettres(x, 'AVALON', W / 2, 78, 8);
        const n = ETOILES[R.nom] || 1, sx = W / 2 - (n - 1) * 15;
        for (let i = 0; i < n; i++) { etoile(x, sx + i * 30, 100, 9, 4); x.fillStyle = R.c1; x.fill(); }
        x.fillStyle = '#cbd5e1'; x.font = '600 14px Inter, sans-serif'; lettres(x, R.nom.toUpperCase(), W / 2, 130, 5);
        // emblème
        const cx = W / 2, cy = 232;
        x.save(); x.shadowColor = R.c1; x.shadowBlur = 36;
        x.beginPath(); x.arc(cx, cy, 82, 0, 7); const em = x.createRadialGradient(cx, cy - 30, 10, cx, cy, 82); em.addColorStop(0, R.c1); em.addColorStop(1, R.c2); x.fillStyle = em; x.fill(); x.restore();
        x.lineWidth = 5; x.strokeStyle = R.c1; x.beginPath(); x.arc(cx, cy, 82, 0, 7); x.stroke();
        x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.arc(cx, cy, 72, 0, 7); x.stroke();
        if (logo) { x.save(); x.beginPath(); x.arc(cx, cy, 70, 0, 7); x.clip(); x.globalAlpha = 0.28; x.drawImage(logo, cx - 70, cy - 70, 140, 140); x.restore(); }
        x.fillStyle = R.txt; x.font = '700 84px Cinzel, Georgia, serif'; x.textBaseline = 'middle'; x.fillText(j.pseudo.charAt(0).toUpperCase(), cx, cy + 4); x.textBaseline = 'alphabetic';
        // nom + séparateur
        let nom = j.pseudo; x.font = '700 40px Cinzel, Georgia, serif';
        while (x.measureText(nom).width > W - 120 && nom.length > 3) nom = nom.slice(0, -2) + '…';
        x.fillStyle = '#f8fafc'; x.fillText(nom, cx, 368);
        x.strokeStyle = R.c1; x.globalAlpha = 0.6; x.lineWidth = 1.2; x.beginPath(); x.moveTo(90, 392); x.lineTo(cx - 14, 392); x.moveTo(cx + 14, 392); x.lineTo(W - 90, 392); x.stroke(); x.globalAlpha = 1;
        x.save(); x.translate(cx, 392); x.rotate(Math.PI / 4); x.fillStyle = R.c1; x.fillRect(-4.5, -4.5, 9, 9); x.restore();
        // statistiques
        const L = [];
        if (s.rang) L.push(['Rang mondial', `#${s.rang.dernier.rang}`]);
        if (s.rang) L.push(['Record', `#${s.rang.record.rang}`]);
        if (s.xp) L.push(['XP cumulés', AV.fmtN(s.xp.total)]);
        if (s.quetes) L.push(['Quêtes', AV.fmtN(s.quetes.total)]);
        L.push(['Succès', `${nb}`]);
        if (tm) L.push(['Chevalier du mois', `×${tm}`]);
        const lig = L.slice(0, 6), pas = lig.length <= 3 ? 64 : 52, dep = lig.length <= 3 ? 432 : 418;
        lig.forEach((l, i) => {
            const y = dep + i * pas;
            rr(x, 56, y, W - 112, 44, 10); x.fillStyle = 'rgba(148,163,184,0.12)'; x.fill();
            rr(x, 56, y + 8, 4, 26, 2); x.fillStyle = R.c1; x.fill();
            x.textAlign = 'left'; x.fillStyle = '#94a3b8'; x.font = '500 17px Inter, sans-serif'; x.fillText(l[0], 76, y + 27);
            x.textAlign = 'right'; x.fillStyle = R.c1; x.font = '700 23px Inter, sans-serif'; x.fillText(l[1], W - 76, y + 28);
        });
        // pied de carte
        x.textAlign = 'center'; x.fillStyle = '#64748b'; x.font = '400 13px Inter, sans-serif'; x.fillText('Leveling Fitness · Avalon Dashboard', W / 2, H - 50);
        const ed = (window.AVTHEME || {}).edition; if (ed) { x.fillStyle = R.c1; x.font = '600 14px Inter, sans-serif'; x.fillText('Édition ' + ed, W / 2, H - 72); }
        x.restore();
        return c;
    }
    // attendre que les polices du site soient prêtes, sinon le canvas dessine avec une police de secours
    function polices() {
        if (!document.fonts || !document.fonts.load) return Promise.resolve();
        const t = new Promise(r => setTimeout(r, 1500));
        return Promise.race([Promise.all(['700 24px Cinzel', '600 14px Inter', '500 17px Inter', '700 23px Inter'].map(f => document.fonts.load(f).catch(() => {}))), t]);
    }
    AV.telecharger = AV.telecharger || ((blob, nom) => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    AV.carteChevalier = (j) => {
        const fin = (blob) => AV.telecharger(blob, `carte-${j.pseudo}.png`);
        const go = (logo) => { try { dessiner(j, logo).toBlob(b => b && fin(b)); return true; } catch (e) { return false; } };
        const img = new Image(); img.onload = () => { if (!go(img)) go(null); }; img.onerror = () => go(null);
        polices().then(() => { img.src = 'logo.png'; });
    };
})();
