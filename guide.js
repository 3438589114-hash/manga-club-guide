const guide = document.querySelector("#guide");
const column = document.querySelector("#column");
const studioColumn = document.querySelector("#studio-column");
const studioWorks = studioColumn.querySelector(".studio-works");
const studioHeading = studioColumn.querySelector(".column-heading");
const studioJoinContent = [studioHeading, studioWorks];
const studioJoin = document.querySelector("#studio-join");
const studioJoinBack = studioJoin.querySelector(".back");
const joinLink = studioHeading.querySelector(".studio-join-link");
const joinFrost = document.querySelector(".studio-join-transition");
const constructionView = document.querySelector("#construction-view");
const constructionDepartment = document.querySelector("#construction-department");
const constructionImage = constructionView.querySelector("img");
const shell = document.querySelector(".shell");
const backdrop = document.querySelector(".site-backdrop");
const studioLoading = document.querySelector(".studio-loading");
const loadingTrack = studioLoading.querySelector(".loading-runner-track");
const loadingPercentage = loadingTrack.querySelector(".loading-percentage");
const workPlayer = document.querySelector("#work-player");
const workVideo = workPlayer.querySelector("video");
const playerStatus = workPlayer.querySelector(".player-status");
const artworkViewer = document.querySelector("#artwork-viewer");
const departments = document.querySelector(".departments");
const cards = [...departments.children];
const homeCard = cards[0];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const routeWipeDuration = 660;
const studioLoadingDuration = 1100;
const studioChargeDuration = 950;
const coverWipeDuration = 480;
const coverSpacing = coverWipeDuration / 2;
let primary = homeCard;
let selected = null;
let lastDepartment = null;
let introTimeout;
let pendingEntry = null;
let activeRouteWipe = null;
let studioLoadingTimeout;
let studioLoadingFrame;
let activeWorkStream = null;
let joinTransition = null;
let joinPanelMotion = null;

function finishIntro() {
  window.clearTimeout(introTimeout);
  const root = document.documentElement;
  if (root.classList.contains("intro-running")) {
    for (const slide of backdrop.querySelectorAll(".cover-slide")) {
      slide.getAnimations().forEach((animation) => animation.cancel());
    }
    backdrop.querySelectorAll(".intro-sweep").forEach((line) => line.remove());
  }
  root.classList.remove("intro-pending", "intro-running");
}

function animateCover(slide, index) {
  const fromRight = slide.dataset.from.endsWith("right");
  const fromBottom = slide.dataset.from.startsWith("bottom");
  const corners = [
    [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],
    [[0, 0], [100, 0], [100, 0], [0, 100], [0, 100]],
    [[0, 0], [100, 0], [100, 100], [100, 100], [0, 100]]
  ];
  const frames = corners.map((points, frame) => {
    const coordinates = points.map(([x, y]) =>
      `${fromRight ? 100 - x : x}% ${fromBottom ? 100 - y : y}%`
    );
    return { offset: frame / 2, clipPath: `polygon(${coordinates.join(", ")})` };
  });
  const timing = { duration: coverWipeDuration, delay: index * coverSpacing, easing: "linear" };
  slide.animate(frames, { ...timing, fill: "both" });

  const svgNamespace = "http://www.w3.org/2000/svg";
  const sweep = document.createElementNS(svgNamespace, "svg");
  sweep.setAttribute("class", "intro-sweep");
  sweep.setAttribute("viewBox", "0 0 100 100");
  sweep.setAttribute("preserveAspectRatio", "none");
  const line = document.createElementNS(svgNamespace, "line");
  line.setAttribute("x1", "0");
  line.setAttribute("x2", "100");
  const slopesDown = fromRight !== fromBottom;
  line.setAttribute("y1", slopesDown ? "0" : "100");
  line.setAttribute("y2", slopesDown ? "100" : "0");
  sweep.append(line);
  slide.after(sweep);
  const start = fromRight ? 100 : -100;
  sweep.animate([start, -start].map((x) => ({
    opacity: 1,
    transform: `translateX(${x}%)`
  })), timing);
}

