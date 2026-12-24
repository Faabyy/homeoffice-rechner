# Changelog

Alle Änderungen am Homeoffice-Rechner, neueste zuerst – technisch, für Betreiber und Entwicklung (mit
Datenbankänderungen). Für alle Nutzer verständlich steht dasselbe in `webapp/assets/changelog.js` (das
„Neuigkeiten“-Fenster in der App) – beide Dateien zusammen pflegen.

Hinweis: Die Einträge vor dem 05.10.2026 sind aus den Dateidaten rekonstruiert, die vom 05.10.2026 aus dem
Sitzungsverlauf.

## 2026-12-24 – Werbevideo

- `docs/werbevideo/`: 36-Sekunden-Werbevideo (1920×1080, 30 fps) als zeitgesteuerte Seite `video.html`
  (`render(t)`, im Browser als Vorschau abspielbar). `render.js` nimmt sie mit Playwright/Chromium Bild für Bild
  auf und baut mit ffmpeg `werbevideo.mp4`; `musik.py` erzeugt die Musik (100 BPM, nur Standardbibliothek),
  `fonts.js` lädt die Schrift Inter. Erzeugte Dateien stehen in `docs/werbevideo/.gitignore`. Die App selbst
  ist unverändert.

## 2026-12-12 – Repo aufgeräumt

- Nicht zum Projekt gehörende Dateien aus Repo und Historie entfernt: `.claude/` (Einstellungen für Claude Code),
  `CLAUDE.md`, `GIT-WORKFLOW.md`; stehen jetzt in `.gitignore`. Testdaten in `tests/test_logic.py`
  (`test_office_presence_report`, `test_day_off_with_logged_time_has_a_target`,
  `test_remaining_home_office_deducts_what_is_planned`) durch gleichwertige Beispielwerte ersetzt, ebenso die
  Beispiele in den Einträgen vom 23.11.2026. Die Historie wurde dafür neu geschrieben (neue Commit-Hashes).

## 2026-12-12 – Design-Regeln: Farbmodus-Schalter, Tokens, Meta-Tags

- Sichtbarer Farbmodus-Schalter (Auto → Hell → Dunkel) in der Kopfzeile, auf der Anmelde- und der Einrichtungsseite:
  Buttons mit `data-scheme-toggle`, Logik in `design.js` (`labelToggles()`, Ereignis `schemechange`, auf das die
  Auswahl in Einstellungen → Darstellung hört). Gespeichert wie bisher in localStorage `farbmodus`, angewendet vor dem
  ersten Zeichnen. Auf Handys nur das Symbol (`aria-label` nennt Zustand und nächsten Modus).
- Neue Datei `assets/tokens.css` (vor den Designs geladen, auch in `setup.php`): Abstands- (`--space-1…13`) und
  Schriftskala (`--text-2xs…6xl`), `--font-sans`/`--font-mono`. Alle Abstände und Schriftgrößen in `app.css`,
  `klassisch.css`, `warm.css` und `mobile.css` nutzen sie; Zwischenwerte wurden auf die Skala gerundet (z. B. 14 → 16,
  18 → 20 px), 1/3/5 px bleiben als Haarlinien und optische Korrekturen. Klassisch: Zusammenfassung über `calc()` an die
  Reiterhöhe gekoppelt, aktiver Reiter so hoch wie die übrigen.
- Schatten und Dialog-Hintergrund in einem dunklen Ton der Seitenfarbe (`--shadow` je Design und Farbmodus) statt
  Schwarz. Grautöne je Palette im selben Farbton (Modern `--off`, Klassisch `--text`/`--muted` hell, `--text` dunkel).
- `100vh` → `100dvh` in Dialogen. Button-Texte brechen nicht um (`white-space: nowrap`, außer Kalendertagen).
  Fokusrahmen: Kontextmenü (Modern, Warm) zeigt bei Tastatur einen Rahmen; der per Skript fokussierte Kontotitel nur
  noch bei Tastaturbedienung ohne Rahmen. `hanging-punctuation` und hängendes „ bei zitierten Rückmeldungen,
  `prefers-reduced-motion`, `slashed-zero` für Code.
- Zustände nicht nur über Farbe: Büro-Quote mit ✓/✗, heutiger Tag mit „(heute)“ und `aria-current="date"`, der
  Prognosebalken nennt „über dem Limit“.
- Meta: `description`, Open-Graph- und Twitter-Tags mit Vorschaubild `assets/og-image.png` (1200 × 630);
  `send_page()` ersetzt `{{base_url}}` durch die absolute App-URL. `setup.php` mit `noindex`.

## 2026-11-23 – „Noch X h möglich“ zieht geplantes Homeoffice ab

- `Logic.forecast`: `remaining` war `toGo − officeNeeded`, also die Homeoffice-Zeit, die in den Tagen ab heute überhaupt
  möglich ist – auch wenn diese Tage schon geplant waren. Bei einem vollständig geplanten Rest des Monats stand dort die
  ganze mögliche Homeoffice-Zeit, obwohl ein Teil davon schon als Homeoffice geplant war.
  Jetzt wird das geplante Homeoffice der Tage ab heute abgezogen (`plannedAheadHomeOffice`).
  Ist mehr geplant als möglich, wird der Wert negativ und die Seitenleiste zeigt „… h über dem Limit“. Ohne Planung
  unverändert. Entspricht jetzt der Prognose (Limit × erwartete Zeit − erwartetes Homeoffice).
