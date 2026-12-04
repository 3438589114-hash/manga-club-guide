const guide = document.querySelector("#guide");
const column = document.querySelector("#column");
const studioColumn = document.querySelector("#studio-column");
const constructionView = document.querySelector("#construction-view");
const constructionDepartment = document.querySelector("#construction-department");
const constructionImage = constructionView.querySelector("img");
const shell = document.querySelector(".shell");
const backdrop = document.querySelector(".site-backdrop");
const studioLoading = document.querySelector(".studio-loading");
const workPlayer = document.querySelector("#work-player");
const workVideo = workPlayer.querySelector("video");
const playerStatus = workPlayer.querySelector(".player-status");
const departments = document.querySelector(".departments");
const cards = [...departments.children];
const homeCard = cards[0];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const routeWipeDuration = 660;
let primary = homeCard;
let selected = null;
let lastDepartment = null;
let introTimeout;
let pendingEntry = null;
let activeRouteWipe = null;
let studioLoadingTimeout;
let activeWorkStream = null;

function finishIntro() {
  window.clearTimeout(introTimeout);
  document.documentElement.classList.remove("intro-pending", "intro-running");
}

async function playIntro() {
  const root = document.documentElement;
  if (!root.classList.contains("intro-pending")) return;
  if (reduceMotion.matches) {
    finishIntro();
    return;
  }

  introTimeout = window.setTimeout(finishIntro, 3000);
  const covers = [...document.querySelectorAll(".site-backdrop img")];

  try {
    await Promise.all(covers.map((cover) => cover.decode()));
  } catch {
    finishIntro();
    return;
  }

  if (root.classList.replace("intro-pending", "intro-running")) {
    window.clearTimeout(introTimeout);
    introTimeout = window.setTimeout(finishIntro, 3500);
  }
}

function hideStudioLoading() {
  window.clearTimeout(studioLoadingTimeout);
  studioLoading.hidden = true;
  studioLoading.classList.remove("is-wiping");
  shell.inert = false;
}

function playStudioLoading(title, withWipe) {
  studioLoading.classList.toggle("is-wiping", withWipe);
  studioLoading.hidden = false;
  shell.inert = true;
  studioLoading.focus({ preventScroll: true });

  studioLoadingTimeout = window.setTimeout(() => {
    clearRouteWipe();
    if (!reduceMotion.matches) startRouteWipe(studioLoading);
    hideStudioLoading();
    title.focus();
  }, 1100 + (withWipe ? routeWipeDuration : 0));
}

function clearRouteWipe() {
  activeRouteWipe?.remove();
  activeRouteWipe = null;
}

function startRouteWipe(previousView, reverse = false) {
  const layer = document.createElement("div");
  layer.className = "route-wipe";
  layer.setAttribute("aria-hidden", "true");

  const outgoing = document.createElement("div");
  outgoing.className = "route-wipe-outgoing";
  outgoing.inert = true;

  const frozenView = previousView.cloneNode(true);
  frozenView.removeAttribute("id");
  for (const element of frozenView.querySelectorAll("[id]")) {
    element.removeAttribute("id");
  }
  const rect = previousView.getBoundingClientRect();
  Object.assign(frozenView.style, {
    position: "absolute",
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    margin: "0"
  });

  // Keep the outgoing cards at their current positions even during a quick second tap.
  const snapshotSelector = ".department, .prop, .software";
  const snapshot = frozenView.querySelectorAll(snapshotSelector);
  previousView.querySelectorAll(snapshotSelector).forEach((element, index) => {
    const style = getComputedStyle(element);
    for (const property of ["transform", "scale", "translate", "opacity"]) {
      snapshot[index].style[property] = style[property];
    }
  });

  const divider = document.createElement("div");
  divider.className = "route-wipe-divider";
  outgoing.append(backdrop.cloneNode(true), frozenView);
  layer.append(outgoing, divider);
  document.body.append(layer);
  activeRouteWipe = layer;

  const timing = { duration: routeWipeDuration, easing: "cubic-bezier(.45,0,.3,1)", fill: "both" };
  const clipped = reverse ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)";
  const linePositions = reverse ? ["100%", "0%"] : ["0%", "100%"];
  const wipe = outgoing.animate([{ clipPath: "inset(0)" }, { clipPath: clipped }], timing);
  divider.animate(linePositions.map((left) => ({ left })), timing);
  function finishWipe() {
    if (activeRouteWipe === layer) clearRouteWipe();
  }
  wipe.finished.then(finishWipe, finishWipe);
}

