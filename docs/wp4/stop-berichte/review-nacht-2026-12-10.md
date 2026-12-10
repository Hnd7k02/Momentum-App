# WP4 – Review des Nachtlaufs vom 9. auf den 10. Dezember 2026

Dein Auftrag: die Antworten auf STOP 3a festhalten, den Fehler vom iPhone beheben, ein Satz
bestätigt sich beim Tippen, die Nachträge aus deinem Review von 2b – und dann die Blöcke 3b, 4
und 5 ohne Halt, mit einem Review um 7:00. Dieser Bericht ist das Review. Die Einzelheiten je
Block stehen in `stop-3b.md`, `stop-4.md` und `stop-5.md`; was entschieden wurde, in
`docs/decisions.md` als D235 bis D241.

## 0. Kurz vorweg

- **Das Modell.** Gebaut hat **Claude Fable 5.2** (`claude-fable-5-2`), in einer Session, ohne
  Agenten für eine Entscheidung. Agenten haben am Ende fünfmal **nur gelesen**, als zweites Paar
  Augen: den Kern und den Speicher der Nacht, dann Pläne, Orte und Adressen, dann das Training,
  dann die übrigen Screens (Suche, Abschluss, Erfolge, Übungsdetail, Pause, Planwahl), zuletzt
  Gesten und Fokus gegen das, was Safari auf dem iPhone anders macht. Keiner hat etwas
  geändert. Jeden Befund habe ich selbst im Code nachvollzogen und erst dann behoben (Fehler
  22, 25 bis 32, 35 bis 41 und 42 bis 44), die meisten mit einem Test oder einer Prüfung, die
  am alten Stand rot ist. Einer hat sich im Browser nicht bestätigt, vier sind Fragen an dich
  (49 bis 52).
- **Wie weit.** Alles aus dem Auftrag ist gebaut: der Fehler vom iPhone (D236), der Satz, der
  sich selbst bestätigt (D237), die Blöcke **3b, 4 und 5** (D238, D239, D240). Danach blieb
  Zeit für das eigene Review bei 320, 393 und 430 px und auf Englisch (D241). **Block 6 ist
  nicht begonnen.**
- **Die Vorschau:** <https://hnd7k02.github.io/Momentum-preview/> – veröffentlicht um 04:47 aus
  dem Stand `0dc1b59` und um 05:59 noch einmal aus dem letzten, `d5dc9cb` (Commits `0c99f79`
  und `841fd77` in `Momentum-preview`; `main` ist beide Male vorgespult, nicht erzwungen). Die
  Dateien an der Adresse sind Byte für Byte die geprüften. Sie öffnet eine neue Datenbank,
  `momentum-gym-preview-nacht`, und beginnt deshalb auf jedem Gerät mit der Einführung. Danach:
  Einstellungen → «Prüfdaten laden» → «Ersetzen».
- **Der Stand im Repo.** `claude/momentum-wp4` steht auf dem Commit, der diesen Bericht enthält; der
  Code ist `d5dc9cb`, danach kamen nur noch Bericht, Bilder und `HANDOVER.md` – als Vorspulen vom
  Session-Branch `claude/momentum-wp4-nachtlauf-qd4jnb`. Kein Merge, kein Push auf den
  Standard-Branch, kein erzwungener Push, kein Pull Request, kein Go-live.
- **Zweimal neu gestartet.** Der Container der Session wurde in der Nacht zweimal neu
  gestartet (zuletzt um 01:57). Verloren ging nichts – es war jeweils alles committet oder im
  Arbeitsverzeichnis –, aber ein laufender Prüflauf musste neu angesetzt werden.
- **Die fünf wichtigsten Fragen** stehen in Abschnitt 9 zuoberst.

## 1. Was gebaut ist und was fehlt

### §1 – Deine Antworten auf STOP 3a

Festgehalten als **D235**, alle acht. Gebaut, was daraus folgt: die fünf Halteübungen im Katalog
(Block 4), «Rückgängig» bleibt, der Ausschnitt im Training ist ein Bild, das aufleuchtet (kein
zweiter 3D-Körper), ausserhalb des Trainings steht jeder Satz in seiner eigenen Einheit. Commit:
`f86428d` (zusammen mit §2).

### §2 – Der Fehler vom iPhone: Der Körper blieb nach einem Detail in der Nahansicht

**Behoben, D236, `f86428d`.** Im Session-Browser mit echten Touch-Ereignissen nachgestellt: Nach
einem Tipp auf Kreuz, Scheibe oder Bühne blieb der Zoom bei 2,6; in jedem Fall war der Körper
danach schmaler gezeichnet als vorher. Drei Ursachen, alle behoben:

1. Der Rückweg der Kamera blieb nach einem Schritt stehen (ein Bild, das für einen gehaltenen
   Körper gezeichnet wurde, obwohl er nicht mehr gehalten war, verbrauchte die Anfrage für das
   nächste Bild).
2. Das Fenster der Nahansicht wurde als Quadrat übergeben; die Kamera blieb danach quadratisch,
   und der Körper war um das Seitenverhältnis der Bühne schmaler (0,82 bei 393 px).
3. Ein einzelner Finger auf dem Körper hielt den Rückweg an – der nächste Tipp, ein ruhender
   Daumen, der Anfang eines Scrollens.

Dazu eine Härtung: Der Grund eines Sheets schliesst nur noch für einen Druck, der auf ihm
begonnen hat. Im Session-Browser öffnete und schloss sich das Detail sonst mit demselben Tipp.

**Die Prüfung** ist `scripts/verify/body-return.mjs`: geschlossen mit Kreuz, Scheibe, Tipp auf
die Bühne, Zurück, Wischen und Escape, in Ruhe und unterwegs, nach zwei Fingern, nach einer
Drehung, mit einem Finger dazwischen, mit «Bewegung reduzieren» – und sie vergleicht **das Bild
der Bühne** mit dem Bild vom Anfang. Gegen die Kamera von vorher sind 18 ihrer 22 Prüfungen rot.

**Was fehlt:** der Beweis auf dem iPhone. Der Session-Browser ist Chromium mit
Software-Rendering; nachgestellt ist der Fehler dort, nicht auf deinem Gerät.

### §3 – Ein Satz bestätigt sich, wenn etwas getippt wurde

**Gebaut, D237, `0d8998a`.** Ein Feld der offenen Zeile hat einen anderen Wert als am Anfang, und
die Zeile wird verlassen – «Fertig» auf der Tastatur, ein Finger woanders: Der Satz ist
gespeichert, als wäre der Haken getippt, und die nächste Zeile steht da. Vom Gewicht zu den
Wiederholungen derselben Zeile ist kein Verlassen, ein Finger auf dem Haken oder auf der Einheit
der Zeile auch nicht. Eine Zeile, die niemand geändert hat, wartet auf ihren Haken; eine mit
einem leeren Feld sagt, was fehlt, und schreibt nichts. Verlassen und getippt ist **ein** Satz.

**Wo das iPhone anders sein kann** (dein Auftrag):

- **«Fertig».** Der Session-Browser hat keine Tastatur auf dem Bildschirm; «Fertig» ist dort die
  Eingabetaste, auf die das Feld den Fokus abgibt. Auf dem iPhone tut das die Leiste über dem
  Ziffernblock selbst. Beides endet im selben Ereignis – ein Feld ohne Fokus.
- **Ein Finger auf einem Knopf.** Safari gibt einem Knopf beim Antippen keinen Fokus. Ob das
  Feld den Fokus dabei verliert, ist hier nicht zu sehen. Die App hängt seit dem eigenen Review
  nicht mehr daran (D241): Sie verlässt die Zeile auf zwei Wegen – wenn das Feld den Fokus
  abgibt (dann liest sie den Druck des Fingers selbst, `pressOrigin`), **und** wenn ein Klick
  ausserhalb der Zeile ankommt, während der Fokus noch in einem ihrer Felder steht. Der zweite
  Weg braucht von Safari nur den Klick. Beide zusammen sind ein Satz, nie zwei.
- **Ein Finger auf leerem Grund.** Safari schickt für einen Tipp auf etwas, das kein Knopf ist,
  oft weder einen Klick noch nimmt es dem Feld den Fokus: Die Tastatur bleibt offen, und die
  Zeile ist dann sichtbar noch in Arbeit – bis «Fertig» oder zum nächsten Tipp auf etwas
  Bedienbares. Im Session-Browser verlässt auch dieser Tipp die Zeile. **Das ist der
  Unterschied, den ich erwarte**; er lässt nichts verloren gehen.
- **Die Tastatur mit einem Wisch schliessen.** Ob das Feld dabei den Fokus verliert, ist
  ungeprüft; falls nicht, gilt dasselbe wie beim leeren Grund.
- **Ein Screenreader.** Ein Doppeltipp von VoiceOver ist ein Klick ohne Druck und ohne
  Fokuswechsel. Genau diesen Fall fängt der zweite Weg ab; nachgestellt ist er mit einem Klick
  aus dem Skript, nicht mit VoiceOver.

**Was sich dadurch geändert hat:** Der Zurück-Knopf des Trainings warf früher weg, was in einer
offenen Zeile getippt war. Ein Finger darauf verlässt die Zeile jetzt wie jeder andere: Eine
geänderte Zeile ist ein Satz, bevor der Screen schliesst (Frage 2).

### §4 – Die Nachträge aus deinem Review von 2b

Alle drei liegen schon vor dem Nachtlauf in der Geschichte von 3a:

- `5f3641e` – die Einführung liest «gehalten ab» aus dem Kern statt es selbst zu rechnen.
- `f4d5d84` – `muscles.mjs` sagt und prüft die Regel für «Leistungstrend»: das Mittel vor dem
  Runden.
- `17c0b1f` – im Handover vermerkt: Das Prüfprofil wird auch mit dem Live-Build ausgeliefert
  und nur zur Laufzeit versteckt; es muss vor dem Go-live heraus (Block 6, nicht gebaut).

### Block 3b – Rekord, Rückfrage, Abschluss, Übungsdetail (D238)

Commits: `aa0310e`, `5c8b8ed`, `4e05161`, `6ef55aa` (Bericht). Gebaut: der Rekord in der Zeile,
in der er fällt, mit «+1» oder «+2,5 kg»; die stille Notiz (Frage 34); der Ausschnitt leuchtet
als Bild auf; die Rückfrage «Stimmt das?» (O3); der Abschluss nach Mockup 07 mit «Als Plan
speichern»; ein gespeichertes Training steht sofort in Chart und Körper; das Übungsdetail in
neuer Form mit jedem Satz in seiner Einheit; keine Obergrenze der Pläne mehr (O7).

**Was fehlt:** nichts aus dem Plan des Blocks.

### Block 4 – Pläne, Planwahl, Suche, eigene Übung, Ziehen und Wischen (D239)

Commits: `7bcda7c`, `1a4814a`, `54c7563`, `ee8f9dd`, `5b8666b` (Bericht). Gebaut: «Pläne» als
Karten; ein Plan als Ort mit Adresse, ohne «Sichern»; die Planwahl vor dem Training; die Suche
als hohes Sheet mit zwei Filtern, «Zuletzt genutzt» und Mehrfachwahl; die eigene Übung mit ihrer
Verteilung; Ziehen am Griff und Wischen in Plan und Training, mit einem zweiten Weg (Tipp auf den
Griff, Pfeiltasten); sechs neue Einträge im Katalog (Muscle-up und fünf Halteübungen); alle
Sheets auf der Farbe des Grundes. Keine Vorlagen-Pläne, kein Import von Plänen.

**Was fehlt:**

- Die Reihenfolge eines **freien** Trainings wird nicht gespeichert (Frage 16) – das wäre ein
  neues Feld an der Session und ist deine Entscheidung.
