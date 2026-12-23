"""The camera never stops completely: one slow, tiny loop every 11 seconds. It is added here, on the finished pictures (drawn at double size), so nothing is redrawn and text can not wobble.
python drift.py <double-size.mp4> <first frame> <out.mp4>"""
import sys, subprocess, math, numpy as np, cv2
cv2.setNumThreads(3); src, first, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; W, H = 3840, 2160; w = 2 * math.pi / 11
tag = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]
a = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-an", "-pix_fmt", "yuv420p", "-f", "rawvideo", "-"], stdout=subprocess.PIPE, bufsize=1 << 24)
b = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", "1920x1080", "-r", "60", *tag, "-i", "-", "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-threads", "4", "-pix_fmt", "yuv420p", *tag, out], stdin=subprocess.PIPE)
def move(p, k, t):
    h, v = p.shape; s = 1.02 + .012 * math.sin(t * w); M = np.array([[s, 0, v / 2 * (1 - s) + 6 * k * math.cos(t * w)], [0, s, h / 2 * (1 - s) + 3 * k * math.sin(t * w)]])
    return cv2.resize(cv2.warpAffine(p, M, (v, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), (v // 2, h // 2), interpolation=cv2.INTER_AREA)
n = first; Y = W * H; C = Y // 4
while True:
    f = a.stdout.read(Y + 2 * C)
    if len(f) < Y + 2 * C: break
    f = np.frombuffer(f, np.uint8); t = n / 60; b.stdin.write(move(f[:Y].reshape(H, W), 2, t).tobytes()); b.stdin.write(move(f[Y:Y + C].reshape(H // 2, W // 2), 1, t).tobytes()); b.stdin.write(move(f[Y + C:].reshape(H // 2, W // 2), 1, t).tobytes()); n += 1
b.stdin.close(); b.wait(); print(out, n - first, "frames")
