function validYear(year) {
  if (!Number.isInteger(year) || year < 1 || year > 3000) {
    throw new Error("西暦は1〜3000の整数で入力してください。");
  }
  return year;
}

export async function createRuntime() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let data;
  try {
    const response = await fetch("./eto-data.json?v=0.4.1", {
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error(`Data download failed: ${response.status}`);
    data = await response.json();
  } finally {
    clearTimeout(timeout);
  }
  const fields = [
    "character",
    "reading",
    "emoji",
    "stem",
    "stemReading",
    "branch",
    "branchReading",
  ];
  if (
    data.version !== "0.4.1" ||
    data.baseYear !== 1984 ||
    !Array.isArray(data.cycle) ||
    data.cycle.length !== 60 ||
    !data.cycle.every(
      (entry) =>
        entry && fields.every((field) => typeof entry[field] === "string"),
    )
  ) {
    throw new Error("干支データを読み込めませんでした。");
  }
  const cycle = data.cycle;
  const details = (year) => {
    validYear(year);
    const index = (((year - data.baseYear) % 60) + 60) % 60;
    return { ...cycle[index], year };
  };
  return {
    candidates: () => cycle,
    details,
    findYears(branch, stem, from, to) {
      validYear(from);
      validYear(to);
      if (from > to) throw new Error("開始年は終了年以前にしてください。");
      if (
        !cycle.some(
          (entry) =>
            entry.branch === branch && (stem === null || entry.stem === stem),
        )
      ) {
        throw new Error("干支を選び直してください。");
      }
      const years = [];
      for (let year = from; year <= to; year++) {
        const entry = details(year);
        if (entry.branch === branch && (stem === null || entry.stem === stem))
          years.push(year);
      }
      return years;
    },
  };
}
