/* Sequencing exercise: the learner clicks shuffled steps in the order they happen.
   A wrong click is flagged at once, and the learner tries again from that point.
   Usage:
     <div id="order"></div>
     <script src="../assets/order.js"></script>
     <script>
       Order.mount("#order", {
         steps: ["First", "Second", "Third"],   // in the CORRECT order; they are shown shuffled
         done: "Message shown when complete."
       });
     </script> */

(function () {
  const css = `
  .od { margin: 1rem 0; }
  .od-pool { display: grid; gap: 0.45rem; }
  .od-step { text-align: left; font-family: var(--serif); font-size: 1rem; background: #fff; color: var(--ink);
    border: 1px solid var(--rule); border-radius: 5px; padding: 0.55rem 0.8rem; cursor: pointer; }
  .od-step:hover:not([disabled]) { border-color: var(--ink); }
  .od-step.placed { background: var(--good-soft); border-color: var(--good); cursor: default; }
  .od-step.miss { animation: od-shake 0.3s; border-color: var(--bad); }
  .od-step .od-n { font-family: var(--sans); font-size: 0.75rem; color: var(--good); margin-right: 0.5rem; }
  @keyframes od-shake { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
  .od-msg { font-family: var(--sans); font-size: 0.9rem; margin-top: 0.6rem; min-height: 1.3em; }
  `;
  if (!document.getElementById("od-css")) {
    const s = document.createElement("style");
    s.id = "od-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function shuffle(a) {
    const b = a.slice();
    do {
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
      }
    } while (b.length > 1 && b.every((x, i) => x === a[i]));
    return b;
  }

  function mount(selector, cfg) {
    const root = document.querySelector(selector);
    root.innerHTML = `<div class="od"><div class="od-pool"></div><div class="od-msg"></div></div>`;
    const pool = root.querySelector(".od-pool");
    const msg = root.querySelector(".od-msg");
    let next = 0, misses = 0;

    shuffle(cfg.steps).forEach((text) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "od-step";
      b.textContent = text;
      b.addEventListener("click", () => {
        if (b.disabled) return;
        if (text === cfg.steps[next]) {
          next++;
          b.disabled = true;
          b.classList.add("placed");
          b.innerHTML = `<span class="od-n">${next}</span>${text}`;
          pool.appendChild(b); // move placed steps to the bottom in order
          const placed = [...pool.querySelectorAll(".placed")];
          const rest = [...pool.querySelectorAll(".od-step:not(.placed)")];
          placed.concat(rest).forEach((el) => pool.appendChild(el));
          msg.textContent = next === cfg.steps.length
            ? (misses === 0 ? "Perfect, first try. " : `Done, with ${misses} wrong click${misses > 1 ? "s" : ""}. `) + (cfg.done || "")
            : "";
        } else {
          misses++;
          b.classList.remove("miss");
          void b.offsetWidth;
          b.classList.add("miss");
          msg.textContent = `Not step ${next + 1}. Try another.`;
        }
      });
      pool.appendChild(b);
    });
  }

  window.Order = { mount };
})();
