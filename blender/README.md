# The felt world

Every animation on the site is a small scene of felt and yarn, built by code in Blender 5.3 and rendered with Cycles. There are no downloaded models or textures.

| Script | What it makes | Where it shows |
|---|---|---|
| `windows.py` | A patient's house with three windows: dark, a small light, lit, lit with a plant on the sill, red | Under each patient's name, and on the phone |
| `nurse.py` | Alma, our nurse: 5 replacement mouths, 12 poses and 3 moods. `--portrait warm` renders the still that Hedra animates | The clip stand-in, beside each thing she says, and on the home page |
| `props.py` | Rain on an umbrella, a wound getting redder, a ringing phone | Behind the nurse |
| `tonight.py` | The patient's house tonight, open like a doll's house. She comes home; then she showers and the thread comes out, or she goes to bed with the lamp on. And how to do it: patting around the stitches, and washing around them. An infection too: letting it be, looking at it, calling | The first screen |
| `stage.py` | The street at night, before and after the lights come on. `--who alma` adds her | The cover |
| `rooms.py` | The two walls: the ward, and the patient's home | Behind the demo |
| `hero.py` | The ward, the patient's chair and the thread between them | End of the film |
| `homes.py` | One small home, dark and lit | The hundred homes |
| `people.py` | The nurse, the patient, the family and the doctor | Home page, family and doctor pages |

```bash
blender -b -P blender/windows.py -- --out frames/windows
blender -b -P blender/nurse.py -- --out frames/nurse
blender -b -P blender/nurse.py -- --portrait warm --out frames/alma
blender -b -P blender/props.py -- --scene dry --out frames/dry     # also signs, call
blender -b -P blender/stage.py -- --out frames/stage --size 2000x1250
blender -b -P blender/tonight.py -- --out frames/tonight --samples 12
python blender/tonight_pack.py frames/tonight  # eight clips, and their still pictures
blender -b -P blender/rooms.py -- --out frames/rooms
blender -b -P blender/hero.py -- --out frames/hero
python blender/pack.py frames
blender -b -P blender/homes.py -- --out frames/homes
python blender/stills.py            # the light pictures that show first
```

After packing, raise `ART` in `src/felt.ts` so browsers fetch the new files. Add `--save scene.blend` to keep the last frame as a file you can open. `pip install bpy` works instead of a Blender install.

## The film

`suture.py -- --close 1 --only 8,33,…,58` renders the full-screen stitching. `film/shoot.py` films the real app from the local preview with a simulated microphone, `film/cards.py` sets the captions, `film/sound.py` makes every sound, and `film/build.py` joins them into `public/vuelta-film.mp4`.
