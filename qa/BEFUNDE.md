# Befundliste und Testplan

Stand: 24. Dezember 2026. Alles, was beim Durchtesten gefunden wurde, mit Status. Darunter steht, was bei jedem weiteren Durchlauf wieder geprüft wird und wie man ihn startet.

## Gefunden und behoben

| Nr. | Wo | Was war los | Behoben durch | Wird geprüft von |
|---|---|---|---|---|
| 1 | Lernpfad | Tipp auf einen Abschnitt warf die Seite um bis zu 2000 px weg („teleportiert“). Die alte Rechnung zählte die Scroll-Position doppelt. | Der angetippte Kopf bleibt genau unter dem Finger, auch wenn die Seite kürzer wird. | `scroll.js` |
| 2 | Vokabeln | Einheit zuklappen konnte die Seite verschieben. | Gleiche Lösung wie im Lernpfad. | `scroll.js` |
| 3 | Alle Seiten | Nach Speichern, Löschen, Ausblenden (Hausübung, Ziel, Einheit, Plan) sprang die Seite ganz nach oben. | Nur ein echter Seitenwechsel beginnt oben. Wird dieselbe Seite neu gezeichnet, bleibt man, wo man war. | `crawl.js` |
| 4 | Untere Leiste | Tipp auf den Reiter, auf dem man schon ist, tat nichts. | Springt weich nach oben, wie in nativen Apps. | `gestures.js` |
| 5 | Karteikarten | Senkrecht über die Karte wischen (scrollen) drehte die Karte um. | Nur ein echtes Antippen dreht um. Abgebrochene Gesten tun nichts. Gilt auch für die Probe-Karte im Onboarding. | `gestures.js` |
| 6 | Runden | Jede Übung hängte ihre Klick-Handler an denselben Bereich, sie blieben die ganze Runde aktiv. Folgen: JS-Fehler bei Wortkacheln, Wörter bei „Finde die Paare“ doppelt vorgelesen, doppelte Töne. | Handler einer Übung werden entfernt, sobald die nächste beginnt. | `play.js` (JS-Fehler), alle Roboter-Läufe |
| 7 | Runden | Am Handy lag „Nächste Lektion“ am Rundenende hinter der unteren Leiste. | Zahlen in einer Reihe, Figur kleiner, Knopf frei. | `play.js`, `others.js` (Knopf sichtbar und antippbar) |
| 8 | Verben-Trainer | „nosotros / nosotras“ genau so getippt, wie es in der Tabelle steht, wurde als falsch gewertet. | Beide Formen zusammen zählen als richtig. | `others.js gram` (jede gezeigte Lösung wird eingetippt und muss stimmen) |
| 9 | Physik, BW | Aufgaben wie „Kupfer“ oder „KÖ Gastronomietechnik GmbH“ standen ohne Frage da, vor allem in gemischten Runden. | Die Frage der Einheit („Leiter, Halbleiter oder Isolator?“) steht jetzt darüber. | `play.js`, Bildschirmfotos |
| 10 | Fächer-Knöpfe | Der Klick-Handler erfasste auch die Seite selbst. Im Normalfall ohne Folgen, aber unsauber. | Nur echte Fächer-Knöpfe zählen. | `crawl.js` |
| 11 | Startseite | Schnellzugriff-Kacheln standen unausgewogen (eine allein in der letzten Reihe). | Letzte Kachel über die ganze Breite. | Bildschirmfotos |
| 12 | Spiele | Lange Wörter brachen mitten im Wort um („Arbeitsintegra tion“). | Silbentrennung in den schmalen Kacheln. | Bildschirmfotos |
| 13 | Neue Nutzer | Roberts Hausübungen und sein Testdatum waren für alle voreingestellt. Einheiten hießen „Deine Notizen“ und „Meine Korrekturen“. | Start ohne Hausübungen und Ziele. Neutrale Namen („Sätze und Fehler“, „Typische Fehler“). | `onb.js` (hw 0, goals 0) |
| 14 | Upload | Beim Lesen stand „Jetzt liest Claude“, obwohl Gemini liest. | „Jetzt liest die KI“. | `ai.js` |
| 15 | Physik, Musik, BW, Deutsch, Mathe | In Wiederholungen, Tests und Plan-Runden mussten auch lange Antworten getippt werden („unsichtbare Linien zwischen + und − Pol“), im Plan jede Karte bis zu dreimal. | Getippt wird nur, was kurz ist (höchstens 4 Wörter), und erst am Schluss: im Plan 1, 2 oder 3 Antworten, im Test höchstens die Hälfte. Der Rest wird ausgewählt. | `play.js` (`kinds`, `plan`, Test-Knoten) |
| 16 | BW | Antwort „gemischte Firma / Gemischte Firma“ stand doppelt in der Auswahl. | Einfach „gemischte Firma“ (Groß- und Kleinschreibung zählt beim Prüfen ohnehin nicht). | `data.js` |
| 17 | Tests | Auch mit 30 % richtig stand am Ende „Test geschafft!“ mit Konfetti. | Unter der Hälfte heißt es „Test beendet“ mit dem ehrlichen Hinweis, den Test nach dem Wiederholen noch einmal zu machen. Ab 80 % „Test bestanden“. | Bildschirmfoto, `play.js` |
| 18 | Englisch-Grammatik | Fragen ohne Zusammenhang: „Regel 1: Positiver Satz bekommt …“ mit sinnlosen Antworten („immer isn’t it“, „keinen Tag“) und einem Tipp zur anderen Regel. „Wie heißt die Verneinung?“ sagte nicht, wovon. Gemeldet von Robert am 18.12. | Alle 95 Fragen durchgesehen und neu formuliert: Thema in der Frage, ein englisches Beispiel, bei Lücken das Verb in Klammern, falsche Antworten sind typische Fehler, die Erklärung erklärt genau diese Frage. Question Tags lernt man jetzt an Beispielsätzen (It’s cold today, ___?). Regel-Karten stehen in Zeilen statt als Block. Der Lernstand bleibt (`{ was: … }` hält die alte Kennung). | `data.js`, `play.js en`, Bildschirmfotos |
| 19 | Alle Fragen-Fächer | In gemischten Runden stand über einer Frage nur „Was ist richtig?“, ohne Hinweis auf das Thema. | Über jeder Frage steht jetzt die Einheit („Question Tags“, „used to“, „Ohmsches Gesetz“). Dazu ein paar Fragen in Musik und BW ergänzt („Welche Musik war in der Renaissance wichtig?“ statt „Welche Musik war wichtig?“, „im Video“ entfernt). | Bildschirmfotos, `play.js` |
| 20 | Sprechen, alle Runden | Das spanische Wort nach einer richtigen Antwort wurde sofort wieder abgewürgt: es begann, dann kam 0,7 Sekunden später schon die nächste Übung und schaltete die Stimme stumm. Gemeldet von Robert am 24.12. („nichts abgeschnitten während dem Sprechen“). | Weiter geht es erst, wenn die Stimme fertig ist, danach noch eine Sekunde Pause mit Balken. | `speech.js lektion` |
| 21 | Sprechen, Anfang | Der Anfang des ersten Wortes fehlte, weil Browser direkt nach dem Abbrechen einer Ansage die nächste verschlucken. | Kurze Pause vor jeder neuen Ansage, ein leises Aufwecken der Stimme, lange Texte in Sätzen nacheinander. | `speech.js` |
| 22 | Spiele | Bei schnellen Treffern (Paare, Memory) würgte ein Wort das andere ab. | Das neue Wort wartet, bis das laufende ausgesprochen ist. Zwischendurch bleibt nur das neueste in der Schlange. | `speech.js spiele` |
| 23 | Sprechtempo | Zu schnell, vor allem mit den Windows-Stimmen. | Spanisch 0,76, Englisch 0,78, Deutsch 0,84 des normalen Tempos. „Langsam“ ist noch einmal deutlich langsamer. | `speech.js` (Höchsttempo) |
| 24 | Mikrofon | Die Aufnahme endete bei der ersten Denkpause. | 2 Sekunden Stille, höchstens 30 Sekunden. | `speech.js rest` |
| 25 | Anruf | Ladora legte mitten im letzten Satz auf. Das Mikrofon hörte manchmal ihr selbst zu. | Auflegen erst nach dem letzten Satz, beim Abspielen ist das Mikrofon zu. | `speech.js rest` |
| 26 | Alle Knöpfe, Maus | Knöpfe hoben oder neigten sich beim Drüberfahren. Am Rand rutschten sie unter dem Zeiger weg und zuckten. | Beim Drüberfahren ändert sich nur noch die Farbe, nichts bewegt sich. | `hover.js` |
| 27 | Markierungen | Der Rahmen um markierte Knöpfe war an vielen Stellen 4 px abgeschnitten (Fächer, Zeichenleiste, Auswahllisten, Reiter). Nach jeder Antwort erschien ein Rahmen um „Weiter“, obwohl niemand die Tastatur benutzt hatte. Text auf Knöpfen ließ sich blau markieren. | Platz für den Rahmen, kein Rahmen bei Maus und Finger, kein Markieren auf Knöpfen. Mit der Tabulatortaste bleibt der Rahmen sichtbar. | `hover.js` |
| 28 | Lernpfad | Namen unter den Kreisen waren oben 3 px gekappt und endeten mitten im Wort. | Mehr Zeilenhöhe, gekürzt wird nur nach ganzen Wörtern. | `hover.js seiten`, `hover.js faecher` |
| 29 | Verben-Trainer | Die Tasten für Sonderzeichen lagen halb unter dem Eingabefeld. | Abstand berichtigt. | `hover.js rest` |
| 30 | Ladore und Ladora | Arme, Pinsel und Blasen waren links und rechts abgeschnitten, sobald sich die Figur drehte oder hüpfte (30 Stellen). | Die Zeichenfläche ist breiter als der sichtbare Platz. | `figur.js` |
| 31 | Laptop-Fenster mit wenig Höhe | „Kann gerade nicht zuhören“ steckte halb unter dem Prüfen-Knopf. In der Einführung musste man für „Weiter“ scrollen. | Übungen und Einführung rücken zusammen. Reicht der Platz trotzdem nicht, läuft der Text weich aus, statt hart zu enden. | `hover.js lektion 1366x650`, Bildschirmfotos |
| 32 | Anruf am Handy | Der Lautsprecher rutschte in der Sprechblase nach links unten. Der Titel endete mit „im ...“. | Lautsprecher bleibt rechts oben, der Titel ist kürzer und darf zwei Zeilen haben. | Bildschirmfotos |
| 33 | Hinweise unten | Einblendungen verschwanden zu schnell. | Je länger der Text, desto länger bleibt er stehen. | `speech.js rest` |
| 34 | Symbol „Aa“ | Das kleine a war verzeichnet. | Neu gezeichnet. | Bildschirmfotos |
| 35 | Profil und Listen am Handy | Knopfreihen waren am rechten Rand abgeschnitten („Schnell“ beim Sprechtempo sah man gar nicht, „Spanisch → Deutsch“ nur halb). | Reihen brechen um. | Bildschirmfotos, `hover.js seiten 430x932 mobile` |
| 36 | Profil | Die Farbkleckse hinter den Zahlen waren oben abgeschnitten, die Beschriftung lag darauf. | Kleckse passen ganz in die Karte, die Beschriftung steht darunter. | Bildschirmfotos |
| 37 | Vokabeln am Handy | „Transportunternehme-n“ brach mitten im Wort um. | Silbentrennung. | Bildschirmfotos |
| 38 | Lernpfad in Schwarz-Weiß | Namen endeten mit „…“, obwohl Platz war. | Zwei Zeilen statt Kürzen. | Bildschirmfotos |
| 39 | Spanisch | „Schule“ heißt el colegio und la escuela. Wer das andere Wort schrieb, bekam „falsch“, und es konnte sogar als falsche Antwort in der Auswahl stehen. Ebenso „¿Qué haces?“ und „¿A qué te dedicas?“. | Ein gelerntes Wort mit genau derselben Bedeutung zählt („Stimmt auch! Hier gemeint war …“) und steht nie mehr als falsche Antwort da. | `data.js` |
| 40 | Anruf und Lernpfad am Handy | Beim Beheben von Nr. 30 selbst eingebaut und im Schlusstest gefunden: Die breitere Zeichenfläche machte die Seite 26 px breiter als den Bildschirm. | Die Seite schneidet genau am Bildschirmrand. Die Tests vergleichen jetzt mit der echten Bildschirmbreite, vorher wuchs das Vergleichsmaß mit. | `screens.js`, `gestures.js`, `others.js`, `play.js`, `test2.js` |
| 41 | Verben-Trainer und „Alles erklären“ | Die Leiste mit dem Kreuz klebte ganz oben am Bildschirmrand. Am PC war der Rahmen um das Kreuz oben 6 px abgeschnitten, in der installierten App am iPhone lag die Leiste unter der Uhr. | Gleicher Abstand wie in den Lektionen, samt Platz für die Kamera-Insel. | `hover.js rest` |
| 42 | Knopf genau an der Kante gedrückt | Der Knopf sinkt beim Drücken ein, der Zeiger lag dann daneben und der Druck zählte nicht. | Der Druck zählt, wenn er auf dem Knopf begonnen hat und dort endet, wo der Knopf vorher war. | `motion.js kante` |
| 43 | „Test in 2 Tagen“ | Nach dem Abhaken eines Schritts sprang die Seite nach oben. | Die Seite bleibt, wo sie ist, nur Geändertes bewegt sich. | `test2.js`, `motion.js ruhe` |
| 44 | Pflichtfelder | Fehlte im Fenster ein Titel oder ein Datum, kam nur eine Meldung. Welches Feld gemeint war, sah man nicht. | Das Feld schüttelt sich und bekommt den Cursor. | `crawl.js` |
| 45 | Startseite am Handy | Die Bühne der Figuren lag 10 px über dem Banner „Test in 2 Tagen“. Ein Tipp auf den oberen Rand des Banners zählte nicht. | Das Banner liegt oben. | `hover.js seiten` |

