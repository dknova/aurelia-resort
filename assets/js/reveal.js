/* Scroll-in animations. Uses translate, scale and rotate so card tilts and hover lifts still work. */
(() => {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window) ||
    !Element.prototype.animate
  )
    return;
  const narrow = matchMedia("(max-width: 850px)").matches,
    held = new Map();
  const io = new IntersectionObserver(
    (list) =>
      list.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const a = held.get(e.target);
        if (!a) return;
        held.delete(e.target);
        a.onfinish = () => a.cancel();
        a.play();
      }),
    { threshold: 0.12 },
  );
  const add = (selector, from, step = 0, time = 900) =>
    document.querySelectorAll(selector).forEach((el, i) => {
      if (held.has(el)) return;
      const a = el.animate(
        [
          { opacity: 0, ...from(i) },
          { opacity: 1, translate: "0 0", scale: "1", rotate: "0deg" },
        ],
        {
          duration: time,
          delay: (i % 6) * step,
          easing: "cubic-bezier(.2,.7,.2,1)",
          fill: "both",
        },
      );
      a.pause();
      held.set(el, a);
      io.observe(el);
    });
  const up = () => ({ translate: "0 36px" }),
    side = (x) => ({ translate: narrow ? "0 36px" : x + "px 0" });
  /* top of page */
  add("#hero h1, #hero p, #hero a, #hero button", up, 140, 1000);
  /* each section has its own movement */
  add("#dining .menus article", () => ({ translate: "0 90px" }), 180, 1100);
  add("#wellness .rituals article", () => side(90), 200, 1000);
  add(
    "#events .invites article",
    (i) => ({ translate: "0 70px", rotate: (i - 1) * 10 + "deg" }),
    200,
    1100,
  );
  /* headings, text, buttons and any remaining cards */
  add("section h2:not(#contact h2)", up);
  add("section > p, section > button, section > .row, section > a.go", up);
  add("section .list > div, footer > *", up, 110);
})();

