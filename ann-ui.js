// 漫研社公告统一详情 UI：轮播大卡与往期纸片共用一个弹窗，点进去看正文
// 数据来自再生成模板写入的 data-ann JSON；零依赖，视觉走工作室夏季基因
(function () {
  const CSS = `
  .announcement-slide[data-ann]{cursor:pointer}
  .announcement-slide[data-ann]:hover{filter:brightness(1.07)}
  .announcement-slide[data-ann]:focus-visible{outline:3px solid var(--summer-deep-blue,#1962a9);outline-offset:-3px}
  .announcement-more{display:inline-block;margin:10px 0 0;padding:4px 12px;border:1px solid #ffffff99;border-radius:999px;color:#fff;font-size:.75rem;font-weight:700;letter-spacing:.04em}
  .past-item{cursor:pointer}
  .past-item:hover{background:#e9f8ff}
  .past-item:focus-visible{outline:3px solid var(--summer-deep-blue,#1962a9);outline-offset:2px}
  .past-item-more{display:inline-block;margin-top:6px;padding:3px 10px;border:1px solid var(--summer-line,#b9ddeb);border-radius:999px;color:var(--summer-deep-blue,#1962a9);font-size:.72rem;font-weight:700}
  /* v48：摘要行（卡片浅字/往期灰字，两行截断防撑破版式） */
  .announcement-note{margin:8px 0 0;color:#eaf6ff;font-size:.9rem;line-height:1.65;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .past-item-note{margin:0 0 6px;color:var(--summer-muted,#496781);font-size:.82rem;line-height:1.6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  dialog.annx{width:min(720px,calc(100% - 24px))}
  .annx-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:2px 0 12px}
  .annx-label{padding:3px 10px;border-radius:999px;background:linear-gradient(#fff0ae,#ffd477);border:1px solid #aa621d;color:#543715;font-size:.75rem;font-weight:800}
  .annx-dates{color:var(--summer-muted,#496781);font-size:.8rem}
  /* v47：配图全宽自适应、不裁切（旧版 max-height+cover 会把上传图裁小看不清）；
     竖图超高时 contain 留白完整显示，白底补齐基因；另加"查看原尺寸"兜底看原图 */
  .annx-art{display:block;width:100%;height:auto;max-height:min(720px,calc(100svh - 220px));object-fit:contain;border-radius:10px;border:1px solid var(--summer-line,#b9ddeb);margin:0 0 12px;background:#fff}
  .annx-body{margin:0;padding:12px 14px;border:1px solid var(--summer-line,#b9ddeb);border-radius:10px;background:#fff;color:var(--summer-navy,#153b60);font-size:.95rem;line-height:1.85;white-space:pre-line;max-height:52vh;overflow:auto}
  .annx-empty{color:var(--summer-muted,#496781)}
  .announcement-pager button{position:relative}
  .announcement-pager button::before{background:#e3f5fe77;border-radius:4px}
  .announcement-pager button[aria-current="true"]::before{background:#e3f5fe77;box-shadow:none}
  .announcement-pager button::after{content:"";position:absolute;left:0;top:50%;translate:0 -50%;height:8px;width:calc(var(--charge,0)*100%);background:#fff;border-radius:4px;box-shadow:0 2px 9px #153b6066;pointer-events:none}
  `;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  // 出入场动效：与工作室 guide.js 同帧/同缓动/同 stagger
  const MO_EASE = "cubic-bezier(.22,.72,.32,1)";
  const moReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const moFrames = [
    { opacity: 0, translate: "0 -25px" },
    { opacity: 1, translate: "0 4px", offset: .72 },
    { opacity: 1, translate: "none" }
  ];
  function moEnter(els, cardDur = 550, dur = 490, stagger = 85) {
    if (moReduce.matches) return [];
    const total = Math.max(cardDur, dur + (els.length - 1) * stagger);
    return els.map((el, i) => {
      if (!el) return null;
      const d = i === 0 ? cardDur : dur;
      const delay = Math.max(0, i - 1) * stagger;
      const a = el.animate(moFrames, { duration: d, delay, endDelay: total - d - delay, easing: MO_EASE, fill: "both" });
      a.updatePlaybackRate(1.25);
      return a;
    }).filter(Boolean);
  }
  function moExit(anims, done) {
    if (!anims.length || moReduce.matches) { done(); return; }
    for (const a of anims) { a.reverse(); a.updatePlaybackRate(-1); }
    Promise.all(anims.map((a) => a.finished)).then(done, done);
  }
  const dlg = document.createElement("dialog");
  dlg.className = "work-dialog annx";
  dlg.setAttribute("aria-label", "公告正文");
  dlg.innerHTML =
    '<div class="player-header"><h2 id="annx-title">公告</h2><button type="button" class="player-close" id="annx-close">关闭</button></div>' +
    '<div class="annx-meta"><span class="annx-label" id="annx-label">公告</span><span class="annx-dates" id="annx-dates"></span></div>' +
    '<img class="annx-art" id="annx-art" alt="" hidden>' +
    '<p class="annx-body" id="annx-body"></p>' +
    '<div class="player-footer"><a class="player-origin" id="annx-origin" target="_blank" rel="noopener" hidden>查看原尺寸</a></div>';
  document.body.appendChild(dlg);
  let opener = null;
  let annAnims = [];
  const $ = (s) => dlg.querySelector(s);
  const requestCloseAnn = () => {
    if (!dlg.open) return;
    const anims = annAnims; annAnims = [];
    moExit(anims, () => { if (dlg.open) dlg.close(); });
  };
  $("#annx-close").addEventListener("click", requestCloseAnn);
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); requestCloseAnn(); });
  // 跨路由防残留：路由切换立即收公告正文（不播退出动画），与 publish-ui 的 mcDialogsReset 同契约
  window.addEventListener("hashchange", () => {
    annAnims.forEach((a) => a.cancel()); annAnims = [];
    if (dlg.open) dlg.close();
  });
  dlg.addEventListener("close", () => { if (opener) { opener.focus({ preventScroll: true }); opener = null; } });

  function open(el) {
    let p;
    try { p = JSON.parse(el.dataset.ann); } catch (err) { return; }
    opener = el;
    $("#annx-title").textContent = p.title || "公告";
    $("#annx-label").textContent = p.label || "公告";
    $("#annx-dates").textContent = p.dates || "长期";
    const art = $("#annx-art");
    const origin = $("#annx-origin");
    if (p.art) { art.src = p.art; art.hidden = false; origin.href = p.art; origin.hidden = false; }
    else { art.hidden = true; art.removeAttribute("src"); origin.hidden = true; origin.removeAttribute("href"); }
    const body = $("#annx-body");
    const text = (p.body || "").trim() || (p.note || "").trim();
    body.textContent = text || "（正文待填写）";
    body.classList.toggle("annx-empty", !text);
    dlg.showModal();
    annAnims = moEnter([dlg, $(".player-header"), $(".annx-meta"), art.hidden ? null : art, $(".annx-body")]);
    $("#annx-close").focus();
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-ann]");
    if (t && !e.target.closest("button,a,input,select,textarea")) open(t);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const t = e.target.closest ? e.target.closest("[data-ann]") : null;
    if (t && e.target === t) { e.preventDefault(); open(t); }
  });
})();