# Eto

See https://mitsuboshi.github.io/eto/

The gold interface supports year-to-zodiac and zodiac-to-year lookups, with
12-animal and 60 stem-and-branch display modes. Reverse lookup includes a
looping swipe picker with arrow buttons and keyboard navigation; a collapsible
list offers direct selection. Year fields use bounded number inputs. The browser loads an 8.8 KB
lookup table generated from etoji 0.4.1, without starting Ruby WASM.

## Rebuild the lookup data

Requires Ruby 3.3 or later:

```sh
git submodule update --init --recursive
ruby bin/build-data
```

Commit `docs/eto-data.json` with any etoji update. When upgrading the gem,
update the expected version and data URL in `docs/runtime.js`, too.
The 60-year cycle is checked against etoji for every supported year (1–3000)
and every reverse lookup. `bin/build-wasm` can build the earlier Ruby 4.1 / ruby.wasm 2.11.1 runtime
into `tmp/etoji.wasm` for local experiments. WASM is not published.
Reverse results are displayed in pages of 24 to bound rendering work.

## Run and test

Serve the site locally with Python 3:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs
```

Open http://127.0.0.1:8765/. All runtime assets are served from this site.
The standalone preview in `docs/wireframes/` is a design reference.

Browser tests use Playwright 1.66.1 and require Node.js, npm, Python 3, and Ruby:

```sh
npm ci
npx playwright install chromium
npm test
```

Set `RUBY` to a Ruby executable if it is not on PATH. Set `BROWSER=webkit`
to run with WebKit after installing it with `npx playwright install webkit`.
Tests start their own local server. They cover both lookup directions, display
modes, input validation, range boundaries, input preservation, keyboard tabs,
responsive widths, loading recovery, and operation without WebAssembly.

GitHub Pages publishes `main:/docs`; pushing a feature branch does not update
the public site.
