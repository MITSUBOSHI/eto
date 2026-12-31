# Eto

See https://mitsuboshi.github.io/eto/

Runs Ruby 4.1 with ruby.wasm 2.11.1.

| Dependency | Version |
| --- | --- |
| Ruby | 4.1.0 |
| ruby.wasm / ruby_wasm build tool | 2.11.1 |
| etoji submodule | 0.4.1 |
| Playwright (development only) | 1.66.1 |

## Rebuild the WASM binary

Requires Ruby and curl.

```sh
git submodule update --init --recursive
gem install ruby_wasm -v 2.11.1
bash bin/build-wasm
```

The build packages Ruby's standard library and the `etoji` source and data into
`docs/etoji.wasm`. Keep the ruby.wasm version in `bin/build-wasm` and the
JavaScript URL in `docs/runtime.js` in sync. When updating etoji, also update
the WASM cache version in `docs/runtime.js`.

## Run and test

The production page uses the gold design with both lookup directions and both
zodiac display modes. Calculations run in Ruby WASM using etoji; the standalone
preview in `docs/wireframes/` is only a design reference.

Serve the site locally with Python 3:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs
```

Open http://127.0.0.1:8765/. The Ruby runtime script is fetched from jsDelivr.
Bootstrap is no longer needed; the page uses `docs/style.css`.

Browser tests require Node.js, npm, and Python 3:

```sh
npm ci
npx playwright install chromium
npm test
```

Tests start their own local server. They cover both lookup directions, display
modes, invalid inputs, range boundaries, empty results, input preservation,
keyboard tabs, responsive widths, and recovery from runtime loading failures.

GitHub Pages publishes `main:/docs`; pushing a feature branch does not update
the public site.
