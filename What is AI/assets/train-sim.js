/* Training simulator: a toy "model" with one adjustable number (a dial) per candidate token.
   Each training example hides the last word; the model guesses; every dial is nudged so the
   true word becomes a bit more likely. This is genuine gradient descent on a softmax with
   cross-entropy loss, just with a handful of dials instead of billions.
   Usage:
     <div id="train"></div>
     <script src="../assets/train-sim.js"></script>
     <script>
       TrainSim.mount("#train", {
         prefix: "The cat sat on the",
         data: [[" mat", 45], [" floor", 20], ...],   // how often each ending appears in the "training text"
         lr: 0.3
       });
     </script> */

(function () {
  const css = `
  .ts { background: var(--panel); border: 1px solid var(--rule); border-radius: 6px; padding: 1.1rem 1.3rem; margin: 1.6rem 0; font-family: var(--sans); }
  .ts-example { font-family: var(--serif); font-size: 1.15rem; min-height: 1.6em; margin-bottom: 0.3rem; }
  .ts-example .hidden-word { color: var(--accent); border-bottom: 2px solid var(--accent); }
  .ts-verdict { font-size: 0.85rem; color: var(--muted); min-height: 1.3em; margin-bottom: 0.8rem; }
  .ts-row { display: grid; grid-template-columns: 6rem 1fr 3.2rem 4.2rem; align-items: center; gap: 0.5rem; font-size: 0.85rem; margin: 0.18rem 0; }
  .ts-head { display: grid; grid-template-columns: 6rem 1fr 3.2rem 4.2rem; gap: 0.5rem; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .ts-tok { font-family: var(--mono); white-space: pre; }
  .ts-bar { height: 0.85rem; background: #e4e1d3; border-radius: 2px; overflow: hidden; }
  .ts-fill { display: block; height: 100%; background: var(--ink); transition: width 0.2s; }
  .ts-row.hit .ts-fill { background: var(--accent); }
  .ts-pct { text-align: right; color: var(--muted); }
  .ts-dial { text-align: right; font-family: var(--mono); font-size: 0.78rem; color: var(--muted); }
  .ts-stats { display: flex; flex-wrap: wrap; gap: 1.5rem; margin-top: 0.9rem; font-size: 0.85rem; }
  .ts-stats strong { font-size: 1.05rem; color: var(--ink); }
  .ts-controls { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
  .ts-note { font-size: 0.78rem; color: var(--muted); margin-top: 0.8rem; }
  `;
  if (!document.getElementById("ts-css")) {
    const s = document.createElement("style");
    s.id = "ts-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function softmax(z) {
    const m = Math.max(...z);
    const e = z.map((v) => Math.exp(v - m));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / s);
  }

  function mount(selector, cfg) {
    const root = document.querySelector(selector);
    const toks = cfg.data.map((d) => d[0]);
    const weights = cfg.data.map((d) => d[1]);
    const wsum = weights.reduce((a, b) => a + b, 0);
    const lr = cfg.lr || 0.3;
    let dials, seen, recent;

    function reset() {
      // Real models start with random dials. Small random values give a near-flat, "clueless" guess.
      dials = toks.map(() => (Math.random() - 0.5) * 0.6);
      seen = 0;
      recent = [];
    }

    function drawExample() {
      let r = Math.random() * wsum;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r <= 0) return i;
      }
      return weights.length - 1;
    }

    root.innerHTML = `
      <div class="ts">
        <div class="ts-example"></div>
        <div class="ts-verdict"></div>
        <div class="ts-head"><span>Next word</span><span>Model's guess</span><span></span><span>Dial</span></div>
        <div class="ts-rows"></div>
        <div class="ts-stats">
          <span>Examples seen<br><strong class="ts-seen">0</strong></span>
          <span>Avg. probability given to the right word (last 20)<br><strong class="ts-acc">–</strong></span>
        </div>
        <div class="ts-controls no-print">
          <button class="btn ts-one" type="button">Train on 1 example</button>
          <button class="btn ghost ts-fifty" type="button">Train on 50 examples</button>
          <button class="btn ghost ts-reset" type="button">Start over (random dials)</button>
        </div>
        <div class="ts-note">A real toy: each dial is a number, the guess is computed from the dials, and each example nudges every dial using the same rule real training uses (gradient descent). A real model has billions of dials and scores every token in its vocabulary, not 6.</div>
      </div>`;

    const rows = root.querySelector(".ts-rows");
    const ex = root.querySelector(".ts-example");
    const verdict = root.querySelector(".ts-verdict");

    function render(hit) {
      const p = softmax(dials);
      rows.innerHTML = toks
        .map(
          (t, i) => `
        <div class="ts-row${i === hit ? " hit" : ""}">
          <span class="ts-tok">"${t}"</span>
          <span class="ts-bar"><span class="ts-fill" style="width:${(p[i] * 100).toFixed(1)}%"></span></span>
          <span class="ts-pct">${(p[i] * 100).toFixed(0)}%</span>
          <span class="ts-dial">${dials[i] >= 0 ? "+" : ""}${dials[i].toFixed(2)}</span>
        </div>`
        )
        .join("");
      root.querySelector(".ts-seen").textContent = seen;
      root.querySelector(".ts-acc").textContent = recent.length
        ? (recent.reduce((a, b) => a + b, 0) / recent.length * 100).toFixed(0) + "%"
        : "–";
    }

    function step() {
      const y = drawExample();
      const p = softmax(dials);
      const before = p[y];
      // Gradient of cross-entropy wrt each dial: (1 if true word else 0) - p_i
      for (let i = 0; i < dials.length; i++) dials[i] += lr * ((i === y ? 1 : 0) - p[i]);
      const after = softmax(dials)[y];
      seen++;
      recent.push(before);
      if (recent.length > 20) recent.shift();
      return { y, before, after };
    }

    function train(n) {
      let last;
      for (let k = 0; k < n; k++) last = step();
      ex.innerHTML = `${cfg.prefix}<span class="hidden-word">${toks[last.y]}</span>`;
      verdict.textContent =
        `The model gave "${toks[last.y].trim()}" ${(last.before * 100).toFixed(0)}% before this example. ` +
        `After the nudge: ${(last.after * 100).toFixed(0)}%.`;
      render(last.y);
    }

    root.querySelector(".ts-one").addEventListener("click", () => train(1));
    root.querySelector(".ts-fifty").addEventListener("click", () => train(50));
    root.querySelector(".ts-reset").addEventListener("click", () => {
      reset();
      ex.innerHTML = `${cfg.prefix} <span class="hidden-word">___</span>`;
      verdict.textContent = "Untrained. The dials are random, so the guesses are close to even.";
      render(-1);
    });

    reset();
    ex.innerHTML = `${cfg.prefix} <span class="hidden-word">___</span>`;
    verdict.textContent = "Untrained. The dials are random, so the guesses are close to even.";
    render(-1);
  }

  window.TrainSim = { mount };
})();
