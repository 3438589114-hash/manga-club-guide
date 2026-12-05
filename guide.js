const guide = document.querySelector("#guide");
const column = document.querySelector("#column");
const studioColumn = document.querySelector("#studio-column");
const studioWorks = studioColumn.querySelector(".studio-works");
const studioHeading = studioColumn.querySelector(".column-heading");
const studioInterior = document.querySelector("#studio-interior");
const departmentBack = document.querySelector("#column-back");
const studioInteriorBack = document.querySelector("#studio-interior-back");
const studioEnter = document.querySelector(".studio-enter-link");
const studioTide = document.querySelector(".studio-tide");
const tideWave = studioTide.querySelector("svg");
const studioJoinContent = [studioHeading, studioWorks];
const studioJoin = document.querySelector("#studio-join");
const studioJoinBack = studioJoin.querySelector(".back");
const joinLink = studioHeading.querySelector(".studio-join-link");
const joinFrost = document.querySelector(".studio-join-transition");
const joinBurstLayer = document.querySelector(".studio-join-burst");
const joinSea = joinBurstLayer.querySelector(".studio-join-sea");
const joinRing = joinBurstLayer.querySelector(".studio-join-ring");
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
const workStickers = [
  "blue-rabbit", "paper-plane-sticker", "camera-sticker", "rabbit-badge", "letter-sticker",
  "rabbit-doodles", "orange-rabbits", "flower-cluster", "summer-stars", "citrus-ribbon",
  "mint-flower", "pink-flower", "sky-flower", "white-sparkles",
  "summer-shopping", "summer-coast", "summer-reading", "summer-camera", "summer-cycling",
  "summer-diving", "summer-delivery", "summer-exploring", "summer-plane", "summer-sitting",
];
const workStickerStorageKey = "manga-work-corner-stickers";
// The first ten images are all the loose objects from the PPT opening slide.
const joinBurstParts = [
  { asset: "qq-burst/blue-crate", width: 113, desktop: [-1, -.49], phone: [.18, -.79], tilt: -17 },
  { asset: "qq-burst/flying-pieces", width: 137, desktop: [.38, -.97], phone: [.53, -.91], tilt: 13 },
  { asset: "qq-burst/blue-panel", width: 95, desktop: [.93, -.57], phone: [.81, -.58], tilt: 22 },
  { asset: "qq-burst/equipment", width: 130, desktop: [-1.04, .02], phone: [.19, .51], tilt: -11 },
  { asset: "qq-burst/folding-chair", width: 101, desktop: [1.08, .07], phone: [.78, .55], tilt: 15 },
  { asset: "qq-burst/travel-gear", width: 114, desktop: [-.92, .58], phone: [.34, .99], tilt: -17 },
  { asset: "qq-burst/cords", width: 97, desktop: [-.23, -.97], phone: [.33, -.48], tilt: -20 },
  { asset: "qq-burst/rolled-pack", width: 82, desktop: [1, .82], phone: [.62, .99], tilt: 16 },
  { asset: "qq-burst/small-props", width: 108, desktop: [.41, .92], phone: [.54, .46], tilt: 15 },
  { asset: "qq-burst/orange-truck", width: 151, desktop: [1.04, .45], phone: [.78, -.98], tilt: 13 },
  { asset: "summer-stars", width: 112, desktop: [-.57, -.86], phone: [.12, -.37], tilt: -13 },
  { asset: "orange-star", width: 47, desktop: [1.13, -.22], phone: [.92, -.29], tilt: 22 },
  { asset: "sky-flower", width: 37, desktop: [-.73, .82], phone: [.13, .93], tilt: -15 },
  { asset: "citrus", width: 67, desktop: [-1.17, .29], phone: [.91, .91], tilt: 19 },
];
let primary = homeCard;
let selected = null;
let lastDepartment = null;
let introTimeout;
let pendingEntry = null;
let activeRouteWipe = null;
let studioLoadingTimeout;
let studioLoadingFrame;
let activeWorkStream = null;
let lastWorkStickers;
let joinTransition = null;
let joinPanelMotion = null;
let activeStudioTide = null;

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
  if (!joinTransition) {
    prepareJoinBurst();
    sweepJoinFrost();
  }
});

