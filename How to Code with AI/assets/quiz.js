/* Reusable quiz component.
   Usage in a lesson:
     <div class="quiz" id="q1"></div>
     <script src="../assets/quiz.js"></script>
     <script>
       Quiz.mount("#q1", [
         { q: "Question?", options: ["a", "b", "c", "d"], answer: 2, why: "Explanation shown after answering." },
       ]);
     </script>
   Every option should have the same number of words. Vary where the correct answer sits.
   Feedback is immediate. A wrong pick shows the explanation and lets the learner try again. */

(function () {
  const css = `
  .quiz-q { margin: 1.4rem 0 1.8rem; }
  .quiz-q .qtext { font-size: 1.08rem; margin-bottom: 0.6rem; }
  .quiz-q .qnum { font-family: var(--sans); font-size: 0.75rem; color: var(--accent); letter-spacing: 0.08em; margin-right: 0.4rem; }
  .quiz-opts { display: grid; gap: 0.45rem; }
  .quiz-opt {
    text-align: left; font-family: var(--serif); font-size: 1rem; line-height: 1.35;
    background: #fff; color: var(--ink); border: 1px solid var(--rule); border-radius: 5px;
    padding: 0.55rem 0.8rem; cursor: pointer;
  }
  .quiz-opt:hover:not([disabled]) { border-color: var(--ink); }
  .quiz-opt.right { background: var(--good-soft); border-color: var(--good); }
  .quiz-opt.wrong { background: var(--bad-soft); border-color: var(--bad); text-decoration: line-through; text-decoration-color: var(--bad); }
  .quiz-opt[disabled] { cursor: default; }
  .quiz-why { font-size: 0.95rem; margin-top: 0.55rem; padding: 0.5rem 0.8rem; border-left: 3px solid var(--rule); color: var(--muted); }
  .quiz-why.right { border-color: var(--good); }
  .quiz-why.wrong { border-color: var(--bad); }
  .quiz-score { font-family: var(--sans); font-size: 0.9rem; margin-top: 0.4rem; }
  @media print { .quiz-opt { border: 1px solid #999; } }
  `;
  if (!document.getElementById("quiz-css")) {
    const s = document.createElement("style");
    s.id = "quiz-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function mount(selector, questions) {
    const root = document.querySelector(selector);
    let firstTryRight = 0;
    let answered = 0;
    const score = document.createElement("div");
    score.className = "quiz-score";

    questions.forEach((item, qi) => {
      const wrap = document.createElement("div");
      wrap.className = "quiz-q";
      wrap.innerHTML = `<div class="qtext"><span class="qnum">Q${qi + 1}</span>${item.q}</div>`;
      const opts = document.createElement("div");
      opts.className = "quiz-opts";
      const why = document.createElement("div");
      let missed = false;

      item.options.forEach((text, oi) => {
        const b = document.createElement("button");
        b.className = "quiz-opt";
        b.type = "button";
        b.textContent = text;
        b.addEventListener("click", () => {
          if (oi === item.answer) {
            b.classList.add("right");
            opts.querySelectorAll("button").forEach((x) => (x.disabled = true));
            why.className = "quiz-why right";
            why.innerHTML = "<strong>Right.</strong> " + item.why;
            answered++;
            if (!missed) firstTryRight++;
            if (answered === questions.length) {
              score.textContent = `First-try score: ${firstTryRight} / ${questions.length}. ` +
                (firstTryRight === questions.length ? "Come back in a few days and try again from memory." : "Re-read the sections you missed, then come back tomorrow and retry.");
            }
          } else {
            missed = true;
            b.classList.add("wrong");
            b.disabled = true;
            why.className = "quiz-why wrong";
            why.innerHTML = "<strong>Not quite.</strong> " + (item.hint || "Try another option.");
          }
        });
        opts.appendChild(b);
      });

      wrap.appendChild(opts);
      wrap.appendChild(why);
      root.appendChild(wrap);
    });
    root.appendChild(score);
  }

  window.Quiz = { mount };
})();