// Welcome paragraph: words light up as you scroll
(function () {
  var p = document.querySelector(".welcome > p");
  if (!p || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var words = p.textContent.trim().split(/\s+/);
  p.textContent = "";
  var spans = words.map(function (w, i) {
    var s = document.createElement("span");
    s.textContent = w;
    s.style.opacity = 0.15;
    if (i) p.appendChild(document.createTextNode(" "));
    return p.appendChild(s);
  });
  function paint() {
    var r = p.getBoundingClientRect(),
      h = innerHeight;
    // starts near the bottom of the screen, finishes near the upper third
    var t = Math.min(1, Math.max(0, (h * 0.95 - r.top) / (h * 0.65)));
    spans.forEach(function (s, i) {
      s.style.opacity =
        0.15 + 0.85 * Math.min(1, Math.max(0, t * spans.length - i));
    });
  }
  addEventListener("scroll", paint, { passive: true });
  addEventListener("resize", paint);
  paint();
})();

// Stay: show one room at a time
(function () {
  var box = document.querySelector("#stay .rooms");
  if (!box) return;
  var rooms = box.querySelectorAll("article");
  var picker = document.createElement("div");
  picker.className = "picker";
  function choose(n) {
    rooms.forEach(function (r, i) {
      r.classList.toggle("off", i !== n);
    });
    picker.querySelectorAll("button").forEach(function (b, i) {
      b.setAttribute("aria-pressed", i === n);
    });
  }
  rooms.forEach(function (r, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = r.querySelector("h3").textContent;
    b.onclick = function () {
      choose(i);
    };
    picker.appendChild(b);
  });
  box.before(picker);
  choose(0);
})();

// Stay: scrolling steps through the rooms, then the page moves on
(function () {
  var stay = document.querySelector("#stay");
  if (!stay || !stay.querySelector(".picker")) return;
  var pin = document.createElement("div");
  pin.className = "pin";
  while (stay.firstChild) pin.appendChild(stay.firstChild);
  stay.appendChild(pin);
  var tabs = pin.querySelectorAll(".picker button");
  var choose = Array.prototype.map.call(tabs, function (b) {
    return b.onclick;
  });
  var wide = matchMedia(
    "(min-width: 801px) and (min-height: 620px), (max-width: 800px) and (min-height: 500px)",
  );
  var current = 0;
  function step() {
    return innerHeight * 0.75;
  }
  function update() {
    if (!wide.matches) return;
    var passed = 88 - stay.getBoundingClientRect().top; // 88px = pin offset
    var n = Math.max(0, Math.min(tabs.length - 1, Math.floor(passed / step())));
    if (n !== current) {
      current = n;
      choose[n]();
    }
  }
  function size() {
    stay.classList.toggle("pinned", wide.matches);
    // one step per room, so the last one also stays on screen before moving on
    stay.style.height = wide.matches
      ? pin.offsetHeight + step() * tabs.length + "px"
      : "";
    update();
  }
  tabs.forEach(function (b, i) {
    b.onclick = function () {
      if (!wide.matches) {
        choose[i]();
        return;
      }
      var top = stay.getBoundingClientRect().top + scrollY - 88;
      scrollTo({ top: top + step() * i + 2, behavior: "smooth" });
    };
  });
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", size);
  stay.classList.toggle("pinned", wide.matches);
  size();
})();

// Nav: marker slides to the section on screen
(function () {
  var box = document.querySelector("nav .links");
  if (!box) return;
  var links = Array.prototype.slice.call(box.querySelectorAll("a"));
  var mark = box.appendChild(document.createElement("i"));
  function update() {
    var on = links[0];
    links.forEach(function (a) {
      var s = document.querySelector(a.getAttribute("href"));
      if (s && s.getBoundingClientRect().top < innerHeight * 0.4) on = a;
    });
    links.forEach(function (a) {
      a.classList.toggle("on", a === on);
    });
    mark.style.width = on.offsetWidth + "px";
    mark.style.translate = on.offsetLeft + "px";
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  if (document.fonts) document.fonts.ready.then(update);
  update();
})();

// Explore: a directory of places beside one large preview
(function () {
  var box = document.querySelector("#explore .mosaic");
  if (!box) return;
  var items = box.querySelectorAll("article");
  var dir = document.createElement("div");
  var list = document.createElement("div");
  dir.className = "dir";
  list.className = "list";
  function choose(n) {
    items.forEach(function (a, i) {
      a.classList.toggle("show", i === n);
    });
    list.querySelectorAll("button").forEach(function (b, i) {
      b.setAttribute("aria-pressed", i === n);
    });
  }
  items.forEach(function (a, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = a.querySelector("b").textContent;
    b.onmouseenter =
      b.onfocus =
      b.onclick =
        function () {
          choose(i);
        };
    list.appendChild(b);
  });
  box.before(dir);
  dir.append(list, box);
  choose(0);
})();

// Explore: scrolling steps through the places, then the page moves on
(function () {
  var sec = document.querySelector("#explore");
  if (!sec || !sec.querySelector(".dir")) return;
  var pin = document.createElement("div");
  pin.className = "pin";
  while (sec.firstChild) pin.appendChild(sec.firstChild);
  sec.appendChild(pin);
  var tabs = pin.querySelectorAll(".list button");
  var choose = Array.prototype.map.call(tabs, function (b) {
    return b.onclick;
  });
  var wide = matchMedia(
    "(min-width: 801px) and (min-height: 620px), (max-width: 800px) and (min-height: 500px)",
  );
  var current = 0;
  function step() {
    return innerHeight * 0.6;
  }
  function update() {
    if (!wide.matches) return;
    var passed = 88 - sec.getBoundingClientRect().top;
    var n = Math.max(0, Math.min(tabs.length - 1, Math.floor(passed / step())));
    if (n !== current) {
      current = n;
      choose[n]();
    }
  }
  function size() {
    sec.classList.toggle("pinned", wide.matches);
    sec.style.height = wide.matches
      ? pin.offsetHeight + step() * tabs.length + "px"
      : "";
    update();
  }
  tabs.forEach(function (b, i) {
    if (wide.matches) b.onmouseenter = b.onfocus = null;
    b.onclick = function () {
      if (!wide.matches) {
        choose[i]();
        return;
      }
      var top = sec.getBoundingClientRect().top + scrollY - 88;
      scrollTo({ top: top + step() * i + 2, behavior: "smooth" });
    };
  });
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", size);
  sec.classList.toggle("pinned", wide.matches);
  size();
})();

// Events: string lights that switch on bulb by bulb as you scroll
(function () {
  var sec = document.querySelector("#events");
  if (!sec) return;
  var cv = document.createElement("canvas");
  cv.className = "lights";
  cv.setAttribute("aria-hidden", "true");
  sec.appendChild(cv);
  var x = cv.getContext("2d"),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W,
    H = 260,
    bulbs = [],
    wires = [],
    t = 0,
    seen = false,
    raf = 0;
  function build() {
    var k = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth;
    cv.width = W * k;
    cv.height = H * k;
    x.setTransform(k, 0, 0, k, 0, 0);
    bulbs = [];
    wires = [];
    // a small, soft string behind and a large one in front
    [
      { y: 30, sag: 46, span: 250, size: 0.65, shift: -110, a: 0.7 },
      { y: 6, sag: 70, span: 340, size: 1, shift: 0, a: 1 },
    ].forEach(function (s) {
      for (var x0 = s.shift; x0 < W; x0 += s.span) {
        wires.push({ x0: x0, s: s });
        for (var j = 1; j < 6; j++) {
          var u = j / 6,
            bx = x0 + u * s.span;
          bulbs.push({
            x: bx,
            y: s.y + 4 * s.sag * u * (1 - u),
            size: s.size,
            a: s.a,
            at: Math.max(0, Math.min(1, bx / W)) * 0.85 + (j % 2) * 0.03,
            p: Math.random() * 6,
          });
        }
      }
    });
  }
  function glow(cx, cy, r, stops) {
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    stops.forEach(function (s) {
      g.addColorStop(s[0], s[1]);
    });
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.fill();
  }
  function draw(now) {
    x.clearRect(0, 0, W, H);
    wires.forEach(function (w) {
      x.globalAlpha = w.s.a;
      x.strokeStyle = "#1c0f12";
      x.lineWidth = 2.2 * w.s.size;
      x.beginPath();
      x.moveTo(w.x0, w.s.y);
      x.quadraticCurveTo(
        w.x0 + w.s.span / 2,
        w.s.y + w.s.sag * 2,
        w.x0 + w.s.span,
        w.s.y,
      );
      x.stroke();
    });
    bulbs.forEach(function (b) {
      var on = Math.max(0, Math.min(1, (t - b.at) / 0.12));
      var lit =
        on * on * (calm ? 1 : 0.94 + 0.06 * Math.sin(now / 420 + b.p * 3));
      var s = b.size,
        cy = b.y + 17 * s;
      x.globalAlpha = b.a;
      if (lit > 0.01) {
        // light spilling into the air
        x.globalCompositeOperation = "lighter";
        glow(b.x, cy, 52 * s, [
          [0, "rgba(255,184,82," + 0.5 * lit + ")"],
          [0.35, "rgba(255,140,40," + 0.17 * lit + ")"],
          [1, "rgba(255,120,30,0)"],
        ]);
        x.globalCompositeOperation = "source-over";
      }
      x.fillStyle = "#3a2a22";
      x.fillRect(b.x - 4 * s, b.y, 8 * s, 8 * s);
      x.fillStyle = "#8a6a45";
      x.fillRect(b.x - 4 * s, b.y + 3 * s, 8 * s, 1.5 * s);
      // glass envelope: smoky when off, warm amber when on
      x.beginPath();
      x.moveTo(b.x - 3.5 * s, b.y + 8 * s);
      x.bezierCurveTo(
        b.x - 13 * s,
        b.y + 17 * s,
        b.x - 9 * s,
        b.y + 30 * s,
        b.x,
        b.y + 30 * s,
      );
      x.bezierCurveTo(
        b.x + 9 * s,
        b.y + 30 * s,
        b.x + 13 * s,
        b.y + 17 * s,
        b.x + 3.5 * s,
        b.y + 8 * s,
      );
      x.fillStyle = "rgba(210,200,200,.18)";
      x.fill();
      x.fillStyle = "rgba(255,178,62," + 0.8 * lit + ")";
      x.fill();
      x.strokeStyle = "rgba(255,236,205,.45)";
      x.lineWidth = 0.8;
      x.stroke();
      glow(b.x, cy + 2 * s, 8 * s, [
        [0, "rgba(255,255,238," + lit + ")"],
        [1, "rgba(255,214,120,0)"],
      ]);
      x.strokeStyle = lit > 0.3 ? "#fffbe6" : "#8d6f55";
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(b.x - 2 * s, b.y + 9 * s);
      x.lineTo(b.x - 3 * s, cy + 3 * s);
      x.lineTo(b.x, cy);
      x.lineTo(b.x + 3 * s, cy + 3 * s);
      x.lineTo(b.x + 2 * s, b.y + 9 * s);
      x.stroke();
      x.fillStyle = "rgba(255,255,255,.5)";
      x.beginPath();
      x.ellipse(b.x - 4.5 * s, b.y + 17 * s, 1.3 * s, 4 * s, 0.35, 0, 7);
      x.fill();
    });
    x.globalAlpha = 1;
  }
  function loop(now) {
    draw(now);
    raf = seen && !calm ? requestAnimationFrame(loop) : 0;
  }
  function update() {
    var r = sec.getBoundingClientRect();
    t = calm
      ? 1
      : Math.max(
          0,
          Math.min(1, (innerHeight * 0.9 - r.top) / (innerHeight * 0.8)),
        );
    sec.style.setProperty("--lit", t.toFixed(3));
    if (calm) draw(0);
  }
  new IntersectionObserver(function (e) {
    seen = e[0].isIntersecting;
    if (seen && !raf) raf = requestAnimationFrame(loop);
  }).observe(sec);
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", function () {
    build();
    update();
    draw(0);
  });
  build();
  update();
  draw(0);
})();