async function playIntro() {
  const root = document.documentElement;
  if (!root.classList.contains("intro-pending")) return;
  if (reduceMotion.matches) {
    finishIntro();
    return;
  }

  introTimeout = window.setTimeout(finishIntro, 3000);
  const slides = [...backdrop.querySelectorAll(".cover-slide")];

  try {
    await Promise.all(slides.map((slide) => slide.querySelector("img").decode()));
  } catch {
    finishIntro();
    return;
  }

  if (root.classList.replace("intro-pending", "intro-running")) {
    window.clearTimeout(introTimeout);
    const glassStart = (slides.length - 1) * coverSpacing + coverWipeDuration + 150;
    root.style.setProperty("--intro-glass-start", `${glassStart}ms`);
    slides.forEach(animateCover);
    introTimeout = window.setTimeout(finishIntro, glassStart + 2100);
  }
}

function hideStudioLoading() {
  window.clearTimeout(studioLoadingTimeout);
  window.cancelAnimationFrame(studioLoadingFrame);
  studioLoading.hidden = true;
  studioLoading.classList.remove("is-wiping");
  shell.inert = false;
}

function showStudioWorks() {
  studioWorks.classList.remove("is-waiting");
  studioWorks.classList.add("is-entering");
}

function setStudioLoadingProgress(percentage) {
  const label = `${percentage}%`;
  loadingTrack.style.setProperty("--loading-progress", label);
  loadingPercentage.textContent = label;
}

function playStudioLoading(title, withWipe) {
  const delay = withWipe ? routeWipeDuration : 0;
  const startsAt = performance.now() + delay;
  let displayedPercentage = 0;
  setStudioLoadingProgress(0);
  studioLoading.classList.toggle("is-wiping", withWipe);
  studioLoading.hidden = false;
  shell.inert = true;
  studioLoading.focus({ preventScroll: true });

  function updateProgress(timestamp) {
    const fraction = Math.max(0, Math.min(1, (timestamp - startsAt) / studioChargeDuration));
    const percentage = Math.floor(fraction * 100);
    if (percentage !== displayedPercentage) {
      setStudioLoadingProgress(percentage);
      displayedPercentage = percentage;
    }
    if (percentage < 100) studioLoadingFrame = window.requestAnimationFrame(updateProgress);
  }
  studioLoadingFrame = window.requestAnimationFrame(updateProgress);

  studioLoadingTimeout = window.setTimeout(() => {
    setStudioLoadingProgress(100);
    clearRouteWipe();
    if (reduceMotion.matches) showStudioWorks();
    else startRouteWipe(studioLoading, false, showStudioWorks);
    hideStudioLoading();
    title.focus();
  }, studioLoadingDuration + delay);
}

function clearRouteWipe() {
  activeRouteWipe?.remove();
  activeRouteWipe = null;
}

