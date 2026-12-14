// Live M/M/1 queue: Poisson arrivals at rate u, exponential service with mean 1.
// Time is measured in average task lengths, so mean wait should approach u / (1 - u).
(() => {
  const g = document.getElementById("dots");
  const rho = document.getElementById("rho");
  if (!g || !rho) return;

  const NS = "http://www.w3.org/2000/svg";
  const DESK = 470, GAP = 15, MAX_DOTS = 29, SECONDS_PER_TASK = 0.8;
  // a long silent warm-up and window, otherwise the measured mean swings far from theory
  const WARMUP = 4000, WINDOW = 4000;

  const overflow = document.getElementById("overflow"), rhoOut = document.getElementById("rhoOut");
  const pauseBtn = document.getElementById("pause"), inLine = document.getElementById("inLine");
  const measured = document.getElementById("measured"), theory = document.getElementById("theory");
  const exp = mean => -Math.log(1 - Math.random()) * mean;
  const fmt = w => (w < 10 ? w.toFixed(1) : String(Math.round(w))) + "×";

  let u, t, nextArrival, serviceEnd, queue, serving, waits;
  const nodes = [];
  let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false;

  function reset() {
    u = rho.value / 100; t = 0; nextArrival = exp(1 / u); serviceEnd = Infinity;
    queue = []; serving = null; waits = [];
    rhoOut.value = rho.value + "%";
    theory.textContent = fmt(u / (1 - u));
    measured.textContent = "–";
  }

  function step(dt) {
    const end = t + dt;
    for (;;) {
      const nextT = Math.min(nextArrival, serviceEnd);
      if (nextT > end) break;
      t = nextT;
      if (nextArrival === t) { queue.push({ arrived: t, x: 0 }); nextArrival = t + exp(1 / u); }
      else { serving = null; serviceEnd = Infinity; }
      if (!serving && queue.length) {
        serving = queue.shift();
        waits.push(t - serving.arrived);
        if (waits.length > WINDOW) waits.shift();
        serviceEnd = t + exp(1);
      }
    }
    t = end;
  }

  function draw(snap) {
    const all = serving ? [serving, ...queue] : queue, shown = all.slice(0, MAX_DOTS);
    while (nodes.length < shown.length) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", 5.5); c.setAttribute("cy", 48);
      g.appendChild(c); nodes.push(c);
    }
    nodes.forEach((c, i) => {
      const d = shown[i];
      if (!d) { c.style.display = "none"; return; }
      const atDesk = i === 0 && serving;
      const target = atDesk ? DESK - 12 : DESK - 12 - i * GAP - (serving ? 0 : GAP);
      d.x = snap ? target : d.x ? d.x + (target - d.x) * 0.18 : 10;
      c.style.display = "";
      c.setAttribute("cx", d.x.toFixed(1));
      c.setAttribute("fill", atDesk ? "var(--blue)" : "none");
      c.setAttribute("stroke", atDesk ? "var(--blue)" : "var(--ink)");
    });
    overflow.textContent = all.length > MAX_DOTS ? "+" + (all.length - MAX_DOTS) : "";
    inLine.textContent = queue.length;
    if (waits.length > 20) measured.textContent = fmt(waits.reduce((a, b) => a + b, 0) / waits.length);
  }

  let last = 0, running = false;
  function frame(now) {
    if (paused || !visible) { running = false; return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    step(dt / SECONDS_PER_TASK); draw();
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || paused || !visible) return;
    running = true;
    requestAnimationFrame(n => { last = n; requestAnimationFrame(frame); });
  }

  rho.addEventListener("input", () => { reset(); step(WARMUP); draw(true); });
  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "Play" : "Pause";
    start();
  });
  // stop the animation loop while the figure is off screen
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(g.closest("figure"));

  pauseBtn.textContent = paused ? "Play" : "Pause";
  reset(); step(WARMUP); draw(true);
})();