- **Der Hintergrund unter einem Sheet ist für Screenreader nicht abgeschaltet.** `aria-modal`
  hält VoiceOver im Sheet; den Baum darunter zusätzlich stillzulegen, habe ich ohne Gerät nicht
  gebaut: Das Muskel-Sheet lässt den Körper darunter mit Absicht bedienbar, und die Hinweise
  («Rückgängig») stehen im selben Baum (`stop-4.md`, Punkt 15).

### Block 5 – Meilensteine, Erfolge, Pause, sieben Tage, Einstellungen (D240)

Commits: `12b9185`, `0081d36`, `c26ed85`, `35a4583`, `24c4326` (Bericht). Gebaut: 46
Meilensteine in zwölf Reihen, aus den Sätzen gerechnet und nirgends gespeichert; «Erfolge» nach
Mockup 06; der Abschluss nennt die Meilensteine des Trainings; die Pause als Schalter (K10,
O10); sieben Tage zurück über «Letzte 7 Tage» in den Einstellungen (Frage 18); die Einstellungen
nach Mockup 09; das Körpergewicht mit neutraler Linie; «Daten dieser App löschen» in zwei
Schritten; das Prüfprofil zeigt alles Neue.

**Was fehlt:**

- **«Zuletzt gesichert am …»** unter «Backup exportieren» (Mockup 09): Dafür müsste die App
  festhalten, wann zuletzt exportiert wurde – eine neue gespeicherte Tatsache. Vorbereitet ist
  nichts ausser der Zeile; ich habe sie nicht ohne dich eingeführt (Frage 37).

### Das eigene Review nach den Blöcken (D241)

Commits: `7cdd609`, `a2fe035`, `3fcbdc5`, `025ec56`, `c245510`, `040bfac`, `386fb99`, `0dc1b59`, `d5dc9cb`. Bei 320, 393 und 430 px durch alle Screens der Nacht gegangen,
auf Deutsch und auf Englisch (43 Bilder je Breite und Sprache), und D235 bis D240 noch einmal
gegen den Code gelesen. Was dabei herauskam, ist gebaut:

1. **Ein Klick, der keinen Fokus nimmt, verlässt die Zeile** – der zweite Weg von §3 oben.
2. **Das Körpergewicht wird an einem Ort eingetragen** (deine Antwort 6 auf STOP 3a; sie hätte
   in Block 5 gehört und fehlte). Die Karte einer Körpergewichtsübung im Training sagt den Wert
   und öffnet das Sheet des Körpergewichts über dem Training – ohne eigenes Feld. Der Eintrag
   gilt **für den Tag des Trainings**: Ein nachgetragenes Training rechnet mit dem Gewicht
   seines Tages, und das Sheet sagt, für welchen Tag es einträgt, wo das nicht heute ist
   (Frage 45).
3. **Der Abschluss zeigt die Seite des Körpers, auf die mehr von den Sätzen ging.** Nach einem
   Zug-Tag stand der Körper von vorn da, der Rücken ein Streifen am Nacken. Jetzt wird nach den
   Anteilen der Sätze gewogen statt Gruppen gezählt (Frage 46).
4. **Englisch:** «+1 rep» statt «+1 reps», «Bench Press vs body weight» statt «to body weight»,
   der Platzhalter der Suche passt bei 320 px ins Feld, die Planwahl heisst wie ihr Knopf
   («Start workout»).
5. **Drei Texte berichtigt, nicht die App:** Der Zusatz am Rekord nennt die Last, wo sie höher
   ist – auch bei weniger Wiederholungen (Fehler 16, Frage 4).
6. **Der Satz zur Woche am Abschluss schreibt die Zahl als Wort**, wie Mockup 07: «Noch zwei
   Trainings, und sie ist voll.»
7. **Eine Messung dazu:** Was «Erfolge» lädt – Meilensteine und Rekorde aus rund 15 000 Sätzen
   über drei Jahre –, kostet in der Datenbank des Tests 147 bis 173 ms, je nach Lauf (`gymCost.test.ts`). Gespeichert
   wird davon weiterhin nichts.
8. **Die Dauer am Abschluss ist die Summe der Sitzungen des Tages.** Bisher: vom ersten bis zum
   letzten gesicherten Satz. Kam zwei Tage später über «Letzte 7 Tage» ein Satz dazu, stand am
   Abschluss eine Dauer von rund fünfzig Stunden; ein Morgen und ein Abend desselben Tages
   ergaben neun. Jetzt (`core/gym/duration.ts`): Zwei Sätze, die mehr als eine Stunde
   auseinander gesichert sind, gehören zu zwei Sitzungen; gezählt werden die Sitzungen, die am
   Tag des Trainings begonnen haben; die Pause dazwischen nicht. Ein Training über Mitternacht
   zählt ganz. Wo keine solche Sitzung zwei Sätze hat, steht «–», nie eine Null. Gespeichert
   wird nichts davon; `finishedAt` liest weiterhin nichts (Fehler 22, Frage 48).

9. **Der Abschluss sagt nicht mehr «heute».** Der Name seines Körpers und der Hinweis unter «Als
   Plan speichern» sagten «heute» – auch am Abschluss eines nachgetragenen Trainings. Jetzt: «in
   diesem Training», «dieses Trainings».

10. **Ein getippter Satz geht nach einem Tipp auf die Einheit nicht mehr verloren.** Gewicht
    tippen, auf «kg» oder «lb» der Zeile tippen, «Beenden»: Der Satz blieb in seiner Zeile, und
    der Abschluss zählte ihn nicht. Der Tipp auf die Einheit gehört zur Zeile und nimmt dem Feld
    den Fokus; danach verliess kein späterer Tipp die Zeile mehr. Die Zeile merkt sich jetzt,
    dass ihr Fokus an ihre eigene Einheit ging, und ein Klick ausserhalb verlässt sie dann wie
    mit dem Fokus im Feld. (Mein erster Versuch war zu weit – jeder Klick ausserhalb verliess
    die Zeile –, und `workout.mjs` hat ihn gefangen: Fehler 33.)
11. **Die Rückfrage kommt vor dem Klick.** Wo das Verlassen der Zeile «Stimmt das?» auslöst,
    geht der Klick nicht weiter, und solange die Frage steht, geht kein Klick ausserhalb eines
    Sheets weiter. Vorher: 800 tippen und «Beenden» mit einem Klick, der keinen Fokus bewegt –
    das Training war beendet, die Frage nie gezeigt, der Satz weder gefragt noch gespeichert.
    Auf einem Telefon kann der Klick desselben Tipps nach dem Verlassen des Felds noch unterwegs
    sein; er trifft jetzt nichts mehr.
12. **Was für eine Zeile getippt war, wird vergessen, sobald sie ein Satz ist.** Vorher blieb es
    liegen: Satz 3 abhaken und wieder wegnehmen – die neue Zeile 3 zeigte die alten getippten
    Werte statt «wie letztes Mal».
13. **Ein getippter Planname wird gespeichert, wenn der Screen geht.** Namen ändern und mit
    Zurück gehen, den Fokus noch im Feld: Der Name war weg, weil der Screen ohne Blur abgebaut
    wird. Jetzt schreibt der Screen beim Gehen, was offen ist. Und ein Plan im Entstehen, der
    dabei gespeichert wurde, bleibt nicht zusätzlich als Entwurf liegen – sonst zeigte «Neuer
    Plan» denselben Plan ein zweites Mal.
14. **Eine Adresse wird nur umgeschrieben, wo sie noch gemeint ist.** Ein neuer Plan wartet mit
    seiner Adresse, bis kein Sheet mehr offen ist. Ging das letzte Sheet mit Zurück, blieb der
    Wartende liegen und schrieb beim nächsten von Hand geschlossenen Sheet – irgendwo in der
    App – die Adresse des Plans. Jetzt erfährt er es, wie auch immer das letzte Sheet ging, und
    schreibt nur, solange die Adresse noch «neuer Plan» heisst.
15. **Kleineres.** «Daten dieser App löschen», ein Import und «Prüfdaten laden» vergessen, was
    getippt und noch nicht gespeichert war (ein Plan im Entstehen, die Zeilen eines Trainings):
    Die App wird danach nicht neu geladen, und die Entwürfe nannten Übungen, die es nicht mehr
    gab. In «Letzte 7 Tage» heisst ein Training, dessen Plan inzwischen gelöscht ist, «Training»
    statt «Freies Training». Das Sheet des Körpergewichts vergleicht einen erneut getippten Wert
    mit dem Eintrag, der am Tag des Eintrags gilt, nicht mit dem neusten überhaupt.

Dazu vier Lesedurchgänge von Agenten (nur gelesen). Der erste, über Kern und Speicher: die Marken
am Satz, die Meilensteine, die Pause, das Schreibfenster und der Abschluss sind gegen D238 bis
D240 gelesen und stimmen, bis auf die Dauer oben. Zwei Beobachtungen von ihm zähle ich nicht
als Fehler und habe nichts daran geändert: Ein Doppeltipp auf den Schalter der Pause läuft in
zwei getrennten Schreibvorgängen (der zweite liest, was der erste schrieb – das Ergebnis ist
dasselbe); und ein nachgetragenes Training trägt als `configSnapshotId` den Stand von heute –
das war schon vor dieser Nacht so, und nichts Abgeleitetes liest das Feld: Jeder Tag wird gegen
den Stand gelesen, der an ihm galt.

Der zweite (Pläne, Orte, Adressen) und der dritte (das Training) haben die Punkte 10 bis 15
gefunden. **Nicht bestätigt** hat sich eine Lesart des dritten: Der Griff verliere nach «Pfeil
nach unten» den Fokus, weil seine Zeile in der Liste neu eingesetzt wird. Im Browser der Suiten
behält er ihn. Ich habe eine Korrektur dafür gebaut, gesehen, dass die neue Prüfung auch am
alten Stand grün ist, und die Korrektur wieder herausgenommen; `plans.mjs` drückt jetzt jede
Pfeiltaste zweimal, ohne den Griff neu zu fassen. **Nicht gebaut** ist der Doppeltipp auf den
Haken (Frage 49).

Der vierte Durchgang (Suche, Abschluss, Erfolge, Übungsdetail, Pause, Planwahl) fand nichts, was
Gespeichertes verliert oder verfälscht. Die Pause, die Planwahl, die Zusammenfassung des
Abschlusses und die Bilder des Körpers sind gelesen und stimmen; «Erfolge» zählt nichts selbst,
und «Als Nächstes» ist wirklich die nächste offene Marke. Was er fand, ist klein und gebaut:

16. **Das Formular der eigenen Übung hat einen Rückweg.** Es war eine Sackgasse: Hinaus führte
    nur das Kreuz des Sheets, und das leert die Suche – vorher angehakte Übungen waren weg.
    Jetzt steht unter dem Knopf «Zurück zur Suche»; die Haken bleiben, und was im Formular
    getippt war, steht beim nächsten Blick wieder da.
17. **Englisch: «1 rep».** Ein Meilenstein mit einer Wiederholung – der erste Klimmzug –, der
    Rest bis zum nächsten und ein Bestwert von eins hiessen «1 reps».
18. **Das Übungsdetail nennt einen Vergleich nur, wo es einen gab.** Unter dem Chip «neu» stand
    «Letzte 3 Einheiten gegen die 3 davor» – bei einer Übung mit ein bis drei Einheiten. Die
    Zeile steht jetzt bei der Zahl und sonst nicht, wie im Sheet der Muskelgruppe.
19. **Zwei Sätze, die nur für heute oder nur für ein laufendes Training stimmten.** Ein
    Training, das nicht geladen werden konnte, sagte «Heute konnte nicht geladen werden» – auch
    für ein nachgetragenes: jetzt «Das Training konnte nicht geladen werden». Und ein Plan,
    gestartet an einem Tag, dessen Training schon **beendet** ist, sagte «Heute läuft schon ein
    Training»: jetzt «Heute gibt es schon ein Training. Es geht dort weiter.»