- Test `test_remaining_home_office_deducts_what_is_planned`; `test_forecast` erwartet den Abzug.

## 2026-11-23 – Sollzeit zählt Tage mit Eintrag auch an freien Tagen

- `Logic.forecast`: Ein Tag, den die App als frei wertet (geplant frei/Urlaub/Schule/krank, oder Mo–Fr außerhalb der
  Arbeitstage), an dem aber Zeit erfasst ist, bekommt jetzt die Sollzeit eines Arbeitstags (`workedOffDays`). Vorher stand
  seine Zeit in der Ist-Zeit, aber nicht in der Sollzeit (z. B. 6 Arbeitstage = 48 h bei 7 gearbeiteten Tagen statt 56 h).
  Folge war eine zu kleine Berechnungsgrundlage (min(Ist, Soll)) und damit eine zu hohe Büro-Quote und ein falsches
  Soll-Büro. Feiertage und Wochenenden behalten keine Sollzeit; die Zeile
  „Arbeitstage“ in der Seitenleiste bleibt unverändert. Wirkt auch auf die Homeoffice-Prognose (gleiche Zielzeit).
- Test `test_day_off_with_logged_time_has_a_target` (Dezember- und Novemberbeispiel).

## 2026-11-23 – Härtung nach Code-Review (PHP, Sicherheit, Frontend)

Ergebnis eines Reviews mit drei ECC-Prüfern (PHP, Sicherheit, JavaScript); alle Befunde bis auf die unten
genannten Ausnahmen sind umgesetzt.

**Datenbank:** `SCHEMA_VERSION` 5. Neue Indizes `flex_user`, `feedback_user`, `viewer_access_owner`, `tokens_email`
(`GET data` las `flex_adjustments` bisher per Volltabellen-Scan). Die Migration läuft unter einer Sperre
(`BEGIN IMMEDIATE` bzw. `GET_LOCK`), parallele erste Aufrufe nach einem Update scheitern nicht mehr an „table already exists“.

**Server**
- Datum und Uhrzeit prüfen mit `\z` statt `$` (`"08:00\n"` wurde akzeptiert); `valid_int` prüft den Bereich vor dem Cast
  (`(int) 1e30` ergab Müll); Import: Obergrenze 20 000 Zeilen je Art, Fehlermeldung nennt die Nummer des Eintrags;
  kaputtes `users.settings` führt nicht mehr zu einem Fehler.
- `api.php`: `JSON_THROW_ON_ERROR` (ungültiges UTF-8 gab eine leere 200-Antwort), Body-Größe vor dem Lesen geprüft,
  IDs per `request_id()` (Arrays wurden zu 1 gecastet), Backup läuft nach der Antwort (`after_response()`, wirksam bei PHP-FPM).
- Seiten (`index.php`, `login.php`, `setup.php`): ein globaler Exception-Handler zeigt statt der leeren 500-Seite eine
  Fehlerseite mit Sicherheits-Headern; `zend.exception_ignore_args` (Passwort aus PDO-Fehlern im Log); `db()` prüft die
  Pflichtschlüssel der Config; `login.php` sendet die Sicherheits-Header auch bei 403.
- Links und Anmeldung: Einladungs- und Passwort-Links werden atomar eingelöst (`DELETE … rowCount() === 1`, in `tx()` hält
  bei SQLite ein Schreibzugriff die Sperre); Doppelanlage von Konten ergibt „Diesen Benutzernamen gibt es schon.“ statt 500;
  Session-Cookie wird erst nach dem Commit gesetzt; abgelaufene Tokens werden aufgeräumt; beim Löschen eines Kontos
  verschwinden seine Passwort-Links.
- Anmelde-Sperre zählt je Benutzername **und** Adresse (Hash), nicht mehr nur je Name: Fremde konnten sonst mit 5 falschen
  Versuchen das echte Konto (auch Admins) 15 Minuten sperren. Adresslimit weiter 30; IPv6 wird je /64 gezählt. Platzhalter-Hash
  für unbekannte Namen ist eine Konstante (kein doppeltes bcrypt pro Versuch mehr); Eingaben über 1 KB werden abgewiesen.
- Passwort: höchstens 72 **Bytes** (bcrypt kürzt still), ungültiges UTF-8 wird gemeldet.
- `ip_in_network`: IPv4-gemappte IPv6-Adressen (`::ffff:a.b.c.d`) treffen IPv4-Sperren, ungültige Präfixe (`/abc`, `/129`)
  matchen nicht mehr alles.
- Host-Header: `request_host()` validiert ihn; Links und Weiterleitungen nutzen ihn bzw. die neue Config `base_url`;
  neue Config `trust_proxy` (`true`: Besucher-IP aus `X-Forwarded-For`; `false`: `X-Forwarded-Proto` ignorieren).
  Standardverhalten unverändert, damit ein Server hinter Proxy nicht in eine Weiterleitungsschleife läuft.
