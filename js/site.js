  const nav = document.querySelector(".nav");
  const hero = document.querySelector(".hero");
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const fmt = new Intl.NumberFormat("en-IN");

  // ---- Nav: thin reading-progress line ----
  const bar = document.getElementById("progress");
  const prog = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--p", h > 0 ? Math.min(1, Math.max(0, scrollY / h)).toFixed(4) : "0");
  };
  document.addEventListener("scroll", prog, { passive: true });
  addEventListener("resize", prog);
  prog();

  // ---- Footer: fades in once when it scrolls into view ----
  (() => {
    const ft = document.querySelector(".footer");
    if (ft && root.classList.contains("js") && "IntersectionObserver" in window) new IntersectionObserver(([e]) => ft.classList.toggle("f-in", e.isIntersecting), { threshold: 0.05 }).observe(ft);
  })();

  // ---- Phone sections: play in when reached, and again after leaving the screen ----
  (() => {
    if (!root.classList.contains("js") || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.intersectionRatio >= 0.15) e.target.classList.add("pk-in");
      else if (!e.isIntersecting) e.target.classList.remove("pk-in");
    }), { threshold: [0, 0.15] });
    document.querySelectorAll(".peek").forEach((sec) => {
      sec.querySelectorAll(".peek-list li, .more-row").forEach((el, i) => el.style.setProperty("--n", i));
      sec.querySelectorAll(".ts-scr").forEach((scr) => [...scr.children].forEach((el, i) => el.style.setProperty("--n", i)));
      io.observe(sec);
    });
  })();

  // ---- About spotlight: the points take turns, each lighting up its part of the phone ----
  (() => {
    const sec = document.querySelector(".pk-spot");
    if (!sec) return;
    const items = [...sec.querySelectorAll(".peek-list li")];
    let at = 0, timer = 0, picked = false;
    const show = (i) => {
      at = i; sec.dataset.spot = i;
      items.forEach((li, k) => { li.classList.toggle("on", k === i); li.setAttribute("aria-pressed", k === i); });
    };
    const stop = () => { clearInterval(timer); timer = 0; sec.classList.remove("auto"); };
    items.forEach((li, i) => {
      li.tabIndex = 0; li.setAttribute("role", "button");
      const pick = () => { picked = true; stop(); show(i); };
      li.addEventListener("click", pick);
      li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });
    show(0);
    if (reduce || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(([e]) => {
      stop();
      if (!e.isIntersecting || picked) return;
      show(0); sec.classList.add("auto");
      timer = setInterval(() => show((at + 1) % items.length), 3000);
    }, { threshold: 0.3 }).observe(sec);
  })();

  // ---- Inside the app: a self-playing tour. Each step has "beats": the ring + finger glide to the next thing,
  //      the call-out types a new message, and the phone does something (swipe, tap a day, pick a slice) ----
  (() => {
    const tour = document.getElementById("tour");
    if (!tour) return;
    const tabs = [...tour.querySelectorAll('[role="tab"]')];
    const screens = [...tour.querySelectorAll(".ts-scr")];
    const icons = [...tour.querySelectorAll(".tabbar [data-t]")];
    const strip = tour.querySelector(".tour-tabs");
    const hl = tour.querySelector(".tour-hl");
    const stack = tour.querySelector(".ts-stack");
    const phoneBox = tour.querySelector(".tour-phone");
    const call = tour.querySelector(".tour-call");
    const card = call.querySelector(".tc-card");
    const cT = card.querySelector(".tc-t"), cD = card.querySelector(".tc-d");
    const pp = tour.querySelector(".tour-pp");
    const nf = new Intl.NumberFormat("en-IN");
    const auto = !reduce;
    const GAP = 2600;                       // ms between beats; a step lasts (beats x GAP)
    const mk = (cls) => { const e = document.createElement("i"); e.className = cls; return e; };
    const ring = mk("tour-ring"), tap = mk("tour-tap");
    const toast = document.createElement("div");
    toast.className = "ts-toast"; toast.setAttribute("aria-hidden", "true");
    toast.innerHTML = '<span class="ti"></span><span class="tb"><b>Foxbell</b><span>Spotify charges in 2 days</span></span><em>now</em>';
    const logo = screens[0].querySelector(".lock svg");
    if (logo) toast.querySelector(".ti").append(logo.cloneNode(true));
    stack.append(ring, tap, toast);

    // words arrive one at a time (CSS staggers them when motion is allowed)
    const words = (el, text) => {
      el.textContent = "";
      text.split(" ").forEach((w, i) => { const sp = document.createElement("span"); sp.className = "w"; sp.style.setProperty("--w", i); sp.textContent = w; el.append(sp, " "); });
    };
    tabs.forEach((t) => { const el = t.querySelector(".td-t"); words(el, el.textContent.trim()); });

    // position of an element inside an ancestor, from layout offsets (ignores slide-in transforms)
    const rel = (el, top) => { let x = 0, y = 0, n = el; while (n && n !== top) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return n === top ? { x, y } : null; };
    const q = (i, sel) => screens[i].querySelector(sel);

    // ---- what the phone does by itself ----
    const rail = q(0, ".ts-rail");
    const cells = [...q(2, ".ts-cal:not(.ts-wd)").children];
    const dayEl = (n) => cells.find((c) => c.firstChild && c.firstChild.textContent.trim() === String(n));
    const calSub = q(2, ".ts-sheet > .ts-sub");
    const DAYS = {
      6:  { n: "Spotify", w: "Sun 6 Dec \u00b7 in 2 days", p: FX.text("\u20b9139"), t: "#E4F1E8", d: "#2F6B45", c: "#1DB954", l: "spotify" },
      9:  { n: "Claude", w: "Wed 9 Dec \u00b7 in 5 days", p: FX.text("\u20b91,999"), t: "#F6E6DC", d: "#A4512F", c: "#D97757", l: "claude" },
      18: { n: "YouTube Premium", w: "Fri 18 Dec \u00b7 in 14 days", p: FX.text("YouTube \u20b9149").slice(8), t: "#F8E7E3", d: "#C2574A", c: "#FF0000", l: "youtube" }
    };
    const selectDay = (n, instant) => {
      const d = DAYS[n];
      cells.forEach((c) => c.classList.toggle("sel", c === dayEl(n)));
      calSub.style.setProperty("--t", d.t); calSub.style.setProperty("--d", d.d);
      const lg = calSub.querySelector(".ts-disc svg");
      lg.setAttribute("style", "--c:" + d.c); lg.querySelector("use").setAttribute("href", "#l-" + d.l);
      calSub.querySelector("b").textContent = d.n; calSub.querySelector("i").textContent = d.w; calSub.querySelector(".pr").textContent = d.p;
      if (!instant && auto) { calSub.classList.remove("flip"); void calSub.offsetWidth; calSub.classList.add("flip"); }
    };
    const chips = [...q(3, ".ts-chips").children];
    const donut = q(4, ".ts-donut"), circles = [...donut.querySelectorAll("circle")];
    const mid = donut.querySelector(".mid"), midT = [mid.children[0], mid.children[1], mid.children[2]];
    const MID0 = midT.map((e) => e.textContent);
    const setMid = (a) => a.forEach((v, k) => { midT[k].textContent = FX.text(v); });
    const pickSlice = (k, label) => { donut.classList.add("pick"); circles.forEach((c, j) => c.classList.toggle("sel", j === k)); setMid(label); };
    // where a slice sits on the ring: from its dash length + offset
    const slicePoint = (k) => {
      const c = circles[k], len = parseFloat(c.style.strokeDasharray), off = parseFloat(c.style.strokeDashoffset);
      const th = (-90 + ((-off + len / 2) / 251.33) * 360) * Math.PI / 180;
      const p = rel(donut, stack), W = donut.offsetWidth, u = W / 100;
      return { x: p.x - 4, y: p.y - 4, w: W + 8, h: W + 8, r: "50%", fx: p.x + (50 + 40 * Math.cos(th)) * u, fy: p.y + (50 + 40 * Math.sin(th)) * u };
    };

    let cur = -1, nb = 1, timers = [], iv = 0, raf = 0, lastBeat = null;
    const later = (ms, fn) => { timers.push(setTimeout(fn, ms)); };
    const clearT = () => { timers.forEach(clearTimeout); timers = []; clearInterval(iv); iv = 0; };

    // the beats of every screen: [what to point at, call-out message, extra action]
    const BEATS = [
      [ // Home
        { el: ".ts-card.hot", t: "Days left", d: "Each card shows how many days are left until that app charges you.",
          run: () => { later(1100, () => toast.classList.add("in")); later(3400, () => toast.classList.remove("in")); } },
        { el: ".ts-rail", drag: 1, t: "Swipe for more", d: "Swipe sideways to see the rest of the month.",
          run: () => later(1000, () => {
            rail.style.setProperty("--sw", -Math.max(0, rail.scrollWidth - (stack.clientWidth - rail.offsetLeft) + 6) + "px");
            rail.classList.add("swiped");
            const f = aimed; if (f) stack.style.setProperty("--tx", (f.fx - 80) + "px");
          }) },
        { el: ".ts-hero", t: "Money on apps you don\u2019t open", d: "The top card adds up what you pay each month for apps not opened in 50 or more days." }
      ],
      [ // Subscriptions
        { el: ".ts-sub.hot", t: "Apps you stopped opening", d: "Anything not opened for 50 days or more is listed here, with what it costs." },
        { el: ":scope > :nth-child(2)", pad: 7, t: "What you pay in all", d: "All 7 subscriptions add up to \u20b92,655 a month in the sample." },
        { el: ":scope > :nth-child(4)", t: "Apps you still open", d: "Apps you still open are kept in a separate list, so the two groups are easy to tell apart." }
      ],
      [ // Calendar
        { el: () => dayEl(6), t: "Tap a day", d: "See which app charges on that day, and how much.", pick: 6 },
        { el: () => dayEl(9), t: "9 December", d: "Claude charges \u20b91,999 on this day, 5 days from now.", pick: 9 },
        { el: () => dayEl(18), t: "18 December", d: "YouTube Premium charges \u20b9149 on this day, 14 days from now.", pick: 18 }
      ],
      [ // Add
        { el: ".ts-opt.hot", t: "Scan my Gmail", d: "The fastest way. You approve each subscription before it is added." },
        { el: ".ts-opt:not(.hot)", t: "Add one yourself", d: "Search popular apps, or type any name." },
        { el: ".ts-chips", pad: 5, t: "Popular apps", d: "Netflix, Spotify, ChatGPT, Canva and Disney+ Hotstar are in the list to pick from.",
          run: () => later(900, () => { let k = -1; iv = setInterval(() => { k = (k + 1) % chips.length; chips.forEach((c, j) => c.classList.toggle("pick", j === k)); }, 620); }) }
      ],
      [ // Insights
        { el: ".ts-bars .hot", t: "Tap a bar", d: "Each bar is one month. Tap a bar, then a slice, to see where the money went." },
        { slice: 1, t: "Tap a slice", d: "Claude is the biggest slice: \u20b91,999 of the \u20b92,655 a month.", run: () => later(950, () => pickSlice(1, ["CLAUDE", "\u20b91,999", "a month"])) },
        { slice: 2, t: "Next slice", d: "Spotify takes \u20b9139 a month.", run: () => later(950, () => pickSlice(2, ["SPOTIFY", "\u20b9139", "a month"])) }
      ],
      [ // Profile
        { el: (s) => s.querySelectorAll(".ts-item")[0], t: "Gmail check", d: "Shows when Foxbell last checked your Gmail. In the sample that was 2 days ago." },
        { el: (s) => s.querySelectorAll(".ts-item")[1], t: "Reminders", d: "Foxbell reminds you 2 days before a charge." },
        { el: (s) => s.querySelectorAll(".ts-item")[2], t: "Unused after 50 days", d: "An app you have not opened for 50 days moves to the not-used-lately list." }
      ]
    ];
    BEATS[2].forEach((b) => { b.run = () => later(950, () => selectDay(b.pick)); });

    const target = (b, scr) => {
      if (b.slice) return slicePoint(b.slice);
      const el = typeof b.el === "function" ? b.el(scr) : scr.querySelector(b.el);
      const r = el && rel(el, stack);
      if (!r) return null;
      const o = { x: r.x, y: r.y, w: el.offsetWidth, h: el.offsetHeight, r: getComputedStyle(el).borderTopLeftRadius };
      if (b.drag) { o.w = Math.min(o.w, stack.clientWidth - o.x - 6); o.fx = o.x + o.w * 0.8; }
      if (b.pad) { o.x -= b.pad; o.y -= b.pad * 0.8; o.w += b.pad * 2; o.h += b.pad * 1.6; o.r = "16px"; }
      return o;
    };
    let aimed = null;
    const setVars = (o) => {
      const st = stack.style;
      aimed = { fx: o.fx != null ? o.fx : o.x + o.w / 2, fy: o.fy != null ? o.fy : o.y + o.h / 2 };
      st.setProperty("--rx", o.x + "px"); st.setProperty("--ry", o.y + "px");
      st.setProperty("--rw", o.w + "px"); st.setProperty("--rh", o.h + "px"); st.setProperty("--rr", o.r);
      return aimed;
    };
    const setCy = (o) => {
      const off = rel(stack, phoneBox);
      if (!off || !o) return;
      const cy = off.y + o.y + o.h / 2 - 28;
      card.style.setProperty("--cy", Math.max(0, Math.min(cy, call.offsetHeight - card.offsetHeight)) + "px");
    };
    const press = () => { tap.classList.remove("press"); void tap.offsetWidth; tap.classList.add("press"); };
    tap.addEventListener("animationend", (e) => { if (e.animationName === "tapWave") tap.classList.remove("press"); });

    const aim = (o, snap) => {
      const st = stack.style;
      if (!auto) { setVars(o); ring.classList.add("on"); return; }
      if (snap) {                              // new screen: place the ring, finger comes in from the corner
        ring.classList.add("snap"); tap.classList.add("snap"); ring.classList.remove("on"); tap.classList.remove("on");
        const f = setVars(o);
        st.setProperty("--tx", (f.fx + 46) + "px"); st.setProperty("--ty", (f.fy + 80) + "px");
        void stack.offsetWidth;
        ring.classList.remove("snap"); tap.classList.remove("snap");
        later(480, () => { ring.classList.add("on"); tap.classList.add("on"); st.setProperty("--tx", f.fx + "px"); st.setProperty("--ty", f.fy + "px"); later(950, press); });
      } else {                                  // same screen: glide to the next target
        const f = setVars(o);
        st.setProperty("--tx", f.fx + "px"); st.setProperty("--ty", f.fy + "px");
        later(950, press);
      }
    };

    // call-out = chat message: dots first, then the words
    const message = (t, d, instant) => {
      clearTimeout(card._t);
      const apply = () => { cT.textContent = t; words(cD, FX.text(d)); card.classList.remove("typing"); if (lastBeat) setCy(lastBeat); };
      if (instant || !auto) { apply(); return; }
      card.classList.add("typing");
      card._t = setTimeout(apply, 560);
    };

    const go = (i, k, instant) => {
      const b = BEATS[i][k], o = target(b, screens[i]);
      if (!o) return;
      lastBeat = o;
      aim(o, k === 0);
      setCy(o);
      message(b.t, b.d, instant);
      if (auto && b.run) b.run();
    };

    // big numbers count up each time a screen opens
    const count = (scr) => scr.querySelectorAll(".cnt").forEach((el) => {
      const to = +el.dataset.to;
      cancelAnimationFrame(el._r);
      el.textContent = FX.money(to);
    });

    // put a screen back to its starting state
    const reset = (i) => {
      if (i === 0) { rail.style.transition = "none"; rail.classList.remove("swiped"); void rail.offsetWidth; rail.style.transition = ""; }
      if (i === 2) selectDay(6, true);
      if (i === 3) chips.forEach((c) => c.classList.remove("pick"));
      if (i === 4) { donut.classList.remove("pick"); circles.forEach((c) => c.classList.remove("sel")); setMid(MID0); }
    };

    // gliding white highlight behind the active step (desktop)
    let hy = 0, hh = 0, hraf = 0, hUntil = 0, hInit = false;
    const hlStep = () => {
      const t = tabs[cur];
      if (!t || !tour.classList.contains("hl-on")) { hraf = 0; return; }
      const ty = t.offsetTop, th = t.offsetHeight, f = reduce ? 1 : 0.14;
      if (!hInit) { hy = ty; hh = th; hInit = true; } else { hy += (ty - hy) * f; hh += (th - hh) * f; }
      hl.style.transform = "translateY(" + hy.toFixed(1) + "px)"; hl.style.height = hh.toFixed(1) + "px";
      hraf = (Math.abs(ty - hy) > 0.3 || Math.abs(th - hh) > 0.3 || performance.now() < hUntil) ? requestAnimationFrame(hlStep) : 0;
    };
    const followHl = () => { hUntil = performance.now() + 900; if (!hraf) hraf = requestAnimationFrame(hlStep); };
    const mq = matchMedia("(min-width: 981px)");
    const sync = () => { tour.classList.toggle("hl-on", mq.matches); tour.classList.toggle("acc", mq.matches); hInit = false; followHl(); };
    mq.addEventListener("change", sync);
    sync();

    const show = (i, force) => {
      if (i === cur && !force) return;
      clearT(); toast.classList.remove("in");
      const first = cur < 0;
      cur = i; nb = 1;
      tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; t.classList.remove("run"); });
      screens.forEach((el, k) => el.classList.toggle("on", k === i));
      icons.forEach((el) => el.classList.toggle("on", el.dataset.t === screens[i].dataset.tab));
      reset(i);
      if (auto) { tabs[i].style.setProperty("--dwell", BEATS[i].length * GAP + "ms"); void tabs[i].offsetWidth; tabs[i].classList.add("run"); }
      if (strip.scrollWidth > strip.clientWidth + 4) {
        const t = tabs[i];
        strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
      }
      count(screens[i]);
      go(i, 0, first);
      followHl();
    };

    // the beats follow the step's progress bar, so pause / hover-free / hidden all stay in step with it
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const bar = tabs[cur] && tabs[cur].querySelector(".tp");
      const an = bar && bar.getAnimations()[0];
      if (!an) return;
      const t = +an.currentTime;
      while (nb < BEATS[cur].length && t >= nb * GAP) go(cur, nb++);
    };
    const startLoop = () => { if (auto && !raf) raf = requestAnimationFrame(loop); };
    const stopLoop = () => { cancelAnimationFrame(raf); raf = 0; };

    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(i));
      t.addEventListener("keydown", (e) => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!k) return;
        e.preventDefault();
        const n = (i + k + tabs.length) % tabs.length;
        show(n); tabs[n].focus();
      });
      t.querySelector(".tp").addEventListener("animationend", () => show((i + 1) % tabs.length));
    });
    // keyboard focus on the steps holds the tour; the mouse never does
    strip.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) tour.classList.add("held"); });
    strip.addEventListener("focusout", () => tour.classList.remove("held"));
    if (pp) {
      if (!auto) pp.hidden = true;
      pp.addEventListener("click", () => {
        const p = !tour.classList.contains("paused");
        tour.classList.toggle("paused", p);
        pp.setAttribute("aria-pressed", p ? "true" : "false");
        pp.querySelector(".pl").textContent = p ? "Play tour" : "Pause tour";
      });
    }

    let seen = false;
    const relayout = () => { if (cur >= 0 && lastBeat) { const b = BEATS[cur][Math.max(nb - 1, 0)], o = target(b, screens[cur]); if (o) { lastBeat = o; const st = stack.style, f = setVars(o); ring.classList.add("snap"); tap.classList.add("snap"); st.setProperty("--tx", f.fx + "px"); st.setProperty("--ty", f.fy + "px"); void stack.offsetWidth; ring.classList.remove("snap"); tap.classList.remove("snap"); setCy(o); } } followHl(); };
    let gone = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => {
      const r = e.intersectionRatio;
      if (r === 0) { tour.classList.remove("live"); stopLoop(); gone = true; return; }
      if (r < 0.35) return;
      tour.classList.add("live");
      startLoop();
      if (!seen || gone) { seen = true; gone = false; tour.classList.add("seen"); clearT(); toast.classList.remove("in"); go(cur, 0, true); nb = 1; }   // every time it scrolls back into view: play the opening beat again
      count(screens[cur]);
    }, { threshold: [0, 0.35] }).observe(tour);
    show(0);
    addEventListener("resize", relayout);
    addEventListener("load", relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  })();

  // ---- FAQ, third design: numbered cards, one answer open at a time ----
  (function () {
    const list = document.getElementById("f3-list");
    if (!list) return;
    const items = [...list.querySelectorAll(".f3-it")];
    const set = (it, open) => {
      it.classList.toggle("open", open);
      it.querySelector(".f3-q").setAttribute("aria-expanded", String(open));
      it.querySelector(".f3-a").toggleAttribute("inert", !open);
    };
    const toggle = (it) => { const willOpen = !it.classList.contains("open"); items.forEach((o) => set(o, o === it && willOpen)); };
    items.forEach((it) => it.querySelector(".f3-q").addEventListener("click", () => toggle(it)));
    list.addEventListener("keydown", (e) => {
      const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
      const qs = items.map((it) => it.querySelector(".f3-q")), at = qs.indexOf(document.activeElement);
      if (at < 0 || !keys.includes(e.key)) return;
      e.preventDefault();
      qs[e.key === "Home" ? 0 : e.key === "End" ? qs.length - 1 : (at + (e.key === "ArrowDown" ? 1 : qs.length - 1)) % qs.length].focus();
    });
    items.forEach((it, i) => set(it, i === 0));
    if (!("IntersectionObserver" in window)) { list.classList.add("in"); return; }
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.intersectionRatio >= 0.12) list.classList.add("in");
      else if (e.intersectionRatio === 0) list.classList.remove("in");   // fully out of view: reset, so it plays again on return
    }), { threshold: [0, 0.12] }).observe(list);
  })();

  // ---- Prices: one membership card for each subscription. Tap a card to turn it over ----
  (function () {
    const g = document.getElementById("wl-cards");
    if (!g) return;
    const cards = [...g.querySelectorAll(".wc")];
    const flip = (c) => { c.setAttribute("aria-pressed", String(c.classList.toggle("flip"))); };
    cards.forEach((c) => {
      c.addEventListener("click", () => flip(c));
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(c); } });
    });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !("IntersectionObserver" in window)) return;
    const setPile = () => cards.forEach((c, i) => {   // where each card sits in the pile (wide screens)
      c.style.setProperty("--dx", (g.offsetWidth / 2 - (c.offsetLeft + c.offsetWidth / 2)) + "px");
      c.style.setProperty("--dy", (g.offsetHeight / 2 - (c.offsetTop + c.offsetHeight / 2)) + "px");
      c.style.setProperty("--rz", ((i - 2.5) * 2.2) + "deg");
    });
    g.classList.add("anim");
    setPile();
    addEventListener("resize", () => { if (!g.classList.contains("in")) setPile(); });
    let dealT;
    new IntersectionObserver((es) => es.forEach((e) => {
      const on = g.classList.contains("in");
      if (e.intersectionRatio >= 0.25 && !on) {
        g.classList.add("in", "deal"); clearTimeout(dealT); dealT = setTimeout(() => g.classList.remove("deal"), 1800);
      } else if (e.intersectionRatio === 0 && on) {   // fully out of view: gather the cards again, so the deal replays on return
        g.classList.add("snap"); g.classList.remove("in", "deal");
        cards.forEach((c) => { c.classList.remove("flip"); c.setAttribute("aria-pressed", "false"); });
        requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove("snap")));
      }
    }), { threshold: [0, 0.25] }).observe(g);
  })();

  // ---- Mobile menu ----
  const burger = nav.querySelector(".burger");
  const menu = document.getElementById("menu");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    root.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", !open);
    menu.inert = !open;
  };
  menu.inert = true;
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); burger.focus(); } });
  matchMedia("(min-width: 981px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  // ---- Hero light + phone tilt ----
  if (hero && !reduce && fine) {
    const bezel = document.querySelector(".bezel");
    hero.addEventListener("pointermove", (e) => {
      const h = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", (e.clientX - h.left) + "px");
      hero.style.setProperty("--my", (e.clientY - h.top) + "px");
      const b = bezel.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (b.left + b.width / 2)) / 600));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (b.top + b.height / 2)) / 600));
      bezel.style.setProperty("--ry", (nx * 9).toFixed(2) + "deg");
      bezel.style.setProperty("--rx", (-ny * 7).toFixed(2) + "deg");
      bezel.style.setProperty("--gx", ((e.clientX - b.left) / b.width * 100).toFixed(1) + "%");
      bezel.style.setProperty("--gy", ((e.clientY - b.top) / b.height * 100).toFixed(1) + "%");
      bezel.style.setProperty("--go", 1);
    });
    hero.addEventListener("pointerleave", () => {
      ["--rx", "--ry"].forEach((p) => bezel.style.setProperty(p, "0deg"));
      bezel.style.setProperty("--go", 0);
    });
  }

  // ---- Number helper: tween any element's ₹ amount ----
  const tween = (el, to) => {
    el.textContent = FX.money(to);
  };

  // ---- Interactive spend chart (works with or without motion) ----
  const spend = document.querySelector(".spend");
  const fig = document.getElementById("fig");
  const label = document.getElementById("figlabel");
  const othersList = document.getElementById("others");
  const rows = [...document.querySelectorAll(".spend .srow")];
  const segs = [...document.querySelectorAll(".spend .stack i")];
  const TOTAL = FX.cur === "USD" ? 906.51 : 31861, DEFAULT_LABEL = label ? label.textContent : "";
  let shown = TOTAL, sel = null;
  const setFig = (to) => {
    if (reduce) { fig.textContent = FX.money(to); shown = to; return; }
    tween(fig, to, { from: shown, dur: 800 }); shown = to;
  };
  const select = (k) => {
    sel = sel === k ? null : k;
    spend.classList.toggle("has-sel", !!sel);
    rows.forEach((r) => { const on = r.dataset.k === sel; r.classList.toggle("is-sel", on); r.setAttribute("aria-pressed", on); });
    segs.forEach((g) => g.classList.toggle("on", g.dataset.k === sel));
    const r = rows.find((x) => x.dataset.k === sel);
    if (r) {
      const names = { claude: "Claude", spotify: "Spotify", others: "The other five" };
      label.textContent = `${names[sel]}, ${Math.round(+r.dataset.p)}% of the year`;
      setFig(+r.dataset.amt);
    } else { label.textContent = DEFAULT_LABEL; setFig(TOTAL); }
    othersList.hidden = sel !== "others";
  };
  rows.forEach((r) => r.addEventListener("click", () => select(r.dataset.k)));
  if (fine) rows.forEach((r) => {
    r.addEventListener("pointerenter", () => { if (!sel) { spend.classList.add("has-sel"); segs.forEach((g) => g.classList.toggle("on", g.dataset.k === r.dataset.k)); rows.forEach((x) => x.classList.toggle("peek", x === r)); } });
    r.addEventListener("pointerleave", () => { if (!sel) { spend.classList.remove("has-sel"); segs.forEach((g) => g.classList.remove("on")); } });
  });

  // ---- Tiles: tap/Enter to open; pointer tilt + glare on desktop ----
  const tiles = [...document.querySelectorAll(".tile")];
  tiles.forEach((t) => {
    const inn = t.querySelector(".tile-in");
    inn.addEventListener("click", () => inn.classList.toggle("open"));
    inn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inn.classList.toggle("open"); } });
    if (!reduce && fine) {
      inn.addEventListener("pointermove", (e) => {
        const b = inn.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        inn.style.setProperty("--ry", ((x - .5) * 10).toFixed(2) + "deg");
        inn.style.setProperty("--rx", ((.5 - y) * 8).toFixed(2) + "deg");
        inn.style.setProperty("--gx2", (x * 100).toFixed(1) + "%");
        inn.style.setProperty("--gy2", (y * 100).toFixed(1) + "%");
      });
      inn.addEventListener("pointerleave", () => { inn.style.setProperty("--rx", "0deg"); inn.style.setProperty("--ry", "0deg"); });
    }
  });
  const stage = document.getElementById("stage");
  if (stage && !reduce && fine) {
    stage.addEventListener("pointermove", (e) => {
      const b = stage.getBoundingClientRect();
      stage.style.setProperty("--gx", (e.clientX - b.left) + "px");
      stage.style.setProperty("--gy", (e.clientY - b.top) + "px");
    });
  }

  // ---- Scroll: reveals, counters, bars, subtle tile parallax ----
  if (root.classList.contains("js")) {
    // Headline: each word rises out of a mask
    const h1 = document.querySelector(".hero h1");
    h1?.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    let wk = 0;
    h1?.querySelectorAll(".ln").forEach((ln) => {
      ln.innerHTML = ln.textContent.trim().split(/\s+/)
        .map((w) => `<span class="w" aria-hidden="true"><span style="--k:${wk++}">${w}</span></span>`).join(" ");
    });

    const heroTween = (el, to, { from = 0, delay = 0, dur = 1300 } = {}) => {
      clearTimeout(el._t); cancelAnimationFrame(el._r);
      el._t = setTimeout(() => {
        const t0 = performance.now();
        const tick = (now) => {
          const p = Math.max(0, Math.min((now - t0) / dur, 1));
          el.textContent = "₹" + fmt.format(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 4))));
          if (p < 1) el._r = requestAnimationFrame(tick);
        };
        el._r = requestAnimationFrame(tick);
      }, delay);
    };

    // Hero numbers count up (on load, and again whenever the hero returns to view)
    const heroNums = [document.querySelector(".rupee"), ...[...document.querySelectorAll(".facts b")].filter((b) => b.textContent.includes("₹"))].filter(Boolean);
    heroNums.forEach((el) => { el.dataset.n = el.textContent.replace(/[^\d]/g, ""); el.textContent = "₹0"; });
    const runHero = () => heroNums.forEach((el, i) => heroTween(el, +el.dataset.n, { delay: (i ? 800 + i * 120 : 900) }));
    runHero();
    let heroGone = false;
    if (hero) new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.intersectionRatio === 0 && !heroGone) {
        heroGone = true; hero.classList.add("off");
        heroNums.forEach((el) => { clearTimeout(el._t); cancelAnimationFrame(el._r); el.textContent = "₹0"; });
      } else if (e.intersectionRatio >= 0.35 && heroGone) {
        heroGone = false; void hero.offsetWidth; hero.classList.remove("off"); runHero();
      }
    }), { threshold: [0, 0.35] }).observe(hero);

    // Elements that reveal
    const rvSel = ".app-hero-copy > *, .faq-head > *, .faq-split .qa, .shot, .bell-split > div, .show-head > *, .name-story, .mq-stack, .contact-grid > *, .stage-head, #month > h3, #month > .intro, #month > .m-chips, #sample .sh-copy > *, #sample .sh-stats, #app .wrap > .eyebrow, #app .wrap > :is(h1, h2), #app .wrap > .intro, .tour-tabs, .tour-phone, #plain .wrap > .eyebrow, #plain .wrap > h2, #plain .wrap > .intro, .story > .st, .faq-top > *, .fq, .f3-head > *, .wl-copy > *, .wl-key, #watch .wrap > .eyebrow, #watch .wrap > :is(h1, h2), #watch .wrap > .intro, .spend .wrap > .eyebrow, .spend .wrap > :is(h1, h2), .spend .wrap > .intro, .free-card, .year-head > *, .spend-total, .spend-list > .spend-foot, .close-bar";
    const groups = new Map();
    document.querySelectorAll(rvSel).forEach((el) => {
      el.classList.add("rv");
      const i = groups.get(el.parentElement) || 0; groups.set(el.parentElement, i + 1);
      el.style.setProperty("--i", Math.min(i, 5));
    });
    document.querySelector("#sample .sh-stats")?.style.setProperty("--i", 3);
    document.querySelectorAll(".charge").forEach((el, i) => el.style.setProperty("--i", i));
    document.querySelector(".sum")?.style.setProperty("--i", 6);
    tiles.forEach((t, i) => t.style.setProperty("--i", i));
    rows.forEach((r, i) => r.style.setProperty("--i", i));

    if (fig) fig.textContent = FX.money(0);
    const targets = document.querySelectorAll(".rv, .charge, .sum, .sheet, .tile, .srow, .spend-total, .fstep");
    // December table: amounts count up, the days-left chip counts down
    const rowFx = (t) => {
      const i = +t.style.getPropertyValue("--i") || 0, delay = i * 90 + 250;
      const amt = t.querySelector(".amt, .sum span:last-child") || t.querySelector("span:last-child");
      if (t.matches(".sum")) { const el = t.querySelector("span:last-child"); el.dataset.n = el.dataset.n || el.textContent.replace(/[^\d.]/g, ""); el.textContent = FX.money(0); tween(el, +el.dataset.n, { delay, dur: 1500 }); return; }
      if (amt) { amt.dataset.n = amt.dataset.n || amt.textContent.replace(/[^\d.]/g, ""); amt.textContent = FX.money(0); tween(amt, +amt.dataset.n, { delay, dur: 1100 }); }
      const chip = t.querySelector(".chip");
      if (chip) {
        chip.dataset.n = chip.dataset.n || chip.textContent.replace(/\D/g, "");
        const end = +chip.dataset.n, start = end + 8; chip.textContent = start + "d";
        clearInterval(chip._i);
        setTimeout(() => { let v = start; chip._i = setInterval(() => { v--; chip.textContent = v + "d"; if (v <= end) clearInterval(chip._i); }, 70); }, delay + 250);
      }
    };

    // Sample head: the three numbers count up as the card arrives
    const statFx = (t) => t.querySelectorAll("b[data-n]").forEach((b) => {
      b.textContent = b.hasAttribute("data-cur") ? FX.money(+b.dataset.n) : fmt.format(+b.dataset.n);
    });

    // Replays: enter -> animate in, fully out of view -> reset, so scrolling either way re-triggers
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const t = e.target;
        if (e.intersectionRatio >= 0.18 && !t.classList.contains("in")) {
          t.classList.add("in");
          if (t.matches(".charge, .sum")) rowFx(t);
          if (t.matches(".sh-stats")) statFx(t);
          if (t.matches(".tile")) {
            const n = t.querySelector(".tile-amt b");
            if (n) { const d = n.dataset.n || (n.dataset.n = n.textContent.replace(/[^\d.]/g, "")); n.textContent = FX.money(0); tween(n, +d, { delay: +t.style.getPropertyValue("--i") * 90 + 300, dur: 1200 }); }
            const sum = t.querySelector("#tlsum"); if (sum) { sum.textContent = FX.money(0); tween(sum, FX.cur === "USD" ? 118.95 : 2741, { delay: 700, dur: 2200 }); }
            const ud = t.querySelector(".uring b"); if (ud) { let v = 0, end = +ud.dataset.n; ud.textContent = 0; clearInterval(ud._i); setTimeout(() => { ud._i = setInterval(() => { v += 2; ud.textContent = Math.min(v, end); if (v >= end) clearInterval(ud._i); }, 30); }, 600); }
          }
          if (t.matches(".fstep")) { const n = t.querySelector(".ring b"); if (n) { const end = +n.dataset.n; let v = end + 7; n.textContent = v; clearInterval(n._i); setTimeout(() => { n._i = setInterval(() => { v--; n.textContent = v; if (v <= end) clearInterval(n._i); }, 190); }, 500); } }
          if (t.matches(".spend-total") && !sel) { tween(fig, TOTAL); shown = TOTAL; }
        } else if (e.intersectionRatio === 0 && t.classList.contains("in")) {
          t.classList.remove("in");
          
        }
      });
    }, { threshold: [0, 0.18], rootMargin: "0px 0px -6% 0px" });
    targets.forEach((el) => io.observe(el));


    // Timeline progress line follows the scroll
    const flow = document.getElementById("flow");
    const flowSync = () => {
      const r = flow.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / (r.height * 0.85)));
      flow.style.setProperty("--p", p.toFixed(3));
    };
    if (flow) { document.addEventListener("scroll", flowSync, { passive: true }); flowSync(); }

  }
  // ---- Contact form: opens the visitor's email app with the message filled in ----
  const cform = document.getElementById("contact-form");
  const cstat = document.getElementById("cf-status");
  cform?.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = (n) => cform.elements[n].value.trim();
    const subject = "Foxbell: message from " + v("name");
    const body = v("message") + "\r\n\r\n" + v("name") + "\r\n" + v("email");
    location.href = "mailto:app.voola@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    cstat.textContent = "Opening your email app. If nothing opens, write to app.voola@gmail.com.";
  });

  // ---- Photos drift slowly against the scroll ----
  if (!reduce) {
    const drift = [...document.querySelectorAll("[data-drift]")];
    let queued = false;
    const run = () => {
      queued = false;
      drift.forEach((el) => {
        const b = el.parentElement.getBoundingClientRect();
        if (b.bottom < -120 || b.top > innerHeight + 120) return;
        const p = Math.max(-1, Math.min(1, (b.top + b.height / 2 - innerHeight / 2) / innerHeight));
        el.style.setProperty("--dy", (p * -16).toFixed(1) + "px");
      });
    };
    document.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener("resize", run);
    run();
  }
  // Step cards: the picture tilts toward the pointer with a soft glare
  (() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll(".story .st").forEach((st) => {
      const sg = st.querySelector(".sg"); if (!sg) return;
      st.addEventListener("pointermove", (e) => {
        const r = sg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        sg.style.setProperty("--ry", ((px - 0.5) * 14).toFixed(2) + "deg");
        sg.style.setProperty("--rx", ((0.5 - py) * 10).toFixed(2) + "deg");
        sg.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        sg.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
        sg.style.setProperty("--go", "1");
      });
      st.addEventListener("pointerleave", () => { ["--rx", "--ry", "--go"].forEach((k) => sg.style.removeProperty(k)); });
    });
  })();

// The app page hero: open the icons once loaded, and again each time the photo comes back into view
(() => {
  const pop = document.querySelector(".pop");
  if (!pop) return;
  Promise.all([...pop.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))).then(() => {
    new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= .25) pop.classList.add("go");
      else if (!e.isIntersecting) pop.classList.remove("go");
    }, { threshold: [0, .25] }).observe(pop);
  });
})();
