// == 后人学习指南 ==
// 本文件＝站点"导演"：路由、开场、部门选择、工作室 morph/潮水转场、加入页毛玻璃/爆散、
//   公告轮播、作品页签、视频 HLS 播放器、图文查看器、角落贴纸。写操作 UI 在 publish-ui.js。
// 路由模型：location.hash 是唯一状态源；showRoute() 是唯一落地函数（按 hash 摆 hidden/title/焦点）。
//   navigateRoute() 决定"怎么切"：工作室进出用 View Transition(morphStudio)，公告页升降用潮水(tide)，
//   部门进出用 route-wipe 冻结快照擦除；其余直切。hashchange → navigateRoute(true)。
// 动效基因：缓动 cubic-bezier(.22,.72,.32,1)、stagger 85ms、1.25 倍速——publish-ui.js 的 moEnter 与此同款。
//   所有动效尊重 prefers-reduced-motion：直切＋收尾清理（见文件尾 change 监听）。
// 开场 intro：html.intro-pending/running 类驱动；任何点击/按键/animationend 都可提前 finishIntro()。
// 身份桥梁：KING STUDIO 标志 600ms 内双击 → window.mcRoleAsk()（publish-ui.js 定义）弹判定码弹窗。
// 无障碍：轮播非当前 slide inert+aria-hidden；页签/轮播支持方向键；焦点随路由移动(moveFocus)。
// v52 弱机降档：软件光栅化（无 GPU 合成）的机器上，"动画 WebP＋滤镜/大阴影"每帧重绘＝百毫秒级/帧。
//   判定双通道：WebGL renderer 为软件 ／ 滚动 2s 桶均值>40ms 连续两桶 → html.sw-render。
// v57：本降档包推广主站/staging；?sw=0/1 对照开关仅灰度保留（本文件无开关）。
//   降档＝吉祥物换静止图、去大阴影与毛玻璃（只影响弱机；GPU 合成机器外观不变）。
(() => {
  const applySw = () => {
    const root = document.documentElement;
    if (root.classList.contains("sw-render")) return;
    root.classList.add("sw-render");
    document.querySelectorAll('img[src*="studio-sit.webp"]').forEach((im) => { im.src = "assets/studio-sit-still.webp"; });
    document.querySelectorAll('img[src*="studio-sleep.webp"]').forEach((im) => { im.src = "assets/studio-sleep-still.webp"; });
  };
  try {
    const cv = document.createElement("canvas");
    const gl = cv.getContext("webgl") || cv.getContext("experimental-webgl");
    if (gl && /swiftshader|software|llvmpipe|softpipe/i.test(gl.getParameter(gl.RENDERER) + " " + gl.getParameter(gl.VENDOR))) { applySw(); return; }
  } catch (e) { /* 拿不到 WebGL 不等于软件光栅，交给帧率哨兵 */ }
  let bn = 0, bsum = 0, blast = null, bstart = null, strikes = 0;
  const sentinel = (ts) => {
    if (bstart === null) bstart = ts;
    if (blast !== null) { bsum += ts - blast; bn++; }
    blast = ts;
    if (ts - bstart >= 2000) { // 每 2 秒一桶：连续两桶平均帧间隔 >40ms 才降档，避开开场一次性重绘
      if (bn > 5 && bsum / bn > 40) { strikes++; if (strikes >= 2) { applySw(); return; } } else strikes = 0;
      bn = 0; bsum = 0; bstart = ts;
    }
    requestAnimationFrame(sentinel);
  };
  requestAnimationFrame(sentinel);
})();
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
const workPlayer = document.querySelector("#work-player");
const workVideo = workPlayer.querySelector("video");
const playerStatus = workPlayer.querySelector(".player-status");
const artworkViewer = document.querySelector("#artwork-viewer");
const departments = document.querySelector(".departments");
const cards = [...departments.children];
const homeCard = cards[0];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// v53：首页空闲时预解码内页大图（3x DPR 首进解码+光栅单帧尖峰约266ms）；decode() 异步解码不堵主线程
window.addEventListener("load", () => {
  setTimeout(() => {
    const warm = ["assets/studio-summer/paper-sky.webp"];
    const first = document.querySelector(".announcement-slide");
    if (first) { try { warm.push(JSON.parse(first.dataset.ann).art); } catch (e) { /* 占位数据坏掉就只预热背景 */ } }
    warm.forEach((src) => { const im = new Image(); im.src = src; if (im.decode) im.decode().catch(() => {}); });
  }, 1200);
});
const routeWipeDuration = 660;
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
let studioTransition = null;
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
  // 开场擦除：clip-path 五点多边形从一角展开＋一条斜向扫光线；data-from 决定方向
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