let joinBurstImages;

function prepareJoinBurst() {
  if (joinBurstImages) return joinBurstImages;
  joinBurstImages = joinBurstParts.map(({ asset }) => {
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    image.decoding = "async";
    image.src = `assets/studio-summer/${asset}.webp`;
    return image;
  });
  joinBurstLayer.append(...joinBurstImages);
  return joinBurstImages;
}

function animateJoinBurst(duration) {
  const bounds = studioJoin.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const compact = viewportWidth < 720;
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const reachX = Math.min(bounds.width / 2 + 145, viewportWidth * .39);
  const reachY = Math.min(bounds.height / 2 + 86, viewportHeight * .39);
  const fit = (value, size, length) => Math.max(size / 2 + 4, Math.min(value, length - size / 2 - 4));
  const transform = (x, y, scale, tilt) =>
    `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg) scale(${scale})`;

  joinBurstLayer.style.setProperty("--burst-x", `${centerX}px`);
  joinBurstLayer.style.setProperty("--burst-y", `${centerY}px`);
  joinBurstLayer.hidden = false;

  const images = prepareJoinBurst();
  const timing = { duration, fill: "both" };
  const animations = [
    joinSea.animate([
      { opacity: 0, transform: transform(0, 0, .24, 0) },
      { opacity: .3, transform: transform(0, 0, 1, 0) }
    ], { ...timing, easing: "cubic-bezier(.18,.7,.24,1)" }),
    joinRing.animate([
      { opacity: 0, transform: transform(0, 0, .1, 0) },
      { opacity: .84, transform: transform(0, 0, .62, 0), offset: .36 },
      { opacity: 0, transform: transform(0, 0, 1.4, 0) }
    ], timing),
  ];
  const roomAbove = Math.min(120, bounds.top * .48);
  const roomBelow = Math.max(35, Math.min(116, (viewportHeight - bounds.bottom) * .75));
  for (const [index, part] of joinBurstParts.entries()) {
    const image = images[index];
    const size = part.width * (compact ? .54 : 1);
    const [phoneX, phoneY] = part.phone;
    const phoneAnchor = phoneY < 0 ? bounds.top + phoneY * roomAbove : bounds.bottom + phoneY * roomBelow;
    const targetX = compact ? viewportWidth * phoneX : centerX + part.desktop[0] * reachX;
    const targetY = compact ? phoneAnchor : centerY + part.desktop[1] * reachY;
    const x = fit(targetX, size, viewportWidth) - centerX;
    const y = fit(targetY, size, viewportHeight) - centerY;
    image.style.width = `${size}px`;
    const start = transform(0, 0, .23, -part.tilt);
    animations.push(image.animate([
      { opacity: 0, transform: start },
      { opacity: 0, transform: start, offset: .04 + (index % 4) * .031, easing: "cubic-bezier(.23,.42,.43,.95)" },
      { opacity: .94, transform: transform(x * 1.035, y * 1.035, 1.05, part.tilt + 5), offset: .79 },
      { opacity: .87, transform: transform(x, y, 1, part.tilt) }
    ], timing));
  }
  return animations;
}

