// 漫研社发布日期选择器：点选日历而非手输（工作室夏季纸白视觉，零依赖）
// 用法：给 input 加 data-pubdate 属性即自动接管；或 window.pubDateAttach(input)
(function () {
  const CSS = `
  .pd-wrap{position:relative;display:block}
  .pd-wrap .pd-input{cursor:pointer;padding-right:38px}
  .pd-open{position:absolute;right:6px;top:50%;translate:0 -50%;width:28px;height:28px;border:0;border-radius:7px;cursor:pointer;background:#e9f8ff;color:#1962a9;display:grid;place-items:center;padding:0}
  .pd-open:hover{background:#d3f0ff}
  .pd-open[disabled]{opacity:.45;cursor:default}
  .pd-panel{position:absolute;top:calc(100% + 6px);left:0;z-index:80;width:272px;box-sizing:border-box;padding:10px 10px 8px;background:#fbfdff;border:2px solid #b9ddeb;border-radius:12px;box-shadow:0 4px 0 #153b6022,0 14px 30px #27465d33}
  .pd-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
  .pd-head b{color:#153b60;font-size:.92rem}
  .pd-nav{border:1px solid #b9ddeb;background:#fff;color:#1962a9;width:26px;height:26px;border-radius:7px;cursor:pointer;font-size:14px;line-height:1;padding:0}
  .pd-nav:hover{background:#e9f8ff}
  .pd-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
  .pd-wd{color:#496781;font-size:.72rem;text-align:center;padding:3px 0;font-weight:700}
  .pd-day{border:0;background:transparent;color:#153b60;height:30px;border-radius:8px;cursor:pointer;font:inherit;font-size:.85rem;padding:0}
  .pd-day:hover{background:#e9f8ff}
  .pd-day.out{color:#a9bfd0}
  .pd-day.today{box-shadow:inset 0 0 0 2px #1962a9}
  .pd-day.sel{background:#1962a9;color:#fff;font-weight:800}
  .pd-foot{display:flex;gap:6px;margin-top:8px}
  .pd-foot button{flex:1;border:1px solid #b9ddeb;border-radius:8px;padding:6px 0;cursor:pointer;font:inherit;font-size:.8rem;font-weight:700;background:#fff;color:#153b60}
  .pd-foot button:hover{background:#e9f8ff}
  .pd-foot .pd-clear{color:#a12868;border-color:#f3c9dd;background:#fdeef5}
  `;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  const WD = ["一", "二", "三", "四", "五", "六", "日"];
  const p2 = (n) => String(n).padStart(2, "0");
  const fmt = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());

  function attach(input) {
    if (input.dataset.pdOn) return;
    input.dataset.pdOn = "1";
    const wrap = document.createElement("span");
    wrap.className = "pd-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.type = "text";
    input.readOnly = true;
    input.classList.add("pd-input");
    input.setAttribute("inputmode", "none");
    input.setAttribute("autocomplete", "off");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pd-open";
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="12" rx="2"/><path d="M1.5 6h13M5 1v3M11 1v3"/></svg>';
    btn.setAttribute("aria-label", "打开日历选择日期");
    wrap.appendChild(btn);

    let panel = null, view = null;
    const fire = () => { input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); };
    const close = () => {
      document.removeEventListener("pointerdown", outside, true);
      if (!panel) return;
      const p = panel; panel = null;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { p.remove(); return; }
      const a = p.animate([{ opacity: 1, translate: "none" }, { opacity: 0, translate: "0 -12px" }], { duration: 200, easing: "ease-in", fill: "forwards" });
      a.finished.then(() => p.remove()).catch(() => p.remove());
    };
    const outside = (e) => { if (panel && !panel.contains(e.target) && !wrap.contains(e.target)) close(); };

    function render() {
      const y = view.getFullYear(), m = view.getMonth();
      const today = fmt(new Date());
      const off = (new Date(y, m, 1).getDay() + 6) % 7;
      let cells = "";
      for (let i = 0; i < 42; i++) {
        const d = new Date(y, m, 1 - off + i);
        const v = fmt(d);
        const cls = "pd-day" + (d.getMonth() !== m ? " out" : "") + (v === today ? " today" : "") + (v === input.value ? " sel" : "");
        cells += '<button type="button" class="' + cls + '" data-d="' + v + '" aria-label="' + v + '"' + (v === input.value ? ' aria-pressed="true"' : "") + ">" + d.getDate() + "</button>";
      }
      panel.innerHTML =
        '<div class="pd-head"><button type="button" class="pd-nav" data-a="prev" aria-label="上一月">‹</button><b>' + y + "年" + (m + 1) + '月</b><button type="button" class="pd-nav" data-a="next" aria-label="下一月">›</button></div>' +
        '<div class="pd-grid">' + WD.map((w) => '<span class="pd-wd">' + w + "</span>").join("") + cells + "</div>" +
        '<div class="pd-foot"><button type="button" data-a="today">今天</button><button type="button" data-a="clear" class="pd-clear">清空</button><button type="button" data-a="close">收起</button></div>';
    }

    function open() {
      close();
      const base = input.value ? new Date(input.value + "T00:00:00") : new Date();
      view = new Date(base.getFullYear(), base.getMonth(), 1);
      panel = document.createElement("div");
      panel.className = "pd-panel";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "选择日期");
      wrap.appendChild(panel);
      const r = wrap.getBoundingClientRect();
      if (r.left + 276 > window.innerWidth - 8) { panel.style.left = "auto"; panel.style.right = "0"; }
      render();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const a = panel.animate([{ opacity: 0, translate: "0 -12px" }, { opacity: 1, translate: "0 2px", offset: .72 }, { opacity: 1, translate: "none" }], { duration: 320, easing: "cubic-bezier(.22,.72,.32,1)", fill: "both" });
        a.finished.then(() => a.cancel()).catch(() => {});
      }
      document.addEventListener("pointerdown", outside, true);
      panel.addEventListener("click", (e) => {
        const t = e.target.closest("[data-d],[data-a]");
        if (!t) return;
        if (t.dataset.d) { input.value = t.dataset.d; fire(); close(); input.focus(); return; }
        const a = t.dataset.a;
        if (a === "prev") view.setMonth(view.getMonth() - 1);
        else if (a === "next") view.setMonth(view.getMonth() + 1);
        else if (a === "today") { input.value = fmt(new Date()); fire(); close(); input.focus(); return; }
        else if (a === "clear") { input.value = ""; fire(); close(); input.focus(); return; }
        else { close(); input.focus(); return; }
        render();
      });
      panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); input.focus(); } });
    }

    const toggle = () => { if (input.disabled) return; panel ? close() : open(); };
    btn.addEventListener("click", toggle);
    input.addEventListener("click", toggle);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
    new MutationObserver(() => { btn.disabled = input.disabled; if (input.disabled) close(); }).observe(input, { attributes: true, attributeFilter: ["disabled"] });
    btn.disabled = input.disabled;
  }

  window.pubDateAttach = attach;
  const boot = () => document.querySelectorAll("input[data-pubdate]").forEach(attach);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();