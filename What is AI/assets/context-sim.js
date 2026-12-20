/* Context window simulator. A scripted conversation is added one message at a time to a
   small context window. When it overflows, the oldest messages are dropped ("first in,
   first out", as chat apps can do) or, in "summarize" mode, folded into a short summary
   (like compaction). A final probe question shows what the model can and can't answer
   with what's left in the window.
   Usage:
     <div id="ctx"></div>
     <script src="../assets/context-sim.js"></script>
     <script>
       ContextSim.mount("#ctx", {
         budget: 60,                                   // toy token budget
         messages: [ { role: "user", text: "...", tokens: 12, key: true }, ... ],
         summary: { text: "Summary: ...", tokens: 8 },  // used in summarize mode
         probe: { text: "Final question", tokens: 6,
                  withKey: "Answer if a key message (or the summary) is still visible",
                  withoutKey: "Answer if it has been dropped" }
       });
     </script> */

(function () {
  const css = `
  .cx { background: var(--panel); border: 1px solid var(--rule); border-radius: 6px; padding: 1.1rem 1.3rem; margin: 1.6rem 0; font-family: var(--sans); }
  .cx-meter { display: flex; align-items: center; gap: 0.7rem; font-size: 0.82rem; margin-bottom: 0.8rem; }
  .cx-bar { flex: 1; height: 0.9rem; background: #e4e1d3; border-radius: 2px; overflow: hidden; }
  .cx-fill { height: 100%; background: var(--ink); transition: width 0.25s, background 0.25s; }
  .cx-fill.full { background: var(--accent); }
  .cx-log { display: grid; gap: 0.35rem; max-height: 22rem; overflow-y: auto; }
  .cx-msg { font-family: var(--serif); font-size: 0.95rem; line-height: 1.4; padding: 0.45rem 0.7rem; border-radius: 6px; background: #fff; border: 1px solid var(--rule); }
  .cx-msg.assistant { background: #f0efe6; }
  .cx-msg .cx-who { display: block; font-family: var(--sans); font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
  .cx-msg .cx-tok { float: right; font-family: var(--sans); font-size: 0.68rem; color: var(--muted); }
  .cx-msg.key { border-left: 3px solid var(--accent); }
  .cx-msg.dropped { opacity: 0.35; text-decoration: line-through; text-decoration-color: var(--bad); }
  .cx-msg.summary { border-style: dashed; font-style: italic; }
  .cx-msg.probe-answer { border-color: var(--ink); }
  .cx-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin-top: 1rem; font-size: 0.85rem; }
  .cx-status { font-size: 0.85rem; color: var(--muted); margin-top: 0.6rem; min-height: 1.3em; }
  `;
  if (!document.getElementById("cx-css")) {
    const s = document.createElement("style");
    s.id = "cx-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function mount(selector, cfg) {
    const root = document.querySelector(selector);
    let shown, mode, summarized, probed;

    root.innerHTML = `
      <div class="cx">
        <div class="cx-meter"><span>Context window</span><div class="cx-bar"><div class="cx-fill"></div></div><span class="cx-count"></span></div>
        <div class="cx-log"></div>
        <div class="cx-status"></div>
        <div class="cx-controls no-print">
          <button class="btn cx-next" type="button">Next message</button>
          <button class="btn ghost cx-probe" type="button">Ask the final question</button>
          <label>When full: <select class="cx-mode"><option value="fifo">drop oldest messages</option><option value="summary">summarize old messages</option></select></label>
          <button class="btn ghost cx-reset" type="button">Restart</button>
        </div>
        <div class="cx-status" style="font-size:0.78rem">Toy numbers: a window of ${cfg.budget} tokens. Real windows hold hundreds of thousands to a million tokens, but the behaviour is the same.</div>
      </div>`;

    const log = root.querySelector(".cx-log");
    const fill = root.querySelector(".cx-fill");
    const count = root.querySelector(".cx-count");
    const status = root.querySelector(".cx-status");
    const sel = root.querySelector(".cx-mode");

    function reset() {
      shown = 0;
      summarized = false;
      probed = false;
      mode = sel.value;
      render();
      status.textContent = "Empty window. Press “Next message”.";
    }

    // Work out which of the first `shown` messages still fit, newest first.
    function visible(extraTokens) {
      const msgs = cfg.messages.slice(0, shown).map((m, i) => ({ ...m, i }));
      let budget = cfg.budget - (extraTokens || 0);
      let used = 0;
      const keep = new Set();
      for (let k = msgs.length - 1; k >= 0; k--) {
        if (used + msgs[k].tokens <= budget) { used += msgs[k].tokens; keep.add(msgs[k].i); }
        else break;
      }
      const droppedAny = keep.size < msgs.length;
      let summaryUsed = false;
      if (droppedAny && mode === "summary") {
        // Make room for the summary by dropping more of the oldest kept messages if needed.
        while (used + cfg.summary.tokens > budget && keep.size) {
          const oldest = Math.min(...keep);
          used -= cfg.messages[oldest].tokens;
          keep.delete(oldest);
        }
        used += cfg.summary.tokens;
        summaryUsed = true;
      }
      return { keep, used, droppedAny, summaryUsed };
    }

    function render() {
      const extra = probed ? cfg.probe.tokens : 0;
      const v = visible(extra);
      const total = v.used + extra;
      fill.style.width = Math.min(100, (total / cfg.budget) * 100) + "%";
      fill.classList.toggle("full", v.droppedAny);
      count.textContent = `${total} / ${cfg.budget}`;
      let html = "";
      if (v.summaryUsed) html += `<div class="cx-msg summary"><span class="cx-who">Summary of earlier messages<span class="cx-tok">${cfg.summary.tokens} tok</span></span>${cfg.summary.text}</div>`;
      cfg.messages.slice(0, shown).forEach((m, i) => {
        const dropped = !v.keep.has(i);
        html += `<div class="cx-msg ${m.role}${m.key ? " key" : ""}${dropped ? " dropped" : ""}"><span class="cx-who">${m.role === "user" ? "User" : "Assistant"}${dropped ? (v.summaryUsed ? " · summarized" : " · dropped from the window") : ""}<span class="cx-tok">${m.tokens} tok</span></span>${m.text}</div>`;
      });
      if (probed) {
        const keyVisible = cfg.messages.some((m, i) => m.key && i < shown && v.keep.has(i)) || v.summaryUsed;
        html += `<div class="cx-msg user"><span class="cx-who">User<span class="cx-tok">${cfg.probe.tokens} tok</span></span>${cfg.probe.text}</div>`;
        html += `<div class="cx-msg assistant probe-answer"><span class="cx-who">Assistant</span>${keyVisible ? cfg.probe.withKey : cfg.probe.withoutKey}</div>`;
        status.innerHTML = keyVisible
          ? "The key fact was still in the window (or in the summary), so the model could use it."
          : "<strong>The key fact (red border) had left the window.</strong> The model isn't being careless. It simply can't see that message any more.";
      }
      log.innerHTML = html;
      log.scrollTop = log.scrollHeight;
      return v;
    }

    root.querySelector(".cx-next").addEventListener("click", () => {
      if (probed) return;
      if (shown >= cfg.messages.length) { status.textContent = "That's the whole conversation. Now ask the final question."; return; }
      shown++;
      const v = render();
      const keyDropped = cfg.messages.some((m, i) => m.key && i < shown && !v.keep.has(i));
      status.textContent = v.droppedAny
        ? (v.summaryUsed ? "The window is full. Older messages were folded into a short summary." : "The window is full. The oldest messages no longer fit, so they were dropped.") + (keyDropped && !v.summaryUsed ? " Including the key fact!" : "")
        : `The whole conversation so far is re-sent to the model on every turn. ${cfg.budget - v.used} tokens free.`;
    });
    root.querySelector(".cx-probe").addEventListener("click", () => {
      if (shown === 0) { status.textContent = "Add some messages first."; return; }
      probed = true;
      render();
    });
    root.querySelector(".cx-reset").addEventListener("click", reset);
    sel.addEventListener("change", reset);
    reset();
  }

  window.ContextSim = { mount };
})();
