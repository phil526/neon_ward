#!/bin/bash
# bossmusic.sh NAME...: art/music_raw/NAME.mp3 (Higgsfield ElevenLabs Music v2.5, 90 s) -> music/boss_NAME.mp3,
# trailing silence cut and gain matched to music/boss.mp3 (about -11.4 LUFS) so tracks swap without a jump in volume.
for n in "$@"; do
  f=art/music_raw/$n.mp3
  I=$(ffmpeg -nostats -i $f -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
  g=$(python3 -c "print(round(-11.4-($I),2))")
  ffmpeg -v error -y -i $f -af "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse,volume=${g}dB,alimiter=limit=0.95" -b:a 112k music/boss_$n.mp3
  echo "$n I=$I gain=$g $(ffprobe -v error -show_entries format=duration -of csv=p=0 music/boss_$n.mp3)s"
done