// Contact: play the letter and postmark sequence when the form scrolls into view
(function () {
  var sec = document.querySelector("#contact");
  if (
    !sec ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  )
    return;
  sec
    .querySelectorAll(".aside>h2,.aside>p,.info>div")
    .forEach(function (el, i) {
      el.style.setProperty("--d", 0.25 + i * 0.15 + "s");
    });
  sec.querySelectorAll("label,#check").forEach(function (el, i) {
    el.style.setProperty("--d", 1.7 + i * 0.09 + "s");
  });
  sec.querySelectorAll(".info svg path").forEach(function (p) {
    p.setAttribute("pathLength", 1);
  });
  sec.classList.add("anim");
  // start once the top of the form, where the postmark sits, is well on screen
  new IntersectionObserver(
    function (e) {
      if (e[0].isIntersecting) sec.classList.add("on", "mark");
    },
    { rootMargin: "0px 0px -35% 0px" },
  ).observe(sec.querySelector(".panel"));
  // the details column appears as soon as the letter does (it sits above the form on phones)
  new IntersectionObserver(
    function (e) {
      if (e[0].isIntersecting) sec.classList.add("on");
    },
    { rootMargin: "0px 0px -20% 0px" },
  ).observe(sec.querySelector(".booking"));
  // reset after it leaves the screen, so it prints again next time
  new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) sec.classList.remove("on", "mark");
  }).observe(sec);
})();

