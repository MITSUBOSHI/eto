import { createRuntime } from "./runtime.js?v=picker-3";
import { createZodiacPicker } from "./zodiac-picker.js?v=picker-3";
let runtime, cycle, picker;
const pageSize = 24;
let reverseSearch = null;
const $ = (id) => document.getElementById(id);
const currentYear = Math.min(3000, Math.max(1, new Date().getFullYear()));
let direction = "forward",
  mode = "animal",
  confirmedYear = currentYear,
  yearDirty = false,
  reverseInitialized = false,
  branch = "",
  stem = "";
const dataFor = (year) => runtime.details(year);
const textFor = (d) => (mode === "full" ? d.character : d.branch);
const readFor = (d) => (mode === "full" ? d.reading : d.branchReading);
function element(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function parseYear(id) {
  const input = $(id),
    value = input.value.trim();
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 3000) {
    input.setAttribute("aria-invalid", "true");
    input.focus();
    throw new Error("西暦は1〜3000の整数で入力してください。");
  }
  input.removeAttribute("aria-invalid");
  return Number(value);
}
function showYear(year, focus = false) {
  confirmedYear = year;
  yearDirty = false;
  $("year").value = year;
  $("year-error").textContent = "";
  $("year").removeAttribute("aria-invalid");
  $("year-status").hidden = true;
  const area = $("year-result");
  area.hidden = false;
  area.replaceChildren();
  const d = dataFor(year);
  const title = element("h2", year + "年の干支");
  title.tabIndex = -1;
  area.append(
    title,
    element("div", d.emoji, "emoji"),
    element("div", textFor(d), "sign"),
    element("p", readFor(d)),
  );
  if (mode === "full")
    area.append(
      element("p", "十干 " + d.stem + "　／　十二支 " + d.branch, "parts"),
    );
  const neighbors = element("div", "", "neighbors");
  for (const [offset, label] of [
    [-1, "前年"],
    [1, "翌年"],
  ]) {
    const target = year + offset;
    const btn = element(
      "button",
      target < 1 || target > 3000
        ? label + "：範囲外"
        : label + "　" + target + "年 " + textFor(dataFor(target)),
    );
    btn.disabled = target < 1 || target > 3000;
    btn.onclick = () => showYear(target, true);
    neighbors.append(btn);
  }
  area.append(neighbors);
  if (focus) {
    title.focus();
    title.scrollIntoView({ block: "center" });
  }
}
function dirtyReverse() {
  reverseSearch = null;
  $("reverse-result").replaceChildren();
  $("reverse-result").hidden = true;
  $("reverse-status").hidden = false;
  $("reverse-status").textContent = "入力した条件で調べてください。";
  $("reverse-error").textContent = "";
}
function updateStems() {
  const candidates = cycle.filter((d) => d.branch === branch);
  const unique = [...new Map(candidates.map((d) => [d.stem, d])).values()];
  if (!unique.some((d) => d.stem === stem)) stem = "";
  $("stem").replaceChildren(new Option("十干を選んでください", ""));
  for (const d of unique)
    $("stem").add(new Option(d.stem + " " + d.stemReading, d.stem));
  $("stem").value = stem;
}
function initReverse() {
  if (reverseInitialized) return;
  reverseInitialized = true;
  const d = dataFor(confirmedYear);
  branch = d.branch;
  stem = d.stem;
  const animals = [...new Map(cycle.map((d) => [d.branch, d])).values()];
  for (const a of animals) {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "animal";
    radio.value = a.branch;
    radio.checked = a.branch === branch;
    radio.onchange = () => {
      selectAnimal(a.branch);
      picker.setValue(branch);
    };
    const emoji = element("span", a.emoji, "choice-emoji");
    emoji.setAttribute("aria-hidden", "true");
    label.append(
      radio,
      emoji,
      element("b", a.branch),
      element("small", a.branchReading),
    );
    $("choices").append(label);
  }
  picker = createZodiacPicker({
    container: $("zodiac-scroll"),
    status: $("selected-animal"),
    previous: $("previous-animal"),
    next: $("next-animal"),
    animals,
    value: branch,
    onChange: selectAnimal,
  });
  updateStems();
}
function selectAnimal(value) {
  if (branch === value) return;
  branch = value;
  for (const radio of document.querySelectorAll('[name="animal"]'))
    radio.checked = radio.value === branch;
  updateStems();
  dirtyReverse();
}
function switchDirection(next) {
  direction = next;
  if (next === "reverse") initReverse();
  for (const id of ["forward", "reverse"]) {
    const selected = id === next;
    $(id).hidden = !selected;
    $(id + "-tab").setAttribute("aria-selected", String(selected));
    $(id + "-tab").tabIndex = selected ? 0 : -1;
  }
  if (next === "reverse") picker.align();
}
for (const id of ["forward", "reverse"]) {
  const tab = $(id + "-tab");
  tab.onclick = () => switchDirection(id);
  tab.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const next =
        e.key === "Home"
          ? "forward"
          : e.key === "End"
            ? "reverse"
            : direction === "forward"
              ? "reverse"
              : "forward";
      switchDirection(next);
      $(next + "-tab").focus();
    }
  };
}
for (const input of document.querySelectorAll("[name=mode]"))
  input.onchange = () => {
    mode = input.value;
    $("stem-area").hidden = mode !== "full";
    if (!yearDirty) showYear(confirmedYear);
    if (reverseInitialized) dirtyReverse();
  };
