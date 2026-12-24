# How the video is made

1. `capture.mjs`: sharp pictures of the site in each state, with the position of every photo and button. It runs on the local site with the development database, because it signs in with test accounts. `crowd.py` makes one picture of the 467 dogs that the find-me check compares with.
2. `voice.py`: speaks `script.json` with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0) and measures when each word is spoken (`film/src/cues.json`). Every line is spoken whole and not processed.
3. `sound.py`: adds a few soft clicks. There is no music.
4. `film/`: the film in Remotion, 1920 by 1080 at 60 frames a second. Movements start on spoken words, and the render stops if a word is missing (`film/check.py` lists the missing ones). `film/render.sh` draws it with Chrome's headless shell at double size and `film/drift.py` adds the slow camera drift. Do not use desktop Chrome: it sometimes saved a frame before every picture was drawn, and the film flickered. `film/spike.py` compares two renders and finds such frames.
5. `captions.py`: writes `pulang.srt` from the script and the measured times.

The site pictures and pet photos are not in this folder. The ranking in the film uses the model's real numbers for the two photos of Commander (`film/src/real.json`). "Easy to find" for Commander, "No good match yet" for Bo and Bo's found photo are what the site really answered. The owner's reply, the payments, the gift and the sponsor are simulated, as on the site.