20. **Die laufende Woche sagt, dass sie läuft.** Ihre Kachel trägt einen Ring, und die Legende,
    die den Ring erklärt, ist für den Screenreader verborgen. Der Name der Kachel beginnt jetzt
    «KW 50, läuft: …».
21. **Kleineres.** Eine eigene Übung, die sich nicht speichern liess, sagt das in einem Hinweis,
    statt still zu scheitern; «Plan speichern» am Abschluss nimmt einen Schreibvorgang auf
    einmal – Eingabetaste und Knopf zusammen sind ein Plan.

Zwei Beobachtungen daraus sind Fragen an dich und nicht gebaut: die Streak von null (Frage 50)
und Tage ohne Jahr (Frage 51).

Der fünfte Durchgang las Gesten und Fokus gegen das, was Safari auf dem iPhone bekanntermassen
anders macht als der Session-Browser – **aus Wissen, nicht an einem Gerät**. Gebaut habe ich
nur, was klein ist, im Session-Browser nichts ändert und sich dort prüfen lässt:

22. **Ein Tipp, der rollt, ist ein Tipp.** Ein Druck auf den Griff wurde nach 4 px zum Ziehen.
    Ein Daumen rollt beim Tippen auf einem Telefon so weit, und der Griff scrollt nichts – der
    Tipp, der die Schritte der Zeile öffnet (der zweite Weg, den der Vertrag verlangt), wäre
    dort ein Ziehen gewesen, das nichts bewegt. Jetzt 10 px, der Spielraum, den ein Telefon
    einem Tipp lässt. `plans.mjs` tippt mit einem Finger, der 6 px rollt – rot bei 4 px.
23. **Ein ruhender Finger markiert nichts.** Ruht der Finger kurz auf einer Zeile, bevor er
    zieht, markiert das iPhone ein Wort und nimmt der Zeile die Geste weg (es geht nichts
    verloren, aber die Zeile bleibt liegen). Zeilen und Plankarten nehmen keine Textauswahl
    mehr an, wie der Körper.
24. **«Suchen» auf der Tastatur legt die Tastatur weg**, statt nichts zu tun: Die Liste ist
    schon die Antwort, und «Hinzufügen» liegt dann nicht mehr unter der Tastatur. Und die
    Zeile hält die Ereignisse des Fingers in einem `try` fest, wie die Kamera des Körpers.

Nicht gebaut, weil es mehr ist als eine Zeile oder nur das Gerät es zeigt: die Pfeile der
Tastaturleiste (Frage 52), die Fusszeile eines Sheets unter der Tastatur, und ob eine Zahl
markiert bleibt, wenn du ihr Feld antippst (iPhone-Liste, «Training»).

**Was fehlt:** nichts, was ich gesehen habe. Was ich nicht sehen kann, steht in Abschnitt 4.

### Was über alle Blöcke gilt

- **Nichts Abgeleitetes ist gespeichert.** Rekord, Notiz, Streak, volle Wochen, Meilensteine,
  «zuletzt gestartet», «zuletzt genutzt», Dauer: alles wird beim Laden aus Sätzen, Sessions und
  Gewichtseinträgen gerechnet. Die Datenbank hat dieselben acht Speicher wie vor der Nacht.
  Neu gespeichert wird in der Nacht nur, was geschehen ist: die Einheit am Satz (3a), die
  Reihenfolge eines Trainings nach Plan in seinem eigenen Abzug (4), der Beginn und das Ende
  einer Pause (5, wie bisher), das Schreibfenster von sieben Tagen in der Konfiguration (5).
- **Die Datenbank der Vorschau ist neu** (`momentum-gym-preview-nacht`), weil das Fenster von
  sieben Tagen ab dem ersten Tag gilt (`plan.md`, «Die Datenbanken der Vorschau»). Die Live-App
  ist nicht berührt.

## 2. Die neuen Screens bei 393 px, neben dem Mockup

Alle Bilder aus dem Build, der veröffentlicht ist, an einem festen Donnerstag (19. November
2026), unter `docs/wp4/stop-berichte/bilder-nacht/`. Dieselben Screens bei 320 und 430 liegen
daneben (`320-…`, `430-…`). **Für alle gilt:** Bühne und Grund sind die der App (D206) – Violett
und heller Grund, nicht das dunkle Blau der Entwürfe; und es gibt keine Unschärfe (Vertrag §2.5).
Das steht unten nicht jedes Mal.

| Screen | Bild bei 393 px | Mockup (`docs/wp4/mockups/bilder/`) | Abweichungen |
|---|---|---|---|
| Home mit den Prüfdaten | `393-home.webp` | `01-home-393.webp` | Home ist aus Block 2b; neu ist in der Nacht nur, was der Knopf öffnet (die Planwahl). |
| Home in der Pause | `393-home-pause.webp` | `01-home-pause-393.webp` | keine ausser den genannten. |
| Planwahl | `393-planwahl.webp` | `02-planwahl-393.webp` | Das Dreieck ist eine Linie statt gefüllt. Der zuletzt gestartete Plan steht zuoberst, «Freies Training» zuunterst; «zuletzt vor …» steht nur bei einem Plan, der schon gestartet wurde. |
| Pläne | `393-plaene.webp`, `393-plaene-leer.webp` | `03-plaene-393.webp`, `03-plaene-leer-393.webp` | «Neuer Plan» steht unten fest im Screen statt nur am Ende der Liste. |
| Ein Plan | `393-plan.webp`, `393-zeile-schritte.webp` | `04-plan-editor-393.webp`, `04-plan-editor-geloescht-393.webp` | Das Mockup zeigt «gelöscht» als eigene Zeile im Plan; gebaut ist der Hinweis am Fuss mit «Rückgängig», wie überall. Das Sheet des Griffs (zweiter Weg) hat kein Mockup. |
| Suche | `393-suche.webp`, `393-suche-treffer.webp`, `393-suche-nichts.webp` | `05-uebungssuche-393.webp`, `05-uebungssuche-suche-393.webp` | Vier Arten der Last als Filter statt drei (mit «Hilfsgewicht»). |
| Eigene Übung | `393-eigene-uebung.webp`, `393-eigene-uebung-unten.webp` | `05-uebungssuche-eigene-393.webp` | 60/20/20 statt 60/25/15 (D220 legt die drei Verteilungen fest). Unter dem Knopf steht «Zurück zur Suche» – das Mockup hat keinen Rückweg aus dem Formular (D241, Fehler 35). |
| Training | `393-training.webp`, `393-training-als-naechstes.webp` | `11-training-typen-393.webp` | Der Screen ist aus Block 3a; neu sind die Griffe unter «Als Nächstes». |
| Training: Rekord | `393-training-rekord.webp` | – (Vertrag §10, §11) | kein Mockup. Der Ausschnitt ist ein Bild, das aufleuchtet (deine Antwort an STOP 3a). |
| Training: Rückfrage | `393-training-frage.webp` | `11-training-frage-393.webp` | «Stimmt das?» ist der Titel des Sheets, mit Kreuz wie bei jedem Sheet, statt einer kleinen Zeile. Der Satz sagt «bei dieser Übung» statt den Namen mit Artikel (Frage 7). |
| Training: was fehlt | `393-training-fehlt.webp` | – | kein Mockup. |
| Training: Körpergewicht | `393-training-koerpergewicht.webp`, `393-koerpergewicht-im-training.webp` | – (Antwort 6 an STOP 3a) | kein Mockup. Die Karte sagt den Wert; das Sheet liegt über dem Training (D241). |
| Training eines anderen Tages | `393-training-anderer-tag.webp` | – | kein Mockup. Der Tag steht über dem Fortschritt. |
| Abschluss | `393-abschluss.webp`, `393-abschluss-meilensteine.webp` | `07-abschluss-393.webp`, `07-abschluss-frei-393.webp` | Die drei Zahlen sind 28 px statt 22 (Frage 11). Die Gruppen tragen den Ton ihres Zustands, nicht alle dasselbe Grün. Die Meilensteine stehen in einer eigenen Karte, je einer pro Zeile mit Pokal, statt als Zeile der Rekord-Karte mit Flamme. Der Körper steht von der Seite, auf die mehr Sätze gingen – im Bild nach «Pull» von hinten (Frage 46); das Mockup zeigt ihn von vorn. |
| Übungsdetail | `393-uebungsdetail.webp`, `393-uebungsdetail-unten.webp` | – | kein Mockup (Frage 14). |
| Erfolge | `393-erfolge.webp`, `393-erfolge-mitte.webp`, `393-erfolge-unten.webp`, `393-erfolge-leer.webp` | `06-erfolge-393.webp`, `06-erfolge-leer-393.webp` | Der Schleier einer offenen Marke ist eine Fläche mit Schloss und «offen», keine Unschärfe. Eine Kachel je Reihe (das Mockup zeigt «Bankdrücken» zweimal). Pokal und Kalender statt Medaille und Flamme (Frage 44). |
| Einstellungen | `393-einstellungen.webp`, `393-einstellungen-unten.webp` | `09-einstellungen-393.webp` | «Als Datei sichern» ohne «Zuletzt gesichert am …» (Frage 37). «Letzte 7 Tage» statt «Training nachtragen» (deine Antwort auf Frage 18). Die Worte der Messanzeige sind die von D181. |
| Einstellungen: Pause | `393-einstellungen-pause.webp` | `09-einstellungen-pause-393.webp` | keine. |
| Letzte 7 Tage | `393-letzte-7-tage.webp`, `393-letzte-7-tage-training.webp` | `12-nachtragen-393.webp` | Der Entwurf hat keinen Zustand für einen Tag vor dem Einrichten; gebaut ist ein Satz. |
| Körpergewicht | `393-koerpergewicht.webp` | – (Nachtrag §4) | kein Mockup. Die Linie ist neutral, ohne Achse (Frage 43). |
| Daten löschen | `393-daten-loeschen.webp` | – (Frage 14 von STOP 0) | kein Mockup. |
| Muskel-Detail | `393-muskeldetail.webp` | `08-muskelgruppen-393.webp` | aus Block 2b; hier wegen D236 – der Körper nach dem Schliessen ist in `body-return.mjs` geprüft, nicht im Bild. |

**Englisch**, bei 393 px: `en-393-erfolge.webp`, `en-393-einstellungen.webp`,
`en-393-training-rekord.webp`, `en-393-abschluss.webp`, `en-393-suche.webp`. Alle 43 Screens des
Durchgangs sind auf Englisch bei 320, 393 und 430 px angesehen; im Repo liegen diese fünf.

## 3. Was geprüft ist und wie

Gelesen sind **Exit-Codes und Zahlen**, keine Zusammenfassungen. Alles unten lief auf dem Stand
`d5dc9cb` – ausser `body-reach`, siehe dort.

### Typen und Tests

| Was | Wie | Ergebnis |
|---|---|---|
| Typen | `npx tsc -b`, am Exit-Code | endet mit 0 |
| Tests | `npm run test`, am Exit-Code | endet mit 0: **98 Dateien, 1522 Tests**, keiner übersprungen (STOP 3a: 88 und 1327). Zwei Projekte: Berlin und São Paulo |
| Neue Testdateien der Nacht | – | `marks`, `plausibility`, `milestones`, `duration` (Kern); `achievements` (Speicher); `pressOrigin`, `rowGestures`, `sheetDraft` (Bauteile); `planScreens`, `bodyPicture` (Screens). `workoutScreen.test.tsx` ist von 32 auf 66 Tests gewachsen |
| Kosten | `gymCost.test.ts` – drei Jahre, vier Trainings je Woche, 14 928 Sätze | Im letzten Lauf (Mediane; daneben liefen eine Suite und ein Durchgang im Browser): Ableiten 14 ms (einzelne Läufe 9 bis 33); Laden und Ableiten 195 ms; **Meilensteine und Rekorde («Erfolge») 181 ms**; Streak über 156 Wochen 9 ms. Die Zahlen schwanken von Lauf zu Lauf (früher in der Nacht: 8 bis 14, 132 bis 155, 147 bis 173 und 9 bis 10 ms); jede liegt in ihrem Budget. Gespeichert wird davon nichts |

