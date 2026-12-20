/* Pairwise preference exercise: the learner sees a prompt and two responses, picks the
   better one, then sees the reasoning. Useful for "be the human labeler" (RLHF) lessons
   and any lesson that teaches judgement between two outputs.
   Usage:
     <div id="pick"></div>
     <script src="../assets/pick.js"></script>
     <script>
       Pick.mount("#pick", [
         { prompt: "User message", a: "Response A", b: "Response B", better: "a", why: "Reasoning." },
       ], { done: "Message shown after the last pair." });
     </script> */

(function () {
  const css = `
  .pk-item { margin: 1.2rem 0 1.8rem; }
  .pk-prompt { font-family: var(--sans); font-size: 0.85rem; color: var(--muted); margin-bottom: 0.3rem; }
  .pk-prompt strong { color: var(--ink); font-family: var(--serif); font-size: 1.05rem; font-weight: 400; }
  .pk-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; }
  @media (max-width: 640px) { .pk-pair { grid-template-columns: 1fr; } }
  .pk-card { text-align: left; font-family: var(--serif); font-size: 0.98rem; line-height: 1.45; background: #fff; color: var(--ink);
    border: 1px solid var(--rule); border-radius: 6px; padding: 0.7rem 0.9rem; cursor: pointer; }
  .pk-card:hover:not([disabled]) { border-color: var(--ink); }
  .pk-card .pk-tag { display: block; font-family: var(--sans); font-size: 0.7rem; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 0.3rem; }
  .pk-card.chosen-good { background: var(--good-soft); border-color: var(--good); }
  .pk-card.chosen-bad { background: var(--bad-soft); border-color: var(--bad); }
  .pk-card.preferred { box-shadow: inset 0 0 0 2px var(--good); }
  .pk-card[disabled] { cursor: default; }
  .pk-why { font-size: 0.95rem; margin-top: 0.55rem; padding: 0.5rem 0.8rem; border-left: 3px solid var(--rule); color: var(--muted); }
  .pk-done { font-family: var(--sans); font-size: 0.9rem; }
  `;
  if (!document.getElementById("pk-css")) {
    const s = document.createElement("style");
    s.id = "pk-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function mount(selector, items, opts) {
    opts = opts || {};
    const root = document.querySelector(selector);
    let answered = 0, agreed = 0;
    const done = document.createElement("div");
    done.className = "pk-done";

    items.forEach((it) => {
      const wrap = document.createElement("div");
      wrap.className = "pk-item";
      wrap.innerHTML = `<div class="pk-prompt">Prompt: <strong>${it.prompt}</strong></div>`;
      const pair = document.createElement("div");
      pair.className = "pk-pair";
      const why = document.createElement("div");

      ["a", "b"].forEach((side) => {
        const c = document.createElement("button");
        c.type = "button";
        c.className = "pk-card";
        c.dataset.side = side;
        c.innerHTML = `<span class="pk-tag">RESPONSE ${side.toUpperCase()}</span>${it[side]}`;
        c.addEventListener("click", () => {
          const good = side === it.better;
          pair.querySelectorAll("button").forEach((x) => {
            x.disabled = true;
            if (x.dataset.side === it.better) x.classList.add("preferred");
          });
          c.classList.add(good ? "chosen-good" : "chosen-bad");
          why.className = "pk-why";
          why.innerHTML = (good ? "<strong>Most labelers would agree.</strong> " : "<strong>Most labelers would pick the other one.</strong> ") + it.why;
          answered++;
          if (good) agreed++;
          if (answered === items.length && opts.done) done.innerHTML = `You agreed on ${agreed} / ${items.length}. ` + opts.done;
        });
        pair.appendChild(c);
      });

      wrap.appendChild(pair);
      wrap.appendChild(why);
      root.appendChild(wrap);
    });
    root.appendChild(done);
  }

  window.Pick = { mount };
})();
