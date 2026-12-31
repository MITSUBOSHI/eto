const runtimeUrl =
  "https://cdn.jsdelivr.net/npm/@ruby/4.1-wasm-wasi@2.11.1/dist/browser.umd.js";

async function loadRuntimeScript() {
  if (window["ruby-wasm-wasi"]) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error("Ruby runtime script could not be loaded"));
    };
    const timer = setTimeout(fail, 60000);
    script.src = runtimeUrl;
    script.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    script.onerror = fail;
    document.head.append(script);
  });
}

function validYear(year) {
  if (!Number.isInteger(year) || year < 1 || year > 3000) {
    throw new Error("西暦は1〜3000の整数で入力してください。");
  }
  return year;
}

export async function createRuntime() {
  await loadRuntimeScript();
  const response = await fetch("./etoji.wasm?v=0.4.1", {
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(`WASM download failed: ${response.status}`);
  const module = await WebAssembly.compile(await response.arrayBuffer());
  const { vm } = await window["ruby-wasm-wasi"].DefaultRubyVM(module);
  vm.eval(`
    require '/etoji/lib/etoji'
    module EtoUI
      def self.details(year)
        value = Etoji.geto_details(year: year)
        {
          year: value.year, character: value.character, reading: value.reading,
          emoji: value.emoji, stem: value.jikkan.character,
          stemReading: value.jikkan.character_hiragana_kun,
          branch: value.jyunishi.character,
          branchReading: value.jyunishi.character_hiragana_kun
        }
      end
      CANDIDATES = (1984..2043).map { |year| details(year) }.freeze
      def self.find_years(index, full, first_year, last_year)
        candidate = CANDIDATES.fetch(index)
        Etoji.find_years(eto: candidate.fetch(full ? :character : :branch), from: first_year, to: last_year)
      end
    end
  `);
  const evaluate = (code) => JSON.parse(vm.eval(code).toString());
  const candidates = evaluate("EtoUI::CANDIDATES.to_json");
  return {
    candidates: () => candidates,
    details: (year) => evaluate(`EtoUI.details(${validYear(year)}).to_json`),
    findYears(branch, stem, from, to) {
      validYear(from);
      validYear(to);
      const index = candidates.findIndex(
        (candidate) =>
          candidate.branch === branch &&
          (stem === null || candidate.stem === stem),
      );
      if (index < 0) throw new Error("干支を選び直してください。");
      return evaluate(
        `EtoUI.find_years(${index}, ${stem !== null}, ${from}, ${to}).to_json`,
      );
    },
  };
}
