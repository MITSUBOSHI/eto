# Eto

See https://mitsuboshi.github.io/eto/

Runs Ruby 4.1 with ruby.wasm 2.11.1.

## Rebuild the WASM binary

Requires Ruby and curl.

```sh
git submodule update --init
gem install ruby_wasm -v 2.11.1
bash bin/build-wasm
```

The build packages Ruby's standard library and the `etoji` source and data into
`docs/etoji.wasm`. Keep the ruby.wasm version in `bin/build-wasm` and the
JavaScript URL in `docs/index.html` in sync.