- Admin: `SELECT` ohne `password_hash`, Freigaben ohne N+1 (`db_insert_many`), `admin_log` ohne mbstring,
  Feedback-Antwort mit ungültigem UTF-8 meldet nicht mehr „zu lang“.
- Backup: Ordner 0700, Dateien 0600, alte `*.tmp` werden gelöscht, Sperrdatei wird bei Konflikt geschlossen.
- `setup.php`: Datenbankfehler nur im Server-Log, Anlegen des ersten Admins in einer Transaktion.
- `webapp/.htaccess`: `Options -Indexes`.

**Frontend**
- `showAccount()` und `loadAdmin()` verwerfen veraltete Antworten (ein Lesekonto sah sonst Daten des falschen Kontos);
  Rückmelde-Entwürfe und halb getippte Konto-Änderungen überstehen Neuladen der Verwaltung.
- `init()` hat ein `.catch`; Tab-Buttons werden überall als `.tabs [data-tab=…]` gewählt (`tabButton()`).
- `api(action, body, query)` kodiert URL-Parameter und bricht nach 30 s ab (hängende Anfrage blockierte die Plan-Warteschlange).
- `parseDuration` lehnt Minuten ≥ 60 ab; `parseDate` nur Jahre 1900–2999; Reformationstag 2017 in allen Ländern.
- Doppelklick-Schutz bei Anmeldung, Einlösen und Eintrag speichern; der Token bleibt in der Adresszeile, bis der Server
  den Link bestätigt hat; Import setzt den Bearbeiten-Modus zurück; „Heute“ nutzt das aktuelle Datum; Schulferien-Abfrage
  wird nach 5 Minuten wiederholt; Design-Wechsel überschreibt sich nicht mehr; Langdruck trifft das neu gezeichnete Element;
  Klicks in der Plan-Warteschlange gehen beim Monatswechsel nicht verloren.

**Demo:** `demo/seed.py` würfelt das Passwort bei jedem Lauf (`demo/data/passwort.txt`, nicht im Repo) statt ein festes im
öffentlichen Repo zu haben.

**Bewusst nicht umgesetzt:** Neufassung der Autoren-E-Mail in 3 alten Commits (History-Rewrite, Entscheidung des
Eigentümers); PSR-12-Umformatierung und Namensräume für die Funktionen (reine Formatierung, großer Diff); Aufteilung von
`app.js` in Module; `PRAGMA journal_mode=WAL` und `BIGINT` für Zeitstempel (nur nach Test auf dem Webspace sinnvoll).
Der Befund „Import erkennt Überschneidungen nicht vollständig“ war ein Fehlalarm: Nach dem Sortieren nach Beginn genügt
der Vergleich mit dem Vorgänger.

## 2026-11-05 – Büropräsenz-Kennzahlen, „Noch X h möglich“ nach Report

- Seitenleiste: neuer Block „Büropräsenz“ (Sollzeit, Ist-Zeit, davon Büro/Homeoffice, Berechnungsgrundlage, Soll-Büro,
  Delta, Büro-Quote – grün ab Ziel, Vorschau Monatsende) wie im Büropräsenz-Report; nur erfasste Zeit zählt, Quote und Soll-Büro
  folgen dem Limit (30 % Homeoffice = 70 % Büro).
- `Logic.forecast(days, settings, now)` liefert dafür `report`; `remaining` ist jetzt die Umkehrung der Vorschau Monatsende:
  noch zu arbeitende Sollzeit (Arbeitstage ab `now` ohne Einträge) minus noch nötige Büro-Zeit. Planung fließt nicht mehr
  in `remaining` ein (sie bleibt in Prozentbalken und „Geplant“).
- Test: `test_office_presence_report` (Zahlen aus dem Report vom Oktober 2026).

## 2026-11-05 – Homeoffice-Anteil auf Sollzeit gedeckelt

- `Logic.forecast()` rechnet den Anteil von `min(Ist/Prognose, Soll)` statt von der ungedeckelten Summe; Soll = Arbeitstage ×
  Tagessollzeit (Feiertage und freie Tage sind schon heraus). Zeit über dem Soll verdünnt den Homeoffice-Anteil nicht mehr.
  `remaining` entsprechend; neues Feld `targetMinutes`. Grenzwert unverändert (30 % Homeoffice).
- Test: `test_forecast_is_capped_at_target_time`.

## 2026-10-13 – Antworten auf Rückmeldungen, Benachrichtigung in den Neuigkeiten

- Tabelle `feedback`: neue Spalten `reply`, `replied_at`, `done_at`, `notify` (`SCHEMA_VERSION` 4; die Spalten kommen beim
  ersten Aufruf per `ALTER TABLE`, bestehende Rückmeldungen bleiben). `notify = 1` heißt: der Absender hat die letzte
  Antwort bzw. das „Erledigt“ noch nicht gesehen.