### Die Suiten im Browser

`npm run verify` baut die App und die Vorschau, baut den Live-Stand `f42823f` neu und serviert
alle drei **so, wie GitHub Pages sie ausliefert**. Der Lauf endet nur dann mit 0, wenn bei jeder
Suite jede Prüfung bestanden ist. Letzter Lauf, auf `d5dc9cb` (die Tabelle des Laufs, wörtlich;
«3D, alone» heisst: Die Suite lief allein, weil sie den Körper zeichnet):

| Suite | Kind | Passed | Duration | Result |
|---|---|---|---|---|
| build: app | build | — | 20 s | green |
| build: preview | build | — | 5 s | green |
| exercise-search | suite | 202/202 | 76 s | green |
| onboarding | suite | 358/358 | 95 s | green |
| update-in-place | suite | 31/31 | 29 s | green |
| wp4-shell | 3D, alone | 266/266 | 176 s | green |
| workout | 3D, alone | 289/289 | 158 s | green |
| plans | 3D, alone | 320/320 | 136 s | green |
| settings | 3D, alone | 419/419 | 102 s | green |
| achievements | 3D, alone | 228/228 | 83 s | green |
| body | 3D, alone | 98/98 | 485 s | green |
| body-return | 3D, alone | 22/22 | 65 s | green |
| body-colours | 3D, alone | 41/41 | 63 s | green |
| muscles | 3D, alone | 170/170 | 39 s | green |

12 suites, 2444/2444 checks in chromium; 0 red beyond the known, 0 known red.

- **`body-reach`** (rund 45 Minuten: jede Gruppe von vorn, von der Seite und von hinten
  angetippt) lief zweimal: im vollen Lauf auf `3fcbdc5` – **12/12 Prüfungen in 2791 s** – und
  danach allein auf `0dc1b59`: **12/12 in 2775 s**, Exit-Code 0 (04:49 bis 05:35). Nach
  `0dc1b59` kam nur noch der fünfte Lesedurchgang (`d5dc9cb`): die Strecke, ab der ein Druck
  auf den Griff einer Zeile ein Ziehen ist, einige Zeilen CSS gegen das Markieren von Text auf
  einer Zeile und auf der Karte eines Plans, und die Taste «Suchen» in der Suche – **nichts am
  Körper**, an seiner Bühne oder an dem, was einen Tipp auf ihn liest. Im Abschlusslauf auf
  `d5dc9cb` ist `body-reach` deshalb ausgelassen.
- Im vollen Lauf auf `3fcbdc5` waren auch alle anderen Suiten grün: 13 Suiten, 2425/2425 Prüfungen, Exit-Code 0.

**Kontraste** sind an den Pixeln gemessen, die der Browser zeichnet – jeder sichtbare Textlauf
gegen den Grund unter ihm, bei 320, 360, 393 und 430 px:

| Suite | Screens gemessen | Textläufe | Tiefster Wert |
|---|---|---|---|
| `achievements` | 16 | 614 | 4,73 : 1 |
| `plans` | 28 | 363 | 4,7 : 1 |
| `settings` | 38 | 846 | 4,7 : 1 |
| `workout` | 29 | 646 | 4,7 : 1 |
| `wp4-shell` | 36 | 1547 | 4,26 : 1 |

Der tiefste Wert überhaupt, 4,26 auf Home, ist die grosse Zahl auf der Bühne (ab 24 px gilt
3 : 1; D209). Kein kleiner Text liegt unter 4,5 : 1, und keine Schwelle ist in dieser Nacht
gesenkt worden.

### Die Durchgänge, Screen für Screen

Ein eigenes Skript geht alle Screens der Nacht durch – 43 je Breite, auf Deutsch und auf
Englisch, bei 320, 393 und 430 px (258 Bilder) – und meldet jeden Text, der breiter ist als sein
Kasten, und jedes Element, das über den Rand ragt. Letzter Durchgang (05:33) gegen **die Dateien der Vorschau aus `d5dc9cb`, als Pages serviert**: je 129 Bilder auf Deutsch und auf Englisch, **kein Fund** – kein Text breiter als sein Kasten, nichts über dem Rand, kein Fehler auf der Seite ausser dem erwarteten 404 für `sw.js`. Derselbe Durchgang misst seit dieser Nacht auch jeden sichtbaren Textlauf an den Pixeln, mit der Messung der Suiten: Deutsch 2699 Läufe, Englisch 2723; tiefster kleiner Text 4,7 : 1, tiefster grosser 4,26 : 1, **keiner unter der Grenze**. Die Bilder unter `bilder-nacht/` stammen aus diesem
Durchgang; ich habe sie angesehen.

### Die Vorschau

Die Dateien der Vorschau sind **aus dem Klon von `Momentum-preview` heraus als Pages serviert**
und geprüft, bevor sie gepusht wurden – beide Male:

- **Der Build aus `0dc1b59`** (veröffentlicht 04:47): jede Datei antwortet mit 200 (Seite,
  Skript, Stylesheet, der Chunk des Körpers, das Modell, das Manifest, ein Icon), `sw.js` mit
  404, wie gewollt; Icons, Manifest und Modell sind Byte für Byte die des Builds. Gegen diese
  Dateien liefen die beiden Durchgänge und sechs Suiten mit allen vier Breiten: `workout`
  289/289, `plans` 316/316, `settings` 419/419, `achievements` 228/228, `exercise-search`
  202/202 und `muscles` 168/170. Die zwei roten Punkte von `muscles` vergleichen den Live-Build
  mit der Vorschau («der Live-Build bietet keine Prüfdaten an», «die Vorschau hat eine eigene
  Datenbank») und können nicht grün sein, wenn beide Adressen auf die Vorschau zeigen; im
  Abschlusslauf, mit beiden Builds, ist die Suite 170/170.
- **Der Build aus `d5dc9cb`** (veröffentlicht 05:59): dieselbe Prüfung der Dateien; die
  beiden Durchgänge oben noch einmal, ohne Fund; und die drei Suiten, die der letzte Commit
  berührt, mit allen vier Breiten: `plans` 320/320, `exercise-search`
  202/202, `workout` 289/289. Geändert haben sich drei Dateien – das
  Skript, das Stylesheet und der Chunk des Körpers, der das Skript beim Namen nennt – und die
  zwei Adressen in `index.html`.

**Nach jedem Push** habe ich die Dateien von <https://hnd7k02.github.io/Momentum-preview/>
abgerufen – nach dem ersten 28 (die Seite, Skript, Stylesheet, den Chunk des Körpers, das
Modell, das Manifest, ein Icon und alle 21 Bilder), nach dem zweiten alle 35, die der Klon für
Pages enthält (dazu das Stylesheet des Körpers und die übrigen sechs Icons) –: jede ist Byte
für Byte die des Klons, und `sw.js` antwortet mit 404.

### GitHub

`verify-wp4.yml` läuft bei jedem Push auf `claude/momentum-wp4` (`tsc -b`, `npm run test`, drei
Builds, zwölf Suiten ohne `body-reach`): für `5b8666b`, `a35007e` und `0dc1b59` in der Nacht mit Erfolg; für den letzten Code-Stand `d5dc9cb` (Lauf 48471614397) endete er mit Erfolg (05:23 bis 05:53). Der Commit mit diesem Bericht ändert nur Dokumente; sein Lauf beginnt mit dem Push und war beim Schreiben nicht fertig.

## 4. Was nur im Session-Browser geprüft ist

Der Session-Browser ist Chromium (Playwright), ohne Grafikkarte, mit Touch-Ereignissen aus dem
Browser selbst und ohne Bildschirmtastatur. **Auf einem iPhone ist in dieser Nacht nichts
geprüft.** Im Einzelnen nur hier gesehen:

- der Rückweg des Körpers nach einem Detail (D236) – Zeitpunkte von Tipp, Klick und Bild;
- «Fertig» als Eingabetaste, das Verlassen eines Feldes durch einen Finger (D237);
- der Puls der Rekordzeile, das Aufleuchten des Ausschnitts, das Sheet der Rückfrage über einer
  Tastatur, die es hier nicht gibt;
- Ziehen am Griff, Wischen, das Zusammenspiel mit dem Scrollen der Seite und mit der
  Zurück-Geste vom Rand (die gibt es hier nicht);
- die Suche mit Fokus im Feld – ob die Tastatur des iPhones sofort kommt, entscheidet Safari;
- alle Kontraste: gemessen an den Pixeln, die Chromium zeichnet, in der Schrift des
  Session-Browsers (nicht San Francisco). Textbreiten können auf dem iPhone um einige Pixel
  anders sein – «Letzte Woche» bei 320 px ist so ein Fall, den ich hier behoben habe;
- der Schalter der Pause, die Tageswahl in «Letzte 7 Tage», das Körpergewicht mit
  Dezimaltastatur.

## 5. Was nicht gelaufen ist

- **Kein iPhone, kein Safari.** Im Container gibt es nur Chromium; die WebKit-Suiten des
  Projekts sind leer (`WEBKIT_SUITES = []`), es gibt kein WebKit-Binary. Alles in Abschnitt 10
  ist deshalb offen.
- **Kein Screenreader.** Namen und Rollen sind an den Elementen geprüft (die Suiten suchen jede
  Bedienung über Rolle und Namen), VoiceOver selbst ist nicht gelaufen.
- **Die Suiten unter `scripts/verify/wp3/`** laufen nach der Regel des Projekts nicht. Was in
  der Nacht aus ihnen neu gebaut wurde, steht in `scripts/verify/README.md`: `today-in-charts`
  in `workout.mjs` (3b), `wp3-sheets` und `back-sheets` in `plans.mjs` und
  `exercise-search.mjs` (4), `phase8`, `phase8-a11y` und `wp3-midnight` in `settings.mjs` (5).
  Offen bleiben `release` und `release-proof` – sie gehören zu Block 6.
- **Der Service Worker der Vorschau.** Die Vorschau wird ohne `sw.js` veröffentlicht, wie
  bisher; Offline und Update sind an der Vorschau nicht zu sehen. Am Build der App prüft sie
  `update-in-place.mjs`.
- **Die Suiten messen die Kontraste nur auf Deutsch.** Auf Englisch misst sie der Durchgang
  (Abschnitt 3): jeden sichtbaren Textlauf der 43 Screens je Breite an den Pixeln, mit
  derselben Messung wie die Suiten – aber nur das, was ohne Scrollen sichtbar ist, nicht jede
  Scrollposition.
- **`body-reach` auf dem letzten Stand.** Die Suite (rund 45 Minuten) lief im vollen Lauf auf
  `3fcbdc5` (12/12) und allein auf `0dc1b59` (12/12). Auf dem letzten Stand `d5dc9cb` ist sie
  ausgelassen; was danach kam, berührt den Körper nicht (Abschnitt 3).
- **Die späten Korrekturen auf der Vorschau.** Gegen die Dateien der Vorschau liefen die
  Durchgänge und die Suiten, die Abschnitt 3 nennt – nicht alle zwölf.

## 6. Jeder Fehler, und ob er behoben ist

