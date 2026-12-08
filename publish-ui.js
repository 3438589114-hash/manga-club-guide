// 漫研社站内发布 UI（工作室夏季海风视觉）：右下角"发布"按钮 → 填表 + 发布码 → 自动发布
// 复用站点 .work-dialog / .player-header / .player-close / .work-tabs 既有样式
(function () {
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
  .pubx .player-header h2{font-weight:850}
  .pubx-sub{color:var(--summer-muted,#496781);font-size:.82rem;margin:2px 0 12px}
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
    .pubx-sub{margin:2px 0 8px}
  }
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
    // 反放前清掉 delay/endDelay：否则不可见的调度尾巴会让模态层多挡约0.8s点击
    for (const a of anims) { a.effect.updateTiming({ delay: 0, endDelay: 0 }); a.reverse(); a.updatePlaybackRate(-1); }
    Promise.all(anims.map((a) => a.finished)).then(done, done);
  }
  const dlg = document.createElement("dialog");
  dlg.className = "work-dialog pubx";
  dlg.setAttribute("aria-label", "站内发布台");
  dlg.innerHTML = `
  <div class="player-header"><h2>发布到漫研社</h2><button type="button" class="player-close" id="pubx-close">关闭</button></div>
  <p class="pubx-sub">内部灰测版本：发布内容仅供内部测试，请勿外传。</p>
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
  let pubAnims = [];
  const open = () => {
    if (dlg.open || role !== "member") return;
    dlg.showModal();
    pubAnims = moEnter([dlg, dlg.querySelector(".player-header"), dlg.querySelector(".pubx-sub"), dlg.querySelector(".pubx-tabs"), dlg.querySelector(".pubx-body"), dlg.querySelector(".pubx-foot")]);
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
  const isPages = location.hostname.endsWith("github.io");
  let role = "guest"; // 默认访客；判定码通过后升为 member
  const studioVisible = () => !column.hidden && !studioColumn.hidden && joinSec.hidden;
  // 发布入口：克隆试试吧的槽位与外观，仅内部人员可见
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
    if (!studioVisible() && dlg.open) { pubAnims.forEach((a) => a.cancel()); pubAnims = []; dlg.close(); }
  };
  new MutationObserver(syncEntry).observe(column, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(syncEntry).observe(studioColumn, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(syncEntry).observe(joinSec, { attributes: true, attributeFilter: ["hidden"] });
  // 身份判定：工作室卡片第二次点击弹出；关闭＝访客继续，填对判定码＝内部人员进入
  const jdlg = document.createElement("dialog");
  jdlg.className = "work-dialog pubx judgex";
  jdlg.setAttribute("aria-label", "身份判定");
  jdlg.innerHTML = `
  <div class="player-header"><h2>身份判定</h2><button type="button" class="player-close" id="judgex-close">关闭</button></div>
  <p class="pubx-sub">填写判定码以内部人员身份进入；关闭则继续以访客浏览。</p>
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
    jAnims = moEnter([jdlg, jdlg.querySelector(".player-header"), jdlg.querySelector(".pubx-sub"), jdlg.querySelector(".judgex-mid"), jdlg.querySelector(".pubx-foot")]);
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
      dlg.querySelector('[name="code"]').value = code;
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
        msg('发布成功，首页已再生成。<button type="button" onclick="location.reload()">刷新查看</button>');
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
})();