- `lib/feedback.php`: `update_feedback()` ersetzt `set_feedback_status()`; `admin-feedback-status` nimmt `status` und/oder
  `reply` (leer = Antwort zurücknehmen). Antwort oder „Erledigt“ setzt `notify`, eine Antwort auf eine neue Rückmeldung
  setzt sie auf „gelesen“, „Wieder öffnen“ löscht `done_at`. Neu: `POST feedback-seen` (`ids`, nur eigene Zeilen);
  `GET my-feedback` liefert zusätzlich `id`, `reply`, `updatedAt`, `notify`.
- Verwaltung: jede Rückmeldung hat ein Antwortfeld mit „Antworten“/„Antwort ändern“; „Erledigt“ und „Gelesen“ schicken eine
  geänderte Antwort mit. „Offene als Text kopieren“ enthält die Antwort.
- App: das Fenster „Neuigkeiten“ (`showNews()`) zeigt oben die Einträge zu eigenen Rückmeldungen mit Antwort oder Status
  „erledigt“ (`ticketNews()`, höchstens 10), neue mit „Neu“. Es öffnet sich beim Start auch dann, wenn nur so etwas neu ist
  (`maybeShowNews()`); beim Schließen geht `feedback-seen` raus. Die Liste in den Einstellungen zeigt die Antwort ebenfalls.
- Tests: `test_feedback_reply_and_notification`, `test_older_feedback_table_gets_reply_columns`, `test_feedback` erweitert.

## 2026-10-13 – Tabs übersichtlicher: Verwaltung, einklappbare Abschnitte, Feedback-Knopf

- Tab „Benutzer“ heißt jetzt „Verwaltung“ (intern weiter `data-tab="benutzer"`), der Zähler „Verwaltung (n)“.
- Einstellungen: „Hilfe & Kontakt“ und „Vorschlag oder Fehler melden“ sind ein Abschnitt „Hilfe & Rückmeldung“.
  Als einklappbare Abschnitte (`<details class="fold">`, bei jedem Besuch zu): Passwort ändern, Daten, Hilfe & Rückmeldung;
  in der Verwaltung: Offene Links, Protokoll, Sicherung. Chevron und Abstände in allen drei Designs.
- Neuer Knopf „Feedback“ oben rechts (`#feedback-btn`, `openFeedback()` in `app.js`): wechselt zu Einstellungen, klappt den
  Abschnitt auf und setzt den Cursor ins Nachrichtenfeld.

## 2026-10-13 – Vorschläge und Fehler melden

- Neue Tabelle `feedback` (`SCHEMA_VERSION` 3, wird beim ersten Aufruf angelegt; ohne Fremdschlüssel, die Texte
  bleiben beim Löschen eines Kontos). Neu `lib/feedback.php`: `save_feedback()` (Art `idea`/`bug`, 5–2000 Zeichen,
  höchstens 5 pro Stunde und Konto, speichert Benutzername, Tab und User-Agent), `new_feedback_count()`,
  `feedback_list()` (neueste 200), Status `new`/`read`/`done`.
- `api.php`: `POST feedback` (jedes angemeldete Konto, auch Lese-Konten), `POST admin-feedback-status` und
  `admin-feedback-delete`; `GET me` liefert Admins `newFeedback`, `admin-overview` zusätzlich `feedback` und `newFeedback`.
- App: Formular unter Einstellungen → „Vorschlag oder Fehler melden“; im Tab Benutzer der Abschnitt „Rückmeldungen“
  (Filter, gelesen/erledigt/löschen, „Offene als Text kopieren“). Hinter dem Tab steht „Benutzer (n)“ für neue
  Rückmeldungen, die Zahl kommt schon mit `GET me`, `admin.js` wird dafür nicht geladen. Textfeld und Liste in allen drei Designs.
- Absender sehen den Stand: `GET my-feedback` (und `POST feedback` liefert die Liste zurück) gibt dem Konto nur die eigenen
  Rückmeldungen mit Status zurück (`my_feedback()`); Liste „Deine Rückmeldungen“ unter dem Formular (Eingegangen / Gelesen /
  Erledigt), `renderMyFeedback()` in `app.js`.
- Tests: `test_feedback_reaches_admins`, `test_feedback_limit_per_hour`, `test_feedback` (Oberfläche);
  `test_full_flow` auf die geschenkten 5 Minuten angepasst (war seit dem Update davor rot).

## 2026-10-13 – Hinweistexte bei gesperrtem Netz und am PC

- `auth.php`: `BLOCKED_NETWORK_MESSAGE` ist jetzt der einzige Hinweistext, auch für `mobile_only`: „Entweder wird kein Handy
  oder Tablet verwendet, oder die Verbindung über dieses Netzwerk ist nicht möglich …“. Betreiber-Beispiele aus `ANLEITUNG.md` und den
  Config-Kommentaren entfernt.

## 2026-10-12 – Gesperrtes Netz: keine Anmeldeseite

- `auth.php`: neue Funktion `in_blocked_network()` und Konstante `BLOCKED_NETWORK_MESSAGE` (aus `access_restriction()`
  herausgelöst). `login.php` antwortet aus einem Netz in `blocked_networks` mit 403 und nur dem Hinweistext, auch bei
  `?token=`. `mobile_only` ändert nichts: PCs sehen die Anmeldeseite weiterhin. Test in `test_access.py`.