| # | Fehler | Gefunden von | Stand |
|---|---|---|---|
| 1 | Der Körper blieb nach einem Detail in der Nahansicht (dein Bericht) | dir, nachgestellt | **behoben**, D236 – auf dem iPhone ungeprüft |
| 2 | Der Körper war nach der ersten Nahansicht schmaler gezeichnet | beim Nachstellen von 1 | behoben, D236 |
| 3 | Ein Finger hielt den Rückweg des Körpers an | beim Nachstellen von 1 | behoben, D236 |
| 4 | Ein Detail öffnete und schloss sich mit demselben Tipp (nur im Session-Browser gesehen) | beim Nachstellen von 1 | behoben, D236 |
| 5 | Die Rückfrage kam am ersten Tag einer Übung bei jedem Aufwärmen (O3 wörtlich) | `workout.mjs` | behoben durch eine Lesart – **Frage 6** |
| 6 | Ein Tipp auf den Griff direkt nach einem Wischen tat nichts | `plans.mjs` | behoben |
| 7 | Ein Plan konnte seine Adresse verlieren (gespeichert, während die Suche schloss) | `plans.mjs` | behoben |
| 8 | Ein Buchstabe im Namen eines neuen Plans konnte überschrieben werden | `plans.mjs` | behoben |
| 9 | «Heute läuft schon ein Training» verschwand sofort | `plans.mjs` | behoben |
| 10 | Das Feld für Zusatzgewicht hiess für den Screenreader «Körpergewicht in Kilogramm» | `workout.mjs` | behoben, `ee8f9dd` |
| 11 | kg \| lb in den Einstellungen war 39 und 35 px breit | `settings.mjs` | behoben |
| 12 | Ein Tag in «Letzte 7 Tage» war bei 320 px 36 px breit, bei 360 px 42 | `settings.mjs` | behoben bis auf 320 px: dort 41 px – **Frage 36** |
| 13 | «Letzte Woche» war bei 320 px abgeschnitten | beim Ansehen der Bilder | behoben; die Suite hält es jetzt fest |
| 14 | Nach «Alles löschen» war die Sprache wieder Deutsch | `settings.mjs` | behoben – Frage 38 |
| 15 | D239, `CLAUDE.md` und `stop-4.md` sagten, «Freies Training» stehe in der Planwahl zuoberst | `achievements.mjs` | Fehler im Text, berichtigt; die App war richtig |
| 16 | D238, `CLAUDE.md` und `stop-3b.md` sagten, mehr Last bei weniger Wiederholungen sei ein Rekord ohne Zusatz | beim Ansehen des Abschlusses («+12,5 kg») | Fehler im Text, berichtigt; die App und ihr Test waren sich einig – Frage 4 |
| 17 | Ein getippter Satz blieb offen, wenn ein Klick keinen Fokus bewegte (Screenreader, Skript) | eigenes Review, im Test nachgestellt | behoben, D241 |
| 18 | Die Karte einer Körpergewichtsübung hatte noch ein eigenes Feld – deine Antwort 6 auf STOP 3a war nicht umgesetzt | eigenes Review, beim Lesen von D235 | behoben, D241 |
| 19 | Der Abschluss zeigte nach einem Zug-Tag den Körper von vorn | beim Ansehen der Bilder | behoben, D241 – Frage 46 |
| 20 | Englisch: «+1 reps», «to body weight», der Platzhalter der Suche bei 320 px abgeschnitten, «Start training» neben «Start workout» | englischer Durchgang | behoben |
| 21 | Bilder der Suiten trugen den Hinweis «Prüfdaten geladen.» über dem Screen | beim Ansehen der Bilder | kein Fehler der App (der Hinweis geht nach fünf Sekunden); die Bilder sind neu aufgenommen |
| 22 | Die Dauer am Abschluss wurde unsinnig (rund 50 Stunden), wenn Tage später ein Satz zum Training dazukam; kein Test hielt die Dauer fest | Lesedurchgang eines Agenten, von mir im Code nachvollzogen | behoben, D241 – 13 Tests im Kern, einer durch den Speicher; Frage 48 |
| 23 | `workout.mjs` endete, allein gestartet, auch mit einem roten Punkt mit Exit-Code 0 (seit Block 3a: `summary();` statt `process.exit(…)` wie in jeder anderen Suite) | beim Nachlesen eines Einzellaufs | behoben. Der Sammellauf (`npm run verify`, auch auf GitHub) war nie betroffen: Er liest die Zahl der Punkte und ist nur grün, wenn alle bestanden sind. Bei Einzelläufen in dieser Nacht habe ich die Zahl gelesen, nicht den Exit-Code |
| 24 | Der Abschluss eines nachgetragenen Trainings sagte «heute» (Name des Körpers für den Screenreader, Hinweis unter «Als Plan speichern») | beim Lesen der Texte | behoben, D241 |
| 25 | Ein getippter Satz ging verloren: Gewicht tippen, auf die Einheit der Zeile tippen, «Beenden» | Lesedurchgang eines Agenten, im Test nachgestellt | behoben, D241 – ein Test, zwei Punkte in `workout.mjs` |
| 26 | «Beenden» schloss das Training über eine Rückfrage hinweg, die nie gezeigt wurde (ein Klick ohne Fokuswechsel; auf einem Telefon der Klick desselben Tipps) | Lesedurchgang, im Test nachgestellt | behoben, D241 – zwei Tests; **auf dem iPhone ungeprüft** |
| 27 | Nach einem weggenommenen Satz zeigte die neue Zeile die alten getippten Werte | Lesedurchgang, im Test nachgestellt | behoben, D241 |
| 28 | Ein geänderter Planname ging verloren, wenn Zurück den Screen schloss, solange der Fokus im Feld stand | Lesedurchgang, im Test nachgestellt | behoben, D241 |
| 29 | Ein neuer Plan konnte gespeichert **und** als Entwurf behalten werden – «Neuer Plan» zeigte ihn danach ein zweites Mal | Lesedurchgang, im Test nachgestellt | behoben, D241 |
| 30 | Die wartende Adresse eines neuen Plans wurde später an einem fremden Ort geschrieben (das letzte Sheet war mit Zurück geschlossen worden) | Lesedurchgang, im Test nachgestellt | behoben, D241 – vier Tests in `backLayer`, einer in `route` |
| 31 | Entwürfe im Speicher überlebten «Daten dieser App löschen», einen Import und «Prüfdaten laden» | Lesedurchgang, im Code nachvollzogen | behoben, D241 – ein Punkt in `settings.mjs`, der am alten Stand rot ist; sechs Tests des Entwurfsspeichers |
| 32 | «Letzte 7 Tage» nannte ein Training, dessen Plan gelöscht ist, «Freies Training»; das Sheet des Körpergewichts verglich mit dem neusten Eintrag statt mit dem des Tages | Lesedurchgang, im Code nachvollzogen | behoben, D241 – ohne eigenen Test |
| 33 | Meine erste Korrektur zu 25 war zu weit: Der Zurück-Knopf des Trainings, der nichts behält, speicherte eine Zeile, die nur einen zurückgegebenen Entwurf zeigte | `workout.mjs` (zwei rote Punkte) | behoben, bevor etwas committet war; die Regel ist enger gefasst |
| 34 | Ein Doppeltipp auf den Haken (rund 200 ms) nimmt den eben gespeicherten Satz wieder weg – mit «Rückgängig» | Lesedurchgang | **nicht gebaut**; seit Block 3a so – Frage 49 |
| 35 | Das Formular der eigenen Übung war eine Sackgasse: Hinaus führte nur das Kreuz, und das nahm die angehakten Übungen mit | Lesedurchgang, im Code nachvollzogen | behoben, D241 – zwei Punkte in `exercise-search.mjs` |
| 36 | Englisch: «1 reps» bei einem Meilenstein mit einer Wiederholung (der erste Klimmzug), beim Rest bis zum nächsten und bei einem Bestwert von eins | Lesedurchgang, im Test nachgestellt | behoben, D241 – `milestoneText.test.ts` |
| 37 | Das Übungsdetail nannte unter «neu» einen Vergleich («Letzte 3 Einheiten gegen die 3 davor»), den es nicht gab | Lesedurchgang, im Test nachgestellt | behoben, D241 |
| 38 | Ein Training, das nicht geladen werden konnte, sagte «Heute konnte nicht geladen werden» – auch für einen anderen Tag | Lesedurchgang | behoben, D241 – ohne eigenen Test (der Fall lässt sich nur mit einem kaputten Speicher herstellen) |
| 39 | Ein Plan, gestartet an einem Tag mit **beendetem** Training, sagte «Heute läuft schon ein Training» | Lesedurchgang, im Browser nachgestellt | behoben, D241 – ein Punkt in `plans.mjs` |
| 40 | Die Kachel der laufenden Woche sagte dem Screenreader nicht, dass sie läuft | Lesedurchgang | behoben, D241 – `achievements.mjs` hält den neuen Wortlaut fest |
| 41 | Eine eigene Übung, deren Speichern scheitert, scheiterte still; «Plan speichern» hatte keinen Schutz gegen zwei Schreibvorgänge in denselben Millisekunden | Lesedurchgang, nur gelesen – beides habe ich nicht auslösen können | behoben, D241 – ohne eigenen Test |
| 42 | Ein Druck auf den Griff wurde ab 4 px zum Ziehen – so weit rollt ein Daumen beim Tippen; die Schritte der Zeile hätten sich auf dem iPhone oft nicht geöffnet | Lesedurchgang (iPhone); im Browser mit einem rollenden Finger nachgestellt | behoben, D241 – ein Punkt in `plans.mjs`, rot bei 4 px; **auf dem iPhone ungeprüft** |
| 43 | Ein Finger, der vor dem Ziehen auf der Zeile ruht, markiert auf dem iPhone ein Wort, und die Geste bricht ab | Lesedurchgang (iPhone); im Session-Browser nicht nachstellbar | Vorsorge gebaut (keine Textauswahl auf Zeilen und Plankarten) – **auf dem iPhone ungeprüft** |
| 44 | «Suchen» auf der Tastatur des Telefons tat nichts | Lesedurchgang (iPhone) | gebaut: Die Taste legt die Tastatur weg – auf dem iPhone ungeprüft |
| 45 | Die Pfeile der Tastaturleiste führen auf dem iPhone in Felder unter einem Sheet oder unter dem Training | Lesedurchgang (iPhone); nicht nachstellbar | **nicht gebaut** – Frage 52 |

## 7. Jede umgestellte Prüfung

Bei keiner ist eine Schwelle gesenkt. Je Prüfung: was sie las, und was sie jetzt liest.

**§2 und §3**

1. Keine bestehende Prüfung umgestellt. `body-return.mjs` ist neu; `workout.mjs` hat die Fälle
   von D237 dazubekommen.

**Block 3b**

2. `lib.mjs`, `muscles.mjs`: tippten den Zurück-Knopf des Übungsdetails über die Klasse
   `gym-session__back`; das Detail hat jetzt den Zurück-Knopf der Bühne. Derselbe Knopf, neuer
   Name.
3. `exerciseDetailChart.test.tsx`: las den Kopf des Details bis zur Überschrift «Bester
   Arbeitssatz pro Tag» und hielt fest, dass dort genau eine Prozentzahl steht. Die Überschrift
   heisst jetzt «Verlauf»; die Prüfung liest bis dorthin und hält dasselbe fest.
4. `designRules.test.ts`: hielt fest, dass es `--duration-reveal` nicht mehr gibt. Der Vertrag
   (§11) gibt dem Rekord genau diese Dauer; die Prüfung zählt jetzt vier Dauern und hält weiter
   fest, dass keine Dauer ausserhalb der Tokens steht.
5. `workout.mjs` und zwei Screen-Tests: Wo nach «Beenden» auf Home gewartet wurde, steht jetzt
   der Abschluss dazwischen («Fertig»).
