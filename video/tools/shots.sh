#!/bin/bash
# Stills of the real website for the intro and technical graphics, cut from the rendered demo segments.
# usage: tools/shots.sh [fps]   (reads out/<segment>[_fps].mkv, writes assets/shots/*.jpg)
cd "$(dirname "$0")/.." || exit 1
FPS=${1:-60}; SUF=$([ "$FPS" = 60 ] && echo "" || echo "_$FPS")
mkdir -p assets/shots
shot() { # name segment time [crop]
  local crop=${4:-1360:850:40:139}
  ffmpeg -loglevel error -y -ss "$3" -i "out/$2$SUF.mkv" -frames:v 1 -vf "crop=$crop,scale=1280:-2" -q:v 3 "assets/shots/$1.jpg" && echo "assets/shots/$1.jpg"
}
shot home      B1_discover 3.45
shot rent      B1_discover 31.0
shot webmap    B2_map      8.0 470:690:250:285
shot ai_search C1_ai       21.5 970:560:40:280
shot ai_chat   C1_ai       53.0 546:316:830:500
shot ai_write  C1b_aiwrite 14.5 1360:690:40:300
shot tour      B3_tour     ${TOUR_T:-5.0}
shot calendar  C2_account  ${CAL_T:-22.6} 560:850:785:140
