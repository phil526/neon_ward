#!/bin/bash
# v76: join two 15 s Seedance takes into one stage cutscene: video/cs_<k>.mp4 (silent, 960x540) + music/cs_<k>.mp3 (its own sound)
#   usage: tools/cscut.sh <key> <takeA> <takeB>     e.g. tools/cscut.sh ren3 art/video/ren3_a.mp4 art/video/ren3_b.mp4
set -e; cd "$(dirname "$0")/.."; mkdir -p video music
k=$1; a=$2; b=$3
ffmpeg -y -loglevel error -i "$a" -i "$b" -filter_complex "[0:v]scale=960:540:force_original_aspect_ratio=increase,crop=960:540,setsar=1,fps=24[v0];[1:v]scale=960:540:force_original_aspect_ratio=increase,crop=960:540,setsar=1,fps=24[v1];[v0][v1]concat=n=2:v=1:a=0[v]" -map '[v]' -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an video/cs_$k.mp4
ffmpeg -y -loglevel error -i "$a" -i "$b" -filter_complex "[0:a][1:a]concat=n=2:v=0:a=1,loudnorm=I=-18:TP=-2[a]" -map '[a]' -c:a libmp3lame -b:a 128k music/cs_$k.mp3
ls -la video/cs_$k.mp4 music/cs_$k.mp3