## 2026-10-12 – 5 Minuten pro Tag geschenkt

- `logic.js`: `GIFT_MINUTES = 5` wird in `flexByDay` zur gearbeiteten Zeit jedes Tages mit Einträgen addiert
  (nur Gleitzeit; Homeoffice-Quote und Prognose bleiben unverändert). `app.js`: Tagesvorschau im Formular rechnet
  mit. Test `test_flextime` angepasst.

## 2026-10-10 – Screenshots als Schaufenster, Fehler „null“ im Konto-Dialog

- README: neun Screenshots (`docs/screenshots/`): alle drei Designs hell und dunkel, dabei Planung,
  Zeiterfassung, Einstellungen, Benutzerverwaltung, Tagesmenü, Neuigkeiten und drei Handy-Ansichten.
- `demo/seed.py`: legt `anna` (Nutzer) und `chefin` (Nur Lesen, sieht das Demo-Konto) wirklich an
  (Einladung wird eingelöst), dazu eine offene Einladung `max`.
- Fehler gefunden und behoben: Im Konto-Dialog eines Lese-Kontos stand zwischen den Abschnitten der Text „null“,
  weil `replaceChildren(null)` ihn als Text einfügt (`assets/admin.js`). Test ergänzt.

## 2026-10-10 – Startbildschirm und untere Leiste der Android-App folgen dem Design

Hinweis: `manifest.webmanifest` auf dem Server löschen.

- Ursache des weißen Startbildschirms und der weißen unteren Leiste: `manifest.webmanifest` hatte feste Farben
  `#ffffff`; Android nimmt Splash-Screen und Systemleisten der installierten App daraus.
- Neu: `manifest.php` erzeugt das Manifest; `theme_color`/`background_color` richten sich nach dem Cookie `look`
  (`<design>-<light|dark>`), das `design.js` bei jeder Design-/Farbmodus-Wahl und beim Systemwechsel setzt.
  Die Link-Tags in `lib/app.html`/`lib/login.html` zeigen darauf (`crossorigin="use-credentials"`, damit das
  Cookie mitgeschickt wird). Die Farbtabelle muss zu `PAGE_COLORS` in `design.js` passen.
- Android übernimmt ein geändertes Manifest erst beim Aktualisieren der installierten App (etwa einmal am Tag);
  sofort sieht man es nach Deinstallieren und erneutem „Zum Startbildschirm hinzufügen“. „Automatisch“ hält die
  Farbe des Systemmodus zum Zeitpunkt des letzten Öffnens. Nicht auf einem Android-Gerät geprüft.

## 2026-10-10 – Leistenfarbe nach Rückkehr in die App

- `design.js`: Beim Zurückkehren in die App (`visibilitychange`, `pageshow`) wird der `<meta name="theme-color">`
  ersetzt und die Farbe neu gesetzt. Android fällt dabei sonst auf die Manifest-Farbe (Weiß) zurück. Nicht
  auf einem Android-Gerät geprüft, nur der Testlauf im Desktop-Browser.

## 2026-10-10 – Wochentag-Auswahl nicht mehr abgeschnitten

- `.weekday-select select` hat in `app.css`, `klassisch.css` und `warm.css` `min-width: 15em` statt fester
  Breite, damit „Arbeitstag (nicht vorbelegt)“ in „Klassisch“ vollständig lesbar ist.

## 2026-10-10 – Screenshots in der README

Kein Upload nötig (nur Repository).

- `docs/screenshots/*.png` (Demo-Daten, erzeugt mit headless Chromium) und Abschnitt „Screenshots“ in `README.md`.
- `demo/seed.py`: Benutzername `demo` statt E-Mail-Adresse, mehr erfasste Tage, Freitag nicht mehr als
  Homeoffice vorbelegt, damit die Prognose im Rahmen bleibt.

## 2026-10-10 – Benutzername statt E-Mail-Adresse

- Anmeldung, Einladung, Passwort-Link und Kontoverwaltung nutzen einen Benutzernamen: kleingeschrieben, 2–64
  Zeichen aus `a-z 0-9 . _ - @ +` (`normalize_username()` in `lib/auth.php`). Bestehende E-Mail-Adressen
  bleiben gültig, es ist keine Datenmigration nötig.
- API/JSON: Feld `email` → `username` (auch in `me`, `shared`, `admin-overview`, `admin-export`), Aktion
  `admin-email` → `admin-username`. Der Admin-Log kennt die Aktion `username`; alte Einträge `email` bleiben lesbar.
- Datenbankspalten (`users.email`, `tokens.email`, `admin_log.*_email`) heißen bewusst weiter so, um keine
  Migration auf dem Webspace zu riskieren.
- Hilfe: die Admin-Kontakte sind keine `mailto:`-Links mehr.

## 2026-10-10 – Performance und Aufräumen (Code-Review)

Hinweis: Lässt sich die geänderte `.htaccess` nicht speichern oder gibt es danach einen 500-Fehler, den Block
`Cache-Control` darin wieder entfernen.