// Contact: the postmark prints again on Book your stay
(function () {
  var sec = document.querySelector("#contact");
  if (!sec) return;
  sec.querySelector("#check").addEventListener("click", function () {
    var panel = sec.querySelector(".panel");
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !panel.animate
    )
      return;
    panel.animate(
      [
        { scale: 2.2, opacity: 0 },
        { scale: 0.88, opacity: 1, offset: 0.5 },
        { scale: 1, opacity: 1 },
      ],
      { duration: 550, pseudoElement: "::after" },
    );
  });
})();

// Contact: postcards beside the letter, using the photos already on the page
(function () {
  var sec = document.querySelector("#contact"),
    dining = document.querySelector("#dining");
  var photos = document.querySelectorAll("#events .back img");
  if (!sec || !dining || photos.length < 3) return;
  var table = (getComputedStyle(dining, "::before").backgroundImage.match(
    /url\("?([^")]+)"?\)/,
  ) || [])[1];
  var box = document.createElement("div");
  box.className = "cards";
  box.setAttribute("aria-hidden", "true");
  // left pair first, then right pair
  [
    [photos[0].getAttribute("src"), "Weddings on the lawns", -6],
    [table || "assets/images/dining.jpg", "Dining at Aurelia", 4],
    [photos[2].getAttribute("src"), "Evenings to celebrate", 5],
    [photos[1].getAttribute("src"), "Retreats by day", -4],
  ].forEach(function (c, i) {
    var f = document.createElement("figure"),
      img = new Image(),
      cap = document.createElement("figcaption");
    img.src = c[0];
    img.alt = "";
    cap.textContent = c[1];
    f.style.setProperty("--r", c[2] + "deg");
    f.style.setProperty("--d", 0.3 + i * 0.15 + "s");
    f.append(img, cap);
    box.appendChild(f);
  });
  sec.appendChild(box);
})();

// Phones: the section links open from a Menu button
(function () {
  var nav = document.querySelector('nav[aria-label="Main"]');
  if (!nav) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "menu";
  b.textContent = "Menu";
  function set(open) {
    nav.classList.toggle("open", open);
    b.setAttribute("aria-expanded", open);
    b.textContent = open ? "Close" : "Menu";
  }
  b.onclick = function () {
    set(!nav.classList.contains("open"));
  };
  nav.insertBefore(b, nav.querySelector(".links"));
  nav.classList.add("has-menu");
  set(false);
  document.addEventListener("click", function (e) {
    if (!nav.contains(e.target) || e.target.closest("a")) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") set(false);
  });
})();