## Neu gebaut und getestet

- Onboarding in 5 Schritten (Name, Fach, Probe-Karte, Tagesziel und Aussehen, Start). Test: `onb.js` auf 430x739, 360x640 und 1440x900.
- Lektionen: erst zeigen, dann erkennen, hören und bauen, am Schluss nur zwei passende kurze Wörter schreiben. Pro Runde steigt eine Karte höchstens eine Stufe. Test: `play.js`.
- KI für alle: `config.js` mit gemeinsamem Schlüssel oder Zwischenserver, eigener Schlüssel hat Vorrang. Test: `ai.js` (nachgestellte KI, Foto hochladen bis Speichern, Fehlermeldungen, Anruf).

## Mikroanimationen (motion.js und motion.css, 24.12.2026)

Robert wünscht sich so viele wie möglich: Alles soll reagieren. Damit das nicht wieder zuckt oder etwas abschneidet, gelten diese Regeln:

- Drüberfahren verschiebt nie den Knopf selbst, nur Licht, Farbe und das Symbol darin.
- Alles ist sofort bedienbar, auch während es noch einblendet. Nach spätestens 1,8 Sekunden ist die Seite ruhig.
- Neue Inhalte treten von selbst ein, dafür braucht eine neue Seite nichts zu tun. Neue Behälter, deren Kinder einzeln kommen sollen, gehören in die Liste `GROUP` in `motion.js`.
- Wird dieselbe Seite neu gezeichnet: vorher `const fertig = fx.move.glide(box)`, danach `fertig()`. Dann rücken die Einträge an ihren Platz, statt zu springen.
- Schwarz-Weiß bleibt still: kürzere Wege, kein Neigen, keine bunten Kleckse.
- „Bewegung reduzieren“ im Gerät schaltet alles außer Farbe und Licht ab.
- Eigene Klassen heißen `lit`, `mk`, `dab`, `ring`, `tip`, `fly`, `bye`. Vor einem neuen Namen nachsehen, ob es ihn schon gibt (`ghost` und `splat` gab es schon und machten Knöpfe kaputt).