- Datenbank: Schema-Version in neuer Tabelle `schema_meta` (`SCHEMA_VERSION` in `lib/db.php`) statt
  Prüfung der „neuesten Tabelle“; spätere neue Spalten werden so nicht mehr übersehen. Die vorhandene
  Datenbank wird beim ersten Aufruf automatisch migriert (neue Tabelle + Indizes `sessions_expires`,
  `sessions_user`, `login_failures_at`), Daten bleiben unberührt.
- Automatische Sicherung wird nur noch beim App-Start (`GET me`) geprüft, nicht bei jeder Anfrage.
- `.htaccess`: `.js`/`.css` ein Jahr cachen (die URLs tragen `?v=<Änderungszeit>`); `setup.php` versioniert
  `app.css` jetzt ebenfalls.
- `api.php`: JSON-Antworten per gzip, wenn der Browser es anfragt und PHP zlib hat.
- Import (`import_data`): Mehrzeilen-`INSERT` in Blöcken (`db_insert_many`) statt eines Statements je Zeile.
- `app.js`: Verwaltungsbereich nach `assets/admin.js` ausgelagert und erst beim ersten Öffnen des Tabs
  „Benutzer“ geladen; Klick/Kontextmenü im Kalender einmal am Container statt je Tag; `render()`
  (lädt Schulferien nach) von `draw()` (zeichnet nur) getrennt, sodass der Lader nicht mehr `render()`
  erneut aufruft. Kein sichtbarer Unterschied für Nutzer, daher kein Eintrag in `changelog.js`.

## 2026-10-10 – Navigationsleiste beim Start nicht mehr weiß

- `<meta name="theme-color">` steht jetzt vor `design.js` im `<head>` von `lib/app.html` und
  `lib/login.html`. Vorher fand `design.js` den Tag beim Laden noch nicht, sodass bis zum Ende des
  Ladens das fest eingetragene Weiß galt (in „Warm“/„Klassisch“ dunkel sichtbar als weiße Leiste).
- `design.js` setzt die Farbe sofort aus einer Tabelle der Seitenhintergründe je Design und Farbmodus
  (`PAGE_COLORS`, muss zu den Stylesheets passen) und verfeinert sie nach dem Laden wie bisher.

## 2026-10-10 – Handy-Ansicht überarbeitet

- Systemleisten der installierten App: `design.js` setzt `<meta name="theme-color">` auf die Farbe oben
  auf der Seite (Kopfleiste in „Klassisch“, sonst der Seitenhintergrund), auch bei Design-, Farbmodus- und
  Systemwechsel. `viewport-fit=cover` mit `env(safe-area-inset-*)`-Abständen, damit die Seite unter der
  Navigationsleiste weiterläuft. Manifest: `theme_color` weiß statt blau.
- Neue `assets/mobile.css` für alle drei Designs (nach den Design-Stylesheets geladen, nie abgeschaltet):
  kompakte Kopfzeile (Titel und Links in einer Zeile, Monat darunter), Tagesmenü als Blatt am unteren
  Rand, 16-px-Felder (kein Zoom auf dem iPhone) und größere Tippflächen, Einträge als zweizeilige Zeilen
  statt breiter Tabelle, Übersicht nur in Planung und Zeiterfassung.
- Kalender auf Handys: kurze Beschriftungen („HO“, „Schule“, „Büro 8:00“) und gekürzte Feiertagsnamen
  mit weichen Trennstellen (`SHORT_LABELS`, `SHORT_HOLIDAYS` in `app.js`).
- Langes Drücken auf einen Tag öffnet das Tagesmenü (`setupLongPress()`; iOS kennt kein `contextmenu`
  bei langem Tippen), der Hinweis unter dem Kalender nennt auf Touch-Geräten Tippen/lange drücken.
- Einträge werden auf Handys durch Antippen der Zeile bearbeitet (der Knopf „Bearbeiten“ ist dort
  ausgeblendet).
- Reiter in allen Designs ohne abgeschnittene Wörter.
- Tests: `test_phone_view` in `tests/test_ui.py`; `test_design_switch` zählt nur die Design-Stylesheets.

## 2026-10-10 – Handy-App, Zugriffssperre, Vorbereitung für GitHub

Enthält auch alle Dateien der Einträge vom 05.10. darunter (waren noch nicht hochgeladen) und repariert den Server
nach dem Upload vom 09.10.

Eingebaut aus den Änderungen vom 09.10., die auf dem alten Stand vom 02.10. entstanden waren:

- Reparatur: Am 09.10. wurden `lib/auth.php`, `lib/app.html`, `lib/login.html`, `lib/config.php` und
  `.htaccess` durch Fassungen vom 02.10. ersetzt. Die alte `auth.php` deklariert `admin_overview()` ein
  zweites Mal (heute in `lib/admin.php`) → HTTP 500.
  `diagnose.php` vom Server löschen.
- Installierbare Web-App: `manifest.webmanifest`, Symbole in `assets/icons/` (weißes Haus auf `#2563eb`),
  Manifest-, Icon- und Apple-Tags im `<head>` von `lib/app.html` und `lib/login.html`. Kein Service Worker.
  Kein `AddType` für `.webmanifest` in der `.htaccess` (stand im Verdacht, den 500er auszulösen).
