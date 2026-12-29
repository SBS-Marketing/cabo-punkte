(() => {
  const { STANDARD, rundenPunkte, auswerten } = window.Regeln;
  const SCHLUESSEL = "cabo-punkte-v1";
  const app = document.getElementById("app");
  const dialog = document.getElementById("dialog");
  const neu = document.getElementById("neu");

  // Baut DOM-Elemente. Namen landen nur als Text im Dokument, nie als HTML.
  function h(tag, attrs, ...kinder) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else if (v !== false && v != null) el.setAttribute(k, v);
    }
    el.append(...kinder.flat().filter((x) => x != null && x !== false));
    return el;
  }

  function laden() {
    try {
      const s = JSON.parse(localStorage.getItem(SCHLUESSEL));
      if (s && Array.isArray(s.spieler) && Array.isArray(s.runden)) {
        return { ...s, regeln: { ...STANDARD, ...s.regeln } };
      }
    } catch { /* unlesbarer Stand: neu beginnen */ }
    return null;
  }
  let gespeichert = true;
  function speichern() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(spiel)); gespeichert = true; }
    catch { gespeichert = false; }
  }

  let spiel = laden();
  let entwurf = null; // Namen und Regeln, solange ein neues Spiel vorbereitet wird

  function zeichnen() {
    neu.hidden = !spiel || !!entwurf;
    app.replaceChildren(...(spiel && !entwurf ? spielAnsicht() : startAnsicht()));
  }

  const REGEL_FEHLER = "Grenze: ganze Zahl von 10 bis 999. Strafe: 0 bis 50.";
  // Eingabefelder, die das übergebene Regel-Objekt direkt ändern
  function regelFelder(regeln, mitKamikaze = true) {
    const zahl = (text, key, min, max) => h("label", { class: "regel" }, text,
      h("input", { type: "number", inputmode: "numeric", min, max, step: 1, required: true, value: regeln[key],
        oninput: (e) => { regeln[key] = e.target.valueAsNumber; } }));
    const haken = (text, key) => h("label", { class: "regel" }, text,
      h("input", { type: "checkbox", checked: regeln[key], onchange: (e) => { regeln[key] = e.target.checked; } }));
    return [
      zahl("Spiel endet über", "limit", 10, 999),
      zahl("Strafe für falsches Cabo", "strafe", 0, 50),
      haken("Genau auf der Grenze: Punkte halbieren (einmal pro Person)", "halbieren"),
      mitKamikaze && haken("Kamikaze (zwei 12er und zwei 13er): alle anderen 50", "kamikaze"),
    ];
  }

  function startAnsicht() {
    entwurf ??= { spieler: ["", ""], regeln: { ...STANDARD } };
    const { regeln } = entwurf;
    const fehler = h("p", { class: "fehler", role: "alert" });

    const zeile = (name, i) => h("div", { class: "name" },
      h("input", {
        type: "text", value: name, maxlength: 20, autocomplete: "off",
        placeholder: `Spieler ${i + 1}`, "aria-label": `Name von Spieler ${i + 1}`,
        oninput: (e) => { entwurf.spieler[i] = e.target.value; },
      }),
      entwurf.spieler.length > 2 && h("button", {
        type: "button", "aria-label": `Spieler ${i + 1} entfernen`,
        onclick: () => { entwurf.spieler.splice(i, 1); zeichnen(); },
      }, "×"));

    const details = h("details", { ontoggle: (e) => { entwurf.offen = e.target.open; }, open: entwurf.offen },
      h("summary", {}, "Regeln anpassen"),
      regelFelder(regeln));

    return [h("form", {
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        const namen = entwurf.spieler.map((n, i) => n.trim() || `Spieler ${i + 1}`);
        if (new Set(namen.map((n) => n.toLowerCase())).size < namen.length) {
          fehler.textContent = "Zwei Namen sind gleich. Bitte einen ändern."; return;
        }
        if (!e.target.checkValidity()) {
          details.open = true;
          fehler.textContent = REGEL_FEHLER; return;
        }
        spiel = { spieler: namen, runden: [], regeln };
        entwurf = null; speichern(); zeichnen();
      },
    },
    h("h2", {}, "Wer spielt mit?"),
    h("div", { class: "namen" }, entwurf.spieler.map(zeile)),
    entwurf.spieler.length < 8 && h("button", {
      type: "button", class: "text",
      onclick: () => { entwurf.spieler.push(""); zeichnen(); [...app.querySelectorAll(".name input")].at(-1).focus(); },
    }, "Person hinzufügen"),
    details, fehler,
    h("button", { class: "haupt" }, "Spiel starten"),
    spiel && h("button", { type: "button", class: "text", onclick: () => { entwurf = null; zeichnen(); } }, "Zurück zum laufenden Spiel"))];
  }

  const liste = (namen) => new Intl.ListFormat("de").format(namen);

  function spielAnsicht() {
    const { spieler, runden, regeln } = spiel;
    const { verlauf, stand, vorbei, fuehrend } = auswerten(spiel);
    const zeilen = verlauf.map((v, r) => h("tr", {},
      h("th", { scope: "row" }, h("button", { "aria-label": `Runde ${r + 1} ändern`, onclick: () => rundeOeffnen(r) }, r + 1)),
      v.punkte.map((p, i) => {
        const kamikaze = regeln.kamikaze && runden[r].kamikaze === i;
        const notiz = [kamikaze ? "Kamikaze" : runden[r].cabo === i && "Cabo", v.reset[i] && `auf ${v.stand[i]} halbiert`].filter(Boolean);
        return h("td", {}, p, notiz.length > 0 && h("small", {}, notiz.join(", ")));
      }))).reverse();

    return [
      !gespeichert && h("p", { class: "fehler", role: "alert" }, "Der Browser speichert nichts. Beim Schließen geht der Spielstand verloren."),
      vorbei && h("section", { class: "sieg" },
        h("h2", {}, `${liste(fuehrend.map((i) => spieler[i]))} ${fuehrend.length > 1 ? "gewinnen" : "gewinnt"}!`),
        h("p", {}, `Mit ${stand[fuehrend[0]]} Punkten nach ${runden.length} ${runden.length === 1 ? "Runde" : "Runden"}.`)),
      h("div", { class: "tafel" }, h("table", {},
        h("thead", {},
          h("tr", {}, h("th", { "aria-label": "Runde" }), spieler.map((n) => h("th", { scope: "col" }, n))),
          h("tr", { class: "gesamt" }, h("th", { scope: "row", "aria-label": "Gesamt" }),
            stand.map((s, i) => h("td", { class: fuehrend.includes(i) ? "vorn" : s > regeln.limit ? "drueber" : null }, h("span", {}, s))))),
        h("tbody", {}, zeilen))),
      h("p", { class: "hinweis" }, runden.length
        ? "Tippe auf eine Rundennummer, um sie zu ändern."
        : `Wer am wenigsten Punkte hat, gewinnt. Schluss ist, sobald jemand über ${regeln.limit} kommt.`),
      h("p", { class: "hinweis" }, `Falsches Cabo: plus ${regeln.strafe}. `,
        h("button", { class: "text", onclick: regelnOeffnen }, "Regeln ändern")),
      h("div", { class: "fuss" }, vorbei
        ? h("button", { class: "haupt", onclick: () => { spiel = { ...spiel, runden: [] }; speichern(); zeichnen(); } }, "Revanche")
        : h("button", { class: "haupt", onclick: () => rundeOeffnen(null) }, `Runde ${runden.length + 1} eintragen`)),
    ].filter(Boolean);
  }

  // Regeln im laufenden Spiel ändern: alle Runden werden damit neu gerechnet.
  function regelnOeffnen() {
    const regeln = { ...spiel.regeln };
    // Eingetragene Kamikaze-Runden haben keine Kartensummen, brauchen die Regel also weiter.
    const kamikazeGespielt = spiel.runden.some((r) => r.kamikaze != null);
    const fehler = h("p", { class: "fehler", role: "alert" });
    dialog.replaceChildren(h("form", {
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        if (!e.target.checkValidity()) { fehler.textContent = REGEL_FEHLER; return; }
        spiel.regeln = regeln;
        speichern(); dialog.close(); zeichnen();
      },
    },
    h("h2", { id: "dialog-titel" }, "Regeln ändern"),
    h("p", { class: "hinweis" }, "Gilt für das ganze Spiel, auch für schon eingetragene Runden."),
    regelFelder(regeln, !kamikazeGespielt),
    fehler,
    h("button", { class: "haupt" }, "Speichern"),
    h("div", { class: "knoepfe" }, h("button", { type: "button", class: "text", onclick: () => dialog.close() }, "Abbrechen"))));
    dialog.showModal();
  }

  function rundeOeffnen(index) {
    const { spieler, regeln, runden } = spiel;
    const alt = index == null ? null : runden[index];
    const summen = alt ? [...alt.summen] : spieler.map(() => null);
    let cabo = alt ? alt.cabo : null;
    let kamikaze = alt && regeln.kamikaze ? alt.kamikaze : null;
    const fehler = h("p", { class: "fehler", role: "alert" });
    const ausgaben = spieler.map(() => h("output", {}, "–"));
    const felder = spieler.map((n, i) => h("input", {
      type: "number", inputmode: "numeric", min: 0, max: 199, step: 1, value: summen[i], "aria-label": `Kartensumme von ${n}`,
      enterkeyhint: i < spieler.length - 1 ? "next" : "done",
      oninput: (e) => { summen[i] = e.target.value === "" ? null : e.target.valueAsNumber; aktualisieren(); },
      onkeydown: (e) => { if (e.key === "Enter" && felder[i + 1]) { e.preventDefault(); felder[i + 1].focus(); } },
    }));
    const gueltig = (s) => Number.isInteger(s) && s >= 0 && s <= 199;
    // Bei Kamikaze zählen weder Summen noch Cabo.
    const runde = () => kamikaze != null
      ? { summen: summen.map((s) => (gueltig(s) ? s : 0)), cabo, kamikaze }
      : summen.every(gueltig) && cabo != null ? { summen, cabo, kamikaze: null } : null;
    function aktualisieren() {
      fehler.textContent = "";
      felder.forEach((f) => { f.disabled = kamikaze != null; });
      const r = runde();
      const p = r && rundenPunkte(r, regeln);
      ausgaben.forEach((a, i) => { a.textContent = p ? p[i] : "–"; });
    }
    const kWahl = (text, wert) => h("label", {},
      h("input", { type: "radio", name: "kamikaze", checked: kamikaze === wert, onchange: () => { kamikaze = wert; aktualisieren(); } }), text);

    const fertig = () => { speichern(); dialog.close(); zeichnen(); };
    dialog.replaceChildren(h("form", {
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        const r = runde();
        if (!r) {
          const i = summen.findIndex((s) => !gueltig(s));
          fehler.textContent = i >= 0 ? `Bei ${spieler[i]} fehlt eine gültige Kartensumme.` : "Wer hat Cabo gerufen?";
          if (i >= 0) felder[i].focus();
          return;
        }
        if (index == null) runden.push(r); else runden[index] = r;
        fertig();
      },
    },
    h("h2", { id: "dialog-titel" }, index == null ? `Runde ${runden.length + 1}` : `Runde ${index + 1} ändern`),
    h("div", { class: "eingabe kopf", "aria-hidden": "true" }, h("span"), h("span", {}, "Cabo"), h("span", {}, "Karten"), h("span", {}, "Punkte")),
    spieler.map((n, i) => h("div", { class: "eingabe" },
      h("span", {}, n),
      h("label", { class: "wahl" }, h("input", {
        type: "radio", name: "cabo", checked: cabo === i, "aria-label": `${n} hat Cabo gerufen`,
        onchange: () => { cabo = i; aktualisieren(); },
      })),
      felder[i], ausgaben[i])),
    regeln.kamikaze && h("fieldset", { class: "auswahl" }, h("legend", {}, "Kamikaze"),
      kWahl("Niemand", null), spieler.map((n, i) => kWahl(n, i))),
    fehler,
    h("button", { class: "haupt" }, "Speichern"),
    h("div", { class: "knoepfe" },
      h("button", { type: "button", class: "text", onclick: () => dialog.close() }, "Abbrechen"),
      index != null && h("button", {
        type: "button", class: "text rot",
        onclick: () => { if (confirm(`Runde ${index + 1} löschen?`)) { runden.splice(index, 1); fertig(); } },
      }, "Runde löschen"))));
    aktualisieren();
    dialog.showModal();
    felder[0].focus();
  }

  // Das laufende Spiel wird erst ersetzt, wenn das neue wirklich startet.
  neu.addEventListener("click", () => {
    entwurf = { spieler: [...spiel.spieler], regeln: { ...spiel.regeln } };
    zeichnen();
  });

  zeichnen();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
})();
