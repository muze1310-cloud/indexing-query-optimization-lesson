// Simple B+ tree visualiser: keys 2,4,...,120 (60 keys), max 4 keys per node.
(function () {
  const FAN = 4;
  const keys = Array.from({ length: 60 }, (_, i) => (i + 1) * 2);
  // build leaves
  const leaves = [];
  for (let i = 0; i < keys.length; i += FAN) leaves.push({ keys: keys.slice(i, i + FAN), leaf: true });
  const levels = [leaves];
  let cur = leaves;
  while (cur.length > 1) {
    const up = [];
    for (let i = 0; i < cur.length; i += FAN) {
      const kids = cur.slice(i, i + FAN);
      up.push({ kids, keys: kids.slice(1).map(firstKey) });
    }
    levels.unshift(up);
    cur = up;
  }
  function firstKey(n) { return n.leaf ? n.keys[0] : firstKey(n.kids[0]); }
  const root = levels[0][0];

  const host = document.getElementById("tree");
  const els = new Map();
  function render() {
    host.innerHTML = "";
    levels.forEach((lvl, li) => {
      const row = document.createElement("div");
      row.className = "lvl";
      lvl.forEach(n => {
        const d = document.createElement("div");
        d.className = "node";
        d.innerHTML = n.keys.map(k => `<span>${k}</span>`).join("");
        if (!n.keys.length) d.innerHTML = "<span>·</span>";
        els.set(n, d);
        row.appendChild(d);
      });
      host.appendChild(row);
      if (li === levels.length - 1) {
        const lab = document.createElement("div");
        lab.className = "leaflabel";
        lab.textContent = `${lvl.length} leaf pages, linked left → right (all keys live here)`;
        host.appendChild(lab);
      }
    });
    document.getElementById("cScan").textContent = leaves.length;
  }
  render();

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let busy = false;
  async function search(lo, hi) {
    if (busy) return; busy = true;
    reset(false);
    let n = root, reads = 0;
    const msg = document.getElementById("tmsg");
    while (!n.leaf) {
      els.get(n).classList.add("visit"); reads++; upd(reads);
      await sleep(450);
      let i = 0; while (i < n.keys.length && lo >= n.keys[i]) i++;
      n = n.kids[i];
    }
    // leaf walk
    let li = leaves.indexOf(n), found = 0;
    while (li < leaves.length) {
      const leaf = leaves[li], el = els.get(leaf);
      el.classList.add("visit"); reads++; upd(reads);
      let past = false;
      [...el.children].forEach((s, j) => {
        const k = leaf.keys[j];
        if (k >= lo && k <= hi) { s.classList.add("k"); found++; el.classList.add("hit"); }
        if (k > hi) past = true;
      });
      await sleep(350);
      if (past || hi === lo || leaf.keys[leaf.keys.length - 1] >= hi) break;
      li++;
    }
    msg.textContent = (lo === hi ? `Point lookup for ${lo}: ` : `Range ${lo}–${hi}: `) +
      (found ? `${found} key(s) found` : "key not present (only even numbers are stored)") +
      ` with ${reads} page reads (tree height ${levels.length}) instead of scanning ${leaves.length} leaves.` +
      (lo !== hi ? " After the first leaf, the search just follows the leaf links – that is why ranges are cheap." : "");
    window.Progress && window.Progress.mark("s3");
    busy = false;
  }
  function upd(r) { document.getElementById("cIdx").textContent = r; }
  function reset(clearMsg = true) {
    els.forEach(el => { el.classList.remove("visit", "hit"); [...el.children].forEach(s => s.classList.remove("k")); });
    upd(0); if (clearMsg) document.getElementById("tmsg").textContent = "";
  }
  document.getElementById("tgo").onclick = () => {
    const a = parseInt(document.getElementById("tkey").value, 10);
    let b = parseInt(document.getElementById("tkey2").value, 10);
    if (isNaN(a)) return;
    if (isNaN(b) || b < a) b = a;
    search(a, b);
  };
  document.getElementById("treset").onclick = () => reset();
})();