6. `workout.mjs`, «ein laufendes Training wird als ‹Training fortsetzen› angeboten»: las das
   Wort im Dock sofort nach dem Schliessen und war in einem von drei Läufen rot, obwohl das Wort
   eine Zehntelsekunde später stand. Sie wartet jetzt bis zu drei Sekunden und prüft dasselbe.
7. Drei **neue** Prüfungen von `workout.mjs` lasen im ersten Lauf Elemente, die der Screen nicht
   hat (den Rand der Rekordzeile als `border` statt als inneren Schatten, den Haken unter einem
   falschen Klassennamen, den Namen der Übung am Abschluss als Element statt als Text).

**Block 4**

8. `catalogue.test.ts`, `search.test.ts`: festgeschriebene Tabellen folgen dem Katalog (140
   Einträge; die Trefferlisten dreier Suchen um die neuen Einträge ergänzt).
9. `gym.test.ts`, «die 49 Einträge vor Block 7D»: zählte alles, was nicht aus 7D stammt; nimmt
   jetzt auch die sechs neuen Ids aus und hält für die 49 dasselbe fest.
10. `workout.mjs`, `wp4-shell.mjs`: gehen die Pläne an ihren neuen Elementen ab (Karte, Ort,
    Adresse) und tippen in der Suche «1 hinzufügen».
11. `plans.mjs` (neu, erste Läufe): vergleicht Ids statt Namen, scrollt eine Zeile in die Mitte,
    bevor sie wischt, wartet bis zu zwei Sekunden auf den Entwurf.
12. `wp4-shell.mjs`, «zwei Tipps: einen Plan bearbeiten, duplizieren oder löschen»: zählte die
    Knöpfe, bevor der Plan gelesen war; wartet jetzt auf die erste Zeile des Plans.

**Block 5**

13. **Zehn Unit-Tests in sieben Dateien** hielten ein Fenster von einem Tag fest
    (`closure.test.ts`, `storage.test.ts`, `configuration.test.ts`, `gym.test.ts`,
    `warmUp.test.ts`, `workoutFlow.test.ts`, `workoutScreen.test.tsx`). Dieselbe Regel, jetzt
    mit sieben Tagen: Der «geschlossene Tag» liegt acht Tage zurück statt zwei.
14. `onboarding.mjs`, «schreibt die erste Konfiguration»: verglich mit `sessionWindowDays: 1`;
    jetzt mit 7.
15. `wp4-shell.mjs`, der Gang durch die Einstellungen: las «3× pro Woche» (jetzt: die gedrückte
    Marke), öffnete «Pause planen» (jetzt: der Schalter), suchte «3D-Körpermodell» (jetzt
    «Credits»). «Zwei Tipps: Erfolge» zählte den leeren Zustand, bevor gelesen war, und liest
    jetzt die zwölf Wochen der Bühne.
16. `achievements.test.ts`, «alles löschen»: erwartete keinen Einstellungs-Eintrag; jetzt den
    eines Geräts vor der Einführung, mit der Sprache von vorher (Fehler 14).
17. `settings.mjs`, `achievements.mjs` (neu, erste Läufe): der Name des Gewichtsfelds über seine
    Rolle statt über das Label; «Diese Woche» als «1 / 4»; die Planwahl in der Reihenfolge des
    Mockups; die Kacheln «erreicht, dann offen».

**Eigenes Review (D241)**

18. `workout.mjs`, der Schritt «Körpergewicht»: tippte ins Feld der Karte und «Sichern». Die
    Karte hat kein Feld mehr; die Prüfung tippt «Eintragen», füllt das Feld des Sheets,
    «Gewicht sichern» – und hält dasselbe fest (die Karte sagt den Wert) und dazu: Das Sheet
    schliesst sich von selbst und ist über dem Training an den Pixeln gemessen.
19. `workout.mjs`, «getippt und sofort ‹Beenden›»: erwartete den Satz an Stelle 5, jetzt an
    Stelle 6 – davor speichert der neue Fall (ein Klick ohne Fokus) einen Satz. Dieselbe
    Prüfung, eine Zeile weiter.
20. `workoutScreen.test.tsx`, der Test des Körpergewichts im Training: wie 18 neu geschrieben,
    dazu ein zweiter für den Tag eines nachgetragenen Trainings.
21. `workout.mjs`, «die Woche steht gegen ihr Ziel, mit einem Satz»: verglich mit «Noch 1
    Training, und die Woche ist gehalten.» Der Satz schreibt die Zahl jetzt als Wort, wie der
    Entwurf («Noch ein Training, …»); die Prüfung vergleicht mit dem neuen Satz.
22. `workout.mjs`, «getippt und sofort ‹Beenden›» ein zweites Mal: jetzt Satz 7 statt Satz 6
    (70 kg × 3 in Kilogramm statt 135 lb × 3 in Pfund) – davor speichert der neue Fall von
    Fehler 25 einen Satz und stellt die Einheit um. Dieselbe Prüfung, eine Zeile weiter, mit den
    Werten, die dort jetzt stehen. Keine Schwelle ist gesenkt.
23. `achievements.mjs`, «jede Woche sagt in Worten, was ihre Kachel zeigt»: las für alle zwölf
    Kacheln «KW n: Stand, x von y Trainings». Die Kachel der laufenden Woche heisst jetzt «KW n,
    läuft: …» (Fehler 40); die Prüfung erwartet genau das für die eine Kachel und das Alte für
    die elf anderen. Strenger als vorher, nicht lockerer.

## 8. Jede Annahme

Wo das Konzept «Vorschlag» sagt oder schweigt, ist nach meiner Empfehlung gebaut. **Jede dieser
Annahmen ist eine der Fragen in Abschnitt 9** – dort steht, was gebaut ist, und was sich ändert,
wenn du anders antwortest. Dazu drei Annahmen, die keine Frage sind:

- **Die Vorschau wird einmal veröffentlicht, am Ende**, nicht je Block (dein Auftrag nennt die
  Vorschau nur im Abschluss).
- **Die Mockups zeigen ein dunkles Blau; gebaut ist das Violett der App** (D206, dein Nachtrag
  vom 8. Dezember geht den Entwürfen vor).
- **«Nicht mehr bauen ab 6:15»** habe ich so gelesen: Der volle Prüflauf darf früher beginnen,
  wenn danach nichts mehr an der App geändert wird (Abschnitt 3 sagt, an welchem Commit er
  lief).

## 9. Alle Fragen, mit Empfehlung

Alles ist nach der Empfehlung gebaut. «Alle Empfehlungen» genügt, wo du einverstanden bist.

### Die fünf wichtigsten

Sie ändern, was gespeichert wird oder was eine Regel bedeutet.

- **Frage 6 – O3 am ersten Tag einer Übung.** O3 wörtlich fragt am ersten Tag bei jedem
  Aufwärmen nach (40 kg, dann 62,5 kg sind schon mehr als das 1,5-Fache). Gebaut: Am ersten Tag
  zählen die Sätze von heute nicht als Vorgeschichte; es fragt nur die 200-kg-Regel.
  **Empfehlung: so lassen.**
- **Frage 16 – Soll die Reihenfolge eines freien Trainings gespeichert werden?** Heute gehört
  sie der Seite und ist nach einem Neuladen weg. Speichern heisst: ein neues Feld an der
  Session. **Empfehlung: ja, speichern** – klein, solange nur Vorschau-Daten existieren.
- **Frage 30 – Bleibt ein Streak-Meilenstein nach einem Bruch?** Gebaut: ja, er bleibt
  gesammelt (und ist trotzdem abgeleitet). **Empfehlung: so lassen.**
- **Fragen 31 und 34 – Was der Schalter der Pause bedeutet.** «Letzte Woche» ist der Montag der
  Vorwoche; «Aus» beendet die Pause mit gestern. **Empfehlung: so lassen.**
- **Frage 37 – «Zuletzt gesichert am …».** Braucht eine neue gespeicherte Tatsache (wann
  zuletzt exportiert wurde). **Empfehlung: einführen.**

### §2 und §3

1. **Ein Finger hält den Rückweg des Körpers nicht mehr auf** (D236). Nur zwei Finger übernehmen
   das Fenster. *Anders:* Ein Finger darf den Rückweg anhalten – dann bleibt der Körper wieder
   irgendwo dazwischen stehen. Empfehlung: so lassen.
2. **Der Zurück-Knopf des Trainings speichert eine geänderte Zeile** (D237), statt sie zu
   verwerfen. Die Zurück-Geste des Browsers behält das Getippte wie bisher für das nächste
   Öffnen und speichert nichts. *Anders:* Auch der Knopf verwirft – dann gibt es einen Finger,
   der eine getippte Zeile nicht bestätigt. Empfehlung: so lassen.

### Block 3b (Einzelheiten: `stop-3b.md`, Abschnitt 4)

3. **Mehrere Rekordzeilen an einem Tag**: Jeder Satz, der den Rekord von vor dem Tag und alle
   früheren Sätze von heute schlägt, ist grün. *Anders:* nur der beste des Tages – dann wird
   eine Zeile nachträglich wieder grau. Empfehlung: so lassen.
4. **Der Zusatz nennt die Last, wo sie höher ist** – auch bei weniger Wiederholungen: 80 kg × 5
   nach 67,5 kg × 8 ist «Rekord +12,5 kg». Bei gleicher Last nennt er die Wiederholungen («+1»),
   sonst steht nur «Rekord». *Anders:* nur, wo sich genau eines geändert hat – eine Zeile.
   Empfehlung: so lassen; die Wiederholungen stehen in derselben Zeile daneben. (D238 und
   `stop-3b.md` beschrieben das falsch; berichtigt – Fehler 16.)
5. **Die stille Notiz vergleicht mit dem Satz an derselben Stelle beim letzten Mal.** *Anders:*
   mit dem besten Satz des letzten Mals – weniger Notizen. Empfehlung: so lassen.
6. **Die Schwellen von O3 und der erste Tag** – oben. Die Zahlen: 1,5-fach, 200 kg ohne
   Vorgeschichte, doppelt so lang beim Halten, ein erstes Halten nie.
7. **Der Satz der Rückfrage sagt «bei dieser Übung»**, nicht «im Bankdrücken»: Der Artikel
   stimmt nicht für jeden Namen. *Anders:* ein Wortlaut je Katalog-Eintrag. Empfehlung: so
   lassen.
8. **Der Ausschnitt bleibt beleuchtet**, solange die Übung heute einen Rekord hält; das
   Aufleuchten ist einmalig. *Anders:* nach dem Aufleuchten zurück zum Standbild. Empfehlung:
   auf dem iPhone ansehen.
9. **Die Dauer ist die Zeit zwischen den Sätzen, nach dem Zeitpunkt, an dem sie gesichert
   wurden**; «–» bei einem einzigen Satz und bei einem nachgetragenen Training. Seit dem
   eigenen Review ohne Pausen von mehr als einer Stunde (Frage 48). *Anders:* ab dem Öffnen –
   dafür müsste der Start gespeichert werden (D128). Empfehlung: so lassen.
10. **«Sätze» am Abschluss zählt Aufwärmsätze mit.** *Anders:* nur Arbeitssätze. Empfehlung: so
    lassen.
11. **Die drei Zahlen des Abschlusses sind 28 px** statt 22 wie im Mockup, damit die
    mintfarbene Rekordzahl die Regel «Zustandsfarbe auf der Bühne ab 24 px» hält. *Anders:*
    22 px und die Rekordzahl weiss. Empfehlung: so lassen.
12. **Eine Gruppe ohne bewertbaren Satz** steht am Abschluss in der Körperfarbe und wird im Text
    genannt. Empfehlung: so lassen.
13. **«Als Plan speichern» nimmt die Übungen mit mindestens einem Satz**, in der Reihenfolge des
    Tages. *Anders:* auch gewählte Übungen ohne Satz. Empfehlung: so lassen.