function clearJoinPanelMotion() {
  const previous = joinPanelMotion;
  joinPanelMotion = null;
  for (const animation of previous?.animations ?? []) animation.cancel();
  joinBurstLayer.hidden = true;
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
  const animations = animateJoinBurst(totalDuration);
  [studioJoin, ...content].forEach((element, index) => {
    const duration = index === 0 ? cardDuration : contentDuration;
    const delay = Math.max(0, index - 1) * stagger;
    // A shared end time preserves the reversed stagger and allows an early return click.
    animations.push(element.animate(frames, { duration, delay, endDelay: totalDuration - duration - delay, fill: "both" }));
  });
  for (const animation of animations) animation.updatePlaybackRate(1.25);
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

function reshuffleWorkStickers() {
  if (!lastWorkStickers) {
    lastWorkStickers = {};
    try {
      Object.assign(lastWorkStickers, JSON.parse(sessionStorage.getItem(workStickerStorageKey)));
    } catch {
      // Keep the previous draw in memory if session storage is unavailable.
    }
  }

  const used = new Set();
  studioWorks.querySelectorAll(".work-card").forEach((card, index) => {
    const key = card.querySelector(".work-title")?.id || `preview-${index}`;
    const eligible = workStickers.filter((sticker) => sticker !== lastWorkStickers[key]);
    const unused = eligible.filter((sticker) => !used.has(sticker));
    const pool = unused.length ? unused : eligible;
    const sticker = pool[Math.floor(Math.random() * pool.length)];
    used.add(sticker);
    lastWorkStickers[key] = sticker;
    card.style.setProperty("--work-sticker", `url("assets/studio-summer/${sticker}.webp")`);
  });

  try {
    sessionStorage.setItem(workStickerStorageKey, JSON.stringify(lastWorkStickers));
  } catch {
    // The in-memory draw still covers navigation within this document.
  }
}

function showRoute(moveFocus) {
  const route = location.hash === "#manga" ? homeCard.hash : location.hash;
  const joining = route === joinLink.hash;
  const inside = route === studioEnter.hash;
  const studioLanding = route === homeCard.hash;
  const leavingInterior = !studioInterior.hidden;
  const department = joining || inside ? homeCard : cards.find((card) => card.hash === route);
  const leavingJoinForStudio = studioLanding && !studioJoin.hidden;
  const underConstruction = Boolean(department && department !== homeCard);
  const entering = Boolean(department && pendingEntry === department);
  const returning = !department && !column.hidden;
  const studioWasVisible = !column.hidden && !studioColumn.hidden && !studioWorks.hidden;
  const withWipe = !reduceMotion.matches && (returning || (entering && !guide.hidden));
  pendingEntry = null;
  clearRouteWipe();
  if (withWipe) startRouteWipe(studioLoading.hidden ? shell : studioLoading, returning);
  clearJoinPanelMotion();
  if (leavingJoinForStudio && !reduceMotion.matches) sweepJoinFrost(true);
  else setJoinFrost(joining);
  if (!studioLoading.hidden) hideStudioLoading();
  if (!studioLanding) {
    if (workPlayer.open) workPlayer.close();
    if (artworkViewer.open) artworkViewer.close();
  }
  studioWorks.classList.remove("is-entering");
  studioWorks.classList.toggle("is-waiting", entering && department === homeCard);

  guide.hidden = Boolean(department);
  column.hidden = !department;
  column.classList.toggle("is-construction", underConstruction);
  studioColumn.hidden = underConstruction;
  studioHeading.hidden = !studioLanding;
  studioWorks.hidden = !studioLanding;
  studioJoin.hidden = !joining;
  studioInterior.hidden = !inside;
  departmentBack.hidden = inside;
  studioInteriorBack.hidden = !inside;
  studioEnter.hidden = !studioLanding;
  constructionView.hidden = !underConstruction;
  constructionDepartment.hidden = !underConstruction;

  if (department) {
    finishIntro();
    if (joining) {
      document.title = "工作室 QQ 群 · 漫研社";
      window.scrollTo(0, 0);
      playJoinPanel();
      if (moveFocus) document.querySelector("#studio-join-title").focus({ preventScroll: true });
      return;
    }
    if (inside) {
      document.title = "工作室公告 · 漫研社";
      window.scrollTo(0, 0);
      if (moveFocus) studioInterior.querySelector("h1").focus({ preventScroll: true });
      return;
    }
    document.title = department.dataset.name + " · 漫研社";
    if (underConstruction) {
      constructionDepartment.textContent = department.dataset.name;
      if (moveFocus) document.querySelector("#construction-title").focus();
      return;
    }

    if (!studioWasVisible) reshuffleWorkStickers();
    const title = document.querySelector("#column-title");
    title.textContent = department.dataset.name;
    document.querySelector("#column-focus").textContent = department.dataset.focus;
    column.style.setProperty("--column-color", getComputedStyle(department).getPropertyValue("--accent"));
    if (entering) playStudioLoading(title, withWipe);
    else {
      showStudioWorks();
      if (moveFocus) (leavingInterior ? studioEnter : title).focus();
    }
    return;
  }

  document.title = "选择部门 · 漫研社";
  if (moveFocus) lastDepartment?.focus({ preventScroll: true });
}

function clearStudioTide() {
  activeStudioTide?.cancel();
  activeStudioTide = null;
  studioTide.hidden = true;
}

async function navigateRoute(moveFocus) {
  clearStudioTide();
  const next = location.hash;
  const rising = next === studioEnter.hash && !column.hidden && !studioWorks.hidden;
  const receding = !studioInterior.hidden && (next === homeCard.hash || next === "#manga");
  if (reduceMotion.matches || (!rising && !receding)) {
    showRoute(moveFocus);
    return;
  }

  const center = { transform: "translateY(0)" };
  const below = { transform: "translateY(100%)" };
  const above = { transform: "translateY(-100%)" };
  studioTide.hidden = false;
  const cover = tideWave.animate([rising ? below : above, center], {
    duration: rising ? 440 : 495,
    easing: "cubic-bezier(.34,.11,.56,1)",
    fill: "both",
  });
  activeStudioTide = cover;

  try {
    await cover.finished;
    if (activeStudioTide !== cover || location.hash !== next) return;
    showRoute(moveFocus);
    const reveal = tideWave.animate([center, rising ? above : below], {
      duration: rising ? 500 : 570,
      easing: "cubic-bezier(.35,.05,.55,1)",
      fill: "both",
    });
    activeStudioTide = reveal;
    cover.cancel();
    await reveal.finished;
    if (activeStudioTide === reveal) clearStudioTide();
  } catch {
    // A newer route can cancel either phase before it finishes.
  }
}

{
  const carousel = studioInterior.querySelector(".announcement-carousel");
  const track = carousel.querySelector(".announcement-track");
  const slides = [...track.children];
  const pages = [...carousel.querySelectorAll(".announcement-pager button")];
  const previous = carousel.querySelector(".announcement-prev");
  const next = carousel.querySelector(".announcement-next");
  const status = carousel.querySelector(".announcement-status");
  let current = 0;
  let swipeStart;

  function showAnnouncement(index) {
    if (index < 0 || index >= slides.length || index === current) return;
    slides[current].inert = true;
    slides[current].setAttribute("aria-hidden", "true");
    pages[current].removeAttribute("aria-current");
    current = index;
    slides[current].inert = false;
    slides[current].removeAttribute("aria-hidden");
    pages[current].setAttribute("aria-current", "true");
    previous.setAttribute("aria-disabled", String(current === 0));
    next.setAttribute("aria-disabled", String(current === slides.length - 1));
    track.style.setProperty("--announcement-offset", `${-current * 100}%`);
    status.textContent = `${pages[current].getAttribute("aria-label")}，第 ${current + 1} 则，共 ${slides.length} 则`;
  }

  previous.addEventListener("click", () => showAnnouncement(current - 1));
  next.addEventListener("click", () => showAnnouncement(current + 1));
  pages.forEach((page, index) => page.addEventListener("click", () => showAnnouncement(index)));
  carousel.addEventListener("keydown", (event) => {
    let index;
    switch (event.key) {
      case "ArrowLeft": index = current - 1; break;
      case "ArrowRight": index = current + 1; break;
      case "Home": index = 0; break;
      case "End": index = slides.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showAnnouncement(index);
  });

  carousel.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || !event.isPrimary || event.target.closest("button")) return;
    swipeStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  carousel.addEventListener("pointercancel", () => { swipeStart = null; });
  carousel.addEventListener("pointerup", (event) => {
    if (event.pointerId !== swipeStart?.id) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    showAnnouncement(current - Math.sign(dx));
  });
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
    if (activeStudioTide) navigateRoute(true);
    if (!column.hidden && !studioWorks.hidden && studioLoading.hidden) showStudioWorks();
  }
});
document.querySelector(".brand").addEventListener("click", () => selectDepartment(null));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && selected && !guide.hidden) selectDepartment(null);
});
window.addEventListener("hashchange", () => navigateRoute(true));
showRoute(false);
playIntro();
