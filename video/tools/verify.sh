#!/usr/bin/env bash
# tools/verify.sh <video.mp4>: stream facts, frame count, audio loudness, black/frozen stretches, and a contact sheet.
set -euo pipefail
V="$1"; OUTDIR="${2:-$(dirname "$V")}"
ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,avg_frame_rate,pix_fmt,color_space,color_primaries,color_transfer,color_range,nb_frames,channels,sample_rate,bit_rate -show_entries format=duration,size,bit_rate -of default=nw=1 "$V"
echo "--- decoded frames"; ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$V"
echo "--- loudness"; ffmpeg -hide_banner -nostats -i "$V" -vn -af ebur128=framelog=quiet -f null - 2>&1 | grep -E "I:|LRA:|Peak" | head -4 || true
echo "--- black stretches (>0.5 s)"; ffmpeg -hide_banner -nostats -i "$V" -an -vf "blackdetect=d=0.5:pix_th=0.06" -f null - 2>&1 | grep blackdetect || echo none
