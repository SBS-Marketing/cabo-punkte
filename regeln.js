// Reine Punktelogik, ohne Oberfläche. Läuft im Browser (window.Regeln) und in Node (Tests).
(function (root) {
  const STANDARD = { limit: 100, strafe: 10, halbieren: true, kamikaze: true };

  // runde = { summen: [Kartensumme je Spieler], cabo: Index, kamikaze: Index | null }
  // Ergebnis: Punkte je Spieler für diese Runde
  function rundenPunkte(runde, regeln) {
    const { summen, cabo, kamikaze } = runde;
    if (regeln.kamikaze && kamikaze != null) {
      return summen.map((_, i) => (i === kamikaze ? 0 : 50));
    }
    const min = Math.min(...summen);
    const caboGewinnt = summen[cabo] === min;
    return summen.map((s, i) => {
      if (i === cabo) return caboGewinnt ? 0 : s + regeln.strafe;
      // Bei Gleichstand gewinnt, wer Cabo gerufen hat, allein.
      return s === min && !caboGewinnt ? 0 : s;
    });
  }

  // Rechnet das ganze Spiel aus den Runden neu, damit Korrekturen überall ankommen.
  function auswerten(spiel) {
    const { spieler, runden, regeln } = spiel;
    const stand = spieler.map(() => 0);
    const halbiert = spieler.map(() => false);
    const verlauf = runden.map((runde) => {
      const punkte = rundenPunkte(runde, regeln);
      const reset = punkte.map((p, i) => {
        stand[i] += p;
        if (regeln.halbieren && !halbiert[i] && p > 0 && stand[i] === regeln.limit) {
          stand[i] = Math.floor(regeln.limit / 2);
          halbiert[i] = true;
          return true;
        }
        return false;
      });
      return { punkte, reset, stand: [...stand] };
    });
    const vorbei = stand.some((s) => s > regeln.limit);
    const min = Math.min(...stand);
    const fuehrend = runden.length ? stand.flatMap((s, i) => (s === min ? [i] : [])) : [];
    return { verlauf, stand, vorbei, fuehrend };
  }

  const api = { STANDARD, rundenPunkte, auswerten };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Regeln = api;
})(globalThis);