## Letzter kompletter Durchlauf

24. Dezember 2026, abends, nach dem Einbau der Mikroanimationen.

| Was | Ergebnis |
|---|---|
| Jeder Knopf reagiert auf Maus und Druck (Farbe und Schwarz-Weiß am PC, Farbe am Handy) | 584 Prüfungen, 0 Auffälligkeiten |
| Nach dem Aufbau steht alles still, nichts bleibt unsichtbar (4 Durchgänge: PC, Handy, Dunkel, Schwarz-Weiß, Spanisch, Physik, Musik) | 0 Auffälligkeiten |
| Druck genau auf die Kante, „Bewegung reduzieren“ | 56 und 80 Prüfungen, 0 Auffälligkeiten |
| Sprechen mit nachgestellter Stimme (Lektionen, Spiele, Anruf, Erklärungen, Mikrofon) | 24 von 24, kein Wort abgeschnitten |
| Maus und Tabulatortaste auf jedem Knopf (16 Durchgänge: Farbe, Schwarz-Weiß, Dunkel, 1024x700 bis 1440x900, Handy) | 0 offene Befunde |
| Alle Seiten in 7 Fächern, Handy und PC, Farbe, Schwarz-Weiß, Dunkel | keine Fehler, keine Seite breiter als der Bildschirm |
| Runden mit echten Klicks (alle Fächer, Rundenarten, 5-Tage-Plan, Test-Pakete) | 173 Runden, 0 Auffälligkeiten, 0 JS-Fehler |
| Gesten mit echtem Touch (430x739 und 360x640) | 49 von 49 und 49 von 49 |
| Jeder Knopf und jeder Knopf in jedem Fenster (Handy, PC, Dunkel) | 617 Tipps, 0 Befunde, 0 JS-Fehler |
| KI und Upload mit nachgestelltem Gemini | 35 von 35 |
| Spiele in allen Fächern (430x739) | 156 von 156 |
| Verben-Trainer (alle Themen) | 186 von 186 |
| „Alles mischen“, „Alles erklären“, „Test in 2 Tagen“ | 13 von 13, 46 von 46, 0 Auffälligkeiten |
| Einführung auf drei Bildschirmgrößen | läuft bis in die erste Runde |
| Tempo am Handy, Rechner vierfach gebremst | Aufbau einer Seite 27 bis 298 ms, 44 bis 61 Bilder pro Sekunde |