function clearRouteWipe() {
  activeRouteWipe?.remove();
  activeRouteWipe = null;
}

function startRouteWipe(previousView, reverse) {
  // 擦除转场：克隆旧视图冻结成快照（含当前动画位置），盖在新视图上按 clip-path 擦走，
  //   中间一条分割线同步扫过。克隆体去掉所有 id 防重复 ID。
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
    ".department, .software",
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
    if (activeRouteWipe === layer) clearRouteWipe();
  }
  wipe.finished.then(finishWipe, finishWipe);
}

function selectDepartment(card) {
  // 部门选择＝FLIP：先量旧位置→改 DOM 顺序/类→再量新位置→用 translate/scale 动画补差；
  //   被选卡放大脉冲，回家卡落定后 show-tools。第二次点同一卡＝pendingEntry（进入意图）。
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
  // 加入页毛玻璃：mask-position 自下而上扫过＋backdrop blur 3→20；内容先淡出 inert。
  //   reverse=true 用于离开：反向扫回工作室。joinTransition 令牌防并发互踩。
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

// 身份判定入口：工作室内 KING STUDIO 标志点两下（600ms 内两次点击，兼容触屏）
const studioLogo = studioHeading.querySelector(".studio-banner-logo");
let logoLastClick = 0;
if (studioLogo) studioLogo.addEventListener("click", () => {
  const now = Date.now();
  if (now - logoLastClick < 600) {
    logoLastClick = 0;
    if (window.mcRoleAsk) window.mcRoleAsk();
  } else {
    logoLastClick = now;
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
  // 加入页爆散：PPT 开场散落物件从中心炸开到四周；桌面按 reach 半径、手机按视口比例两套坐标，
  //   fit() 保证不出屏；错峰 offset 制造"先后炸开"手感。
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
  // 作品卡角落贴纸：随机不重样＋sessionStorage 记住上次，避免同卡连续同款；写入 --work-sticker CSS 变量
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
  // 路由落地唯一入口：hash→部门/工作室/加入页/公告页/施工页 的 hidden 与标题/焦点摆位。
  //   #manga 别名回家卡；joining/inside 时部门强制 homeCard；pendingEntry 区分"选中"与"进入"。
  // 跨路由收弹窗：先强制收发布侧三弹窗(mcDialogsReset)与播放器/图文查看器，再摆视图；
  //   无条件收（含回工作室首页），防后退/前进时旧弹窗残留页面且关不掉。
  if (window.mcDialogsReset) window.mcDialogsReset();
  if (workPlayer.open) workPlayer.close();
  if (artworkViewer.open) artworkViewer.close();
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
  const withWipe = !reduceMotion.matches &&
    ((returning && !studioWasVisible) || (underConstruction && entering && !guide.hidden));
  pendingEntry = null;
  clearRouteWipe();
  if (withWipe) startRouteWipe(shell, returning);
  clearJoinPanelMotion();
  if (leavingJoinForStudio && !reduceMotion.matches) sweepJoinFrost(true);
  else setJoinFrost(joining);
  studioWorks.classList.remove("is-reentering");
  studioWorks.classList.toggle("is-entering", studioLanding && !entering);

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
    if (entering) window.scrollTo({ top: 0, behavior: "instant" });
    if (moveFocus) (leavingInterior ? studioEnter : title).focus({ preventScroll: entering });
    return;
  }

  document.title = "选择部门 · 漫研社";
  if (moveFocus) (studioWasVisible ? homeCard : lastDepartment)?.focus({ preventScroll: true });
}

function clearStudioTransition() {
  const previous = studioTransition;
  studioTransition = null;
  previous?.skipTransition();
  document.documentElement.classList.remove("studio-morph", "studio-returning");
}

function morphStudio(next, moveFocus, returning) {
  // 工作室进出：View Transition 整页 morph；studio-morph/studio-returning 类给 CSS 提供方向钩子
  clearRouteWipe();
  const root = document.documentElement;
  root.classList.add("studio-morph");
  root.classList.toggle("studio-returning", returning);
  const transition = document.startViewTransition(() => {
    if (studioTransition === transition && location.hash === next) showRoute(moveFocus);
  });
  studioTransition = transition;
  const finish = () => {
    if (studioTransition === transition) {
      studioTransition = null;
      root.classList.remove("studio-morph", "studio-returning");
    }
  };
  transition.finished.then(finish, finish);
}

function clearStudioTide() {
  activeStudioTide?.cancel();
  activeStudioTide = null;
  studioTide.hidden = true;
}

async function navigateRoute(moveFocus) {
  if (studioTransition) clearStudioTransition();
  clearStudioTide();
  const next = location.hash;
  const studioVisible = !column.hidden && !studioWorks.hidden;
  const enteringStudio = next === homeCard.hash && pendingEntry === homeCard && !guide.hidden;
  const returningToGuide = !next && studioVisible;
  if ((enteringStudio || returningToGuide) && !reduceMotion.matches && document.startViewTransition) {
    morphStudio(next, moveFocus, returningToGuide);
    return;
  }
  const rising = next === studioEnter.hash && studioVisible;
  const receding = !studioInterior.hidden && (next === homeCard.hash || next === "#manga");
  if (reduceMotion.matches || (!rising && !receding)) {
    showRoute(moveFocus);
    return;
  }

  const center = { transform: "translateY(0)" };
  const below = { transform: "translateY(100%)" };
  // 潮水转场两阶段：浪盖满屏→幕后 showRoute 换视图→浪退去露新视图；新路由可取消任一阶段
  studioTide.hidden = false;
  const cover = tideWave.animate([below, center], {
    duration: rising ? 660 : 740,
    easing: "cubic-bezier(.34,.11,.56,1)",
    fill: "both",
  });
  activeStudioTide = cover;

  try {
    await cover.finished;
    if (activeStudioTide !== cover || location.hash !== next) return;
    showRoute(moveFocus);
    const reveal = tideWave.animate([center, below], {
      duration: rising ? 750 : 850,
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
    // 轮播切页：inert+aria-hidden 互换保证只有一页可交互；track 用 --announcement-offset 平移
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
    elapsed = 0;
    paintCharge();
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
    // 触屏横滑翻页：位移≥45px 且横向主导才翻；按钮上的触摸不启动 swipe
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

  // 自动流动＋充能条：当前页白条 6 秒充能（白色填实虚化），充满意翻页；暂停时充能冻结
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const CHARGE_MS = 6000;
  let autoRaf = null, lastTs = null, elapsed = 0;
  const autoPaused = () =>
    reduceMotion.matches ||
    document.hidden ||
    carousel.matches(":hover") ||
    carousel.contains(document.activeElement) ||
    !!document.querySelector("dialog[open]") ||
    !carousel.offsetParent;
  function paintCharge() {
    const on = !reduceMotion.matches && slides.length > 1;
    pages.forEach((p, i) => p.style.setProperty("--charge", i === current ? (on ? String(Math.min(1, elapsed / CHARGE_MS)) : "1") : "0"));
  }
  function autoLoop(ts) {
    autoRaf = requestAnimationFrame(autoLoop);
    if (lastTs === null) lastTs = ts;
    const dt = Math.min(100, ts - lastTs);
    lastTs = ts;
    if (autoPaused() || slides.length < 2) return;
    elapsed += dt;
    if (elapsed >= CHARGE_MS) { elapsed = 0; showAnnouncement((current + 1) % slides.length); }
    paintCharge();
  }
  function autoSync() {
    const want = !reduceMotion.matches && slides.length > 1;
    if (want && autoRaf === null) { lastTs = null; autoRaf = requestAnimationFrame(autoLoop); }
    if (!want && autoRaf !== null) { cancelAnimationFrame(autoRaf); autoRaf = null; }
    paintCharge();
  }
  reduceMotion.addEventListener("change", autoSync);
  document.addEventListener("visibilitychange", autoSync);
  autoSync();
}

const workTabs = [...studioWorks.querySelectorAll(".work-tabs button")];

function selectWorkTab(activeTab) {
  // 作品页签(视频/图文)：aria-selected+tabIndex+aria-controls 面板 hidden 三件套，方向键循环
  for (const tab of workTabs) {
    const selected = tab === activeTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  }
}

// ---- 优秀作品切换：与视频/图文页签同基因（胶囊 tablist、aria-selected 换底色） ----
// wsMode=all 看全部；featured 只看 li[data-featured="1"]（标记由后端 regen 渲染、修改弹窗复选框改写）。
// 视频/图文两个面板各自过滤并各自显示空态；publish-ui 保存后就地 patch 时调 mcWorksRefresh 重算。
const wsBtns = [...studioWorks.querySelectorAll(".works-switch-btn")];
let wsMode = "featured"; // 默认视图＝优秀作品（用户要求：进工作室第一界面）；点"历代作品"可切回全部
const applyWorksFilter = () => {
  for (const id of ["work-videos", "work-artworks"]) {
    const panel = document.getElementById(id);
    if (!panel) continue;
    let n = 0;
    panel.querySelectorAll(".work-card").forEach((li) => {
      const hide = wsMode === "featured" && li.dataset.featured !== "1";
      li.hidden = hide;
      if (!hide) n++;
    });
    const empty = panel.querySelector(".works-empty");
    if (empty) empty.hidden = !(wsMode === "featured" && n === 0);
  }
};
// v45：优秀/历代切换重播入场动画——即使是同一张卡片 DOM（两视图共享节点）也从头播。
// v46：只重播作品卡片（is-reentering 仅命中 .work-list > li），上方标题/页签/切换胶囊保持静止。
const replayWorksEnter = () => {
  if (reduceMotion.matches) return;
  studioWorks.classList.remove("is-entering", "is-reentering");
  void studioWorks.offsetWidth;
  studioWorks.classList.add("is-reentering");
};
for (const b of wsBtns) {
  b.addEventListener("click", () => {
    if (b.dataset.ws === wsMode) return;
    wsMode = b.dataset.ws;
    for (const x of wsBtns) {
      const on = x === b;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
    }
    applyWorksFilter();
    replayWorksEnter();
  });
}
window.mcWorksRefresh = applyWorksFilter;
applyWorksFilter();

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
  // 图文查看器：拦截默认跳转，改弹 dialog 看原图（保留 href 作兜底与"原图"链接）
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
    const source = work.querySelector(".work-source");
    origin.hidden = !source;
    if (source) origin.href = source.href;
    else origin.removeAttribute("href");
    workPlayer.querySelector("#player-title").textContent = work.querySelector(".work-title").textContent;
    playerStatus.hidden = true;
    workVideo.poster = work.querySelector("img").src;
    workPlayer.showModal();

    if (window.Hls?.isSupported()) {
      // HLS 播放：hls.js 优先（缓冲 25s 控内存），Safari 原生兜底，都不行给外链提示；
      //   换片先 destroy 旧实例防多流叠加；fatal 错误才提示，非 fatal 交给 hls 自愈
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
      showPlayerStatus(source ? "当前浏览器可以通过下方链接观看。" : "当前浏览器暂不支持站内播放。");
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
  // 关播放器彻底清场：暂停+destroy HLS+摘 src+load()，防止后台继续下载吃带宽(3Mbps 小水管)
  if (workPlayer.open) return;
  workVideo.pause();
  activeWorkStream?.destroy();
  activeWorkStream = null;
  workVideo.removeAttribute("src");
  workVideo.load();
});

// 全局收尾：开场可被任意交互打断；Escape 回部门选择；hashchange 统一走 navigateRoute；
// reduced-motion 开启时把所有进行中的转场立即落地到终态（防半动画卡死视图）
document.querySelector(".interaction-hint")?.addEventListener("animationend", (event) => {
  if (event.animationName === "guide-enter") finishIntro();
});
shell.addEventListener("pointerdown", finishIntro, { capture: true, once: true });
document.addEventListener("keydown", finishIntro, { capture: true, once: true });
reduceMotion.addEventListener("change", (event) => {
  if (event.matches) {
    finishIntro();
    clearRouteWipe();
    if (studioTransition) {
      clearStudioTransition();
      showRoute(true);
    }
    if (joinPanelMotion?.leaving && location.hash === joinLink.hash) location.hash = studioJoinBack.hash;
    clearJoinPanelMotion();
    if (joinTransition) {
      if (joinTransition.reverse) setJoinFrost(false);
      else location.hash = joinLink.hash;
    }
    if (activeStudioTide) navigateRoute(true);
  }
});
document.querySelector(".brand").addEventListener("click", () => selectDepartment(null));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && selected && !guide.hidden) selectDepartment(null);
});
window.addEventListener("hashchange", () => navigateRoute(true));
showRoute(false);
playIntro();
