export function createZodiacPicker({
  container,
  status,
  previous,
  next,
  animals,
  value,
  onChange,
}) {
  let index = animals.findIndex((animal) => animal.branch === value);
  let settleTimer;
  let lastWidth = 0;
  const count = animals.length;
  const wrap = (value) => (value + count) % count;
  const cards = [animals[count - 1], ...animals, animals[0]];
  for (const animal of cards) {
    const card = document.createElement("div");
    card.className = "zodiac-card";
    card.setAttribute("aria-hidden", "true");
    const emoji = document.createElement("span");
    emoji.className = "animal-emoji";
    emoji.textContent = animal.emoji;
    const label = document.createElement("strong");
    label.textContent = `${animal.branch} · ${animal.branchReading}`;
    card.append(emoji, label);
    container.append(card);
  }
  function announce() {
    const animal = animals[index];
    status.textContent = `${animal.emoji} ${animal.branch}（${animal.branchReading}）`;
  }
  function align() {
    clearTimeout(settleTimer);
    lastWidth = container.clientWidth;
    container.scrollLeft = (index + 1) * lastWidth;
  }
  function select(nextIndex) {
    if (nextIndex === index) return;
    index = nextIndex;
    announce();
    onChange(animals[index].branch);
  }
  function move(offset) {
    select(wrap(index + offset));
    align();
  }
  previous.onclick = () => move(-1);
  next.onclick = () => move(1);
  container.onkeydown = (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  container.onscroll = () => {
    clearTimeout(settleTimer);
    if (!container.clientWidth) return;
    settleTimer = setTimeout(() => {
      const width = container.clientWidth;
      if (!width) return;
      const position = Math.max(
        0,
        Math.min(count + 1, Math.round(container.scrollLeft / width)),
      );
      select(wrap(position - 1));
      if (position === 0 || position === count + 1) align();
    }, 150);
  };
  const observer = new ResizeObserver(() => {
    if (container.clientWidth !== lastWidth) align();
  });
  observer.observe(container);
  announce();
  return {
    align,
    setValue(value) {
      const target = animals.findIndex((animal) => animal.branch === value);
      if (target < 0) return;
      select(target);
      align();
    },
  };
}
