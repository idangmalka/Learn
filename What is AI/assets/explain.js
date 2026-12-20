/* "Explain it to someone" exercise. Every lesson ends with one, because the mission is
   to explain AI to other people.
   The learner writes an explanation from memory, then reveals a checklist and ticks
   off what they included. The text is kept in localStorage so it survives a reload.
   Usage:
     <div id="explain"></div>
     <script src="../assets/explain.js"></script>
     <script>
       Explain.mount("#explain", {
         key: "0001",
         prompt: "A friend asks ...",
         checklist: ["Point one", "Point two"],
         model: "An example answer, shown last."
       });
     </script> */

(function () {
  const css = `
  .ex-prompt { font-size: 1.08rem; margin-bottom: 0.6rem; }
  .ex-check { list-style: none; padding: 0; margin: 0.8rem 0; }
  .ex-check li { margin: 0.35rem 0; }
  .ex-check label { cursor: pointer; }
  .ex-model { margin-top: 1rem; padding: 0.8rem 1rem; background: #fff; border: 1px dashed var(--rule); border-radius: 5px; font-style: italic; }
  .ex-hidden { display: none; }
  .ex-actions { display: flex; gap: 0.6rem; margin-top: 0.6rem; }
  .ex-result { font-family: var(--sans); font-size: 0.9rem; margin-top: 0.5rem; }
  `;
  if (!document.getElementById("ex-css")) {
    const s = document.createElement("style");
    s.id = "ex-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function mount(selector, cfg) {
    const root = document.querySelector(selector);
    const storeKey = "explain-" + cfg.key;
    root.innerHTML = `
      <div class="box">
        <div class="box-label">Explain it to someone</div>
        <p class="ex-prompt">${cfg.prompt}</p>
        <textarea class="answer" placeholder="Write it from memory, without scrolling up. Two or three sentences."></textarea>
        <div class="ex-actions no-print">
          <button class="btn ex-reveal" type="button">Check my explanation</button>
        </div>
        <div class="ex-after ex-hidden">
          <p style="margin-bottom:0">Tick each point your explanation covers:</p>
          <ul class="ex-check">${cfg.checklist
            .map((c, i) => `<li><label><input type="checkbox" data-i="${i}"> ${c}</label></li>`)
            .join("")}</ul>
          <div class="ex-result"></div>
          <button class="btn ghost ex-show-model no-print" type="button">Show an example answer</button>
          <div class="ex-model ex-hidden">${cfg.model}</div>
        </div>
      </div>`;

    const ta = root.querySelector("textarea");
    ta.value = localStorage.getItem(storeKey) || "";
    ta.addEventListener("input", () => localStorage.setItem(storeKey, ta.value));

    const after = root.querySelector(".ex-after");
    const result = root.querySelector(".ex-result");
    root.querySelector(".ex-reveal").addEventListener("click", () => {
      if (ta.value.trim().length < 20) {
        ta.focus();
        ta.placeholder = "Write something first. Retrieving it from memory is what makes it stick.";
        return;
      }
      after.classList.remove("ex-hidden");
    });
    root.querySelectorAll(".ex-check input").forEach((box) =>
      box.addEventListener("change", () => {
        const n = root.querySelectorAll(".ex-check input:checked").length;
        const all = cfg.checklist.length;
        result.textContent =
          n === all
            ? `${n} / ${all}. That explanation would hold up in front of anyone.`
            : `${n} / ${all}. Rewrite it to include the missing points, then say it out loud once.`;
      })
    );
    root.querySelector(".ex-show-model").addEventListener("click", () =>
      root.querySelector(".ex-model").classList.remove("ex-hidden")
    );
  }

  window.Explain = { mount };
})();
