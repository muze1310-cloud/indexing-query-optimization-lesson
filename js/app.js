// Lesson shell: progress tracking, diagnostic, prediction, mini cases, quiz, final task.
(function () {
  const $ = id => document.getElementById(id);
  const L = window.LESSON;
  const KEY = "idxlesson-v1";
  let state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { state = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  state.done = state.done || {};

  const SECTIONS = ["s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];
  const Progress = {
    mark(id) { if (!state.done[id]) { state.done[id] = true; save(); paint(); } }
  };
  window.Progress = Progress;
  function paint() {
    const n = SECTIONS.filter(s => state.done[s]).length;
    $("progbar").style.width = (n / SECTIONS.length * 100) + "%";
    document.querySelectorAll("#stepnav a").forEach(a => a.classList.toggle("done", !!state.done[a.getAttribute("href").slice(1)]));
  }
  paint();

  // active section highlight + mark "read" sections
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        document.querySelectorAll("#stepnav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
        if (e.target.id === "s2") Progress.mark("s2");
      }
    }), { rootMargin: "-40% 0px -55% 0px" });
    SECTIONS.forEach(s => io.observe($(s)));
  }

  // generic MCQ renderer
  function mcq(host, item, idx, onAnswer, opts = {}) {
    const box = document.createElement("div");
    box.className = "q";
    box.innerHTML = `<div><b>${opts.prefix || ""}${item.q || item.title}</b></div>` + (item.text ? `<p>${item.text}</p>` : "");
    const list = document.createElement("div"); list.className = "opts";
    const fb = document.createElement("div"); fb.className = "fb callout"; fb.setAttribute("aria-live", "polite");
    const options = item.opts.map(o => (typeof o === "string" ? { t: o } : o));
    options.forEach((o, i) => {
      const b = document.createElement("button");
      b.className = "opt"; b.type = "button"; b.innerHTML = o.t;
      b.onclick = () => {
        const correct = item.a !== undefined ? i === item.a : !!o.ok;
        if (opts.lock) list.querySelectorAll("button").forEach(x => (x.disabled = true));
        list.querySelectorAll("button").forEach(x => x.classList.remove("right", "wrong"));
        b.classList.add(correct ? "right" : "wrong");
        if (opts.lock && item.a !== undefined) list.children[item.a].classList.add("right");
        fb.className = "fb callout show " + (correct ? "ok" : "bad");
        fb.innerHTML = (correct ? "✅ " : "❌ ") + (o.fb || item.ex || (correct ? "Correct." : "Not quite."));
        onAnswer && onAnswer(i, correct);
      };
      list.appendChild(b);
    });
    box.append(list, fb);
    host.appendChild(box);
  }

  // Step 0 – diagnostic
  const diagAns = {};
  L.diagnostic.forEach((d, i) => mcq($("diag"), d, i, (_, ok) => {
    diagAns[i] = ok;
    if (Object.keys(diagAns).length === L.diagnostic.length) {
      const weak = L.diagnostic.filter((d, j) => !diagAns[j]).map(d => d.topic);
      const r = $("diagResult"); r.hidden = false;
      r.className = "callout " + (weak.length ? "warn" : "ok");
      r.innerHTML = weak.length
        ? `Focus areas for you: <b>${weak.join(", ")}</b>. Step 3 and Step 4 cover them.`
        : "Great start – you know the basics. Challenge yourself in Steps 4–6.";
      Progress.mark("s0");
    }
  }, { prefix: `Q${i + 1}. `, lock: true }));

  // Step 1 – prediction
  const ph = $("predict");
  L.predict.forEach((p, i) => {
    const b = document.createElement("button");
    b.className = "ghost"; b.type = "button"; b.style.display = "block"; b.style.textAlign = "left"; b.style.width = "100%";
    b.textContent = p.t;
    b.onclick = () => {
      state.pred = i; save();
      ph.querySelectorAll("button").forEach(x => (x.style.background = ""));
      b.style.background = "var(--brand-soft)";
      Progress.mark("s1"); echo();
    };
    ph.appendChild(b);
  });
  function echo() {
    if (state.pred === undefined) return;
    const p = L.predict[state.pred];
    $("predEcho").innerHTML = `You predicted: <b>${p.t}</b>. ${p.fb}`;
    const btn = ph.querySelectorAll("button")[state.pred]; if (btn) btn.style.background = "var(--brand-soft)";
  }
  echo();

  // Step 6 – cases
  const caseDone = {};
  L.cases.forEach((c, i) => mcq($("cases"), c, i, (_, ok) => {
    if (ok) caseDone[i] = true;
    if (Object.keys(caseDone).length === L.cases.length) Progress.mark("s6");
  }));

  // Step 7 – quiz
  const qa = {};
  L.quiz.forEach((q, i) => mcq($("quiz"), q, i, (_, ok) => {
    qa[i] = ok;
    const n = Object.keys(qa).length, sc = Object.values(qa).filter(Boolean).length;
    $("quizScore").textContent = n === L.quiz.length
      ? `Score: ${sc}/${L.quiz.length} – ` + (sc >= 6 ? "well done, you met the outcome." : "review Steps 3–4 and try again (reload the page).")
      : `Answered ${n}/${L.quiz.length}`;
    if (n === L.quiz.length) { state.quiz = sc; save(); Progress.mark("s7"); }
  }, { prefix: `${i + 1}. `, lock: true }));

  // Step 8 – confidence + task
  const conf = $("conf");
  ["LO1", "LO2", "LO3", "LO4"].forEach(lo => {
    const lab = document.createElement("label");
    lab.style.marginRight = "12px"; lab.style.fontWeight = "400";
    lab.innerHTML = `${lo} <select data-lo="${lo}"><option value="">–</option><option>Low</option><option>Medium</option><option>High</option></select>`;
    conf.appendChild(lab);
  });
  conf.querySelectorAll("select").forEach(s => {
    s.value = (state.conf || {})[s.dataset.lo] || "";
    s.onchange = () => { state.conf = state.conf || {}; state.conf[s.dataset.lo] = s.value; save(); };
  });
  $("task").value = state.task || "";
  $("task").addEventListener("input", e => { state.task = e.target.value; save(); });
  $("dlTask").onclick = () => {
    const checks = [...document.querySelectorAll("#rubric input")].map((c, i) => `[${c.checked ? "x" : " "}] ${c.parentElement.textContent.trim()}`).join("\n");
    const txt = `Topic 5 – Indexing & Query Optimization – Final task\n\n${$("task").value}\n\nRubric self-check:\n${checks}\n\nQuiz score: ${state.quiz ?? "not taken"}\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
    a.download = "topic5_final_task.txt"; a.click();
    Progress.mark("s8");
  };
})();
