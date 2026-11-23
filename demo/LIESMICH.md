# Demo mit Beispieldaten

Startet die App aus `../webapp/` mit einer eigenen Demo-Datenbank (`data/demo.sqlite`), z. B. um Designs anzusehen.
Wird nicht hochgeladen.

- Starten: `./starten.sh` → http://127.0.0.1:8090/ (Beenden: Strg+C)
- Anmelden: `demo` / Passwort aus `data/passwort.txt` (`seed.py` würfelt es bei jedem Lauf neu und gibt es aus)
- Neu befüllen: `data/demo.sqlite` löschen, Server starten, `python3 seed.py` ausführen.
