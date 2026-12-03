#!/usr/bin/env sh
# Downloads the book texts (OpenITI, taken from al-Maktaba al-Shamela) into tools/books/cache/.
# The cache is not committed (*.txt is git-ignored); run this before build-index.js.
set -e
cd "$(dirname "$0")"
mkdir -p cache
R=https://raw.githubusercontent.com/OpenITI
get() { curl -fsSL "$R/$1/master/data/$2/$2.$3/$2.$3.$4" -o "cache/$5"; echo "cache/$5"; }
get 0525AH 0505IbnHamzaTajQurraKirmani AsrarTikrar Shamela0003580-ara1 kirmani.txt
get 0750AH 0733IbnJamacaBadrDinHamawi  KashfMacani Shamela0001403-ara1 jamaa.txt
get 0425AH 0420IbnCabdAllahKhatibIskafi DurratTanzil Shamela0001340-ara1 iskafi.txt
get 0200AH 0189IbnHamzaKisai MushtabihatQuran Shamela0029986-ara1 kisai.txt
get 0650AH 0643CaliSakhawi HidayatMurtab Shamela0009831-ara1 sakhawi.txt
get 0950AH 0926ZakariyyaAnsari FathRahman Shamela0009086-ara1 zakariya.txt
# «ملاك التأويل» is not on OpenITI; it is fetched from al-Shamela (about 9 minutes):
node fetch-shamela.js 1419 ibnzubayr
