# Draws the film at double size with Chrome's headless shell, then adds the drift and the sound.
# Desktop Chrome must not be used: it sometimes saves a frame before every picture and word is drawn, and the film flickers.
# bash render.sh <chrome-headless-shell.exe> <python with cv2 and numpy>
SHELL_EXE=$1; PY=$2; mkdir -p out; rm -f out/m?.mp4 out/md?.mp4; N=$(node -p "Math.round((require('./src/length.json')+.8)*60)"); A=$((N/3)); B=$((2*N/3))
draw(){ npx remotion render bundle6 film out/$1.mp4 --frames=$2 --scale=2 --concurrency=1 --crf=14 --muted --pixel-format=yuv420p --color-space=bt709 --timeout=60000 --browser-executable="$SHELL_EXE" --log=error 2>&1 | tail -3; }
draw m1 0-$((A-1)) & draw m2 $A-$((B-1)) & draw m3 $B-$((N-1)) & wait; date +%T
$PY drift.py out/m1.mp4 0 out/md1.mp4 & $PY drift.py out/m2.mp4 $A out/md2.mp4 & $PY drift.py out/m3.mp4 $B out/md3.mp4 & wait; date +%T
for k in m md; do printf "file ${k}1.mp4\nfile ${k}2.mp4\nfile ${k}3.mp4\n" > out/$k.txt; ffmpeg -y -v error -f concat -safe 0 -i out/$k.txt -c copy out/${k}all.mp4; done
ffmpeg -y -v error -i out/mdall.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v copy -af "volume=4dB,alimiter=limit=0.8:level=false,apad" -shortest -c:a aac -b:a 256k -ar 48000 -movflags +faststart out/final.mp4