- Zugriffssperre für Nicht-Admins (`config` `access`: `blocked_networks` als IP/CIDR, `mobile_only` per
  User-Agent): `access_restriction()` in `lib/auth.php`; `current_user()` liefert für gesperrte Benutzer
  null (die Sitzung bleibt auf dem erlaubten Gerät gültig), `login()` und `redeem_link()` lehnen mit 403
  ab, der Einladungslink bleibt gültig. Admins sind ausgenommen. `config.sample.php`: Block mit Standard
  „aus“.
- Tests: `tests/test_access.py` (3 Tests), `PhpServer(extra_config)` in `tests/support.py`.
- GitHub-Vorbereitung: `.gitignore` (Konfiguration, Datenbanken, `lokal/php/`, Exporte,
  IDE-Dateien, `CLAUDE.local.md`), `lokal/data/.gitkeep`, `README.md`; `ANLEITUNG.md` allgemein
  umgeschrieben (kein Hoster, kein Schlüssel, kein persönlicher Pfad; neu: Konfiguration anlegen, Handy-App,
  Zugriff einschränken, nginx, lokal unter Linux). `lokal/starten.bat` nimmt `php` aus dem `PATH`, wenn
  `lokal/php/php.exe` fehlt.

## 2026-10-05 – Farbmodus-Schalter, Rahmenkontraste, Wochentag-Beschriftung

- *Einstellungen → Darstellung → Farbmodus*: Automatisch (System), Hell oder Dunkel, pro Browser (localStorage
  `farbmodus`), auch auf der Anmeldeseite. `design.js` setzt `<html data-scheme>`; jedes Stylesheet hat die dunklen
  Farben zweimal: im `prefers-color-scheme`-Block (außer bei `data-scheme="light"`) und für `data-scheme="dark"`.
- Rahmen von Eingabefeldern, Auswahllisten, Knöpfen und Ort-Schalter erreichen jetzt mindestens 3:1 zum Hintergrund
  (WCAG 1.4.11): neue Farbe `--field` in „Modern“ und „Warm“ (vorher 1,2–1,5:1), „Klassisch“ dunkel 3,05 → 3,87.
  Kartenrahmen in „Warm“ deutlicher (1,35 → 1,56 hell, 2,21 dunkel).
- Wochentage: „Arbeitstag“ heißt jetzt „Arbeitstag (nicht vorbelegt)“; die Wochentage stehen in einer eigenen,
  vollen Zeile (vorher ragten die zwei Spalten bei ca. 1024 px Fensterbreite aus der Karte), unter 700 px einspaltig.

## 2026-10-05 – Drittes Design („Warm“)

- Neues Design „Warm“ (`assets/warm.css`, baut auf `app.css` auf; Unterschiede im Block „Warm: components“ am
  Ende): Elfenbein-/Sandtöne, gedämpfter Tonrot-Akzent, abgerundete Karten, Reiter als Segment-Schalter,
  Serifen-Überschriften. Kontrast geprüft wie bei den anderen (Text ≥ 4,5:1, Hover ≥ 3:1, hell und dunkel).
- Behoben in allen Designs: „max. 30,0 %“ unter dem Balken stieß an „Noch … möglich“ (zu wenig Abstand); große Zahlen
  der Auswertung dichter an ihren Überschriften (Klassisch, Warm); Tageszahl und Beschriftung im Kalender zu eng;
  Schulferien-Name in schmalen Kalenderkacheln mitten im Wort abgeschnitten (jetzt „Herbstf…“).
- Geprüft per Skript in 3 Designs × hell/dunkel × Desktop/Handy × 7 Ansichten (Tabs, Neuigkeiten, Kontodetails,
  Menü): Textkontrast, Hover-Kontrast, Überlappungen, Abstände unter 6 px, abgeschnittene Texte, Seitenbreite.

## 2026-10-05 – Zweites Design („Klassisch“) und Darstellungsfehler

- Unter *Einstellungen → Darstellung* lässt sich zwischen „Modern“ (bisher, Standard) und „Klassisch“ wählen
  (eckig, Serifen-Überschriften, dunkelblaue Kopfleiste, Kalender als Raster). Neue Dateien `assets/klassisch.css`
  und `assets/design.js`; die Wahl gilt pro Browser (localStorage) und auch auf der Anmeldeseite. Beim Umschalten
  bleibt das alte Stylesheet aktiv, bis das neue geladen ist (sonst kurz ungestylte Seite).
- Behoben: Primärknöpfe (z. B. „Verstanden“) im klassischen Dunkelmodus beim Hovern unsichtbar; deaktivierte Knöpfe
  im modernen Design nicht erkennbar; Bildlaufleiste über dem Text in der Neuigkeiten-Liste und im Protokoll.
- Geprüft: Textkontrast aller Bedienelemente in beiden Designs, hell und dunkel, normal und beim Hovern; jeder Text
  erreicht mindestens 4,5:1 (WCAG AA). „Klassisch“ hat dafür kräftigere Farben, Linien und Neben-Texte bekommen.