function startRouteWipe(previousView, reverse = false, onComplete) {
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

  // Freeze animated elements in the outgoing view at their current positions.
  const snapshotSelector = [
    ".department, .prop, .software",
    ".column-heading, .studio-works, .studio-works h2, .work-tabs, .work-list > li",
    ".studio-join, .studio-join > *"
  ].join(", ");
  const snapshot = frozenView.querySelectorAll(snapshotSelector);
  previousView.querySelectorAll(snapshotSelector).forEach((element, index) => {
    const style = getComputedStyle(element);
    for (const property of ["transform", "scale", "translate", "opacity"]) {
      snapshot[index].style[property] = style[property];
    }
  });

  const divider = document.createElement("div");
  divider.className = "route-wipe-divider";
  outgoing.append(backdrop.cloneNode(true));
  if (!joinFrost.hidden && joinFrost.classList.contains("is-background")) {
    outgoing.append(joinFrost.cloneNode(true));
  }
  outgoing.append(frozenView);
  layer.append(outgoing, divider);
  document.body.append(layer);
  activeRouteWipe = layer;

  const timing = { duration: routeWipeDuration, easing: "cubic-bezier(.45,0,.3,1)", fill: "both" };
  const clipped = reverse ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)";
  const linePositions = reverse ? ["100%", "0%"] : ["0%", "100%"];
  const wipe = outgoing.animate([{ clipPath: "inset(0)" }, { clipPath: clipped }], timing);
  divider.animate(linePositions.map((left) => ({ left })), timing);
  function finishWipe() {
    if (activeRouteWipe !== layer) return;
    clearRouteWipe();
    onComplete?.();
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

function setJoinFrost(visible) {
  const previous = joinTransition;
  joinTransition = null;
  for (const animation of previous?.animations ?? []) animation.cancel();
  for (const section of studioJoinContent) section.inert = false;
  joinFrost.hidden = !visible;
  joinFrost.classList.toggle("is-background", visible);
}

async function sweepJoinFrost(reverse = false) {
  setJoinFrost(reverse);
  const transition = { animations: [], reverse };
  joinTransition = transition;

  try {
    if (!reverse) {
      for (const section of studioJoinContent) {
        section.inert = true;
        transition.animations.push(section.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 300, easing: "ease-in-out", fill: "forwards"
        }));
      }
      await Promise.all(transition.animations.map((animation) => animation.finished));
      if (joinTransition !== transition) return;
    }

    joinFrost.hidden = false;
    joinFrost.classList.remove("is-background");
    const frames = [
      { maskPosition: "0% 0%", backdropFilter: "blur(3px)" },
      { maskPosition: "0% 100%", backdropFilter: "blur(20px)" }
    ];
    const sweep = joinFrost.animate(reverse ? frames.reverse() : frames, {
      duration: 620, easing: "ease-in-out", fill: "forwards"
    });
    transition.animations.push(sweep);
    await sweep.finished;
  } catch {
    if (joinTransition === transition) setJoinFrost(!studioJoin.hidden);
    return;
  }

  if (joinTransition !== transition) return;
  if (reverse) setJoinFrost(false);
  else location.hash = joinLink.hash;
}

joinLink.addEventListener("click", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || reduceMotion.matches) return;
  event.preventDefault();
  if (!joinTransition) sweepJoinFrost();
});

function clearJoinPanelMotion() {
  const previous = joinPanelMotion;
  joinPanelMotion = null;
  for (const animation of previous?.animations ?? []) animation.cancel();
}

function playJoinPanel() {
  if (reduceMotion.matches) return;

  // The sitter moves with the card. The other items enter in sequence.
  const content = [...studioJoin.children].filter((element) => !element.classList.contains("studio-join-sitter"));
  const cardDuration = 550;
  const contentDuration = 490;
  const stagger = 85;
  const totalDuration = Math.max(cardDuration, contentDuration + (content.length - 1) * stagger);
  const easing = "cubic-bezier(.22,.72,.32,1)";
  const frames = [
    { opacity: 0, translate: "0 -25px", easing },
    { opacity: 1, translate: "0 4px", offset: .72, easing },
    { opacity: 1, translate: "none" }
  ];
  const animations = [studioJoin, ...content].map((element, index) => {
    const duration = index === 0 ? cardDuration : contentDuration;
    const delay = Math.max(0, index - 1) * stagger;
    // A shared end time preserves the reversed stagger and allows an early return click.
    const animation = element.animate(frames, { duration, delay, endDelay: totalDuration - duration - delay, fill: "both" });
    animation.updatePlaybackRate(1.25);
    return animation;
  });
  joinPanelMotion = { animations, leaving: false };
}

studioJoinBack.addEventListener("click", async (event) => {
  const motion = joinPanelMotion;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || reduceMotion.matches || !motion) return;
  event.preventDefault();
  if (motion.leaving) return;

  motion.leaving = true;
  for (const animation of motion.animations) {
    animation.reverse();
    animation.updatePlaybackRate(-1);
  }
  try {
    await Promise.all(motion.animations.map((animation) => animation.finished));
  } catch {
    return;
  }
  if (joinPanelMotion === motion && location.hash === joinLink.hash) location.hash = studioJoinBack.hash;
});