Vom Durchlauf am Morgen gilt weiter, weil sich daran nichts geändert hat: Alle 970 Karten nehmen ihre eigene Lösung an, das Maskottchen ist nirgends abgeschnitten (am Abend in Farbe an der Hälfte der Stellen wiederholt).

## Kein Fehler, aber gut zu wissen

- Öffnet man den Lernpfad, fährt die Seite weich zur aktuellen Lektion. Das ist Absicht.
- Thema im Verben-Trainer öffnen, Beispielblatt starten: neue Unterseite, beginnt oben. Absicht.
- Fach im Lernpfad wechseln: die Seite fährt zur aktuellen Lektion des neuen Fachs. Absicht.
- „Alles zurücksetzen“ im Profil: die App beginnt von vorn, also oben. Absicht. `crawl.js` führt diese vier Fälle als „gewollt“ und zählt sie nicht als Befund.
- Der Verben-Trainer fragt Formen bewusst durch Tippen ab, mit „Erst lernen“ davor.

## Hier nicht prüfbar (bitte am echten Gerät ansehen)

- Echte Stimmen und Mikrofon am iPhone und in Windows (hier nachgestellt mit einer Stimme, die gleich lange braucht).
- Echte Antworten von Gemini (hier nachgestellt, die Wege und Fehlermeldungen sind geprüft).
- Das Laden von three.js und pdf.js vom CDN (im Test lokal umgeleitet) und die veröffentlichte Seite selbst.
- Wischen vom Bildschirmrand (Zurück-Geste von Safari) und die installierte App vom Home-Bildschirm.

