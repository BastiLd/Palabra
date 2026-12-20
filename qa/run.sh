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
export LITE=1
t gesten node gestures.js & t gesten-klein node gestures.js 360x640 & t ki-upload node ai.js & t mischen node others.js mix & wait
t verben node others.js gram & t erklaeren node others.js tour & t spiele node others.js games & t springen node scroll.js mobile 1 aquarell,mono es,ph & wait
t durchklicken node crawl.js mobile es,ph & t springen-pc node scroll.js desktop 1 aquarell es,ph & PART=0/2 bot es nodes mobile & PART=1/2 bot es nodes mobile & wait
bot en nodes mobile & bot ph nodes mobile & bot mu nodes mobile & bot bw nodes mobile & wait
bot ma nodes mobile & bot es kinds mobile & bot en kinds mobile & bot ph kinds mobile & wait
t test2 node test2.js mobile aquarell & bot es test2 mobile & bot es plan mobile & bot bw plan mobile & bot mu kinds mobile & bot de kinds mobile & wait
PART=0/3 bot es nodes desktop & STYLE=mono bot en plan mobile & VP=360x640 PART=1/3 bot es nodes mobile-klein & t durchklicken-pc node crawl.js desktop es heute,pfad,vokabeln,ich,upload & wait
t spiele-klein node others.js games 360x640 & DARK=1 t durchklicken-dunkel node crawl.js mobile es heute,pfad,vokabeln,ich & wait
node summary.js > logs/ERGEBNIS.txt 2>&1; cat logs/ERGEBNIS.txt
