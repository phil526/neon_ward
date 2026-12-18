#!/bin/bash
# v75: cut the Seedance 2.6 shots into the game's clips.
#   op_anime.mp4 = op_1..op_6 joined (silent; the OVA score plays under it), 960x540
#   cs_ren2.mp4 = cs_ren2_a + cs_ren2_b (silent) and music/cs_ren2.mp3 = their own sound
# raw takes in art/video/ (op_1.mp4 ... op_6.mp4, cs_ren2_a.mp4, cs_ren2_b.mp4)
set -e; cd "$(dirname "$0")/.."
V=art/video; mkdir -p video music
join() { # out inputs...
  local out=$1; shift; local args=() f=''; local i=0
  for x in "$@"; do args+=(-i "$x"); f+="[$i:v]scale=960:540:force_original_aspect_ratio=increase,crop=960:540,setsar=1,fps=24[v$i];"; i=$((i+1)); done
  local cat=''; for ((k=0;k<i;k++)); do cat+="[v$k]"; done
  ffmpeg -y -loglevel error "${args[@]}" -filter_complex "${f}${cat}concat=n=$i:v=1:a=0[v]" -map '[v]' -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an "$out"
}
join video/op_anime.mp4 $V/op_1.mp4 $V/op_2.mp4 $V/op_3.mp4 $V/op_4.mp4 $V/op_5.mp4 $V/op_6.mp4
join video/cs_ren2.mp4 $V/cs_ren2_a.mp4 $V/cs_ren2_b.mp4
ffmpeg -y -loglevel error -i $V/cs_ren2_a.mp4 -i $V/cs_ren2_b.mp4 -filter_complex "[0:a][1:a]concat=n=2:v=0:a=1,loudnorm=I=-18:TP=-2[a]" -map '[a]' -c:a libmp3lame -b:a 128k music/cs_ren2.mp3
ls -la video/op_anime.mp4 video/cs_ren2.mp4 music/cs_ren2.mp3
