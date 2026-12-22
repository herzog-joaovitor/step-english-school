# STEP English School

Website for an English school in Santa Teresa, Espírito Santo, Brazil. Visitors climb a 3D staircase by
scrolling: each step is an English phrase they can tap to hear, and in the classes section each step is one
year of age, because the school groups students by age instead of level.

**Live site:** https://step-english-school.pages.dev (in Brazilian Portuguese)

![First screen on a computer: the staircase, the hummingbird and the headline](docs/desktop.webp)

| Evening classes, at night | On a phone |
| --- | --- |
| ![Adult classes panel with a night sky behind the staircase](docs/desktop-night.webp) | ![Four phone screens: start, kids, adults and contact](docs/phone.webp) |

## Highlights

- **3D scene written in code.** The staircase, hummingbird, hills, flowers and sky are generated with three.js. There are no model or texture files to download.
- **The scene carries information.** Moving the age slider climbs the stairs, and the sky changes with the time of each class, up to night for adults.
- **Designed for phones first.** Separate camera positions for portrait, and layouts that allow for the browser's address bar.
- **Scrolling with stops.** One swipe, wheel turn or key press goes at most to the next section, in both directions.
- **No framework and no build step.** HTML, CSS and JavaScript, plus a trimmed copy of three.js.
- **Works without the extras.** The content is readable without JavaScript, and a still image replaces the scene without WebGL.

## Run it

Double-click `index.html`, or serve the folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Edit the content

| To change | Go to |
| --- | --- |
| Texts, address, phone | `index.html` |
| Class times | `index.html`, in **two** places: `#turmas` and `#horarios` |
| WhatsApp number | Replace every `5527998390587` in `index.html` and `script.js` |
| Phrases on the steps | `BEFORE` and `AFTER`, at the top of `scene.js` |
| Colors | `:root`, at the top of `style.css`. The 3D colors are at the top of `scene.js` |
| Age groups | `bandOf` in `script.js`, the panels in `index.html`, and the steps and `props` in `scene.js` |
| Site address | `canonical`, `og:url`, `og:image` and the `ld+json` block in `index.html` |

## Deploy

Cloudflare Pages publishes every push to `main`. Build command: empty. Output directory: `/`.

## Project structure

```
index.html            All the content
style.css             Layout, colors and the step-shaped edges
script.js             Menu, age slider, speech, scrolling and the timeline
scene.js              The 3D world
favicon.svg, .ico     Browser tab icon, a small American flag
site.webmanifest      Name and icons for phone home screens
assets/               Logo, photo, icons, font, share image and fallback images
assets/vendor/        three.js, trimmed
docs/                 Screenshots used in this file
```

Code comments are in Portuguese. Format with `npx prettier@3 --write script.js scene.js style.css`.

## How it works

### Timeline and camera

- The scroll position is smoothed once per frame and drives both the text and the camera, so they stay together. Section timings are in `T` in `script.js`, measured in screens scrolled.
- Camera positions are in `WIDE` (landscape) and `TALL` (portrait). The layout follows the shape of the window, not the device.
- Each frame, `script.js` works out which part of the screen has no text over it. The hummingbird stays inside that area.
- The panel moves using only `transform` and `clip-path`, which avoids recalculating the layout.

### Scrolling

- A gesture goes at most to the next stop, and the page finishes the trip. Leftover trackpad momentum doesn't count as a new gesture.
- Someone already arriving at a stop counts as being there, so their next gesture moves on.
- Sections taller than the screen scroll freely until close to their ends.
- Stops are calculated in `measureStops()`, and the movement is in `glide()`.

### Step-shaped edges

- Sections open into steps as they arrive and flatten when they settle. Each one overlaps the previous section by the deepest cut its edge can make, so the 3D scene never shows through.
- On phones, the objects for each class stand in front of the panel. They are drawn in a small extra pass and copied to a transparent canvas, which avoids a second WebGL context.

### Performance

- Steps and phrases are instanced, and all phrases share one texture. The scene takes under 100 draw calls.
- three.js is about 150 KB compressed and loads after the content.
- Nothing is drawn while other sections cover the scene or the tab is hidden.
- If frames take too long, the resolution drops automatically.

### Accessibility

- The age picker is a native slider, and a regular button plays the phrases.
- With "reduce motion" on, scrolling is the browser's own and the camera cuts between views.
- While the phone menu is open, the page behind it can't be focused. Esc closes the menu.

## Credits

- [three.js](https://threejs.org) r188, MIT License. `assets/vendor/three.min.js` includes only the parts `scene.js` uses, bundled with esbuild. To use another three.js class, rebuild it with that class exported.
- [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License.
- `assets/whatsapp-glyph-*.svg` are the official files from Meta's WhatsApp brand pack. Don't change their design or colors.

## License

The code is under the [MIT License](LICENSE).
