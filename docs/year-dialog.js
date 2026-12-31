export function createYearDialog({ details, fullMode, onChange }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("year-dialog"),
    stage = $("year-stage"),
    track = $("year-track");
  let year,
    drag = null,
    animation = null,
    pageScroll = 0,
    pendingOffset = 0,
    opened = false;
  const cards = [];
  const valid = (value) => value >= 1 && value <= 3000;
  function render() {
    track.style.transform = "translateX(0px)";
    if (!cards.length) {
      for (const offset of [-1, 0, 1]) {
        const card = document.createElement("div");
        card.className = "modal-year-card";
        card.dataset.offset = offset;
        card.setAttribute("aria-hidden", "true");
        for (const className of [
          "modal-year-label",
          "modal-emoji",
          "modal-sign",
          "modal-reading",
        ]) {
          const el = document.createElement("div");
          el.className = className;
          card.append(el);
        }
        track.append(card);
        cards.push(card);
      }
    }
    for (const card of cards) {
      const target = year + Number(card.dataset.offset);
      const d = valid(target) ? details(target) : null;
      const texts = d
        ? [
            `${target}年`,
            d.emoji,
            fullMode() ? d.character : d.branch,
            fullMode() ? d.reading : d.branchReading,
          ]
        : ["この先の年は表示できません", "", "", ""];
      [...card.children].forEach((el, i) => {
        el.textContent = texts[i];
      });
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
  function finishMotion() {
    if (!animation) return;
    const motion = animation;
    animation = null;
    year += pendingOffset;
    pendingOffset = 0;
    render();
    motion.cancel();
  }
  async function settle(offset, from = 0) {
    if (!dialog.open) return;
    finishMotion();
    if (!valid(year + offset)) offset = 0;
    const width = stage.clientWidth;
    const target = -offset * width;
    const remaining = Math.abs(target - from) / width;
    const motion = track.animate(
      [
        { transform: `translateX(${from}px)` },
        { transform: `translateX(${target}px)` },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : Math.max(70, Math.min(150, remaining * 150)),
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        fill: "forwards",
      },
    );
    pendingOffset = offset;
    animation = motion;
    try {
      await motion.finished;
    } catch {
      return;
    }
    if (animation === motion && dialog.open) finishMotion();
  }
  stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) {
      cancelDrag();
      track.style.transform = "translateX(0px)";
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) return;
    finishMotion();
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: 0,
      startedAt: event.timeStamp,
      maxDistance: 0,
      width: stage.clientWidth,
      sampleX: event.clientX,
      sampleTime: event.timeStamp,
      lastX: event.clientX,
      lastTime: event.timeStamp,
    };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("dragging");
  });
  stage.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    drag.maxDistance = Math.max(
      drag.maxDistance,
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y),
    );
    if (event.timeStamp - drag.sampleTime > 80) {
      drag.sampleX = drag.lastX;
      drag.sampleTime = drag.lastTime;
    }
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    let dx = Math.max(
      -drag.width,
      Math.min(drag.width, event.clientX - drag.x),
    );
    if (!valid(year + (dx < 0 ? 1 : -1))) dx *= 0.25;
    drag.dx = dx;
    track.style.transform = `translateX(${dx}px)`;
  });
  stage.addEventListener("pointerup", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const { dx, x, y, width, sampleX, sampleTime, startedAt, maxDistance } =
      drag;
    const distance = Math.max(
      maxDistance,
      Math.hypot(event.clientX - x, event.clientY - y),
    );
    if (distance <= 10 && event.timeStamp - startedAt <= 400) {
      const bounds = stage.getBoundingClientRect();
      const inside =
        event.clientX >= bounds.left &&
        event.clientX <= bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY <= bounds.bottom;
      cancelDrag();
      settle(
        inside ? (event.clientX < bounds.left + bounds.width / 2 ? -1 : 1) : 0,
        dx,
      );
      return;
    }
    const elapsed = event.timeStamp - sampleTime;
    const velocity =
      elapsed > 0 && elapsed <= 120 ? (event.clientX - sampleX) / elapsed : 0;
    const flick =
      Math.abs(dx) >= 24 &&
      Math.abs(velocity) >= 0.45 &&
      Math.sign(velocity) === Math.sign(dx);
    const threshold = Math.min(64, width * 0.18);
    const offset =
      (Math.abs(dx) >= threshold || flick) &&
      Math.abs(dx) > Math.abs(event.clientY - y)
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
  function restorePage() {
    if (!opened) return;
    opened = false;
    cancelDrag();
    finishMotion();
    onChange(year);
    track.replaceChildren();
    cards.length = 0;
    document.documentElement.classList.remove("modal-open");
    document.body.style.top = "";
    window.scrollTo(0, pageScroll);
    $("open-year-dialog")?.focus({ preventScroll: true });
  }
  function close() {
    dialog.close();
    restorePage();
  }
  $("close-year-dialog").onclick = close;
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) restorePage();
  });
  return {
    open(value) {
      if (dialog.open) return;
      opened = true;
      year = value;
      pageScroll = window.scrollY;
      document.body.style.top = `-${pageScroll}px`;
      document.documentElement.classList.add("modal-open");
      render();
      dialog.showModal();
    },
  };
}
