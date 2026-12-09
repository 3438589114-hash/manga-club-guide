// 漫研社站内发布 UI（工作室夏季海风视觉）：右下角"发布"按钮 → 填表 + 发布码 → 自动发布
// 复用站点 .work-dialog / .player-header / .player-close / .work-tabs 既有样式
//
// == 后人学习指南 ==
// 本文件职责：身份门(访客/成员)＋发布台(pubx)＋判定弹窗(judgex)＋作品修改/删除(editx)＋各卡"修改"按钮。
// 与 guide.js 的分工：guide.js 管路由/工作室/轮播/播放器；本文件管"写"的一切 UI。
//   桥梁仅一个：guide.js 在 KING STUDIO 标志双击时调 window.mcRoleAsk()（本文件定义）。
// 身份模型：role 默认 guest；判定码通过→member；成员态由服务端发 HttpOnly Cookie pub_member 持久化，
//   刷新/新标签页经 whoami 服务端验签恢复，不必重新双击判定；前端不存任何码。
//   GitHub Pages 域(isPages)无后端：发布入口/修改按钮一律不出现， Pages 只作展示镜像。
// 动效契约：moEnter/moExit 与 guide.js 同缓动 MO_EASE、同 stagger、同 1.25 倍速；
//   所有新弹窗必须走这套出入场，保证"和工作室一个基因"。prefers-reduced-motion 时全部直切。
// 缓存约定：改本文件后必须 bump index.html 里 publish-ui.js?v=N，否则成员浏览器吃旧缓存。
// 字段命名坑：editx 三组表单(video/artwork/ann)字段名互不重复（enote/enote2/enote3 等），
//   因为取值用 edlg.querySelector('[name=...]') 全弹窗搜索，重名会串组。
(function () {
  // 样式自注入：硬阴影+圆角+夏季海风渐变＝站点视觉基因；.pubx-hide 是全局隐藏开关。
  // 特异性坑：.editx-foot{display:flex} 会盖掉先声明的 .pubx-hide{display:none}，
  //   故补 .editx-foot.pubx-hide{display:none}——否则解锁前就露出保存/删除行（v27 修过的 bug）。
  const CSS = `
  .pubx-fab{position:fixed;right:14px;bottom:14px;z-index:70;cursor:pointer;
    border:1px solid #f7ebff68;border-radius:12px;padding:11px 20px;
    background:linear-gradient(160deg,#c7fbf9,#73dbeb 45%,#288fcb);
    color:#062a3f;font:inherit;font-weight:850;font-size:.95rem;
    box-shadow:0 4px 0 #06050a,0 6px 12px #32162938;
    -webkit-tap-highlight-color:transparent}
  .pubx-fab:hover{box-shadow:0 5px 0 #06050a,0 0 0 3px #68e1ec}
  .pubx-fab:active{translate:0 2px;box-shadow:0 2px 0 #06050a}
  .pubx-fab:focus-visible{outline:3px solid var(--acid);outline-offset:3px}
  dialog.pubx{width:min(560px,calc(100% - 24px))}
  dialog.pubx.certx{width:min(400px,calc(100% - 24px))}
  .pubx .player-header h2{font-weight:850}
  .pubx-tabs{margin:0 0 6px;position:relative}
  .pubx-tabs .pubx-ind{position:absolute;top:3px;bottom:3px;left:0;width:0;border-radius:8px;
    background:var(--summer-deep-blue,#1962a9);pointer-events:none}
  @media (prefers-reduced-motion: no-preference){
    .pubx-tabs .pubx-ind{transition:left 280ms cubic-bezier(.22,.72,.32,1),width 280ms cubic-bezier(.22,.72,.32,1)}
  }
  .pubx-tabs button{position:relative;z-index:1;background:transparent}
  .pubx-tabs button:hover{background:#ddf3fb66}
  .pubx-tabs button[aria-selected="true"]{background:transparent;color:#fff}
  .pubx label{display:block;font-size:.82rem;font-weight:700;color:var(--summer-muted,#496781);margin:11px 0 4px}
  .pubx input,.pubx select,.pubx textarea{width:100%;box-sizing:border-box;padding:9px 11px;
    border:1px solid var(--summer-line,#b9ddeb);border-radius:8px;background:#fff;color:var(--summer-navy,#153b60);font:inherit;font-size:.92rem}
  .pubx input[type=file]{padding:7px;background:#f5fcff;color:var(--summer-navy,#153b60)}
  .pubx input:focus-visible,.pubx select:focus-visible,.pubx textarea:focus-visible{outline:3px solid var(--summer-deep-blue,#1962a9);outline-offset:2px}
  .pubx-go{margin-top:16px;cursor:pointer;border:0;border-radius:15px 15px 12px 12px;padding:12px 26px;
    background:linear-gradient(#fff3be,#ffc46f);color:#3b2135;font:inherit;font-weight:850;font-size:1rem;
    box-shadow:inset 0 -4px #cf804c66,0 4px #3b2135,0 6px 12px #32162938;
    -webkit-tap-highlight-color:transparent}
  .pubx-go:hover{background:linear-gradient(#fff9db,#ffd58d)}
  .pubx-go:active{translate:0 2px;box-shadow:inset 0 -4px #cf804c66,0 2px #3b2135}
  .pubx-go[disabled]{opacity:.55;cursor:wait}
  .pubx-go:focus-visible{outline:3px solid var(--acid);outline-offset:3px}
  .pubx-msg{margin:13px 0 0;padding:10px 12px;border-radius:8px;border:1px solid #bfe3cb;
    background:#eaf7ee;color:#17603a;font-size:.88rem}
  .pubx-msg.err{background:#fdeef5;color:#a12868;border-color:#f3c9dd}
  .pubx-msg button{border:1px solid #9ed0e7;border-radius:8px;padding:5px 12px;margin-left:8px;cursor:pointer;
    background:#e9f8ff;color:var(--summer-navy,#153b60);font:inherit;font-size:.82rem;font-weight:800}
  .pubx-hide{display:none}
  dialog.judgex{width:min(420px,calc(100% - 24px))}
  .judgex-mid{margin:2px 0 4px}
  .studio-pub-entry{cursor:pointer;border:0;background:none;padding:0;font:inherit;view-transition-name:none}
  .studio-banner-logo{pointer-events:auto;cursor:pointer}
  .studio-join-link[hidden]{display:none}
  .pubx-row{display:flex;gap:10px}.pubx-row>div{flex:1;min-width:0}
  dialog.pubx[open]{display:flex;flex-direction:column;overflow:hidden;
    max-height:calc(100svh - 20px);max-height:calc(100dvh - 20px)}
  .pubx-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -6px;padding:0 6px;position:relative}
  .pubx-foot{flex:none;margin-top:10px;padding-top:10px;border-top:1px solid var(--summer-line,#b9ddeb);
    padding-bottom:env(safe-area-inset-bottom,0px)}
  .pubx-foot .pubx-go{margin-top:0;width:100%}
  .pubx-foot .pubx-msg{margin:10px 0 0}
  @media (max-width:600px){
    .pubx label{margin:8px 0 3px}
  }
  .work-card{position:relative}
  .announcement-slide,.past-item{position:relative}
  .work-edit-btn{position:absolute;top:8px;right:8px;z-index:6;cursor:pointer;
    border:1px solid #9ed0e7;border-radius:8px;padding:5px 12px;background:#e9f8ff;
    color:var(--summer-navy,#153b60);font:inherit;font-size:.78rem;font-weight:800;
    box-shadow:0 2px 0 #06050a;-webkit-tap-highlight-color:transparent}
  .work-edit-btn:hover{background:#fff;box-shadow:0 2px 0 #06050a,0 0 0 3px #68e1ec}
  .work-edit-btn:active{translate:0 1px;box-shadow:0 1px 0 #06050a}
  .work-edit-btn:focus-visible{outline:3px solid var(--acid);outline-offset:2px}
  .work-edit-btn[hidden]{display:none}
  /* v50：公告标题行右端"发布"快捷入口（成员态才显示），与"修改"按钮同基因；
     v51：去掉 min-height，尺寸比例与"修改"完全一致；行统一留 12px 下边距，按钮不碰轮播 */
  .announcement-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}
  .announcement-head h1{margin:0}
  .ann-pub-btn{position:static;flex:0 0 auto}
  .work-note{color:var(--summer-muted,#496781);font-size:.8rem;margin:2px 0 0}
  dialog.editx{width:min(480px,calc(100% - 24px))}
  .editx-foot{display:flex;gap:10px}
  .editx-foot.pubx-hide{display:none}
  .editx-foot .pubx-go{flex:1;width:auto;margin-top:0}
  .pubx-go.danger{background:linear-gradient(#ffd9e8,#ff9ec4);color:#5c1030;
    box-shadow:inset 0 -4px #c46a8a66,0 4px #3b2135,0 6px 12px #32162938}
  .pubx-go.danger:hover{background:linear-gradient(#ffe9f2,#ffb7d2)}
  .pubx-go.danger:active{translate:0 2px;box-shadow:inset 0 -4px #c46a8a66,0 2px #3b2135}
  .editx-cert{margin-top:12px;display:flex;flex-direction:column;gap:8px}
  .editx-cert .pubx-go{margin-top:0}
  `;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  // 出入场动效：与工作室 guide.js 同帧/同缓动/同 stagger
  // moEnter：首元素(卡片本体)用 cardDur，其余依次 delay stagger；endDelay 补齐到统一总时长，
  //   使 moExit 反放时保持"后进先出"的逆序 stagger。1.25 倍速＝手感更利落。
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
    // 反放前清掉 delay/endDelay：否则不可见的调度尾巴会让模态层多挡约0.8s点击
    for (const a of anims) { a.effect.updateTiming({ delay: 0, endDelay: 0 }); a.reverse(); a.updatePlaybackRate(-1); }
    Promise.all(anims.map((a) => a.finished)).then(done, done);
  }
  // 发布台弹窗：三种类型共用一个 form，靠 data-g 分组＋页签切换；非当前组 input 全部 disabled，
  // 既防误填也防 FormData 把别组字段带提交。
  const dlg = document.createElement("dialog");
  dlg.className = "work-dialog pubx";
  dlg.setAttribute("aria-label", "站内发布台");
  dlg.innerHTML = `
  <div class="player-header"><h2>发布到漫研社</h2><button type="button" class="player-close" id="pubx-close">关闭</button></div>
  <div class="work-tabs pubx-tabs" role="tablist" aria-label="发布类型">
    <button type="button" role="tab" data-k="artwork" aria-selected="true">图文</button>
    <button type="button" role="tab" data-k="video" aria-selected="false">视频</button>
    <button type="button" role="tab" data-k="ann" aria-selected="false">公告</button>
  </div>
  <div class="pubx-body">
  <form id="pubx-form">
    <div data-g="artwork">
      <label>标题 *</label><input name="title" required>
      <label>署名 / 活动行</label><input name="meta">
      <label>原图 *（png/jpg/webp）</label><input name="file" type="file" accept=".png,.jpg,.jpeg,.webp" required>
    </div>
    <div data-g="video" class="pubx-hide">
      <label>标题 *</label><input name="title" required>
      <div class="pubx-row">
        <div><label>作者名</label><input name="author"></div>
        <div><label>作者 B 站主页</label><input name="author_url"></div>
      </div>
      <label>作品 B 站链接</label><input name="source_url">
      <label>视频文件 *（mp4/mov/mkv/webm）</label><input name="file" type="file" accept=".mp4,.mov,.mkv,.webm" required>
    </div>
    <div data-g="ann" class="pubx-hide">
      <div class="pubx-row">
        <div><label>角标</label><input name="label" value="公告"></div>
        <div><label>版式</label><select name="variant"><option value="news">news</option></select></div>
      </div>
      <label>标题 *</label><input name="title" required>
      <label>摘要正文</label><textarea name="note" rows="2"></textarea>
      <label>正文（成员点公告查看）</label><textarea name="body" rows="6"></textarea>
      <div class="pubx-row">
        <div><label>生效日期（留空＝立即）</label><input name="start" type="date" data-pubdate></div>
        <div><label>失效日期（留空＝长期）</label><input name="end" type="date" data-pubdate></div>
      </div>
      <label>主视觉图（可选）</label><input name="file" type="file" accept=".png,.jpg,.jpeg,.webp">
    </div>
    <label>发布码 *</label><input name="code" type="password" required autocomplete="off">
  </form>
  </div>
  <div class="pubx-foot">
    <button type="submit" form="pubx-form" class="pubx-go" id="pubx-go">发布</button>
    <div id="pubx-msg"></div>
  </div>`;
  document.body.appendChild(dlg);
  const tabsBox = dlg.querySelector(".pubx-tabs");
  const ind = document.createElement("span");
  ind.className = "pubx-ind";
  ind.setAttribute("aria-hidden", "true");
  tabsBox.appendChild(ind);
  const ORDER = { artwork: 0, video: 1, ann: 2 };
  // 页签指示块：绝对定位蓝块滑到当前页签下方（left/width 过渡），resize 时瞬时重摆
  const placeInd = (btn, anim) => {
    if (!btn) return;
    if (!anim) ind.style.transition = "none";
    ind.style.left = btn.offsetLeft + "px";
    ind.style.width = btn.offsetWidth + "px";
    if (!anim) { void ind.offsetWidth; ind.style.transition = ""; }
  };
  window.addEventListener("resize", () => {
    if (dlg.open) placeInd(dlg.querySelector('.pubx-tabs [data-k="' + KIND + '"]'), false);
  });
  if (matchMedia("(max-width:600px)").matches) {
    const b = dlg.querySelector('[name="body"]');
    if (b) b.rows = 4;
  }
  if (window.pubDateAttach) dlg.querySelectorAll("input[data-pubdate]").forEach(window.pubDateAttach);

  let KIND = "artwork";
  const $ = (s) => dlg.querySelector(s);
  const msg = (t, err) => { $("#pubx-msg").innerHTML = t ? '<div class="pubx-msg' + (err ? " err" : "") + '">' + t + "</div>" : ""; };
  $("#pubx-msg").addEventListener("click", (e) => {
    // 发布成功消息里的"复制"按钮：复制作品密钥（ekey），剪贴板不可用时提示手记
    const b = e.target.closest("[data-copykey]");
    if (!b) return;
    const k = b.dataset.copykey;
    if (navigator.clipboard) navigator.clipboard.writeText(k).then(() => { b.textContent = "已复制"; }, () => { b.textContent = "请手动记录"; });
    else b.textContent = "请手动记录";
  });
  let pubAnims = [];
  const open = () => {
    if (dlg.open || role !== "member") return;
    dlg.showModal();
    pubAnims = moEnter([dlg, dlg.querySelector(".player-header"), dlg.querySelector(".pubx-tabs"), dlg.querySelector(".pubx-body"), dlg.querySelector(".pubx-foot")]);
    placeInd(dlg.querySelector('.pubx-tabs [data-k="' + KIND + '"]'), false);
  };
  const requestClose = () => {
    if (!dlg.open) return;
    const anims = pubAnims; pubAnims = [];
    moExit(anims, () => { if (dlg.open) dlg.close(); });
  };
  $("#pubx-close").addEventListener("click", requestClose);
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); requestClose(); });
  // 身份门：开场动画结束后弹出；访客只见"试试吧"，内部人员只见"发布"（与试试吧同槽位）
  const column = document.querySelector("#column");
  const studioColumn = document.querySelector("#studio-column");
  const joinSec = document.querySelector("#studio-join");
  const joinBtn = document.querySelector(".studio-join-link");
  const isPages = location.hostname.endsWith("github.io");  // Pages 镜像无后端：写操作 UI 全隐藏
  let role = "guest"; // 默认访客；判定码通过后升为 member
  const studioVisible = () => !column.hidden && !studioColumn.hidden && joinSec.hidden;
  // 发布入口：克隆试试吧的槽位与外观，仅内部人员可见
  // 用 MutationObserver 盯三个容器的 hidden：路由切换(进/出工作室/加入页)时同步入口显隐与升降动画
  const entry = document.createElement("button");
  entry.type = "button";
  entry.className = joinBtn.className + " studio-pub-entry";
  entry.innerHTML = joinBtn.innerHTML;
  entry.querySelector(".studio-join-label").textContent = "发布";
  entry.setAttribute("aria-label", "打开站内发布台");
  entry.hidden = true;
  joinBtn.after(entry);
  entry.addEventListener("click", open);
  let entryRise = null;
  const syncEntry = (instant) => {
    const vis = role === "member" && studioVisible() && !isPages;
    const was = !entry.hidden;
    if (instant || moReduce.matches) {
      if (entryRise) { entryRise.cancel(); entryRise = null; }
      entry.hidden = !vis;
    } else if (vis && !was) {
      if (entryRise) { entryRise.cancel(); entryRise = null; }
      entry.hidden = false;
      const a = entry.animate([{ opacity: 0, translate: "0 18px" }, { opacity: 1, translate: "0 -3px", offset: .72 }, { opacity: 1, translate: "none" }], { duration: 420, easing: MO_EASE, fill: "both" });
      a.updatePlaybackRate(1.25);
      a.finished.then(() => a.cancel()).catch(() => {});
    } else if (!vis && was && !entryRise) {
      const a = entry.animate([{ opacity: 1, translate: "none" }, { opacity: 0, translate: "0 18px" }], { duration: 260, easing: "ease-in", fill: "forwards" });
      a.finished.then(() => { entry.hidden = true; a.cancel(); }).catch(() => { entry.hidden = true; });
    }
    if (!studioVisible() && dlg.open) { pubAnims.forEach((a) => a.cancel()); pubAnims = []; dlg.close(); }  // 离开工作室立即收发布台
    syncEditBtns();
    syncAnnPub();
  };
  new MutationObserver(syncEntry).observe(column, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(syncEntry).observe(studioColumn, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(syncEntry).observe(joinSec, { attributes: true, attributeFilter: ["hidden"] });
  // v50：公告标题行水平最右的"发布"快捷入口（仅成员、Pages 镜像隐藏）；
  //   点击＝打开发布台并切到公告页签（复用页签 click 的分组禁用/滑动/指示块逻辑）
  const annPub = document.getElementById("ann-pub-btn");
  const syncAnnPub = () => { if (annPub) annPub.hidden = !(role === "member" && !isPages); };
  if (annPub) annPub.addEventListener("click", () => {
    if (role !== "member" || isPages || dlg.open) return;
    if (KIND !== "ann") dlg.querySelector('.pubx-tabs [data-k="ann"]').click();
    open();
  });
  // 身份判定：工作室卡片第二次点击弹出；关闭＝访客继续，填对判定码＝内部人员进入
  // judgex 与 pubx 同款出入场；jEnter 保存"判定成功后要继续的进入动作"（guide.js 传入）
  const jdlg = document.createElement("dialog");
  jdlg.className = "work-dialog pubx judgex";
  jdlg.setAttribute("aria-label", "身份判定");
  jdlg.innerHTML = `
  <div class="player-header"><h2>身份判定</h2><button type="button" class="player-close" id="judgex-close">关闭</button></div>
  <div class="judgex-mid">
    <label>判定码 *</label><input name="jcode" type="password" required autocomplete="off">
  </div>
  <div class="pubx-foot">
    <button type="button" class="pubx-go" id="judgex-go">判定</button>
    <div id="judgex-msg"></div>
  </div>`;
  document.body.appendChild(jdlg);
  let jAnims = [], jEnter = null, jBusy = false;
  const jmsg = (t, err) => { jdlg.querySelector("#judgex-msg").innerHTML = t ? '<div class="pubx-msg' + (err ? " err" : "") + '">' + t + "</div>" : ""; };
  const jDone = (anims, fn) => {
    const fin = () => { if (jdlg.open) jdlg.close(); if (fn) fn(); };
    if (moReduce.matches || !anims.length) fin();
    else moExit(anims, fin);
  };
  const openJudge = (enterFn) => {
    jEnter = enterFn;
    jdlg.showModal();
    jAnims = moEnter([jdlg, jdlg.querySelector(".player-header"), jdlg.querySelector(".judgex-mid"), jdlg.querySelector(".pubx-foot")]);
    jmsg("");
    const inp = jdlg.querySelector('[name="jcode"]');
    inp.value = "";
    inp.focus();
  };
  const closeJudge = (asGuest) => {
    if (!jdlg.open) return;
    const fn = asGuest ? jEnter : null;
    jEnter = null;
    const anims = jAnims; jAnims = [];
    jDone(anims, fn);
  };
  jdlg.querySelector("#judgex-close").addEventListener("click", () => closeJudge(true));
  jdlg.addEventListener("cancel", (e) => { e.preventDefault(); closeJudge(true); });
  jdlg.querySelector("#judgex-go").addEventListener("click", async () => {
    if (jBusy) return;
    const code = jdlg.querySelector('[name="jcode"]').value;
    if (!code) { jmsg("请填写判定码", 1); return; }
    jBusy = true;
    jmsg("判定中…");
    try {
      const r = await fetch("publish/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const j = await r.json();
      if (!r.ok) { jmsg(j.error || "判定失败", 1); jBusy = false; return; }
      role = "member";
      joinBtn.hidden = true;
      syncEntry(false);
      jBusy = false;
      const fn = jEnter; jEnter = null;
      const anims = jAnims; jAnims = [];
      jDone(anims, fn);
    } catch (err) {
      jmsg("网络错误：" + err, 1);
      jBusy = false;
    }
  });
  // 供 guide.js 在 KING STUDIO 标志被点两下时调用；返回 true 表示已弹出判定
  window.mcRoleAsk = () => {
    if (isPages || role === "member" || jdlg.open) return false;
    openJudge(null);
    return true;
  };
  syncEntry(true);
  // 刷新/新标签页恢复成员态：服务端验 pub_member Cookie（verify 成功时下发）；
  // 恢复走与判定成功完全相同的三步（role/藏加群/同步槽位），保证 UI 状态一致；Pages 无后端直接跳过
  if (!isPages) fetch("publish/api/whoami").then(r => r.json()).then(j => {
    if (j && j.member && role !== "member") { role = "member"; joinBtn.hidden = true; syncEntry(true); }
  }).catch(() => {});
  const gotoPublish = () => {
    if (location.hostname.endsWith("github.io")) return;
    if (studioVisible()) open();
    else { location.hash = "#studio"; setTimeout(open, 800); }
  };
  if (location.hash === "#publish") gotoPublish();
  window.addEventListener("hashchange", () => { if (location.hash === "#publish") gotoPublish(); });
  let kindAnim = null;
  dlg.querySelectorAll(".pubx-tabs button").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.k;
    if (k === KIND) return;
    const oldG = dlg.querySelector('[data-g="' + KIND + '"]');
    const newG = dlg.querySelector('[data-g="' + k + '"]');
    KIND = k;
    dlg.querySelectorAll(".pubx-tabs button").forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
    dlg.querySelectorAll("[data-g]").forEach((g) => {
      const on = g.dataset.g === KIND;
      g.querySelectorAll("input,select,textarea").forEach((i) => { i.disabled = !on; });
    });
    msg("");
    if (moReduce.matches) {
      dlg.querySelectorAll("[data-g]").forEach((g) => g.classList.toggle("pubx-hide", g.dataset.g !== KIND));
      return;
    }
    if (kindAnim) { kindAnim.forEach((a) => a.cancel()); kindAnim = null; }
    dlg.querySelectorAll("[data-g]").forEach((g) => {
      if (g !== oldG && g !== newG) g.classList.add("pubx-hide");
      g.style.position = g.style.top = g.style.left = g.style.right = "";
    });
    // 内容随页签位置左右滑动：往右切旧左出新高右入，往左切反向
    const dir = Math.sign(ORDER[k] - ORDER[oldG.dataset.g]) || 1;
    const x = 28 * dir;
    const body = dlg.querySelector(".pubx-body");
    const h0 = dlg.getBoundingClientRect().height;
    // 退场组脱离文档流叠在原地淡出，避免两组同时占位把弹窗顶高一下
    oldG.classList.remove("pubx-hide");
    oldG.style.position = "absolute";
    oldG.style.top = "0"; oldG.style.left = "0"; oldG.style.right = "0";
    const out = oldG.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: (-x) + "px 0" }], { duration: 190, easing: "ease-in", fill: "forwards" });
    out.finished.then(() => {
      oldG.classList.add("pubx-hide");
      oldG.style.position = oldG.style.top = oldG.style.left = oldG.style.right = "";
      out.cancel();
    }).catch(() => oldG.classList.add("pubx-hide"));
    newG.classList.remove("pubx-hide");
    body.scrollTop = 0;
    const h1 = dlg.getBoundingClientRect().height;
    if (Math.abs(h1 - h0) > 1 && !moReduce.matches) {
      dlg.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 260, easing: MO_EASE });
    }
    const inn = newG.animate([{ opacity: 0, translate: x + "px 0" }, { opacity: 1, translate: "0 0" }], { duration: 320, easing: MO_EASE, fill: "both" });
    inn.updatePlaybackRate(1.25);
    inn.finished.then(() => inn.cancel()).catch(() => {});
    placeInd(b, true);
    kindAnim = [out, inn];
  }));
  dlg.querySelectorAll('[data-g="video"] input,[data-g="video"] select,[data-g="video"] textarea,[data-g="ann"] input,[data-g="ann"] select,[data-g="ann"] textarea').forEach((i) => { i.disabled = true; });

  $("#pubx-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const go = $("#pubx-go");
    go.disabled = true;
    msg("提交中…");
    const fd = new FormData();
    fd.append("kind", KIND);
    dlg.querySelectorAll('[data-g="' + KIND + '"] input,[data-g="' + KIND + '"] select,[data-g="' + KIND + '"] textarea').forEach((i) => {
      if (i.type === "file") { if (i.files[0]) fd.append("file", i.files[0]); }
      else fd.append(i.name, i.value);
    });
    fd.append("code", dlg.querySelector('[name="code"]').value);
    try {
      const r = await fetch("publish/api/submit", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) { msg(j.error || "发布失败", 1); go.disabled = false; return; }
      const done = () => {
        const keyTip = j.ekey ? '<br>作品密钥：<strong>' + j.ekey + '</strong>（修改/删除凭据，请保存）<button type="button" data-copykey="' + j.ekey + '">复制</button>' : "";
        msg('发布成功，首页已再生成。<button type="button" onclick="location.reload()">刷新查看</button>' + keyTip);
        go.disabled = false;
        $("#pubx-form").reset();
      };
      if (j.status === "processing") {
        msg("已受理，视频转码中（通常几十秒到几分钟）…");
        const slug = j.slug;
        const tick = async () => {
          const s = await (await fetch("publish/api/status?slug=" + encodeURIComponent(slug))).json();
          if (s.status === "ready") done();
          else if (s.status === "error") { msg("转码失败，请联系管理员查看日志", 1); go.disabled = false; }
          else setTimeout(tick, 4000);
        };
        setTimeout(tick, 4000);
      } else done();
    } catch (err) {
      msg("网络错误：" + err, 1);
      go.disabled = false;
    }
  });

  // ---- 作品修改/删除：内部人员见视频卡右上角"修改"；作品密钥或站长通用密钥解锁 ----
  // syncEditBtns：给三类目标挂"修改"按钮——视频(data-video 取 slug)/图文(href 取 slug)/公告(data-ann JSON 取 slug)。
  // :scope > 只认直接子级，防嵌套误挂；公告按钮 click 必须 stopPropagation+preventDefault，
  //   否则会冒泡触发 guide.js 的公告正文弹窗。成员态变化/路由变化时统一重算显隐。
  function syncEditBtns() {
    const vis = role === "member" && !isPages;
    const shown = [];
    const targets = [];
    document.querySelectorAll(".work-list button.work-open[data-video]").forEach((b) => {
      const li = b.closest("li.work-card");
      const m = (b.dataset.video || "").match(/assets\/works\/([^/]+)\//);
      if (li && m) targets.push([li, m[1], false]);
    });
    document.querySelectorAll('.work-list a.work-open[href*="assets/works/"]').forEach((a) => {
      const li = a.closest("li.work-card");
      const m = (a.getAttribute("href") || "").match(/assets\/works\/([^/]+)\.webp/);
      if (li && m) targets.push([li, m[1], false]);
    });
    document.querySelectorAll("article.announcement-slide[data-ann], li.past-item[data-ann]").forEach((el) => {
      let slug = "";
      try { slug = JSON.parse(el.dataset.ann).slug || ""; } catch (e) {}
      if (slug) targets.push([el, slug, true]);
    });
    targets.forEach(([el, slug, stop]) => {
      let btn = el.querySelector(":scope > .work-edit-btn");
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "work-edit-btn";
        btn.textContent = "修改";
        btn.hidden = true;
        el.appendChild(btn);
        btn.addEventListener("click", (ev) => {
          if (stop) { ev.stopPropagation(); ev.preventDefault(); }
          openEdit(el, btn.dataset.slug);
        });
      }
      btn.dataset.slug = slug;
      const t = el.querySelector(".work-title, h2, h3");
      btn.setAttribute("aria-label", "修改：" + (t ? t.textContent : ""));
      if (vis && btn.hidden) { btn.hidden = false; shown.push(btn); }
      else if (!vis && !btn.hidden) btn.hidden = true;
    });
    if (shown.length && !moReduce.matches) moEnter(shown, 420, 320, 60);
  }
  // editx 两步式：第一步只有密钥+解锁（data-e=key/foot-key）；解锁成功滑到表单步(data-e=form/foot-form)。
  // 表单按 kind 显示对应 data-ef 组：video=作者/链接/备注；artwork=仅署名小字；ann=角标/版式/摘要/正文/日期。
  const edlg = document.createElement("dialog");
  edlg.className = "work-dialog pubx editx";
  edlg.setAttribute("aria-label", "修改作品");
  edlg.innerHTML = `
  <div class="player-header"><h2>修改作品</h2><button type="button" class="player-close" id="editx-close">关闭</button></div>
  <div class="pubx-body">
    <div data-e="key">
      <label>作品密钥 *</label><input name="ekey" type="password" required autocomplete="off">
    </div>
    <div data-e="form" class="pubx-hide">
      <label>标题</label><input name="etitle">
      <div data-ef="video">
        <div class="pubx-row">
          <div><label>作者名</label><input name="eauthor"></div>
          <div><label>作者主页链接</label><input name="eauthor_url"></div>
        </div>
        <label>作品链接</label><input name="esource_url">
        <label>特别备注</label><textarea name="enote" rows="2"></textarea>
      </div>
      <div data-ef="artwork" class="pubx-hide">
        <label>署名 / 活动行</label><input name="emeta">
      </div>
      <div data-ef="ann" class="pubx-hide">
        <div class="pubx-row">
          <div><label>角标</label><input name="emeta2"></div>
          <div><label>版式</label><select name="evariant"><option value="news">news</option></select></div>
        </div>
        <label>摘要正文</label><textarea name="enote3" rows="2"></textarea>
        <label>正文（成员点公告查看）</label><textarea name="ebody" rows="4"></textarea>
        <div class="pubx-row">
          <div><label>生效日期（留空＝立即）</label><input name="estart" type="date"></div>
          <div><label>失效日期（留空＝长期）</label><input name="eend" type="date"></div>
        </div>
      </div>
      <!-- 优秀认证：解锁后可见；v42 点按钮弹出独立小弹窗输认证码（双凭据服务端校验），不再内联展开 -->
      <div class="editx-cert">
        <button type="button" class="pubx-go" id="editx-cert">优秀认证</button>
        <div id="editx-cert-msg"></div>
      </div>
    </div>
  </div>
  <div class="pubx-foot">
    <div data-e="foot-key"><button type="button" class="pubx-go" id="editx-unlock">解锁</button></div>
    <div data-e="foot-form" class="editx-foot pubx-hide">
      <button type="button" class="pubx-go" id="editx-save">保存修改</button>
      <button type="button" class="pubx-go danger" id="editx-del">删除作品</button>
    </div>
    <div id="editx-msg"></div>
  </div>`;
  document.body.appendChild(edlg);
  const e$ = (s) => edlg.querySelector(s);
  const emsg = (t, err) => { e$("#editx-msg").innerHTML = t ? '<div class="pubx-msg' + (err ? " err" : "") + '">' + t + "</div>" : ""; };
  let eAnims = [], eBusy = false, eSlug = "", eLi = null, eKey = "", eArmed = 0, eKind = "video";
  const openEdit = (li, slug) => {
    if (edlg.open || role !== "member") return;
    eSlug = slug; eLi = li; eKey = ""; eArmed = 0;
    e$("#editx-del").textContent = "删除作品";
    edlg.querySelectorAll("[data-e]").forEach((g) => g.classList.toggle("pubx-hide", g.dataset.e !== "key" && g.dataset.e !== "foot-key"));
    e$('[name="ekey"]').value = "";
    ["etitle", "eauthor", "eauthor_url", "esource_url", "enote", "emeta", "emeta2", "evariant", "enote3", "ebody", "estart", "eend"].forEach((n) => { e$('[name="' + n + '"]').value = ""; });
    eFeatured = 0;
    // v47：认证入口默认隐藏，解锁后按 kind 决定是否出现（公告永远无优秀认证）
    certWrap.classList.add("pubx-hide");
    certBtn.classList.add("pubx-hide");
    certMsg(""); syncCertBtn();
    cAnims.forEach((a) => a.cancel()); cAnims = []; cBusy = false;
    if (cdlg.open) cdlg.close();
    emsg("");
    edlg.showModal();
    eAnims = moEnter([edlg, edlg.querySelector(".player-header"), edlg.querySelector(".pubx-body"), edlg.querySelector(".pubx-foot")]);
    e$('[name="ekey"]').focus();
  };
  const closeEdit = () => {
    if (!edlg.open) return;
    cAnims.forEach((a) => a.cancel()); cAnims = []; cBusy = false;
    if (cdlg.open) cdlg.close();
    const anims = eAnims; eAnims = [];
    moExit(anims, () => { if (edlg.open) edlg.close(); });
  };
  e$("#editx-close").addEventListener("click", closeEdit);
  edlg.addEventListener("cancel", (e) => { e.preventDefault(); closeEdit(); });
  // ---- 优秀认证：修改解锁后点按钮弹出独立小弹窗（v42 取代 v36–v41 的内联展开/取消文案） ----
  // 流程：修改弹窗点"优秀认证"→小弹窗输认证码→确认→服务端 feature-cert 验作品密钥＋认证码→featured 落库＋regen。
  // 成功：小弹窗关闭回到修改弹窗，认证入口隐藏（v37），反馈留在修改弹窗；取消/关闭：只收小弹窗，不动修改态。公告整块隐藏。
  let eFeatured = 0;
  const certWrap = edlg.querySelector(".editx-cert");
  const certBtn = e$("#editx-cert");
  const certMsg = (t, err) => { e$("#editx-cert-msg").innerHTML = t ? '<div class="pubx-msg' + (err ? " err" : "") + '">' + t + "</div>" : ""; };
  const syncCertBtn = () => { certBtn.textContent = "优秀认证"; };
  const cdlg = document.createElement("dialog");
  cdlg.className = "work-dialog pubx certx";
  cdlg.setAttribute("aria-label", "优秀认证");
  cdlg.innerHTML = `
  <div class="player-header"><h2>优秀认证</h2><button type="button" class="player-close" id="certx-close">取消</button></div>
  <div class="pubx-body">
    <label>认证码 *</label><input name="ccert" type="password" autocomplete="off">
  </div>
  <div class="pubx-foot">
    <button type="button" class="pubx-go" id="certx-go">确认认证</button>
    <div id="certx-msg"></div>
  </div>`;
  document.body.appendChild(cdlg);
  const c$ = (s) => cdlg.querySelector(s);
  const cmsg = (t, err) => { c$("#certx-msg").innerHTML = t ? '<div class="pubx-msg' + (err ? " err" : "") + '">' + t + "</div>" : ""; };
  let cAnims = [], cBusy = false;
  const openCert = () => {
    if (cdlg.open || !eKey) return;
    c$('[name="ccert"]').value = ""; cmsg("");
    cdlg.showModal();
    cAnims = moEnter([cdlg, cdlg.querySelector(".player-header"), cdlg.querySelector(".pubx-body"), cdlg.querySelector(".pubx-foot")]);
    c$('[name="ccert"]').focus();
  };
  const closeCert = () => {
    if (!cdlg.open) return;
    const anims = cAnims; cAnims = [];
    moExit(anims, () => { if (cdlg.open) cdlg.close(); });
  };
  c$("#certx-close").addEventListener("click", closeCert);
  cdlg.addEventListener("cancel", (e) => { e.preventDefault(); closeCert(); });
  certBtn.addEventListener("click", () => { if (!eBusy) openCert(); });
  c$("#certx-go").addEventListener("click", async () => {
    if (cBusy || !eKey) return;
    const code = c$('[name="ccert"]').value;
    if (!code) { cmsg("请填写认证码", 1); return; }
    cBusy = true; cmsg("认证中…");
    try {
      const r = await fetch("publish/api/feature-cert", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: eSlug, key: eKey, code, featured: eFeatured ? 0 : 1 }) });
      const j = await r.json();
      if (!r.ok) { cmsg(j.error || "认证失败", 1); cBusy = false; return; }
      eFeatured = j.featured ? 1 : 0;
      if (eLi) {
        eLi.dataset.featured = eFeatured ? "1" : "0";
        if (window.mcWorksRefresh) window.mcWorksRefresh();
      }
      c$('[name="ccert"]').value = "";
      closeCert();
      certBtn.classList.toggle("pubx-hide", !!eFeatured);
      certMsg(eFeatured ? "已认证，作品移入优秀作品。" : "已取消认证，作品移出优秀作品。");
      cBusy = false;
    } catch (err) { cmsg("网络错误：" + err, 1); cBusy = false; }
  });
  // 跨路由强制收弹窗：guide.js 的 showRoute 在每次路由落地前统一调用。
  //   后退/前进跨路由时不播退出动画：取消全部进行中动画、复位 busy/enter 回调、三个弹窗直接 close，
  //   杜绝"半动画卡死／旧状态残留导致弹窗关不掉"；下次 open 会重建动画与表单初值，无副作用。
  window.mcDialogsReset = () => {
    pubAnims.forEach((a) => a.cancel()); pubAnims = [];
    jAnims.forEach((a) => a.cancel()); jAnims = []; jEnter = null; jBusy = false;
    eAnims.forEach((a) => a.cancel()); eAnims = []; eBusy = false;
    cAnims.forEach((a) => a.cancel()); cAnims = []; cBusy = false;
    certMsg(""); syncCertBtn();
    if (dlg.open) dlg.close();
    if (jdlg.open) jdlg.close();
    if (edlg.open) edlg.close();
    if (cdlg.open) cdlg.close();
  };
  // 密钥步→表单步：与发布台页签同款左右滑＋高度 glide
  const eSlide = (toForm) => {
    const oldG = edlg.querySelector(toForm ? '[data-e="key"]' : '[data-e="form"]');
    const newG = edlg.querySelector(toForm ? '[data-e="form"]' : '[data-e="key"]');
    const oldF = edlg.querySelector(toForm ? '[data-e="foot-key"]' : '[data-e="foot-form"]');
    const newF = edlg.querySelector(toForm ? '[data-e="foot-form"]' : '[data-e="foot-key"]');
    oldF.classList.add("pubx-hide"); newF.classList.remove("pubx-hide");
    if (moReduce.matches) { oldG.classList.add("pubx-hide"); newG.classList.remove("pubx-hide"); return; }
    const body = edlg.querySelector(".pubx-body");
    const h0 = edlg.getBoundingClientRect().height;
    oldG.classList.remove("pubx-hide");
    oldG.style.position = "absolute"; oldG.style.top = "0"; oldG.style.left = "0"; oldG.style.right = "0";
    const x = toForm ? 28 : -28;
    const out = oldG.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: (-x) + "px 0" }], { duration: 190, easing: "ease-in", fill: "forwards" });
    out.finished.then(() => { oldG.classList.add("pubx-hide"); oldG.style.position = oldG.style.top = oldG.style.left = oldG.style.right = ""; out.cancel(); }).catch(() => oldG.classList.add("pubx-hide"));
    newG.classList.remove("pubx-hide");
    body.scrollTop = 0;
    const h1 = edlg.getBoundingClientRect().height;
    if (Math.abs(h1 - h0) > 1) edlg.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 260, easing: MO_EASE });
    const inn = newG.animate([{ opacity: 0, translate: x + "px 0" }, { opacity: 1, translate: "0 0" }], { duration: 320, easing: MO_EASE, fill: "both" });
    inn.updatePlaybackRate(1.25);
    inn.finished.then(() => inn.cancel()).catch(() => {});
  };
  e$("#editx-unlock").addEventListener("click", async () => {
    if (eBusy) return;
    const key = e$('[name="ekey"]').value;
    if (!key) { emsg("请填写作品密钥", 1); return; }
    eBusy = true; emsg("校验中…");
    try {
      const r = await fetch("publish/api/edit-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: eSlug, key }) });
      const j = await r.json();
      if (!r.ok) { emsg(j.error || "校验失败", 1); eBusy = false; return; }
      eKey = key; eKind = j.kind || "video";
      e$('[name="etitle"]').value = j.title || "";
      e$('[name="eauthor"]').value = j.author || "";
      e$('[name="eauthor_url"]').value = j.author_url || "";
      e$('[name="esource_url"]').value = j.source_url || "";
      e$('[name="enote"]').value = j.note || "";
      e$('[name="emeta"]').value = j.meta || "";
      e$('[name="emeta2"]').value = j.meta || "";
      e$('[name="evariant"]').value = j.variant || "news";
      e$('[name="enote3"]').value = j.note || "";
      e$('[name="ebody"]').value = j.body || "";
      e$('[name="estart"]').value = j.start || "";
      e$('[name="eend"]').value = j.end || "";
      eFeatured = j.featured ? 1 : 0; syncCertBtn();
      certWrap.classList.toggle("pubx-hide", eKind === "ann");
      // 已认证的作品不再出现认证入口（用户要求：点过优秀认证后该 UI 消失）；误认证需移出时由站长库内处理；公告无认证
      certBtn.classList.toggle("pubx-hide", eKind === "ann" || !!j.featured);
      edlg.querySelectorAll("[data-ef]").forEach((g) => g.classList.toggle("pubx-hide", g.dataset.ef !== eKind));
      emsg("");
      eSlide(true);
      eBusy = false;
      e$('[name="etitle"]').focus();
    } catch (err) { emsg("网络错误：" + err, 1); eBusy = false; }
  });
  const patchCard = (f) => {
    // 保存后就地补丁当前卡片 DOM（本人立即看见）；服务器同时 regen，其他成员刷新即见。
    // ann 需回写 data-ann JSON（正文弹窗读它）；artwork 只 patch 标题+meta；video patch 链接/备注。
    if (!eLi) return;
    const t = eLi.querySelector(".work-title");
    if (t) t.textContent = f.title;
    if (eKind === "ann") {
      let p = {};
      try { p = JSON.parse(eLi.dataset.ann); } catch (e) {}
      p.title = f.title; p.label = f.meta || p.label || "公告";
      p.note = f.note; p.body = f.body;
      p.dates = [f.start, f.end].filter(Boolean).join(" ~ ") || "长期";
      eLi.dataset.ann = JSON.stringify(p);
      const h = eLi.querySelector("h2, h3");
      if (h) h.textContent = f.title;
      const d = eLi.querySelector(".past-item-dates");
      if (d) d.textContent = p.dates;
      // v48：摘要行就地同步（改摘要本人立即看见；空摘要摘行）
      const n = eLi.querySelector(".announcement-note, .past-item-note");
      if (f.note) {
        if (n) n.textContent = f.note;
        else {
          const np = document.createElement("p");
          np.className = eLi.classList.contains("past-item") ? "past-item-note" : "announcement-note";
          np.textContent = f.note;
          (eLi.querySelector(".past-item-dates") || eLi.querySelector("h2, h3")).after(np);
        }
      } else if (n) n.remove();
      const eb0 = eLi.querySelector(".work-edit-btn");
      if (eb0) eb0.setAttribute("aria-label", "修改：" + f.title);
      return;
    }
    if (eKind === "artwork") {
      const m = eLi.querySelector(".work-meta");
      if (m) m.textContent = f.meta || "";
      const eb0 = eLi.querySelector(".work-edit-btn");
      if (eb0) eb0.setAttribute("aria-label", "修改：" + f.title);
      return;
    }
    const meta = eLi.querySelector(".work-meta");
    const links = eLi.querySelectorAll(".work-links a");
    if (links[0]) { links[0].href = f.author_url || "#"; links[0].setAttribute("aria-label", "作者：" + (f.author || "") + "的哔哩哔哩主页"); }
    if (links[1]) { links[1].href = f.source_url || "#"; links[1].setAttribute("aria-label", "作品：在哔哩哔哩观看《" + f.title + "》"); }
    let note = eLi.querySelector(".work-note");
    if (f.note) {
      if (!note) {
        note = document.createElement("p");
        note.className = "work-note";
        (meta || t).after(note);
      }
      note.textContent = f.note;
    } else if (note) note.remove();
    const eb = eLi.querySelector(".work-edit-btn");
    if (eb) eb.setAttribute("aria-label", "修改：" + f.title);
  };
  e$("#editx-save").addEventListener("click", async () => {
    if (eBusy || !eKey) return;
    eBusy = true; emsg("保存中…");
    const payload = { slug: eSlug, key: eKey, title: e$('[name="etitle"]').value };
    if (eKind === "video") Object.assign(payload, { author: e$('[name="eauthor"]').value, author_url: e$('[name="eauthor_url"]').value, source_url: e$('[name="esource_url"]').value, note: e$('[name="enote"]').value });
    else if (eKind === "artwork") Object.assign(payload, { meta: e$('[name="emeta"]').value });
    else if (eKind === "ann") Object.assign(payload, { meta: e$('[name="emeta2"]').value, variant: e$('[name="evariant"]').value, note: e$('[name="enote3"]').value, body: e$('[name="ebody"]').value, start: e$('[name="estart"]').value, end: e$('[name="eend"]').value });
    try {
      const r = await fetch("publish/api/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!r.ok) { emsg(j.error || "保存失败", 1); eBusy = false; return; }
      patchCard(payload);
      emsg("已保存，首页已再生成；其他成员刷新即见。");
      eBusy = false;
    } catch (err) { emsg("网络错误：" + err, 1); eBusy = false; }
  });
  e$("#editx-del").addEventListener("click", async () => {
    // 删除二次确认：首点变"确认删除？"并 4s 自动复位；再点才真删（服务器连媒体文件一起删）
    if (eBusy || !eKey) return;
    const btn = e$("#editx-del");
    if (!eArmed) {
      eArmed = setTimeout(() => { eArmed = 0; btn.textContent = "删除作品"; }, 4000);
      btn.textContent = "确认删除？";
      emsg("删除会同时移除视频/图片文件，再点一次确认。", 1);
      return;
    }
    clearTimeout(eArmed); eArmed = 0; btn.textContent = "删除作品";
    eBusy = true; emsg("删除中…");
    try {
      const r = await fetch("publish/api/item-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: eSlug, key: eKey }) });
      const j = await r.json();
      if (!r.ok) { emsg(j.error || "删除失败", 1); eBusy = false; return; }
      const li = eLi; eLi = null;
      const anims = eAnims; eAnims = [];
      moExit(anims, () => { if (edlg.open) edlg.close(); });
      if (li) {
        if (moReduce.matches) li.remove();
        else {
          const a = li.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 -14px" }], { duration: 240, easing: "ease-in", fill: "forwards" });
          a.finished.then(() => li.remove()).catch(() => li.remove());
        }
      }
      eBusy = false;
    } catch (err) { emsg("网络错误：" + err, 1); eBusy = false; }
  });
})();