14. **Das Übungsdetail hat kein Mockup**; gebaut im Stil der anderen Orte. Die Sätze stehen mit
    der Last, mit der sie gewertet wurden, in der Einheit, in der sie getippt wurden.
    Empfehlung: ansehen und sagen, was fehlt.
15. **256 KB mehr im Paket** für die 50 Bilder des Aufleuchtens (je Gruppe, vorn und hinten, in
    drei Tönen). *Anders:* nur der Ton eines Anstiegs – dann zeigt der Abschluss alle
    trainierten Gruppen in einem Grün. Empfehlung: so lassen.

### Block 4 (Einzelheiten: `stop-4.md`, Abschnitt 4)

16. **Die Reihenfolge eines freien Trainings** – oben.
17. **Die Verteilungen der sechs neuen Einträge** sind mein Vorschlag: Muscle-up Rücken 50,
    Trizeps 30, Brust 20 · Seitstütz Rumpf 100 · Hollow Hold Rumpf 100 · L-Sitz Rumpf 80,
    Trizeps 20 · Wandsitzen Quadrizeps 80, Beinbeuger/Gesäss 20 · Hängen an der Stange Unterarme
    70, Rücken 30. *Anders:* je Eintrag eine Zeile. Empfehlung: durchsehen, bevor jemand sie
    trainiert.
18. **Mehrfachwahl auch im Training** – für eine einzelne Übung ein Tipp mehr (anhaken,
    «1 hinzufügen»). *Anders:* im Training fügt ein Tipp sofort hinzu. Empfehlung: auf dem
    iPhone entscheiden; stört der Tipp, baue ich es um.
19. **Ein gespeicherter Plan darf leer werden**; er lässt sich nicht starten und steht nicht in
    der Planwahl. Empfehlung: so lassen.
20. **«Plan löschen» fragt nicht nach**, sondern löscht und bietet «Rückgängig» an. *Anders:*
    eine Rückfrage. Empfehlung: so lassen.
21. **Ein neuer Plan ist gespeichert, sobald er Namen und erste Übung hat**; vorher ein Entwurf
    bis zum Schliessen der App. Empfehlung: so lassen.
22. **Die Karten stehen in der Reihenfolge, in der die Pläne angelegt wurden**; die Planwahl
    sortiert nach dem letzten Start. Empfehlung: so lassen.
23. **Der Filter «Muskelgruppe» geht nach der Hauptgruppe.** *Anders:* nach jeder Gruppe ab
    einem Fünftel. Empfehlung: so lassen.
24. **Vier Arten der Last als Filter** (Mockup: drei). Empfehlung: so lassen.
25. **«Eigengewicht» (Gerät) und «Körpergewicht» (Art der Last)** stehen beide in der App.
    *Anders:* ein Wort für beides – sag welches. Empfehlung: «Körpergewicht».
26. **Entfernen aus «Als Nächstes» nimmt die Sätze von heute mit**, mit «Rückgängig».
    Empfehlung: so lassen.
27. **«Davor» hat keine Griffe.** Empfehlung: so lassen.
28. **Der zweite Weg ist der Tipp auf den Griff** und die Pfeiltasten. *Anders:* sichtbare
    Pfeile in jeder Zeile. Empfehlung: so lassen.
29. **Alle Sheets stehen auf der Farbe des Grundes**, das Kreuz ist eine Scheibe von 44 px –
    auch die Sheets aus 3b. Empfehlung: so lassen.

### Block 5 (Einzelheiten: `stop-5.md`, Abschnitt 4)

30. **Ein Streak-Meilenstein bleibt nach einem Bruch** – oben.
31. **«Letzte Woche» bei der Pause ist der Montag der Vorwoche** – oben. *Anders:* sieben Tage
    zurück ab heute.
32. **«Als Nächstes» ist die offene Marke mit dem grössten Anteil** (was du hast, geteilt durch
    was sie braucht). *Anders:* die nächste Marke der zuletzt trainierten Übung. Empfehlung: so
    lassen.
33. **Der Beginn der Pause lässt sich nur am Tag des Einschaltens umstellen.** Empfehlung: so
    lassen.
34. **Aus heisst: Die Pause endet mit gestern** – oben. *Anders:* mit heute.
35. **Meilensteine sind Kilogramm, auch für wen in Pfund tippt** (O1). *Anders:* die Pfund in
    Klammern daneben. Empfehlung: so lassen.
36. **Ein Tag in «Letzte 7 Tage» ist bei 320 px 41 px breit** (64 hoch) – dieselbe Ausnahme wie
    bei den sieben Marken des Wochenziels (D163), auf diese Reihe ausgedehnt. *Anders:* unter
    360 px zwei Reihen. Empfehlung: so lassen.
37. **«Zuletzt gesichert am …»** – oben.
38. **«Alles löschen» behält die Sprache.** *Anders:* wirklich alles – dann beginnt die
    Einführung für jemanden mit Englisch auf Deutsch. Empfehlung: so lassen.
39. **Der Abschluss nennt je Reihe nur die höchste neue Marke.** *Anders:* alle. Empfehlung: so
    lassen.
40. **Eine Pause darf vor dem Einrichten beginnen** («Letzte Woche» in den ersten zwei Wochen).
    *Anders:* auf den ersten Tag der App gekürzt. Empfehlung: so lassen.
41. **«Credits» statt «Danksagungen», kein «3× pro Woche» neben dem Wochenziel** – nach Mockup
    09. Empfehlung: so lassen.
42. **«Gewicht sichern» ist grau, solange kein Gewicht im Feld steht** – wie die anderen Sheets;
    die Einführung hält es anders (D197). Empfehlung: so lassen.
43. **Das Körpergewicht folgt der Einstellung kg oder lb**; die Linie hat keine Achse.
    Empfehlung: so lassen.
44. **Die Symbole von «Erfolge»**: Pokal und Kalender statt Medaille und Flamme des Mockups.
    Empfehlung: so lassen – sag es, wenn du die Symbole des Entwurfs willst.

### Eigenes Review (D241)

45. **Das Körpergewicht aus dem Training gilt für den Tag des Trainings**, und das Sheet
    schliesst sich dort nach dem Sichern von selbst. *Anders:* immer für heute – dann erreicht
    ein Gewicht, das du beim Nachtragen eingibst, das nachgetragene Training nie. Empfehlung: so
    lassen.
46. **Der Abschluss zeigt die Seite, auf die mehr von den Sätzen des Tages ging** – ein Zug-Tag
    von hinten, ein Drück-Tag von vorn, ein Bein-Tag je nach Übungen; bei Gleichstand von vorn.
    *Anders:* immer von vorn, wie Mockup 07. Empfehlung: so lassen; ein Rückentag ohne Rücken im
    Bild liest sich wie ein Fehler.
47. **«Tap» oder «Tipp».** Die Zeile im Training sagt «Ein Tap bestätigt.» (das Wort aus deinem
    Konzept), der Hinweis im Plan «Ein Tipp auf den Griff zeigt dieselben Schritte als Knöpfe.»
    (meins, wie im Vertrag). *Anders:* ein Wort für beides. Empfehlung: «Tipp» überall – eine
    Zeile, wenn du es sagst. Ebenso stehen kurze und lange Befehlsformen nebeneinander («Wähl
    einen Hauptmuskel», «Wähle einen Tag», «Füge eine erste Übung hinzu», «Leg deinen ersten
    Plan an»): Sag, welche du willst, dann ziehe ich die Texte der Nacht nach.

48. **Eine Pause von mehr als einer Stunde zählt nicht zur Dauer** – und ein Satz, der an einem
    späteren Tag dazukommt, verlängert nichts. Die Stunde ist meine Zahl, eine Konstante
    (`GYM_DURATION.SITTING_GAP_MINUTES`); sie betrifft eine Zahl auf einem Screen und nichts,
    was wertet. *Anders:* eine andere Grenze (eine Zeile), oder nur die erste Sitzung zählen
    – dann sagt ein Training am Morgen und am Abend nur den Morgen. Empfehlung: so lassen.

49. **Ein Doppeltipp auf den Haken nimmt den Satz wieder weg.** Der zweite Tipp, rund 200 ms
    nach dem ersten, trifft, was dann dort liegt: den Haken des eben gespeicherten Satzes (er
    wird weggenommen, «Rückgängig» steht da) – oder, wo der erste Tipp die Rückfrage ausgelöst
    hat, den Grund ihres Sheets («Korrigieren», nichts gespeichert). Das ist seit Block 3a so
    und ist, was ein Schalter tut; verloren geht nichts. *Anders:* Ein Haken, der eben erst
    unter dem Finger zu liegen kam, nimmt für eine kurze Zeit keinen Tipp – eine neue Zahl
    (Vorschlag: 400 ms), und deine. Empfehlung: erst auf dem iPhone ansehen (Liste, Training);
    einführen, wenn es dir dort passiert.

50. **Eine Streak von null: «–» oder «0 Wochen»?** «Erfolge» zeigt bei einer Streak von null
    einen Strich, Home «0 Wochen» – nach einem Bruch also einen Tipp auseinander «keine Daten»
    und eine Zahl für denselben Wert. `achievements.mjs` hält den Strich für ein frisch
    eingerichtetes Gerät fest; für die Zeit nach einem Bruch hält ihn keine Prüfung fest.
    *Anders:* auf beiden Screens dasselbe.
    Empfehlung: **«0 Wochen» auf beiden**, sobald die App eingerichtet ist – null gehaltene
    Wochen sind ein echtes Ergebnis, kein Fehlen; der Strich bleibt für «noch nicht geladen».
    Eine Zeile und eine Prüfung, wenn du es sagst.
51. **Tage ohne Jahr.** Der Tag an einer erreichten Kachel, an einem Rekord und in «Pause seit
    3. Januar» steht ohne Jahr. Das ist ein Jahr lang eindeutig. *Anders:* ab einem anderen Jahr
    als dem laufenden mit Jahr («3. Jan. 2026») – auf einer Kachel wird es bei 320 px eng.
    Empfehlung: so einführen, in Block 6, mit Bildern bei 320 px.

52. **Die Pfeile über der iPhone-Tastatur erreichen Felder unter einer Ebene.** ▲ und ▼ gehen
    in Safari durch alle Textfelder der Seite, auch durch verdeckte: aus der Suche in die Zeile
    eines Satzes unter dem Sheet, aus dem ersten Feld eines Trainings, das aus einem Plan
    gestartet wurde, in den Namen des Plans darunter. Was dort getippt wird, wird beim
    Verlassen gespeichert (D237) – ein Satz, den du nicht siehst, oder ein neuer Planname. Aus
    dem Code gelesen, nicht gesehen; es braucht einen Tipp auf die Pfeile. *Abhilfe:* alles,
    was eine stehende Ebene verdeckt, für Eingaben sperren (`inert`) – das berührt jede Ebene
    und die Rückkehr des Fokus und gehört nicht in die letzte Stunde einer Nacht. Empfehlung:
    **in Block 6 als Erstes**; bis dahin die Pfeile im Training nicht benutzen.

**Weiter offen von früher:** die sieben Fragen von STOP 1b (Einführung; `stop-1b.md`, Abschnitt
5). Die Einführung ist in dieser Nacht nicht berührt worden – nur ihre Prüfung liest das Fenster
von sieben Tagen.

## 10. Auf dem iPhone prüfen

Die Vorschau öffnen, die Einführung durchgehen, dann Einstellungen → «Prüfdaten laden» →
«Ersetzen».

### Die zehn wichtigsten zuerst

1. **Der Körper nach einem Detail** (dein Fehler, D236). Home: einen Muskel antippen, das Detail
   schliessen – nacheinander mit dem Kreuz, mit einem Tipp auf die Bühne, mit Wischen nach
   unten, mit der Zurück-Geste vom Rand. Steht der Körper jedes Mal wieder **ganz und so breit
   wie vorher**? Auch, wenn du während des Rückwegs den Daumen auf den Körper legst?
