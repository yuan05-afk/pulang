#!/usr/bin/env bash
# Low-memory way to fingerprint photos with the background removed. One process at a time; finished parts are kept,
# so running it again carries on where it stopped.
# embed_in_parts.sh <python> <competition.zip> <model.onnx> <u2netp.onnx> <output folder> [parts]
set -u; py=$1 zip=$2 model=$3 cut=$4 out=$5 parts=${6:-40}; here=$(dirname "$0"); mkdir -p "$out"
for ((k = 0; k < parts; k++)); do
  f=$(printf '%s/emb%02d.npz' "$out" $k); [ -f "$f" ] && continue
  THREADS=6 nice -n 10 "$py" -I -X utf8 "$here/embed.py" "$zip" "$model" "$out/part.npz" 4 $k $parts "$cut" > "$out/log.txt" 2>&1 && mv "$out/part.npz" "$f" || { tail -n 5 "$out/log.txt"; exit 1; }
done
echo "all $parts parts done"
