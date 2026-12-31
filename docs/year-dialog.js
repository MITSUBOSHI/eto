export function createYearDialog({ details, fullMode, onChange }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("year-dialog"),
    stage = $("year-stage"),
    track = $("year-track");
  let year,
    drag = null,
    animation = null,
    pageScroll = 0;
  const valid = (value) => value >= 1 && value <= 3000;
  function render() {
    track.replaceChildren();
    track.style.transform = "translateX(0px)";
    for (const offset of [-1, 0, 1]) {
      const card = document.createElement("div");
      card.className = "modal-year-card";
      card.dataset.offset = offset;
      card.setAttribute("aria-hidden", "true");
      if (valid(year + offset)) {
        const d = details(year + offset);
        for (const [text, className] of [
          [`${d.year}年`, "modal-year-label"],
          [d.emoji, "modal-emoji"],
          [fullMode() ? d.character : d.branch, "modal-sign"],
          [fullMode() ? d.reading : d.branchReading, "modal-reading"],
        ]) {
          const el = document.createElement("div");
          el.className = className;
          el.textContent = text;
          card.append(el);
        }
      } else card.textContent = "この先の年は表示できません";
      track.append(card);
    }
    const d = details(year);
    $("dialog-year-status").textContent =
      `${year}年 ${fullMode() ? d.character : d.branch}（${fullMode() ? d.reading : d.branchReading}）`;
    $("dialog-previous").disabled = year === 1;
    $("dialog-next").disabled = year === 3000;
  }
  function cancelDrag() {
    const pointerId = drag?.id;
    drag = null;
    stage.classList.remove("dragging");
    if (pointerId !== undefined && stage.hasPointerCapture(pointerId))
      stage.releasePointerCapture(pointerId);
  }
  async function settle(offset, from = 0) {
    if (animation || !dialog.open) return;
    if (!valid(year + offset)) offset = 0;
    const target = -offset * stage.clientWidth;
    const motion = track.animate(
      [
        { transform: `translateX(${from}px)` },
        { transform: `translateX(${target}px)` },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 220,
        easing: "ease-out",
        fill: "forwards",
      },
    );
    animation = motion;
    try {
      await motion.finished;
    } catch {
      return;
    }
    if (animation !== motion || !dialog.open) return;
    if (offset) {
      year += offset;
      onChange(year);
    }
    render();
    animation = null;
    motion.cancel();
  }
  stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) {
      cancelDrag();
      track.style.transform = "translateX(0px)";
      return;
    }
    if (animation || (event.pointerType === "mouse" && event.button !== 0))
      return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0 };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("dragging");
  });
  stage.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    let dx = Math.max(
      -stage.clientWidth,
      Math.min(stage.clientWidth, event.clientX - drag.x),
    );
    if (!valid(year + (dx < 0 ? 1 : -1))) dx *= 0.25;
    drag.dx = dx;
    track.style.transform = `translateX(${dx}px)`;
  });
  stage.addEventListener("pointerup", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const { dx, y } = drag;
    const threshold = Math.min(80, stage.clientWidth * 0.2);
    const offset =
      Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(event.clientY - y)
        ? dx < 0
          ? 1
          : -1
        : 0;
    cancelDrag();
    settle(offset, dx);
  });
  function abort() {
    if (!drag) return;
    const dx = drag.dx;
    cancelDrag();
    settle(0, dx);
  }
  stage.addEventListener("pointercancel", abort);
  stage.addEventListener("lostpointercapture", abort);
  $("dialog-previous").onclick = () => {
    if (!drag) settle(-1);
  };
  $("dialog-next").onclick = () => {
    if (!drag) settle(1);
  };
  dialog.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      if (!drag) settle(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  $("close-year-dialog").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    cancelDrag();
    animation?.cancel();
    animation = null;
    track.replaceChildren();
    document.documentElement.classList.remove("modal-open");
    document.body.style.top = "";
    window.scrollTo(0, pageScroll);
    $("open-year-dialog")?.focus({ preventScroll: true });
  });
  return {
    open(value) {
      if (dialog.open) return;
      year = value;
      pageScroll = window.scrollY;
      document.body.style.top = `-${pageScroll}px`;
      document.documentElement.classList.add("modal-open");
      render();
      dialog.showModal();
    },
  };
}
