#!/bin/bash
# endvid.sh NAME...: art/video_raw/NAME.mp4 (Higgsfield MAGI-2, 1080p 15 s) -> video/NAME.mp4 at 1280x720, H.264 main, no sound
# (the OVA score plays over it), fast start so it can begin playing while it streams. Works in Edge on Xbox and Safari on iPad.
for n in "$@"; do
  ffmpeg -v error -y -i art/video_raw/$n.mp4 -an -vf "scale=1280:720:flags=lanczos,format=yuv420p" -c:v libx264 -profile:v main -level 4.0 -preset slow -crf 24 -movflags +faststart video/$n.mp4
  echo "$n $(stat -c %s video/$n.mp4) bytes"
done
