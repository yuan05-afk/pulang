"""Compare two renders of the same film. A drawing glitch is a difference that is there for a frame or two and gone again.
python spike.py <a.mp4> <b.mp4> <first frame> <frames>"""
import subprocess, numpy as np, sys
A, B, a, m = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
rd = lambda f: subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{max(0, a / 60 - .001):.4f}", "-i", f, "-an", "-frames:v", str(m), "-vf", "scale=960:540:flags=area,format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE).stdout
x, y, D = rd(A), rd(B), []
while True:
    p, q = x.read(518400), y.read(518400)
    if len(p) < 518400 or len(q) < 518400: break
    D.append(np.abs(np.frombuffer(p, np.uint8).astype(np.int16) - np.frombuffer(q, np.uint8)).reshape(9, 60, 16, 60).mean((1, 3)))
D = np.array(D); s = np.zeros(len(D))
for i in range(3, len(D) - 3): s[i] = (D[i] - np.maximum(np.minimum.reduce(D[i - 3:i]), np.minimum.reduce(D[i + 1:i + 4]))).max()
bad = [(round((a + i) / 60, 2), round(float(v), 1)) for i, v in enumerate(s) if v > 1.5]
print(a, "frames", len(D), "largest difference", round(float(D.max()), 1), "| short spikes", len(bad), bad[:12])
