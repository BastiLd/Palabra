#!/bin/bash
# Kompletter Testdurchlauf der App (alle Seiten, alle Übungen, Gesten, Springen, KI-Wege, Spiele, Roboter-Runden).
# Aufruf: qa/run.sh            Ergebnis: qa/logs/*.txt, Zusammenfassung in qa/logs/ERGEBNIS.txt
# SAMPLE= qa/run.sh spielt jeden Knoten jeder Einheit (dauert Stunden), sonst je Einheit zwei Lektionen, eine Wiederholung, der Test.
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-/opt/node-tools/node_modules} SAMPLE=${SAMPLE-1}
mkdir -p logs shots play-shots onb-shots; rm -f logs/*.txt
t() { local name=$1; shift; "$@" > "logs/$name.txt" 2>&1; }
bot() { local tag="$1-$2-${3:-mobile}${PART:+-teil${PART%/*}}${STYLE:+-$STYLE}"; node play.js "$@" > "logs/bot-$tag.txt" 2>&1; }
# Ohne LITE: mit Maskottchen und Hintergrund (WebGL), so wie am echten Gerät
t seiten node screens.js & t karten node data.js & t onboarding node onb.js & wait
STYLE=mono t seiten-mono node screens.js shots/mono & DARK=1 t seiten-dunkel node screens.js shots/dunkel & bot de nodes mobile & wait
t figur node figur.js aquarell 0/2 & t figur-2 node figur.js aquarell 1/2 & t figur-mono node figur.js mono 0/2 & t figur-mono-2 node figur.js mono 1/2 & wait
export LITE=1
# Sprechen: redet die Stimme aus, wartet das Mikrofon Denkpausen ab, geht nichts zu schnell weiter?
t sprechen-lektion node speech.js lektion & t sprechen-spiele node speech.js spiele & t sprechen-rest node speech.js rest & wait
# Maus und Tastatur auf jedem Knopf: Markierungen, abgeschnittener oder verdeckter Text
h() { t "hover-$1-${STYLE:-aquarell}${DARK:+-dunkel}-$2${3:+-$3}" node hover.js "$@"; }
h seiten 1440x900 & STYLE=mono h seiten 1280x640 & DARK=1 h seiten 1024x700 & STYLE=mono DARK=1 h seiten 1920x1080 & wait
h lektion 1366x650 & STYLE=mono h lektion 1440x900 & h lektion 430x932 mobile & h faecher 1440x900 & wait
h fenster 1366x650 & STYLE=mono h fenster 1440x900 & h spiele 1366x650 & STYLE=mono h spiele 1024x700 & wait
h rest 1280x640 & STYLE=mono h rest 1440x900 & h rest 393x760 mobile & h seiten 430x932 mobile & wait
STYLE=mono h seiten 430x932 mobile & h fenster 430x932 mobile & wait
# Mikroanimationen: reagiert jeder Knopf, kommt alles zur Ruhe, bleibt es mit „Bewegung reduzieren“ still, ist es schnell genug?
m() { t "bewegung-$1-${STYLE:-aquarell}${DARK:+-dunkel}${COURSE:+-$COURSE}${HALF:+-teil$HALF}${2:+-$2}" node motion.js "$@"; }
m ruhe & STYLE=mono m ruhe mobile & DARK=1 COURSE=ph m ruhe mobile & COURSE=mu m ruhe & wait
HALF=0 m reagiert & HALF=1 m reagiert & STYLE=mono HALF=0 m reagiert & STYLE=mono HALF=1 m reagiert & wait
HALF=0 m reagiert mobile & HALF=1 m reagiert mobile & m kante & m weniger & wait
STYLE=mono m weniger mobile & wait; m tempo mobile
t gesten node gestures.js & t gesten-klein node gestures.js 360x640 & t ki-upload node ai.js & t mischen node others.js mix & wait
PART=0/3 t verben node others.js gram & PART=1/3 t verben-2 node others.js gram & PART=2/3 t verben-3 node others.js gram & t erklaeren node others.js tour & wait
t spiele node others.js games & t springen node scroll.js mobile 1 aquarell,mono es,ph & t durchklicken node crawl.js mobile es & t durchklicken-ph node crawl.js mobile ph & wait
t springen-pc node scroll.js desktop 1 aquarell es,ph & PART=0/2 bot es nodes mobile & PART=1/2 bot es nodes mobile & wait
bot en nodes mobile & bot ph nodes mobile & bot mu nodes mobile & bot bw nodes mobile & wait
bot ma nodes mobile & bot es kinds mobile & bot en kinds mobile & bot ph kinds mobile & wait
t test2 node test2.js mobile aquarell & PART=0/2 bot es test2 mobile & PART=1/2 bot es test2 mobile & bot es plan mobile & bot bw plan mobile & bot mu kinds mobile & bot de kinds mobile & wait
PART=0/3 bot es nodes desktop & STYLE=mono bot en plan mobile & VP=360x640 PART=1/3 bot es nodes mobile-klein & t durchklicken-pc node crawl.js desktop es heute,pfad,vokabeln,ich,upload & wait
t spiele-klein node others.js games 360x640 & DARK=1 t durchklicken-dunkel node crawl.js mobile es heute,pfad,vokabeln,ich & wait
node summary.js > logs/ERGEBNIS.txt 2>&1; cat logs/ERGEBNIS.txt