2. **Ein Satz bestätigt sich** (D237). Training starten, Bankdrücken, ein anderes Gewicht
   tippen, **«Fertig»** auf der Tastatur: Ist der Satz gespeichert, und steht die nächste Zeile
   da? Dasselbe, wenn du statt «Fertig» **auf eine andere Übung** unter «Als Nächstes» tippst.
   Und: Tippe auf eine vorausgefüllte Zahl und tippe «85» – steht «85» da, oder hängt es an
   der alten Zahl («8085»)?
3. **Tippen und sofort «Beenden».** Ein Gewicht tippen, die Tastatur offen lassen, «Beenden».
   Der Abschluss muss den getippten Satz mitzählen – **einmal**, nicht zweimal. (Seit D241
   hängt das nicht mehr daran, ob Safari dem Feld den Fokus nimmt.) Und: ein Gewicht tippen,
   dann auf den leeren Grund neben der Karte tippen – bleibt die Tastatur offen und die Zeile
   in Arbeit, ist das der erwartete Unterschied zum Session-Browser. Und: ein Gewicht tippen,
   auf **«lb»** der Zeile tippen, dann «Beenden» – der Satz zählt mit (Fehler 25).
4. **Der Rekord.** Bankdrücken, 2,5 kg mehr als «Zuletzt», «Fertig». Die Zeile wird grün und
   pulsiert einmal; der Ausschnitt des Körpers leuchtet auf. Ruckelt es? Steht «Rekord +2,5 kg»
   ganz in der Zeile?
5. **Die Rückfrage.** 800 tippen, «Fertig». Kommt das Sheet «Stimmt das?», ohne dass die
   Tastatur es verdeckt? Nach «Korrigieren»: Steht die Zeile noch mit 800 und lässt sich
   überschreiben? Dasselbe mit 800 und sofort **«Beenden»**: Die Frage muss kommen, und das
   Training darf dahinter **nicht** beendet sein (Fehler 26).
6. **Der Abschluss.** «Beenden»: Steht der Körper ganz in der Bühne, unter der Uhr? Sind
   «Fertig» und «Als Plan speichern» mit dem Daumen erreichbar? Steht nach einem neuen
   Meilenstein (Bankdrücken 80 kg × 5 mit den Prüfdaten) die Karte «Meilenstein» da? Nach
   «Pull» steht der Körper **von hinten** da, nach «Push» von vorn (Frage 46).
7. **Ziehen und Wischen** (Plan und «Als Nächstes»). Folgt die Zeile dem Finger am Griff, ohne
   dass die Seite mitscrollt? Löst Wischen nach links erst ab einem Drittel aus? Kommt es der
   Zurück-Geste vom linken Rand in die Quere? **Öffnet ein Tipp mit dem Daumen auf den Griff
   die drei Schritte** (Fehler 42)? Den Finger eine halbe Sekunde auf dem Griff ruhen lassen,
   dann ziehen: Wird ein Wort markiert, oder folgt die Zeile (Fehler 43)? Wischen mit leicht
   schrägem Finger: Folgt die Zeile, oder scrollt die Seite?
8. **Die Suche.** Kommt die Tastatur sofort? «Hinzufügen» liegt vermutlich **unter** der
   Tastatur, bis du eine Zeile antippst oder «Suchen» drückst (die Taste legt die Tastatur
   weg, Fehler 44) – stört das? Scrollen die Filterzeilen waagrecht, ohne dass das Sheet
   mitgeht – auch vom linken Rand aus, ohne dass die Zurück-Geste die Suche schliesst?
   Und: **die Pfeile ▲▼ über der Tastatur** – führen sie aus der Suche in ein Feld, das du
   nicht siehst (Frage 52)?
9. **Die Pause.** Einstellungen: Schalter ein, «Letzte Woche», aus – ruckelt die Karte, wenn
   die Zeile «Beginn» kommt und geht? Home: «Pause seit …», «Beenden», «Rückgängig» – der
   Hinweis nicht unter dem Dock?
10. **«Letzte 7 Tage».** Trifft der Daumen den richtigen Tag? «Freies Training» öffnet das
    Training **dieses** Tages, und der Tag steht im Kopf. Danach Home: Stimmen Woche, Streak und
    Körper sofort?

### Danach, nach Screens

**Home**
- Nach «Prüfdaten laden»: «Diese Woche», die Streak und der Körper wie im Bild.
- «Training starten» öffnet die Planwahl; «Pull» steht zuoberst (zuletzt gestartet), «Freies
  Training» zuunterst.

**Training**
- Klimmzüge (Plan «Pull»): Die Karte sagt «Dein Körpergewicht (78,8 kg) zählt mit.» und
  «Ändern». Der Tipp öffnet das Sheet des Körpergewichts **über** dem Training; nach «Gewicht
  sichern» schliesst es sich, und die Karte sagt den neuen Wert. Steht das Sheet über der
  Tastatur?
- Die stille Notiz: ein Satz mit einer Wiederholung mehr als beim letzten Mal trägt klein «+1»,
  ohne grüne Zeile.
- Die Einheit der Zeile (kg | lb) umschalten, während etwas getippt ist: Der Wert steht in der
  anderen Einheit und wartet; nichts ist gespeichert.
- Die Tastatur mit einem Wisch schliessen, nachdem etwas getippt ist: gespeichert oder nicht?
- Ein Training über «Zurück» schliessen, während etwas getippt ist: Beim Fortsetzen steht es
  wieder da, und kein Satz ist dazugekommen.
- Ein schneller Doppeltipp auf den Haken einer offenen Zeile: Ist der Satz danach gespeichert
  oder wieder weg (Frage 49)?
- Einen Satz abhaken, den Haken wieder antippen: Die Zeile, die zurückkommt, zeigt «wie letztes
  Mal», nicht, was vorher getippt war.

**Abschluss**
- Nach einem freien Training: «Als Plan speichern», Namen tippen – steht das Sheet über der
  Tastatur? Danach steht der Plan unter «Pläne».
- Die Zurück-Geste schliesst den Abschluss.

**Übungsdetail** (Muskelgruppe → Übung)
- Die Uhr bleibt beim Scrollen auf Violett. «Rekord», «Verlauf», «Letzte Einheiten» lesbar; ein
  Satz in Pfund steht in Pfund neben einem in Kilogramm.

**Pläne und Plan**
- Eine Karte nach links wischen: gelöscht, «Rückgängig» über der Leiste am Fuss.
- «Neuer Plan»: Namen tippen, zurück, «Neuer Plan» – steht der Name wieder da?
- Einen **bestehenden** Plan umbenennen und, die Tastatur noch offen, mit der Geste vom Rand
  zurück: Unter «Pläne» steht der neue Name. Dasselbe mit einem neuen Plan, der schon eine Übung
  hat: Er steht **einmal** unter «Pläne», und «Neuer Plan» öffnet leer.
- Zurück: Plan → Pläne → Home mit der Geste vom Rand, ohne dass ein Schritt übersprungen wird;
  aus der Suche zurück in den Plan.
- Ein Tipp auf den Griff: «Nach oben», «Nach unten», «Entfernen».

**Die eigene Übung**
- Verdeckt die Tastatur die Karte mit der Verteilung? Lässt sich bis zum Knopf scrollen?
- Zwei Übungen anhaken, «Nicht dabei? Eigene Übung anlegen», dann **«Zurück zur Suche»**: Die
  beiden sind noch angehakt, und «2 hinzufügen» steht da.

**Erfolge**
- Stehen Titel, Streak und die zwölf Kacheln sauber unter der Uhr? Sind «gehalten» (halb
  gefüllt) und «Pause» (schraffiert) zu unterscheiden?
- «Als Nächstes» nennt Kniebeuge 100 kg; «6 von 46»; die erreichten Kacheln zuerst.

**Einstellungen**
- Das Wochenziel umstellen: Der Satz «Eine Änderung gilt ab nächster Woche» steht darunter.
- Körpergewicht: die Dezimaltastatur mit Komma, «Gewicht sichern» über der Tastatur erreichbar,
  die Linie nach dem Sichern.
- **«Daten dieser App löschen» bitte nur in der Vorschau**: zuerst das Backup, dann löschen –
  kommt die Einführung, und lädt «Prüfdaten laden» danach wieder alles?
- Englisch: **zuerst** «Prüfdaten laden», **dann** Einstellungen → English (das Prüfprofil ist
  ein Backup wie jedes andere und bringt seine Sprache, Deutsch, mit). Dann Erfolge, «Last 7
  days», ein Training – bricht ein Wort?

## 11. Wo ich am unsichersten bin

1. **D237 und D241 auf dem iPhone.** Welche Ereignisse Safari bei einem Tipp neben einem Feld
   mit offener Tastatur schickt – und in welcher Reihenfolge. Die App verlässt die Zeile jetzt
   auf zwei Wegen (Fokus weg, oder ein Klick ausserhalb der Zeile), und beide zusammen sind
   ein Satz; die Prüfungen dafür sind grün, aber sie laufen in Chromium. Was ich erwarte und
   nicht gesehen habe: Ein Tipp auf leeren Grund lässt auf dem iPhone die Tastatur offen und
   die Zeile in Arbeit. Was ich nicht erwarte, aber nicht ausschliessen kann: dass ein Tipp
   dort einen Satz speichert, den du noch tippen wolltest. iPhone-Liste 2 und 3.
2. **D236 auf dem iPhone.** Der Fehler ist hier nachgestellt und die Ursachen sind echt (die
   quadratische Kamera war auf jedem Gerät falsch). Ob dein Gerät noch einen vierten Weg kennt,
   in der Nahansicht zu bleiben, zeigt nur dein Gerät. iPhone-Liste 1.
3. **Ziehen und Wischen auf dem iPhone.** Die Gesten sind mit Touch-Ereignissen aus dem Browser
   geprüft; das Zusammenspiel mit dem Scrollen und der Zurück-Geste vom Rand gibt es dort nicht.
4. **Die Lesarten, die Regeln berühren:** O3 am ersten Tag (Frage 6), der Streak-Meilenstein
   nach einem Bruch (Frage 30), die Bedeutung von «Letzte Woche» und «Aus» (Fragen 31, 34).
5. **Die Tastatur über den Sheets** (Rückfrage, «Als Plan speichern», Körpergewicht, eigene
   Übung): Hier gibt es keine.
6. **Die Verteilungen der sechs neuen Katalog-Einträge** (Frage 17) – meine Schätzung, nicht
   deine Liste.
7. **Die Seite des Körpers am Abschluss** (Frage 46) und **das Körpergewicht für den Tag des
   Trainings** (Frage 45): beides Regeln von mir aus dem eigenen Review, ohne Mockup und ohne
   deine Antwort.
8. **Die Stunde in der Dauer** (Frage 48): meine Zahl, aus keinem Dokument.
9. **Die späten Korrekturen** (Fehler 25 bis 32, aus den Lesedurchgängen). Sie sind nach 3 Uhr
   gebaut, an der Stelle der App, an der am meisten zusammenkommt: Fokus, Klick und die
   Warteschlange der Schreibvorgänge im Training. Jede ist mit Tests gehalten, und der letzte
   Prüflauf lief mit ihnen – aber wie beim ganzen §3 gilt: Die Reihenfolge der Ereignisse auf
   dem iPhone habe ich nicht gesehen. iPhone-Liste 3 und 5.
10. **Die Vorsorge fürs iPhone** (Fehler 42 bis 44) ist aus Wissen über Safari gebaut, nicht
    aus einer Beobachtung. Im Session-Browser ändert sie nichts, was die Suiten sehen; ob sie
    auf dem Gerät hilft, zeigt das Gerät.
