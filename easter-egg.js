/* ✳ 漫研社彩蛋脚本 —— 给会看源码、会按 F12、会乱敲键盘的你。 */
(() => {
  "use strict";

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 彩蛋 1：开场白（粉色） ---------- */
  console.log(
    "%c哇哦，你居然打开了源代码\n你是新人吗？看来你对我们漫研社很感兴趣呢，考虑加入吗？\n还是说，你只是不小心按到了ctrl+u？\n无论如何，恭喜你发现彩蛋区\n往下滑动查看更多",
    "color:#ff69b4;font-size:14px;line-height:1.9;font-weight:bold;"
  );

  /* ---------- 彩蛋区 ---------- */
  const eggBadge = "background:#ff69b4;color:#fff;padding:2px 8px;border-radius:6px;font-weight:bold;";
  const eggText = "color:#555;padding:2px 6px;line-height:1.8;";
  console.log("%c彩蛋0%c彩蛋房密码就是源代码里彩蛋的数字顺序", eggBadge, eggText);
  console.log("%c彩蛋1%c直接用键盘敲出 mygo 四个字母，有惊喜", eggBadge, eggText);
  console.log("%c彩蛋2%c你知道吗？工作室有对象的占八斗，白神占一石，其他人各欠二斗", eggBadge, eggText);
  console.log("%c彩蛋3%c我们没有做手机端适配，你们看到什么全靠figma优化（误", eggBadge, eggText);
  console.log("%c彩蛋4%c很多人误以为白神有很多妹妹，我来澄清一下，那是真的", eggBadge, eggText);
  console.log("%c彩蛋6%c白神是小白的第二神位，而第一神位是酒神", eggBadge, eggText);
  console.log("%c彩蛋7%c工作室本质上是健身俱乐部", eggBadge, eggText);

  /* ---------- 彩蛋 5：白神圣颜 ---------- */
  console.log("%c点击查看白神圣颜 👇", "color:#e05a8a;font-weight:bold;font-size:14px;");
  console.log("https://www.bilibili.com/video/BV1GJ411x7h7/");

  /* ---------- 通用：气泡提示 ---------- */
  let toastTimer = 0;
  function toast(text, sub) {
    document.querySelector(".egg-toast")?.remove();
    clearTimeout(toastTimer);
    const box = document.createElement("div");
    box.className = "egg-toast";
    box.setAttribute("role", "status");
    box.style.cssText =
      "position:fixed;left:50%;bottom:8vh;transform:translateX(-50%);z-index:9999;" +
      "max-width:86vw;padding:14px 22px;border-radius:14px;text-align:center;" +
      "background:rgba(20,40,60,.92);color:#fff;font-size:17px;line-height:1.6;" +
      "box-shadow:0 8px 30px rgba(0,0,0,.25);pointer-events:none;" +
      "opacity:0;transition:opacity .3s ease,transform .3s ease;";
    const main = document.createElement("div");
    main.textContent = text;
    main.style.fontWeight = "bold";
    box.append(main);
    if (sub) {
      const small = document.createElement("div");
      small.textContent = sub;
      small.style.cssText = "font-size:13px;opacity:.75;margin-top:2px;";
      box.append(small);
    }
    document.body.append(box);
    requestAnimationFrame(() => {
      box.style.opacity = "1";
      box.style.transform = "translateX(-50%) translateY(-6px)";
    });
    toastTimer = setTimeout(() => {
      box.style.opacity = "0";
      setTimeout(() => box.remove(), 350);
    }, 2600);
  }

  /* ---------- 通用：星星雨 ---------- */
  let raining = false;
  function starRain(symbols) {
    if (raining || reduceMotion.matches) return;
    raining = true;
    const style = document.createElement("style");
    style.textContent =
      "@keyframes egg-fall{from{transform:translateY(-8vh) rotate(0deg);opacity:1}" +
      "to{transform:translateY(108vh) rotate(340deg);opacity:.15}}";
    const layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText =
      "position:fixed;inset:0;z-index:9998;pointer-events:none;overflow:hidden;";
    for (let i = 0; i < 30; i++) {
      const s = document.createElement("span");
      s.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      const size = 14 + Math.random() * 22;
      s.style.cssText =
        `position:absolute;top:0;left:${Math.random() * 100}vw;font-size:${size}px;` +
        `color:hsl(${190 + Math.random() * 40},80%,${55 + Math.random() * 20}%);` +
        `animation:egg-fall ${2.4 + Math.random() * 2}s linear ${Math.random() * 1.2}s forwards;` +
        "opacity:0;";
      layer.append(s);
    }
    document.head.append(style);
    document.body.append(layer);
    setTimeout(() => {
      layer.remove();
      style.remove();
      raining = false;
    }, 6000);
  }

  /* ---------- 彩蛋 0：彩蛋房 ---------- */
  let digitBuffer = "";
  let roomOpen = false;
  function openRoom() {
    if (roomOpen) return;
    roomOpen = true;
    const room = document.createElement("div");
    room.className = "egg-room";
    room.setAttribute("role", "dialog");
    room.setAttribute("aria-modal", "true");
    room.setAttribute("aria-label", "0号彩蛋");
    room.style.cssText =
      "position:fixed;inset:0;z-index:100000;background:#fff;display:grid;place-items:center;";
    const line = document.createElement("p");
    line.textContent = "这是没做好的彩蛋房";
    line.style.cssText = "margin:0;font-size:clamp(18px,4vw,28px);color:#222;";
    room.append(line);
    const onRoomKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    };
    const close = () => {
      room.remove();
      roomOpen = false;
      document.documentElement.style.overflow = "";
      removeEventListener("keydown", onRoomKey, true);
    };
    addEventListener("keydown", onRoomKey, true);
    room.addEventListener("click", close);
    document.documentElement.style.overflow = "hidden";
    document.body.append(room);
  }

  /* ---------- 键盘监听 ---------- */
  const konami = [
    "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
    "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
  ];
  let konamiIndex = 0;
  let typed = "";
  let cooldown = 0;

  addEventListener("keydown", (event) => {
    if (roomOpen) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))
    ) return;

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    /* 隐藏奖励：Konami 秘技 ↑↑↓↓←→←→BA（不在清单里，留给有缘人） */
    konamiIndex = key === konami[konamiIndex]
      ? konamiIndex + 1
      : (key === konami[0] ? 1 : 0);
    if (konamiIndex === konami.length) {
      konamiIndex = 0;
      if (Date.now() > cooldown) {
        cooldown = Date.now() + 3000;
        toast("🌟 隐藏应援模式 · 启动！", "——为什么要演奏春日影！");
        starRain(["✳", "★", "🎬", "✦"]);
      }
    }

    /* 彩蛋 0：敲出 3675214（源码里彩蛋 3→6→7→5→2→1→4 的出现顺序）进入彩蛋房 */
    if (/^[0-9]$/.test(key)) {
      digitBuffer = (digitBuffer + key).slice(-7);
      if (digitBuffer === "3675214") {
        digitBuffer = "";
        openRoom();
        return;
      }
    }

    /* 彩蛋 1：敲出 mygo */
    if (/^[a-z]$/.test(key)) {
      typed = (typed + key).slice(-4);
      if (typed === "mygo" && Date.now() > cooldown) {
        cooldown = Date.now() + 3000;
        typed = "";
        toast("It's MyGO!!!!!", "迷子でもいい、前へ進め。");
        starRain(["!", "✳", "★"]);
      }
    }
  });
})();