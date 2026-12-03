// Simplified cost-based optimizer (inspired by PostgreSQL's cost model).
(function () {
  const $ = id => document.getElementById(id);
  const SEQ = 1, RAND = 4, CPU_ROW = 0.01, CPU_IDX = 0.005, ROWS_PER_PAGE = 80, FAN = 200;
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "k" : String(Math.round(n));
  const fmtC = n => n.toLocaleString("en-US", { maximumFractionDigits: 0 });

  function model(user) {
    const N = Math.round(Math.pow(10, +$("rows").value));
    const C = Math.max(1, Math.round(Math.pow(10, +$("cust").value)));
    const f = +$("frac").value / 100;
    const useCust = $("useCust").value === "1";
    const idx = $("idx").value;
    $("rowsO").textContent = fmtC(N);
    $("custO").textContent = fmtC(C);
    $("fracO").textContent = (f * 100).toFixed(1) + " %";

    const selC = useCust ? 1 / C : 1;
    const sel = selC * f;
    const k = Math.max(1, N * sel);
    const P = Math.ceil(N / ROWS_PER_PAGE);
    const h = Math.max(1, Math.ceil(Math.log(N) / Math.log(FAN)));
    $("estRows").textContent = fmtC(k);
    $("estSel").textContent = (sel * 100 < 0.01 ? sel.toExponential(1) : (sel * 100).toFixed(2) + " %");

    const seq = P * SEQ + N * CPU_ROW;
    const plans = [{ name: "Seq Scan", cost: seq, ok: true }];

    // index access: e = index entries visited, r = heap rows fetched, cond text
    let acc = null;
    const idxName = { c: "orders_customer", cd: "orders_customer_date", dc: "orders_date_customer", hash: "orders_customer_hash" }[idx];
    if (idx === "c" && useCust) acc = { e: N * selC, r: N * selC, cond: "(customer_id = 10)", filt: "Filter: (created_at >= '2026-10-01')", tree: true };
    if (idx === "cd") acc = useCust
      ? { e: k, r: k, cond: "(customer_id = 10 AND created_at >= '2026-10-01')", filt: "", tree: true }
      : { e: N, r: k, cond: "(created_at >= '2026-10-01')  -- leading column not filtered: whole index scanned", filt: "", tree: true, full: true };
    if (idx === "dc") acc = { e: N * f, r: k, cond: useCust ? "(created_at >= '2026-10-01' AND customer_id = 10)" : "(created_at >= '2026-10-01')", filt: "", tree: true, note: useCust ? "customer_id checked inside the index for every row in the date range" : "" };
    if (idx === "hash" && useCust) acc = { e: N * selC, r: N * selC, cond: "(customer_id = 10)", filt: "Filter: (created_at >= '2026-10-01')", tree: false };

    if (acc) {
      const idxPart = (acc.tree ? h * RAND + (acc.e / FAN) * (acc.full ? SEQ : RAND) : RAND) + acc.e * CPU_IDX;
      const iscan = idxPart + Math.min(acc.r, P * 4) * RAND + acc.r * CPU_ROW;
      const pages = P * (1 - Math.exp(-acc.r / P));
      const perPage = RAND - (RAND - SEQ) * (pages / P);
      const bitmap = idxPart + pages * perPage + acc.r * CPU_ROW + 10; // +10: bitmap build overhead
      plans.push({ name: "Index Scan", cost: iscan, ok: true }, { name: "Bitmap Heap Scan", cost: bitmap, ok: true });
    } else {
      plans.push({ name: "Index Scan", cost: 0, ok: false }, { name: "Bitmap Heap Scan", cost: 0, ok: false });
    }
    const best = plans.filter(p => p.ok).reduce((a, b) => (b.cost < a.cost ? b : a));
    const max = Math.max(...plans.filter(p => p.ok).map(p => p.cost));

    $("bars").innerHTML = plans.map(p => `<div class="bar ${p === best ? "win" : ""} ${p.ok ? "" : "na"}">
        <span>${p.name}${p === best ? " ✓" : ""}</span>
        <div class="track"><div class="fill" style="width:${p.ok ? Math.max(1.5, (p.cost / max) * 100) : 0}%"></div></div>
        <span class="v">${p.ok ? fmt(p.cost) : "n/a"}</span></div>`).join("");

    const where = (useCust ? "(customer_id = 10) AND " : "") + "(created_at >= '2026-10-01')";
    let txt;
    if (best.name === "Seq Scan") {
      txt = `Seq Scan on orders  (cost=0.00..${seq.toFixed(0)} rows=${Math.round(k)})\n  Filter: ${where}`;
    } else if (best.name === "Index Scan") {
      txt = `Index Scan using ${idxName} on orders  (cost=0.43..${best.cost.toFixed(0)} rows=${Math.round(k)})\n  Index Cond: ${acc.cond}` + (acc.filt ? `\n  ${acc.filt}` : "");
    } else {
      txt = `Bitmap Heap Scan on orders  (cost=${(h * RAND).toFixed(0)}..${best.cost.toFixed(0)} rows=${Math.round(k)})\n  Recheck Cond: ${acc.cond}` + (acc.filt ? `\n  ${acc.filt}` : "") + `\n  ->  Bitmap Index Scan on ${idxName}`;
    }
    $("planTxt").textContent = txt;

    let tip;
    if (idx === "none") tip = "No index: the only option is reading every page. Add an index and see how the cost changes.";
    else if (!acc && idx === "hash") tip = "A hash index only answers equality. Without the customer_id = … filter it cannot be used – the date range needs ordered keys (B+ tree).";
    else if (!acc) tip = "This index’s leading column (customer_id) is not filtered, so it cannot narrow the search.";
    else if (acc.full) tip = "The leading column (customer_id) is not in the WHERE clause, so the whole index must be read – rarely better than a sequential scan.";
    else if (best.name === "Seq Scan") tip = `About ${(sel * 100).toFixed(1)} % of rows match – too many. Random page reads through the index cost more than one sequential pass, so the optimizer ignores the index.`;
    else if (idx === "dc" && useCust) tip = "(created_at, customer_id) works, but the engine must walk every customer’s entries within the date range. Compare its cost with (customer_id, created_at).";
    else if (idx === "c") tip = "The index finds customer 10, but every order of that customer is fetched and the date is filtered afterwards. The composite index avoids that.";
    else if (idx === "hash") tip = "Hash finds customer 10 in one bucket jump, but the date range is filtered row by row – hashing does not keep order.";
    else if (sel > 0.02) tip = `About ${(sel * 100).toFixed(1)} % of rows match (${fmtC(k)}). The index still wins, but only just – the ${best.name} groups heap reads by page. A little more and the Seq Scan takes over.`;
    else tip = `Few rows match (${fmtC(k)}), so the optimizer walks the index (height ${h}) and fetches only those rows.`;
    $("labTip").textContent = "💡 " + tip;
    if (user === true && window.Progress) window.Progress.mark("s4");
  }
  ["rows", "cust", "frac", "useCust", "idx"].forEach(id => $(id).addEventListener("input", () => model(true)));
  model(false);
})();