function selectDepartment(card) {
  const focus = document.activeElement;
  const before = new Map(cards.map((item) => [item, item.getBoundingClientRect()]));
  for (const item of cards) {
    item.getAnimations().forEach((animation) => animation.cancel());
  }
  homeCard.classList.remove("show-tools");

  const nextPrimary = card ?? homeCard;
  if (nextPrimary !== primary) {
    const following = nextPrimary.nextElementSibling;
    departments.prepend(nextPrimary);
    departments.insertBefore(primary, following);
    primary.classList.remove("is-primary");
    nextPrimary.classList.add("is-primary");
    primary = nextPrimary;
  }

  for (const item of cards) {
    item.classList.toggle("is-selected", item === card);
    item.querySelector(".card-enter").hidden = item !== card;
  }
  selected = card;
  if (cards.includes(focus)) focus.focus({ preventScroll: true });
  const destination = card?.getBoundingClientRect();
  let selectionMotion;

  if (!reduceMotion.matches) {
    for (const item of cards) {
      const start = before.get(item);
      const end = item.getBoundingClientRect();
      if (!start.width || !end.width) continue;

      const moves = start.left !== end.left || start.top !== end.top ||
        start.width !== end.width || start.height !== end.height;
      if (!moves && item !== card) continue;

      const motion = moves
        ? item.animate([
          { transform: `translate(${start.left - end.left}px, ${start.top - end.top}px) scale(${start.width / end.width}, ${start.height / end.height})` },
          { transform: "none" }
        ], { duration: 490, easing: "cubic-bezier(.22,.74,.25,1)" })
        : item.animate([
          { scale: 1, transformOrigin: "center" },
          { scale: 1.035, transformOrigin: "center", offset: .55 },
          { scale: 1, transformOrigin: "center" }
        ], { duration: 260, easing: "ease-in-out" });
      if (item === card) selectionMotion = motion;
    }
  }

  if (card === homeCard) {
    if (selectionMotion) {
      selectionMotion.finished.then(() => {
        if (selected === homeCard) homeCard.classList.add("show-tools");
      }, () => {
        // Choosing another department cancels the current move and icon sequence.
      });
    } else {
      homeCard.classList.add("show-tools");
    }
  }

  if (destination && (destination.top < 10 || destination.bottom > window.innerHeight - 10)) {
    window.scrollBy({
      top: (destination.top + destination.bottom - window.innerHeight) / 2,
      behavior: reduceMotion.matches ? "instant" : "smooth"
    });
  }
}

for (const card of cards) {
  card.addEventListener("click", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (selected === card) {
      lastDepartment = card;
      pendingEntry = card;
      return;
    }

    event.preventDefault();
    if (card !== homeCard) constructionImage.loading = "eager";
    selectDepartment(card);
  });
}

function showRoute(moveFocus) {
  const route = location.hash === "#manga" ? "#studio" : location.hash;
  const department = cards.find((card) => card.hash === route);
  const underConstruction = Boolean(department && department !== homeCard);
  const entering = Boolean(department && pendingEntry === department);
  const returning = !department && !column.hidden;
  const withWipe = !reduceMotion.matches && (returning || (entering && !guide.hidden));
  pendingEntry = null;
  clearRouteWipe();
  if (withWipe) startRouteWipe(studioLoading.hidden ? shell : studioLoading, returning);
  if (!studioLoading.hidden) hideStudioLoading();
  if (department !== homeCard && workPlayer.open) workPlayer.close();

  guide.hidden = Boolean(department);
  column.hidden = !department;
  column.classList.toggle("is-construction", underConstruction);
  studioColumn.hidden = underConstruction;
  constructionView.hidden = !underConstruction;
  constructionDepartment.hidden = !underConstruction;

  if (department) {
    finishIntro();
    document.title = department.dataset.name + " · 漫研社";
    if (underConstruction) {
      constructionDepartment.textContent = department.dataset.name;
      if (moveFocus) document.querySelector("#construction-title").focus();
      return;
    }

    const title = document.querySelector("#column-title");
    title.textContent = department.dataset.name;
    document.querySelector("#column-focus").textContent = department.dataset.focus;
    column.style.setProperty("--column-color", getComputedStyle(department).getPropertyValue("--accent"));
    if (entering) playStudioLoading(title, withWipe);
    else if (moveFocus) title.focus();
    return;
  }

  document.title = "选择部门 · 漫研社";
  if (moveFocus) lastDepartment?.focus({ preventScroll: true });
}

function showPlayerStatus(message) {
  if (!workPlayer.open) return;
  playerStatus.textContent = message;
  playerStatus.hidden = false;
}

for (const work of studioColumn.querySelectorAll(".work-card")) {
  work.addEventListener("click", () => {
    const origin = workPlayer.querySelector(".player-origin");
    origin.href = work.dataset.origin;
    workPlayer.querySelector("#player-title").textContent = work.querySelector(".work-title").textContent;
    playerStatus.hidden = true;
    workVideo.poster = work.querySelector("img").src;
    workPlayer.showModal();

    if (window.Hls?.isSupported()) {
      activeWorkStream?.destroy();
      const stream = new window.Hls({ maxBufferLength: 25, backBufferLength: 25 });
      activeWorkStream = stream;
      stream.on(window.Hls.Events.ERROR, (_, data) => {
        if (data.fatal && activeWorkStream === stream) showPlayerStatus("暂时无法播放这部作品。");
      });
      stream.loadSource(work.dataset.video);
      stream.attachMedia(workVideo);
    } else if (workVideo.canPlayType("application/vnd.apple.mpegurl")) {
      workVideo.src = work.dataset.video;
    } else {
      showPlayerStatus("当前浏览器可以通过下方链接观看。");
      return;
    }

    workVideo.play().catch((error) => {
      if (error.name === "NotAllowedError") showPlayerStatus("请点播放器上的播放键。");
    });
  });
}

workVideo.addEventListener("playing", () => { playerStatus.hidden = true; });
workVideo.addEventListener("error", () => {
  showPlayerStatus("暂时无法播放这部作品。");
});
workPlayer.addEventListener("close", () => {
  if (workPlayer.open) return;
  workVideo.pause();
  activeWorkStream?.destroy();
  activeWorkStream = null;
  workVideo.removeAttribute("src");
  workVideo.load();
});

document.querySelector(".interaction-hint").addEventListener("animationend", (event) => {
  if (event.animationName === "guide-enter") finishIntro();
});
shell.addEventListener("pointerdown", finishIntro, { capture: true, once: true });
document.addEventListener("keydown", finishIntro, { capture: true, once: true });
reduceMotion.addEventListener("change", (event) => {
  if (event.matches) {
    finishIntro();
    clearRouteWipe();
  }
});
document.querySelector(".brand").addEventListener("click", () => selectDepartment(null));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && selected && !guide.hidden) selectDepartment(null);
});
window.addEventListener("hashchange", () => showRoute(true));
showRoute(false);
playIntro();