$("year").oninput = () => {
  yearDirty = true;
  $("year-result").hidden = true;
  $("year-status").hidden = false;
  $("year-error").textContent = "";
  $("year").removeAttribute("aria-invalid");
};
$("year-form").onsubmit = (e) => {
  e.preventDefault();
  try {
    showYear(parseYear("year"));
  } catch (error) {
    $("year-error").textContent = error.message;
    $("year").focus();
  }
};
$("today").onclick = () => showYear(currentYear);
$("stem").onchange = () => {
  stem = $("stem").value;
  $("stem").removeAttribute("aria-invalid");
  dirtyReverse();
};
for (const id of ["from", "to"])
  $(id).oninput = () => {
    $(id).removeAttribute("aria-invalid");
    dirtyReverse();
  };
$("reverse-form").onsubmit = (e) => {
  e.preventDefault();
  dirtyReverse();
  try {
    if (mode === "full" && !stem) {
      $("stem").setAttribute("aria-invalid", "true");
      $("stem").focus();
      throw new Error("十干を選んでください。");
    }
    const from = parseYear("from"),
      to = parseYear("to");
    if (from > to) {
      $("from").setAttribute("aria-invalid", "true");
      $("from").focus();
      throw new Error("開始年は終了年以前にしてください。");
    }
    const years = runtime.findYears(
      branch,
      mode === "full" ? stem : null,
      from,
      to,
    );
    reverseSearch = {
      years,
      sign: mode === "full" ? stem + branch : branch,
      period: mode === "full" ? 60 : 12,
      from,
      to,
      page: 0,
    };
    showReversePage();
  } catch (error) {
    $("reverse-error").textContent = error.message;
  }
};
function showReversePage(focus = false) {
  const { years, sign, period, from, to, page } = reverseSearch;
  const area = $("reverse-result");
  area.replaceChildren();
  area.hidden = false;
  $("reverse-status").hidden = true;
  const title = element("h2", sign + "年は" + period + "年ごと");
  title.tabIndex = -1;
  area.append(
    title,
    element("p", from + "〜" + to + "年 · " + years.length + "件", "hint"),
  );
  if (!years.length) {
    area.append(element("p", "この範囲に該当する年はありません"));
    return;
  }
  const start = page * pageSize;
  const list = element("div", "", "years");
  for (const year of years.slice(start, start + pageSize)) {
    const btn = element("button", year + "年");
    btn.dataset.year = year;
    btn.append(element("small", sign));
    list.append(btn);
  }
  area.append(list);
  if (years.length > pageSize) {
    const nav = element("nav", "", "pagination");
    nav.setAttribute("aria-label", "検索結果のページ");
    const previous = element("button", "前の24件");
    previous.dataset.page = page - 1;
    previous.disabled = page === 0;
    const next = element("button", "次の24件");
    next.dataset.page = page + 1;
    next.disabled = start + pageSize >= years.length;
    nav.append(
      previous,
      element(
        "span",
        `${start + 1}〜${Math.min(start + pageSize, years.length)}件`,
      ),
      next,
    );
    area.append(nav);
  }
  if (focus) {
    title.focus();
    title.scrollIntoView({ block: "start" });
  }
}
$("reverse-result").onclick = (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled || !reverseSearch) return;
  if (button.dataset.year) {
    switchDirection("forward");
    showYear(Number(button.dataset.year), true);
  } else if (button.dataset.page !== undefined) {
    reverseSearch.page = Number(button.dataset.page);
    showReversePage(true);
  }
};
async function initialize() {
  $("retry").hidden = true;
  $("workspace").disabled = true;
  $("workspace").setAttribute("aria-busy", "true");
  $("load-status").textContent = "準備しています";
  try {
    runtime = await createRuntime();
    cycle = runtime.candidates();
    showYear(currentYear);
    $("workspace").disabled = false;
    $("workspace").setAttribute("aria-busy", "false");
    $("load-panel").hidden = true;
  } catch (error) {
    console.error("Initialization failed", error);
    $("load-status").textContent =
      "読み込めませんでした。通信環境を確認して、再読み込みしてください。";
    $("retry").hidden = false;
    $("workspace").setAttribute("aria-busy", "false");
  }
}
$("retry").onclick = initialize;
initialize();