- Übersichtlichkeit: Hinweistexte gekürzt oder entfernt (Einstellungen, Daten, Hilfe & Kontakt, Benutzer,
  Kontodetails, Anmeldeseite); Wochentage als zweispaltiges Raster; Eingabefelder, Auswahlfelder und Knöpfe einer
  Zeile gleich hoch; der gewählte Ort in der Zeiterfassung (Klassisch) sieht nicht mehr wie ein Hauptknopf aus.
- Lokale Demo mit Beispieldaten in `demo/` (wird nicht hochgeladen).

## 2026-10-05 – Kontoverwaltung für Admins

- Nur für Admins: Kontenliste mit Suche/Filter und Detailansicht je Konto (Rolle, E-Mail, Sperren, Abmelden,
  Freigaben, Export, Löschen) sowie ein Protokoll aller Admin-Aktionen. Code in `lib/admin.php` (neu).
- Datenbank: neue Tabelle `admin_log`, neue Spalte `users.locked_at` (werden automatisch angelegt).

## 2026-10-05 – Heutiger Tag im Kalender

- Der heutige Tag hat einen Rahmen in der Akzentfarbe, die Tageszahl steht in einem kleinen farbigen Kreis.

## 2026-10-05 – Wochentage als Homeoffice/Büro, Neuigkeiten, Hilfe & Kontakt

- **Wochentage:** Unter *Einstellungen → Wochentage* gibt es zusätzlich „Homeoffice“ und „Büro“. Solche
  Wochentage sind Arbeitstage und gelten ohne eigenen Planungseintrag als so geplant (Kalender, Prognose,
  Vorbelegung der Zeiterfassung). Ein Klick im Kalender wechselt Standard → anderer Ort → Frei → Standard;
  im Rechtsklick-Menü ist der Standard mit „(Standard)“ markiert (auch bei Frei/Berufsschule).
  Neue optionale Einstellungsfelder `homeOfficeDays`, `officeDays` (Teilmengen von `workdays`); ältere
  gespeicherte Einstellungen bekommen sie beim Laden als leere Listen. Keine Datenbankänderung.
- **Neuigkeiten:** Nach einem Update öffnet sich einmal ein Fenster mit den Änderungen (Inhalt aus
  `assets/changelog.js`); jederzeit über „Neuigkeiten“ oben rechts. Was gesehen wurde, merkt sich der
  Browser (localStorage, pro Konto) – auf einem neuen Gerät erscheinen die Einträge seit Kontoerstellung noch einmal.
- **Hilfe & Kontakt:** Neuer Abschnitt unter *Einstellungen*, der erklärt, wofür man einen Admin braucht
  (Lese-Konten und Freigaben, Einladungen, Passwort-Links, Konto löschen), mit den E-Mail-Adressen der Admins
  (`GET me` liefert jetzt `createdAt` und `admins`). Hinweise auch unter *Daten* (Lesezugriff), im Hinweis für
  Lese-Konten ohne Freigabe und auf der Anmeldeseite (Passwort vergessen).

## 2026-10-05 – Automatische Datensicherung

- Alle 7 Tage (beim ersten Aufruf danach) Kopie der SQLite-Datenbank nach `data/backups/`, die letzten 8
  bleiben. Einstellbar mit `backup_days` / `backup_keep` in `lib/config.php`. Anzeige im Tab *Benutzer → Sicherung*.

## 2026-10-05 – Lese-Konten und Cache-Fix

- Neue Rolle **„Nur Lesen“**: kein eigenes Erfassen, sieht Planung, Einträge und Auswertung der Konten, die ein
  Admin unter „Darf sehen“ freigibt. Besitzer sehen unter *Einstellungen → Daten*, wer ihre Daten lesen darf.
  Datenbank: neue Tabelle `viewer_access`, neue Spalten `users.is_viewer`, `tokens.is_viewer` (automatisch ergänzt).
- JS/CSS werden mit Versionsnummer (`?v=<Änderungszeit>`) ausgeliefert, damit nach Updates keine alten Dateien
  aus dem Browser-Cache geladen werden (Fehler „Cannot read properties of null (reading 'checked')“).
- Tests laufen auch unter Linux (System-PHP, Chromium).

## 2026-10-02 – Web-Version

- Umstieg von der früheren Desktop-Version auf eine PHP-Web-App für einen Shared-Webspace (SQLite, optional MySQL).
- Anmeldung mit E-Mail und Passwort, Konten nur per Einladungslink, Passwort-Links, Admin-Verwaltung, `setup.php`.
- Planung im Kalender (Klick: Homeoffice → Büro → Frei; Rechtsklick: Urlaub, Krank, Berufsschule/Studium,
  Zeit erfassen), Feiertage nach Bundesland, Schulferien (nur Anzeige, openholidaysapi.org).
- Wochentage als Arbeitstag, Berufsschule/Studium oder Frei.
- Zeiterfassung mit Prognose des Homeoffice-Anteils, Gleitzeitkonto mit Korrekturen.
- Export/Import, auch der Datei der Desktop-Version (`eintraege.json`).
