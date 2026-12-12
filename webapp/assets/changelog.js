"use strict";

// What's new, for the "Neuigkeiten" dialog (shown once after an update, see app.js showNews).
// Every account sees every entry, so write for all users: what changed for them, in plain
// German, without technical or admin-only instructions (those belong in CHANGELOG.md or
// ANLEITUNG.md). Newest first; every entry needs a unique, never changing id, because the
// dialog remembers the newest id a user has seen. Optional `ask`: what only an admin can do
// for the user (not shown to admins).

const CHANGELOG = [
  {
    id: "2026-12-12-farbmodus-schalter",
    date: "2026-12-12",
    title: "Hell oder Dunkel mit einem Klick",
    items: [
      "Oben rechts gibt es jetzt einen Schalter für den Farbmodus: Ein Klick wechselt zwischen Automatisch (wie dein "
        + "Gerät), Hell und Dunkel. Die Wahl merkt sich dein Browser, auch auf der Anmeldeseite.",
      "Kleinere Feinschliffe an Abständen, Schatten und Schriftgrößen in allen drei Designs. Die Büro-Quote zeigt "
        + "zusätzlich ✓ oder ✗, damit man sie nicht nur an der Farbe erkennt.",
    ],
  },
  {
    id: "2026-11-23-noch-moeglich",
    date: "2026-11-23",
    title: "„Noch X h möglich“ berücksichtigt deine Planung",
    items: [
      "Die Anzeige „Noch … h möglich“ zieht jetzt das Homeoffice ab, das du für die restlichen Tage schon geplant hast. "
        + "Ist der Rest des Monats komplett geplant, zeigt sie nur noch, was zusätzlich möglich wäre, und bei zu viel "
        + "Homeoffice „… h über dem Limit“.",
    ],
  },
  {
    id: "2026-11-23-sollzeit",
    date: "2026-11-23",
    title: "Sollzeit an freien Tagen mit Eintrag",
    items: [
      "Hast du an einem Tag gearbeitet, den du als frei, Urlaub, Schule oder krank eingetragen hattest, zählt dieser Tag "
        + "jetzt auch zur Sollzeit. Vorher stand seine Zeit nur in der Ist-Zeit, und die Büro-Quote fiel zu hoch aus.",
    ],
  },
  {
    id: "2026-11-23-haertung",
    date: "2026-11-23",
    title: "Sicherer und zuverlässiger",
    items: [
      "Anmelden: Wer ein falsches Passwort für deinen Namen eingibt, sperrt dich nicht mehr für 15 Minuten aus – "
        + "die Begrenzung gilt jetzt je Name und Gerät.",
      "Passwörter dürfen höchstens 72 Bytes lang sein (Umlaute zählen doppelt), denn länger wurde bisher still gekürzt.",
      "Sollstunden wie „7:99“ werden jetzt abgelehnt statt falsch gerechnet. Datumsangaben brauchen ein Jahr zwischen 1900 und 2999.",
      "Anmelden, Konto anlegen und Eintrag speichern lassen sich nicht mehr durch einen Doppelklick doppelt auslösen.",
      "Ein Einladungslink geht nicht verloren, wenn beim ersten Öffnen kurz das Netz ausfällt.",
      "Reformationstag 2017 ist als Feiertag in allen Bundesländern eingetragen.",
    ],
  },
  {
    id: "2026-11-05-buropraesenz",
    date: "2026-11-05",
    title: "Büropräsenz wie im Report",
    items: [
      "In der Seitenleiste steht jetzt der Block „Büropräsenz“: Sollzeit, Ist-Zeit, Büro-Zeit, Soll-Büro, Delta, "
        + "Büro-Quote und die Vorschau zum Monatsende, gerechnet wie im Büropräsenz-Report.",
      "„Noch X h möglich“ ist dasselbe wie die Vorschau, nur umgekehrt: so viel Homeoffice passt noch in den Monat, "
        + "ohne die Quote zu verfehlen.",
    ],
  },
  {
    id: "2026-11-05-sollzeit-deckel",
    date: "2026-11-05",
    title: "Homeoffice-Anteil nach Sollzeit gedeckelt",
    items: [
      "Der Homeoffice-Anteil wird jetzt von der Ist-Zeit berechnet, höchstens aber von der Sollzeit des Monats. "
        + "Mehrarbeit lässt den Anteil damit nicht mehr kleiner aussehen. Das Limit bleibt bei maximal 30 %.",
    ],
  },
  {
    id: "2026-10-13-antworten",
    date: "2026-10-13",
    title: "Antworten auf deine Rückmeldungen",
    items: [
      "Wenn ein Admin auf einen Vorschlag oder Fehler antwortet oder ihn als erledigt markiert, erfährst du es hier: "
        + "Die Neuigkeiten öffnen sich beim nächsten Start und zeigen deine Rückmeldung mit der Antwort ganz oben.",
    ],
  },
  {
    id: "2026-10-13-uebersicht",
    date: "2026-10-13",
    title: "Übersichtlicher und Feedback-Knopf",
    items: [
      "Oben rechts gibt es den Knopf „Feedback“: Er führt direkt zum Formular für Vorschläge und Fehler.",
      "In den Einstellungen sind Passwort, Daten und Hilfe & Rückmeldung jetzt einklappbar, damit die Seite kürzer ist.",
    ],
  },
  {
    id: "2026-10-13-rueckmeldungen",
    date: "2026-10-13",
    title: "Vorschläge und Fehler melden",
    items: [
      "Unter Einstellungen gibt es jetzt „Vorschlag oder Fehler melden“. Schreib einfach auf, "
        + "was dir fehlt oder nicht funktioniert – die Nachricht sehen die Admins.",
      "Darunter siehst du deine Rückmeldungen mit ihrem Stand: eingegangen, gelesen oder erledigt.",
    ],
  },
  {
    id: "2026-10-12-geschenkte-minuten",
    date: "2026-10-12",
    title: "5 Minuten pro Tag geschenkt",
    items: [
      "Für jeden Tag mit erfasster Arbeitszeit werden dir 5 Minuten geschenkt: Sie zählen in der Gleitzeit "
        + "als zusätzlich gearbeitet. Das Homeoffice-Limit bleibt davon unberührt.",
    ],
  },
  {
    id: "2026-10-10-benutzername",
    date: "2026-10-10",
    title: "Anmelden mit Benutzername",
    items: [
      "Statt der E-Mail-Adresse gibt es jetzt einen Benutzernamen (2–64 Zeichen: Buchstaben ohne Umlaute, "
        + "Ziffern und . _ - @ +). Deine bisherige Anmeldung funktioniert unverändert weiter.",
    ],
  },
  {
    id: "2026-10-10-handy-ansicht",
    date: "2026-10-10",
    title: "Besser auf dem Handy",
    items: [
      "Die Ansicht auf dem Handy ist aufgeräumter: kompaktere Kopfzeile, kurze Beschriftungen im Kalender "
        + "(z. B. „HO“) und größere Felder und Knöpfe.",
      "Lange auf einen Tag drücken öffnet das Menü für Urlaub, Krank, Berufsschule und die Zeiterfassung, "
        + "jetzt auch auf dem iPhone.",
      "Einträge in der Zeiterfassung bearbeitest du auf dem Handy, indem du sie antippst.",
      "Als App auf dem Startbildschirm passen sich die Leisten oben und unten an die Farben der Seite an.",
    ],
  },
  {
    id: "2026-10-10-handy",
    date: "2026-10-10",
    title: "Als App auf dem Handy",
    items: [
      "Du kannst den Homeoffice-Rechner jetzt wie eine App auf dem Startbildschirm ablegen, mit eigenem Symbol und "
        + "ohne Browserleiste. iPhone: in Safari auf das Teilen-Symbol tippen → „Zum Home-Bildschirm“. "
        + "Android: in Chrome im Menü (⋮) „App installieren“ wählen.",
      "Die Anmeldung bleibt 30 Tage erhalten, du musst dich also nicht jedes Mal neu anmelden.",
      "Je nach Einstellung lässt sich der Homeoffice-Rechner nur auf bestimmten Geräten oder nicht aus bestimmten "
        + "Netzwerken nutzen. Beim Anmelden steht dann, woran es liegt.",
    ],
  },
  {
    id: "2026-10-05-design",
    date: "2026-10-05",
    title: "Neue Designs zur Auswahl",
    items: [
      "Unter Einstellungen → Darstellung kannst du zwischen drei Designs wählen: dem bisherigen („Modern“), "
        + "„Klassisch“ (eckig, mit dunkelblauer Kopfleiste und einem Kalender wie ein gedruckter Monatskalender) "
        + "und „Warm“ (helle Sandtöne, weiche Karten, viel Luft).",
      "Ebenfalls dort: Farbmodus „Automatisch“, „Hell“ oder „Dunkel“, falls dir die automatische Wahl nicht gefällt.",
      "Übersichtlicher: weniger Hinweistexte, Wochentage in den Einstellungen als ordentliche Tabelle, mehr Abstand "
        + "in der Auswertung und im Kalender. Ein normaler Arbeitstag heißt dort jetzt „Arbeitstag (nicht vorbelegt)“.",
      "Eingabefelder und Knöpfe haben deutlichere Ränder.",
      "Behoben: Knöpfe waren beim Darüberfahren teils schlecht lesbar, und die Bildlaufleiste lag in der Liste der "
        + "Neuigkeiten über dem Text.",
    ],
  },
  {
    id: "2026-10-05-kontoverwaltung",
    date: "2026-10-05",
    title: "Kontoverwaltung für Admins",
    items: [
      "Admins können Konten jetzt ausführlicher verwalten, z. B. vorübergehend sperren oder die E-Mail-Adresse "
        + "ändern. Was Admins an Konten ändern, wird protokolliert.",
    ],
  },
  {
    id: "2026-10-05-heute",
    date: "2026-10-05",
    title: "Heutiger Tag besser sichtbar",
    items: ["Im Kalender ist der heutige Tag jetzt farbig umrandet, die Tageszahl steht in einem blauen Kreis."],
  },
  {
    id: "2026-10-05-wochentage",
    date: "2026-10-05",
    title: "Wochentage fest als Homeoffice oder Büro",
    items: [
      "Unter Einstellungen → Wochentage kannst du einen Wochentag jetzt direkt als „Homeoffice“ oder „Büro“ "
        + "einstellen. Diese Tage sind im Kalender automatisch so geplant und zählen in der Prognose mit – "
        + "kein Durchklicken mehr Tag für Tag.",
      "Einzelne Tage änderst du weiterhin per Klick oder Rechtsklick im Kalender; was du dort planst, "
        + "geht vor.",
    ],
  },
  {
    id: "2026-10-05-neuigkeiten",
    date: "2026-10-05",
    title: "Neuigkeiten und Hilfe",
    items: [
      "Nach einem Update zeigt die App einmal, was neu ist. Alle Änderungen findest du jederzeit über "
        + "„Neuigkeiten“ oben rechts.",
      "Unter Einstellungen → Hilfe & Kontakt steht, wofür du einen Admin brauchst und wer Admin ist.",
    ],
  },
  {
    id: "2026-10-05-sicherung",
    date: "2026-10-05",
    title: "Automatische Datensicherung",
    items: ["Die Daten werden jetzt regelmäßig automatisch auf dem Server gesichert."],
  },
  {
    id: "2026-10-05-lesekonten",
    date: "2026-10-05",
    title: "Lese-Konten",
    items: [
      "Neue Kontoart „Nur Lesen“: z. B. eine Führungskraft kann Planung, Einträge und Auswertung "
        + "freigegebener Konten ansehen, aber nichts ändern.",
      "Unter Einstellungen → Daten siehst du, wer deine Daten lesen darf.",
    ],
    ask: "Lese-Konten und ihre Freigaben richtet ein Admin ein – melde dich dort, wenn jemand deine Daten sehen soll.",
  },
  {
    id: "2026-10-05-cache",
    date: "2026-10-05",
    title: "Fehlerbehebung nach Updates",
    items: ["Behoben: Direkt nach einem Update konnte die App eine Fehlermeldung zeigen, bis man die Seite neu lud."],
  },
  {
    id: "2026-10-02-webversion",
    date: "2026-10-02",
    title: "Start der Web-Version",
    items: [
      "Anmeldung mit E-Mail und Passwort, Konten nur per Einladung.",
      "Planung im Kalender (Klick: Homeoffice, Büro, Frei; Rechtsklick: Urlaub, Krank, "
        + "Berufsschule/Studium und Zeit erfassen), Feiertage und Schulferien nach Bundesland.",
      "Zeiterfassung mit Prognose des Homeoffice-Anteils und Gleitzeitkonto.",
      "Wochentage als Arbeitstag, Berufsschule/Studium oder Frei einstellbar.",
      "Export und Import der eigenen Daten, auch aus der früheren Desktop-Version.",
    ],
    ask: "Neue Personen einladen oder einen Passwort-Link erstellen kann nur ein Admin.",
  },
];
