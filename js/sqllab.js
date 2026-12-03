// Real SQL lab: SQLite compiled to WebAssembly (sql.js), runs fully in the browser.
(function () {
  const $ = id => document.getElementById(id);
  const Q = "SELECT * FROM orders WHERE customer_id = 10 AND created_at >= '2026-10-01'";
  const N = 200000;
  let db = null, step = 0;
  const btns = ["bSetup", "bPlan1", "bTime1", "bIndex", "bPlan2", "bTime2", "bWrong", "bDrop", "bRun"];
  const status = (html, cls = "") => { const s = $("sqlStatus"); s.className = "callout " + cls; s.innerHTML = html; };

  if (typeof initSqlJs !== "function") {
    status("Could not load the SQLite engine (are you offline?). You can do this step in <a href='https://sqlime.org/' target='_blank' rel='noopener'>Sqlime</a> or <a href='https://www.db-fiddle.com/' target='_blank' rel='noopener'>DB Fiddle</a> with the SQL shown in the editor.", "bad");
    return;
  }
  initSqlJs({ locateFile: f => "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/" + f })
    .then(SQL => {
      db = new SQL.Database();
      status("SQLite engine ready ✔ – start with ①.", "ok");
      $("bSetup").disabled = false; $("bRun").disabled = false;
    })
    .catch(e => status("SQLite engine failed to start: " + e.message + ". Use Sqlime or DB Fiddle instead.", "bad"));

  function show(sql, label) {
    $("sqlBox").value = sql;
    return run(sql, label);
  }
  function run(sql, label) {
    const out = $("sqlOut");
    try {
      const t0 = performance.now();
      const res = db.exec(sql);
      const ms = performance.now() - t0;
      $("sqlMsg").textContent = (label ? label + " · " : "") + `done in ${ms.toFixed(1)} ms`;
      out.innerHTML = res.length ? res.map(table).join("") : "<p style='padding:8px'>OK – statement executed (no rows returned).</p>";
      return res;
    } catch (e) {
      out.innerHTML = `<p style="padding:8px;color:var(--bad)">Error: ${esc(e.message)}</p>`;
      $("sqlMsg").textContent = "";
      return null;
    }
  }
  function table(r) {
    const isPlan = r.columns.includes("detail");
    const rows = r.values.slice(0, 50);
    return `<table><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>` +
      rows.map(v => `<tr>${v.map((x, i) => {
        let s = esc(String(x));
        if (isPlan && r.columns[i] === "detail") s = /^SCAN/.test(x) ? `<span class="tag scan">${s}</span>` : /SEARCH/.test(x) ? `<span class="tag idx">${s}</span>` : s;
        return `<td>${s}</td>`;
      }).join("")}</tr>`).join("") +
      `</tbody></table>` + (r.values.length > 50 ? `<p class="time" style="padding:4px 8px">…${r.values.length - 50} more rows</p>` : "");
  }
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plan = () => db.exec("EXPLAIN QUERY PLAN " + Q)[0].values.map(v => v[3]).join("; ");
  function time(label) {
    const reps = 20; let rows = 0;
    const t0 = performance.now();
    for (let i = 0; i < reps; i++) { const r = db.exec(Q); rows = r.length ? r[0].values.length : 0; }
    const avg = (performance.now() - t0) / reps;
    const p = plan();
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${esc(label)}</td><td><span class="tag ${/SEARCH/.test(p) ? "idx" : "scan"}">${esc(p)}</span></td><td>${avg.toFixed(2)} ms</td><td>${rows}</td>`;
    $("timeLog").querySelector("tbody").appendChild(tr);
    $("sqlMsg").textContent = `${label}: average of ${reps} runs = ${avg.toFixed(2)} ms, ${rows} rows returned`;
    show(Q + ";", label);
  }
  function enable(ids) { ids.forEach(id => ($(id).disabled = false)); }

  $("bSetup").onclick = () => {
    $("bSetup").disabled = true;
    status("Creating 200,000 rows…");
    setTimeout(() => {
      const sql =
`DROP TABLE IF EXISTS orders;
CREATE TABLE orders(id int PRIMARY KEY, customer_id int, created_at date, total numeric);
INSERT INTO orders VALUES (1,10,'2026-10-01',42),(2,10,'2026-10-12',85),(3,11,'2026-09-02',19);
WITH RECURSIVE s(i) AS (SELECT 4 UNION ALL SELECT i+1 FROM s WHERE i < ${N})
INSERT INTO orders
SELECT i, abs(random()) % 2000 + 1,
       date('2025-01-01', '+' || (abs(random()) % 700) || ' days'),
       round((abs(random()) % 50000) / 100.0, 2)
FROM s;
ANALYZE;
SELECT count(*) AS total_rows, count(DISTINCT customer_id) AS customers,
       min(created_at) AS first_date, max(created_at) AS last_date FROM orders;`;
      show(sql, "① schema + data");
      status("Table <code>orders</code> created with 200,000 rows and 2,000 customers. Now ② look at the plan.", "ok");
      enable(["bPlan1", "bTime1"]);
    }, 30);
  };
  $("bPlan1").onclick = () => {
    show("EXPLAIN QUERY PLAN\n" + Q + ";", "② plan without index");
    status("<b>SCAN orders</b> → SQLite must read all 200,000 rows to find customer 10’s recent orders. Time it, then ③ create the index.", "warn");
    enable(["bIndex"]);
  };
  $("bTime1").onclick = () => time("No index");
  $("bIndex").onclick = () => {
    show("CREATE INDEX orders_customer_date ON orders(customer_id, created_at);\nANALYZE;", "③ create index");
    status("Composite B+ tree index created. ④ Run EXPLAIN again – what changed?", "ok");
    enable(["bPlan2", "bTime2"]);
  };
  $("bPlan2").onclick = () => {
    show("EXPLAIN QUERY PLAN\n" + Q + ";", "④ plan with index");
    status("<b>SEARCH … USING INDEX orders_customer_date (customer_id=? AND created_at>?)</b> → the engine walks the B+ tree to customer 10, then reads only the date range. Time it and compare with the first run.", "ok");
    enable(["bWrong", "bDrop"]);
    window.Progress && window.Progress.mark("s5");
  };
  $("bTime2").onclick = () => time("Index (customer_id, created_at)");
  $("bWrong").onclick = () => {
    run("DROP INDEX IF EXISTS orders_customer_date; CREATE INDEX IF NOT EXISTS orders_date_customer ON orders(created_at, customer_id); ANALYZE;");
    show("EXPLAIN QUERY PLAN\n" + Q + ";", "⑤ reversed column order");
    time("Index (created_at, customer_id)");
    status("With <b>(created_at, customer_id)</b> the range column comes first, so SQLite scans every customer’s entries in the date range (~10 % of the index) and checks customer_id for each. Compare the times – column order matters.", "warn");
  };
  $("bDrop").onclick = () => {
    show("DROP INDEX IF EXISTS orders_customer_date;\nDROP INDEX IF EXISTS orders_date_customer;\nANALYZE;", "indexes dropped");
    status("All indexes dropped – you can repeat the experiment or write your own SQL.", "");
  };
  $("bRun").onclick = () => run($("sqlBox").value, "your SQL");
})();
