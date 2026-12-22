# STEP English School website

A 3D staircase you climb by scrolling. Every step is an English phrase you can tap to hear,
and in the classes section every step is one year of age, because the school groups students by age.

Plain HTML, CSS and JavaScript. No framework, no build step.

- Preview: double-click `index.html`.
- Texts, class times, phone, address: `index.html`. Class times appear twice: in `#turmas` and in `#horarios`.
- Colors: top of `style.css` (the `:root` block).
- WhatsApp number: search `5527998390587` in `index.html` and `script.js` and replace every one.
- Phrases on the steps: the `BEFORE` and `AFTER` lists at the top of `scene.js`.
- Cloudflare Pages: build command empty, output directory `/`
- If the site moves to another domain, update the full address in the `og:image` line in `index.html`.

## How it works

| File | Role |
| --- | --- |
| `index.html` | All the content. It works without JavaScript and without 3D. |
| `script.js` | Menu, age slider, speech, and the timeline that turns the scroll position into camera and panel movement. |
| `scene.js` | The 3D world, loaded after the content. Every model, texture and animation is generated in code. |

- **One timeline:** the scroll position is smoothed once per frame and drives both the text panel and the camera, so they never drift apart. Section timings are in `T`, in screens scrolled.
- **The panel** only uses `transform` and `clip-path` while it moves, so the browser doesn't redo the layout.
- **Free area:** each frame, `script.js` works out which part of the screen no text covers. On phones the camera centers on it, and the hummingbird never leaves it.
- **Scroll stops:** one swipe, wheel turn or key press goes at most to the next stop, and the page finishes the trip to it, in both directions. Someone already arriving at a stop counts as being there, so the next gesture always moves on. Sections taller than the screen scroll freely until close to their ends. With reduced motion on, scrolling is the browser's own.
- **Step cutouts:** each section overlaps the one before it by the deepest cut its edge can make, so an opening step never exposes the 3D scene.
- **Class objects on phones:** drawn in a small extra pass and copied to a transparent canvas, so they can stand in front of the panel without a second WebGL context.
- **Address bar:** the scene is sized to the tallest screen (`lvh`) and the panel follows the visible one, so nothing jumps when a phone hides its address bar.
- **The hummingbird**, symbol of Santa Teresa, is sculpted in code: a lofted body, individual feathers, a small shader for the shimmering plumage and spring physics for the flight. Tap it.
- **Drawing cost:** steps and their phrases are instanced, with all phrases in one texture atlas, so the whole scene takes about 90 draw calls.
- **Slow devices:** the resolution drops automatically if frames take too long. Nothing is drawn while the staircase is covered or the tab is hidden.
- **Portrait and landscape** have separate camera positions (`TALL` and `WIDE` in `script.js`).
- **Accessibility:** the age picker is a native slider, and phrases can be heard with a regular button. With "reduce motion" on, the camera cuts between views instead of travelling.
- **No WebGL:** a still image of the staircase is shown.

## Third-party

- `assets/vendor/three.min.js`: three.js r188 (MIT), bundled with esbuild to include only the parts `scene.js` uses. If `scene.js` needs another three.js class, rebuild it with that class exported.
- Font: Archivo (SIL Open Font License).
- `assets/whatsapp-glyph-*.svg` are the official files from Meta's WhatsApp brand pack. Don't edit their design or colors.