## Regeln für neue Fragen

- Jede Frage muss allein verständlich sein, auch in einer gemischten Runde: Thema nennen, bei Grammatik ein Beispielsatz, bei Lücken das Verb in Klammern.
- Falsche Antworten sind typische Fehler (didn’t used to, amn’t I), keine sinnlosen Wörter.
- Die Erklärung (4. Feld) erklärt genau diese Frage. Sie erscheint als zweiter Tipp und nach der Antwort.
- Nur umformuliert? `{ was: 'alte Frage' }` ans Ende der Karte, dann bleibt der Lernstand.
- Kein Bezug auf Dinge, die es in der App nicht gibt („im Video“, „auf dem Blatt“).

## So wird wieder getestet

Voraussetzung: Node mit Playwright (`NODE_PATH` zeigt darauf) und einmalig `mkdir -p qa/cdn && cd qa/cdn && npm init -y && npm i three@0.170.0 pdfjs-dist@4.10.38 --ignore-scripts`.

`qa/run.sh` startet alles und schreibt `qa/logs/ERGEBNIS.txt`. Einzelne Teile:

| Skript | Prüft |
|---|---|
| `screens.js` | Alle 10 Seiten in allen 7 Fächern, Handy und PC, auch Schwarz-Weiß und Dunkel: JS-Fehler, Überlauf, „undefined“ |
| `data.js` | Jede Karte nimmt ihre eigene Lösung an (Tippen, Bauen, beide Richtungen) |
| `onb.js` | Onboarding auf drei Bildschirmgrößen bis zur ersten Runde |
| `play.js` | Roboter spielt Runden mit echten Klicks: `nodes` (Lektionen, Wiederholung, Test), `kinds` (kurz, lang, wiederholen, alles, andere Richtung, ohne Schreiben, ohne Hören, streng), `plan` (5-Tage-Plan) |
| `gestures.js` | Echter Touch: Karten wischen und drehen, Blitz, Fenster herunterziehen, Herunterziehen zum Neuladen, seitlich wischen, untere Leiste |
| `scroll.js` | Misst, ob ein angetippter Abschnitt im Lernpfad und in Vokabeln an seiner Stelle bleibt |
| `crawl.js` | Tippt auf jeder Seite jeden Knopf und in jedem Fenster jeden Knopf an: JS-Fehler, Überlauf, Springen |
| `ai.js` | KI-Wege mit nachgestelltem Gemini: Foto hochladen bis Speichern, Zwischenserver, Fehlermeldungen, eigener Schlüssel, ohne KI |
| `others.js` | Alle 6 Spiele in allen Fächern bis zum Ende, Verben-Trainer komplett, Mischen, „Alles erklären“ |
| `speech.js` | Sprechen mit nachgestellter Stimme (`stimme.js`, spricht so lange wie eine echte): Wird jedes Wort zu Ende gesprochen? Wartet die App damit? Tempo, Mikrofon, Anruf. Teile: `lektion`, `spiele`, `rest` |
| `hover.js` | Fährt mit der Maus an den Rand und in die Mitte von jedem Knopf und geht alles mit der Tabulatortaste durch: Bewegung, Zucken, abgeschnittene Rahmen, gekappter oder verdeckter Text. Teile: `seiten`, `faecher`, `fenster`, `lektion`, `spiele`, `rest`, dann die Größe (`1366x650`), `mobile` für Touch, `STYLE=mono`, `DARK=1` |
| `motion.js` | Mikroanimationen: `ruhe` (nach dem Aufbau steht alles still, nichts bleibt unsichtbar oder übrig), `reagiert` (jeder Knopf antwortet auf Maus und Druck, mit `HALF=0` und `HALF=1` in zwei Hälften), `kante` (Druck am Rand zählt), `weniger` („Bewegung reduzieren“), `tempo` (Bilder pro Sekunde, vierfach gebremst). Dazu `mobile`, `STYLE=mono`, `DARK=1`, `COURSE=ph` |
| `figur.js` | Dreht und bewegt Ladore und Ladora an allen Stellen und misst, ob etwas am Rand der Zeichenfläche abgeschnitten wird |

## Test in 2 Tagen (20.12.2026)
- Neu: Seite `#test` (test2.js), 7 Wort-Einheiten (spanisch-test.js), 5 neue Grammatik-Themen in grammar.js (basis, serestar, adj, frage, gus neu, poss mit eigenen Schritten).
- `node qa/test2.js [mobile|desktop] [aquarell|mono]`: alle Erklärungen Schritt für Schritt, Haken nach dem Ende, Spickzettel, Wortpaket und Kreuz zurück. Ergebnis: mobil Farbe, mobil S/W, PC je 0 Auffälligkeiten, 0 JS-Fehler.
- `node qa/play.js es test2`: alle 19 Wortpakete, Probetest und Wiederholung. 0 JS-Fehler. Behoben: „mayor“ kam doppelt mit anderer Bedeutung vor (jetzt „ser mayor“), „el bar“ an die alte Karte angeglichen.
- Behoben nebenbei: Themen, die nur gelernt und nie abgefragt wurden, zeigten „0 %“ statt „gelernt“.
