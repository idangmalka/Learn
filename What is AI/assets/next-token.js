/* Next-token simulator: shows a probability distribution over possible next tokens,
   lets the learner change the temperature and sample, and tallies the results.
   Usage:
     <div id="sim"></div>
     <script src="../assets/next-token.js"></script>
     <script>
       NextToken.mount("#sim", {
         context: "The cat sat on the",
         tokens: [[" mat", 0.40], [" floor", 0.2], ...],   // illustrative probabilities, should sum to about 1
       });
     </script> */

(function () {
  const css = `
  .nt { background: var(--panel); border: 1px solid var(--rule); border-radius: 6px; padding: 1.1rem 1.3rem; margin: 1.6rem 0; font-family: var(--sans); }
  .nt-context { font-family: var(--serif); font-size: 1.2rem; margin-bottom: 0.9rem; }
  .nt-context .nt-next { display: inline-block; min-width: 4.5rem; border-bottom: 2px solid var(--accent); color: var(--accent); }
  .nt-row { display: grid; grid-template-columns: 7.5rem 1fr 3.2rem 2.6rem; align-items: center; gap: 0.5rem; font-size: 0.85rem; margin: 0.18rem 0; }
  .nt-tok { font-family: var(--mono); white-space: pre; }
  .nt-bar { height: 0.85rem; background: #e4e1d3; border-radius: 2px; overflow: hidden; }
  .nt-fill { height: 100%; background: var(--ink); transition: width 0.25s; }
  .nt-row.hit .nt-fill { background: var(--accent); }
  .nt-pct { text-align: right; color: var(--muted); }
  .nt-count { text-align: right; font-weight: 600; color: var(--accent); }
  .nt-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.8rem; margin-top: 1rem; }
  .nt-controls label { font-size: 0.85rem; }
  .nt-controls input[type=range] { width: 10rem; vertical-align: middle; }
  .nt-head { display: grid; grid-template-columns: 7.5rem 1fr 3.2rem 2.6rem; gap: 0.5rem; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .nt-note { font-size: 0.78rem; color: var(--muted); margin-top: 0.8rem; }
  `;
  if (!document.getElementById("nt-css")) {
    const s = document.createElement("style");
    s.id = "nt-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  // Temperature scaling: p_i ** (1/T), then renormalise. Same effect as dividing logits by T.
  function scaled(probs, T) {
    if (T <= 0.05) {
      const max = Math.max(...probs);
      return probs.map((p) => (p === max ? 1 : 0));
    }
    const w = probs.map((p) => Math.pow(p, 1 / T));
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / sum);
  }

  function sample(dist) {
    let r = Math.random();
    for (let i = 0; i < dist.length; i++) {
      r -= dist[i];
      if (r <= 0) return i;
    }
    return dist.length - 1;
  }

  function mount(selector, cfg) {
    const root = document.querySelector(selector);
    const toks = cfg.tokens.map((t) => t[0]);
    const base = cfg.tokens.map((t) => t[1]);
    let T = 1;
    let counts = toks.map(() => 0);
    let total = 0;

    root.innerHTML = `
      <div class="nt">
        <div class="nt-context">${cfg.context}<span class="nt-next">&nbsp;?</span></div>
        <div class="nt-head"><span>Next token</span><span>Probability</span><span></span><span>Picked</span></div>
        <div class="nt-rows"></div>
        <div class="nt-controls no-print">
          <label>Temperature <input type="range" min="0" max="2" step="0.1" value="1"> <strong class="nt-t">1.0</strong></label>
          <button class="btn nt-one" type="button">Sample once</button>
          <button class="btn ghost nt-twenty" type="button">Sample 20 times</button>
          <button class="btn ghost nt-reset" type="button">Reset tally</button>
        </div>
        <div class="nt-note">Illustrative numbers, made up for teaching, not taken from a real model. A real model scores every token in a vocabulary of tens of thousands.</div>
      </div>`;

    const rows = root.querySelector(".nt-rows");
    const next = root.querySelector(".nt-next");
    const tLabel = root.querySelector(".nt-t");

    function render(hit) {
      const d = scaled(base, T);
      rows.innerHTML = toks
        .map(
          (tok, i) => `
        <div class="nt-row${i === hit ? " hit" : ""}">
          <span class="nt-tok">"${tok}"</span>
          <span class="nt-bar"><span class="nt-fill" style="display:block;width:${(d[i] * 100).toFixed(1)}%"></span></span>
          <span class="nt-pct">${(d[i] * 100).toFixed(d[i] < 0.01 && d[i] > 0 ? 1 : 0)}%</span>
          <span class="nt-count">${counts[i] || ""}</span>
        </div>`
        )
        .join("");
    }

    function draw(n) {
      const d = scaled(base, T);
      let last = -1;
      for (let k = 0; k < n; k++) {
        last = sample(d);
        counts[last]++;
        total++;
      }
      next.textContent = toks[last];
      render(last);
    }

    root.querySelector("input").addEventListener("input", (e) => {
      T = parseFloat(e.target.value);
      tLabel.textContent = T.toFixed(1);
      render(-1);
    });
    root.querySelector(".nt-one").addEventListener("click", () => draw(1));
    root.querySelector(".nt-twenty").addEventListener("click", () => draw(20));
    root.querySelector(".nt-reset").addEventListener("click", () => {
      counts = toks.map(() => 0);
      total = 0;
      next.innerHTML = "&nbsp;?";
      render(-1);
    });
    render(-1);
  }

  window.NextToken = { mount };
})();
