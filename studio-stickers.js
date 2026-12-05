{
  const background = document.querySelector(".studio-water-background");
  const canvas = background.querySelector("canvas");
  const water = canvas.getContext("2d");
  const worksPanel = document.querySelector(".studio-works");
  const studioInterior = document.querySelector("#studio-interior");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const positions = [
    { asset: "orange-star", x: .055, y: .18, size: 51 },
    { asset: "paper-plane-sticker", x: .94, y: .22, size: 79 },
    { asset: "pink-flower", x: .30, y: .82, size: 33 },
    { asset: "blue-rabbit", x: .043, y: .49, size: 65 },
    { asset: "stamps", x: .88, y: .12, size: 83 },
    { asset: "mint-flower", x: .96, y: .77, size: 55 },
    { asset: "rabbit-doodles", x: .10, y: .35, size: 106 },
    { asset: "summer-stars", x: .43, y: .94, size: 74 },
    { asset: "orange-slice-sticker", x: .83, y: .88, size: 63 },
    { asset: "camera-sticker", x: .073, y: .74, size: 70 },
    { asset: "sky-flower", x: .62, y: .82, size: 43 },
    { asset: "citrus", x: .92, y: .56, size: 72 },
    { asset: "running-rabbit", x: .16, y: .93, size: 89 },
    { asset: "letter-sticker", x: .77, y: .69, size: 63 },
    { asset: "orange-rabbits", x: .24, y: .54, size: 93 },
    { asset: "orange-star", x: .73, y: .92, size: 43 },
    { asset: "paper-plane-sticker", x: .55, y: .71, size: 58 },
    { asset: "summer-stars", x: .051, y: .92, size: 91 },
  ];

  let stickers;
  let nextFrame = null;
  let lastPaint = null;
  let elapsed = 0;
  let parallax = 0;

  function buildStickers() {
    const fragment = document.createDocumentFragment();
    const elements = positions.map((sticker, index) => {
      const image = document.createElement("img");
      image.alt = "";
      image.draggable = false;
      image.decoding = "async";
      image.src = `assets/studio-summer/${sticker.asset}.webp`;
      fragment.append(image);
      return { ...sticker, image, phase: index * 1.69 };
    });
    background.append(fragment);
    return elements;
  }

  function drawStickers(width, height, time) {
    const scale = width <= 680 ? .72 : 1;
    for (const sticker of stickers) {
      const phase = sticker.phase;
      const size = sticker.size * scale;
      const driftX = Math.sin(.086 * time + phase) * 28 * scale;
      const driftY = Math.cos(.11 * time + phase) * 19 * scale;
      const rotation = Math.sin(.065 * time + phase) * 12;
      const x = sticker.x * width + driftX - size / 2;
      const y = sticker.y * height + driftY - parallax - size / 2;
      sticker.image.style.width = `${size}px`;
      sticker.image.style.opacity = .48 + .11 * Math.sin(.071 * time + phase);
      sticker.image.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg)`;
    }
  }

  function drawRipples(width, height, time) {
    if (!water) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.25);
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    water.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    water.clearRect(0, 0, width, height);
    water.lineCap = "round";

    // Broken crests and short highlights keep the reflections irregular.
    for (let i = 0; i < 18; i++) {
      const depth = i / 17;
      const phase = i * 2.39;
      const span = width * (.19 + (i % 5) * .053);
      const center = width * ((i * .618) % 1 + .052 * Math.sin(time * .16 + phase));
      const left = center - span / 2;
      const y = height * (.22 + depth * .78) - parallax * .27 + 5 * Math.cos(time * .25 + phase);
      const light = .35 + .16 * Math.sin(time * .43 + phase);
      const gradient = water.createLinearGradient(left, 0, left + span, 0);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(.40, `rgba(255,255,255,${light})`);
      gradient.addColorStop(.57, `rgba(250,255,255,${light + .16})`);
      gradient.addColorStop(1, "rgba(255,255,255,0)");

      water.beginPath();
      for (let point = 0; point <= 25; point++) {
        const x = left + span * point / 25;
        const wave = Math.sin(x * .018 - time * .34 + phase) * (2.2 + 3.7 * depth)
          + Math.sin(x * .008 + time * .18 - phase) * (2 + depth * 3);
        if (point === 0) water.moveTo(x, y + wave);
        else water.lineTo(x, y + wave);
      }
      water.lineWidth = 1.1 + depth;
      water.strokeStyle = gradient;
      water.shadowColor = "#489bbd59";
      water.shadowBlur = 6;
      water.stroke();
    }

    water.shadowBlur = 0;
    for (let i = 0; i < 26; i++) {
      const phase = i * 2.31;
      const x = width * ((i * .381) % 1) + 12 * Math.sin(time * .22 + phase);
      const y = height * (.28 + ((i * .527) % 1) * .69) - parallax * .34;
      const brightness = .14 + .24 * Math.pow((1 + Math.sin(time * .55 + phase)) / 2, 4);
      water.fillStyle = `rgba(255,255,255,${brightness})`;
      water.beginPath();
      water.ellipse(x, y, 2 + (i % 4) * 2.2, .5 + (i % 3) * .4, 0, 0, Math.PI * 2);
      water.fill();
    }
  }

  function draw(now) {
    nextFrame = null;
    const studioOpen = !studioInterior.hidden
      || (!worksPanel.hidden && !worksPanel.classList.contains("is-waiting"));
    background.hidden = !studioOpen;
    if (!studioOpen || document.hidden) {
      lastPaint = null;
      return;
    }

    const still = reducedMotion.matches;
    if (!still && lastPaint !== null && now - lastPaint < 32) {
      scheduleDraw();
      return;
    }
    if (!still && lastPaint !== null) elapsed += Math.min(now - lastPaint, 100) / 1000;
    lastPaint = still ? null : now;
    parallax = still ? 0 : parallax + (window.scrollY * .09 - parallax) * .085;

    stickers ??= buildStickers();
    const width = background.clientWidth;
    const height = background.clientHeight;
    drawStickers(width, height, still ? 0 : elapsed);
    drawRipples(width, height, still ? 0 : elapsed);
    if (!still) scheduleDraw();
  }

  function scheduleDraw() {
    if (nextFrame === null) nextFrame = requestAnimationFrame(draw);
  }

  const visibilityObserver = new MutationObserver(scheduleDraw);
  visibilityObserver.observe(worksPanel, { attributes: true, attributeFilter: ["hidden", "class"] });
  visibilityObserver.observe(studioInterior, { attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", scheduleDraw);
  window.addEventListener("pageshow", scheduleDraw);
  document.addEventListener("visibilitychange", scheduleDraw);
  reducedMotion.addEventListener("change", scheduleDraw);
  scheduleDraw();
}