function showRoute(moveFocus) {
  const route = location.hash === "#manga" ? "#studio" : location.hash;
  const joining = route === joinLink.hash;
  const department = joining ? homeCard : cards.find((card) => card.hash === route);
  const leavingJoinForStudio = !joining && department === homeCard && !studioJoin.hidden;
  const underConstruction = Boolean(department && department !== homeCard);
  const entering = Boolean(department && pendingEntry === department);
  const returning = !department && !column.hidden;
  const withWipe = !reduceMotion.matches && (returning || (entering && !guide.hidden));
  pendingEntry = null;
  clearRouteWipe();
  if (withWipe) startRouteWipe(studioLoading.hidden ? shell : studioLoading, returning);
  clearJoinPanelMotion();
  if (leavingJoinForStudio && !reduceMotion.matches) sweepJoinFrost(true);
  else setJoinFrost(joining);
  if (!studioLoading.hidden) hideStudioLoading();
  if (joining || department !== homeCard) {
    if (workPlayer.open) workPlayer.close();
    if (artworkViewer.open) artworkViewer.close();
  }
  studioWorks.classList.remove("is-entering");
  studioWorks.classList.toggle("is-waiting", entering && department === homeCard);

  guide.hidden = Boolean(department);
  column.hidden = !department;
  column.classList.toggle("is-construction", underConstruction);
  studioColumn.hidden = underConstruction;
  studioHeading.hidden = joining;
  studioWorks.hidden = joining;
  studioJoin.hidden = !joining;
  constructionView.hidden = !underConstruction;
  constructionDepartment.hidden = !underConstruction;

  if (department) {
    finishIntro();
    if (joining) {
      document.title = "工作室 QQ 群 · 漫研社";
      playJoinPanel();
      if (moveFocus) document.querySelector("#studio-join-title").focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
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
    else {
      showStudioWorks();
      if (moveFocus) title.focus();
    }
    return;
  }

  document.title = "选择部门 · 漫研社";
  if (moveFocus) lastDepartment?.focus({ preventScroll: true });
}

const workTabs = [...studioWorks.querySelectorAll(".work-tabs button")];

function selectWorkTab(activeTab) {
  for (const tab of workTabs) {
    const selected = tab === activeTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  }
}

for (const [index, tab] of workTabs.entries()) {
  tab.addEventListener("click", () => selectWorkTab(tab));
  tab.addEventListener("keydown", (event) => {
    const last = workTabs.length - 1;
    let next;
    switch (event.key) {
      case "ArrowRight": next = index === last ? 0 : index + 1; break;
      case "ArrowLeft": next = index === 0 ? last : index - 1; break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      default: return;
    }
    event.preventDefault();
    selectWorkTab(workTabs[next]);
    workTabs[next].focus();
  });
}

for (const artwork of studioWorks.querySelectorAll(".work-artwork .work-open")) {
  artwork.addEventListener("click", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const title = document.getElementById(artwork.getAttribute("aria-labelledby")).textContent;
    const image = artworkViewer.querySelector(".artwork-image");
    image.alt = title;
    image.src = artwork.href;
    artworkViewer.querySelector("h2").textContent = title;
    artworkViewer.querySelector(".player-origin").href = artwork.href;
    artworkViewer.showModal();
  });
}

function showPlayerStatus(message) {
  if (!workPlayer.open) return;
  playerStatus.textContent = message;
  playerStatus.hidden = false;
}

for (const play of studioWorks.querySelectorAll(".work-open[data-video]")) {
  const work = play.closest(".work-card");
  play.addEventListener("click", () => {
    const origin = workPlayer.querySelector(".player-origin");
    origin.href = work.querySelector(".work-source").href;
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
      stream.loadSource(play.dataset.video);
      stream.attachMedia(workVideo);
    } else if (workVideo.canPlayType("application/vnd.apple.mpegurl")) {
      workVideo.src = play.dataset.video;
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
    if (joinPanelMotion?.leaving && location.hash === joinLink.hash) location.hash = studioJoinBack.hash;
    clearJoinPanelMotion();
    if (joinTransition) {
      if (joinTransition.reverse) setJoinFrost(false);
      else location.hash = joinLink.hash;
    }
    if (!column.hidden && !studioColumn.hidden && studioLoading.hidden && studioJoin.hidden) showStudioWorks();
  }
});
document.querySelector(".brand").addEventListener("click", () => selectDepartment(null));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && selected && !guide.hidden) selectDepartment(null);
});
window.addEventListener("hashchange", () => showRoute(true));
showRoute(false);
playIntro();
