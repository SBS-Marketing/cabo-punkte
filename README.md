# Cabo-Punkte

Punkteblock für das Kartenspiel Cabo. Reines HTML, CSS und JavaScript, ohne Build und ohne Server.
Der Spielstand liegt nur im Browser des Geräts (`localStorage`).

## Starten

`index.html` im Browser öffnen, oder `npm start` und dann http://localhost:4173.

## Gezählt wird so

- Wer die niedrigste Kartensumme hat, bekommt 0 Punkte, alle anderen ihre Summe.
- Wer Cabo ruft und nicht am niedrigsten liegt, bekommt die eigene Summe plus 5 (in manchen Ausgaben 10, einstellbar).
- Bei Gleichstand gewinnt, wer Cabo gerufen hat.
- Kamikaze (zwei 12er und zwei 13er): 0 Punkte, alle anderen 50.
- Wer genau 100 erreicht, fällt einmal pro Spiel auf 50 zurück.
- Kommt jemand über 100, ist Schluss. Der niedrigste Stand gewinnt.

Grenze, Strafe, Halbieren und Kamikaze lassen sich vor und während des Spiels ändern. Alle Runden werden dann neu gerechnet.

## Aufbau

- `regeln.js`: Punktelogik, getestet mit `npm test`
- `app.js`: Oberfläche und Speichern
- `sw.js`: macht die App offline nutzbar
