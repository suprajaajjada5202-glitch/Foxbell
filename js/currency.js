// ₹ / $ switch. The pages are written in rupees; for dollars this rewrites the sample amounts
// before site.js runs. The home hero (stats and phone) always stays in rupees.
(() => {
  const KEY = "foxbell-currency";
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const cur = saved === "INR" || saved === "USD" ? saved : /^Asia\/(Kolkata|Calcutta)$/.test(zone) ? "INR" : "USD";
  const usd = cur === "USD";

  // US list prices and the totals built from them (checked December 2026)
  const USD = {
    "0": "0",
    "75": "0.99",        // iCloud+ 50GB, month
    "139": "12.99",      // Spotify, month
    "230": "59.99",      // BodBot, year
    "900": "11.88",      // iCloud+, year
    "1,499": "139",      // Amazon Prime, year
    "1,668": "155.88",   // Spotify, year
    "1,999": "20",       // Claude, month
    "23,988": "240",     // Claude, year
    "368": "33.56",      // apps in use, month
    "2,287": "41.98",    // unused apps, month
    "27,444": "503.76",  // unused apps, year
    "2,655": "75.54",    // all seven, monthly average
    "31,861": "906.51",  // all seven, year
    "2,741": "118.95",   // December charges
    "6,205": "510.63"    // the other five, year
  };
  const BY_APP = { // same rupee price, different dollar price
    "149": { Netflix: "8.99", YouTube: "15.99" },
    "1,788": { Netflix: "107.88", YouTube: "191.88" }
  };

  const appNear = (el) => {
    for (; el; el = el.parentElement) {
      const s = el.textContent + " " + (el.getAttribute("aria-label") || "");
      const found = ["Netflix", "YouTube"].filter((n) => s.includes(n));
      if (found.length) return found[0];
    }
  };
  const text = (str, el) => !usd ? str : str.replace(/₹\s?(\d+(?:,\d+)*)/g, (all, n) => {
    const app = BY_APP[n] && (["Netflix", "YouTube"].find((a) => str.includes(a)) || appNear(el));
    const v = app ? BY_APP[n][app] : USD[n];
    return v === undefined ? all : "$" + v;
  });
  const money = (n) => usd ? "$" + n.toLocaleString("en-US", Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "₹" + n.toLocaleString("en-IN");
  window.FX = { cur, text, money };

  // ---- The switch in the top bar ----
  const bar = document.querySelector(".nav-inner");
  if (bar) {
    const box = document.createElement("div");
    box.className = "fx"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Currency");
    [["INR", "₹", "Show rupees"], ["USD", "$", "Show dollars"]].forEach(([code, sym, name]) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = sym; b.setAttribute("aria-label", name); b.setAttribute("aria-pressed", code === cur);
      b.addEventListener("click", () => {
        if (code === cur) return;
        try { localStorage.setItem(KEY, code); } catch {}
        location.reload();
      });
      box.append(b);
    });
    bar.insertBefore(box, bar.querySelector(".burger"));
  }
  if (!usd) return;

  // ---- Rewrite the page ----
  const keep = document.querySelector(".hero .facts")?.closest(".hero");
  const skip = (el) => el.closest("script, style, .fx") || (keep && keep.contains(el));

  // numbers that site.js reads to count up or to draw
  document.querySelectorAll(".sh-stats b[data-cur]").forEach((b) => { b.dataset.n = "118.95"; });
  document.querySelectorAll(".cnt[data-to]").forEach((e) => { if (!skip(e)) e.dataset.to = USD[Number(e.dataset.to).toLocaleString("en-IN")] || e.dataset.to; });

  // year-by-subscription chart
  const YEAR = { claude: [240, 26.47], spotify: [155.88, 17.2], others: [510.63, 56.33] };
  document.querySelectorAll(".spend .srow").forEach((r) => {
    const [amt, p] = YEAR[r.dataset.k];
    r.dataset.amt = amt; r.dataset.p = p; r.style.setProperty("--p", p + "%");
    r.querySelector(".s-pct").textContent = Math.round(p) + "%";
  });
  document.querySelectorAll(".spend .stack i").forEach((i) => i.style.setProperty("--w", YEAR[i.dataset.k][1] + "%"));
  const foot = document.querySelector(".spend-foot");
  if (foot) foot.textContent = foot.textContent.replace("about three quarters", "about a quarter");

  // tile bars, relative to the biggest (Claude)
  document.querySelectorAll(".tile").forEach((t) => {
    const fill = t.querySelector('[style*="--w:"]');
    const m = t.querySelector(".more b")?.textContent.match(/[\d,]+/);
    if (!fill || !m) return;
    const app = appNear(t);
    const year = BY_APP[m[0]] ? BY_APP[m[0]][app] : USD[m[0]];
    if (year) fill.style.setProperty("--w", Math.max(8, Math.round(year / 240 * 93)) + "%");
  });

  // donut: Claude, Spotify, Netflix, YouTube, Prime, iCloud+, BodBot (monthly share)
  const MONTHLY = [20, 12.99, 8.99, 15.99, 139 / 12, 0.99, 59.99 / 12];
  const sum = MONTHLY.reduce((a, b) => a + b, 0);
  document.querySelectorAll(".ts-donut").forEach((d) => {
    let at = 0;
    [...d.querySelectorAll("circle")].slice(1).forEach((c, i) => {
      const len = MONTHLY[i] / sum * 251.33;
      c.style.strokeDasharray = Math.max(0.6, len - 1.4).toFixed(2) + " 251.33";
      c.style.strokeDashoffset = (-at).toFixed(2);
      at += len;
    });
  });

  // the phone menu's Prices icon is a drawn rupee sign
  document.querySelector('.mtabs a[href="prices.html"] svg')?.replaceChildren(Object.assign(document.createElementNS("http://www.w3.org/2000/svg", "path"), {}));
  document.querySelector('.mtabs a[href="prices.html"] svg path')?.setAttribute("d", "M12 3v18M16.5 7.5C15.6 6.2 14 5.5 12 5.5c-2.5 0-4.2 1.2-4.2 3.1 0 4.4 8.700 2.3 8.700 6.800 0 1.9-1.8 3.1-4.5 3.1-2.200 0-3.9-.8-4.8-2.200");

  // every written amount
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const el = n.parentElement;
    if (!el || skip(el) || !n.nodeValue.includes("₹")) continue;
    if (el.matches(".g-coin")) n.nodeValue = "$";
    else n.nodeValue = text(n.nodeValue, el).replace("₹ INR", "$ USD");
  }
  document.querySelectorAll("[aria-label]").forEach((e) => { if (!skip(e)) e.setAttribute("aria-label", text(e.getAttribute("aria-label"), e)); });
})();
