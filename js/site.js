(function () {
  "use strict";
  var doc = document, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, $ = function (s, r) { return (r || doc).querySelector(s); };
  if (window.APP_STORE_URL) doc.querySelectorAll("[data-appstore]").forEach(function (el) { var a = doc.createElement("a"); a.className = "btn"; a.href = window.APP_STORE_URL; a.textContent = "Download on the App Store"; el.replaceWith(a); });

  // The game's own sounds. Nothing plays before the visitor touches something.
  var on = true, ctx, store = {}, btn = $(".sound");
  try { on = localStorage.getItem("sound") !== "off"; } catch (e) {}
  function keep(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(n) { return store[n] || (store[n] = fetch("snd/" + n + ".m4a").then(function (r) { return r.arrayBuffer(); }).then(function (b) { return ctx.decodeAudioData(b); })); }
  function play(n, vol) { if (!on) return; ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); load(n).then(function (b) { var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol || .6; s.connect(g).connect(ctx.destination); s.start(); }).catch(function () {}); }
  function mark() { if (btn) { btn.setAttribute("aria-pressed", on); btn.setAttribute("aria-label", on ? "Sound is on" : "Sound is off"); } }
  if (btn) { mark(); btn.addEventListener("click", function () { on = !on; keep("sound", on ? "on" : "off"); mark(); play("press"); }); }

  // The film: one big button, sound on.
  var row = $(".film-row");
  if (row) {
    var v = $("video", row), p = $(".go", row); p.hidden = false;
    p.addEventListener("click", function () { p.hidden = true; v.controls = true; v.muted = false; v.play(); });
    v.addEventListener("ended", function () { v.controls = false; p.hidden = false; v.load(); });
  }

  // Clips run only while they can be seen.
  var clips = doc.querySelectorAll(".cards video");
  if (clips.length && "IntersectionObserver" in window && !calm) { var eye = new IntersectionObserver(function (list) { list.forEach(function (e) { if (e.isIntersecting) { var q = e.target.play(); if (q) q.catch(function () {}); } else e.target.pause(); }); }, { threshold: .25 }); clips.forEach(function (c) { eye.observe(c); }); }
  doc.querySelectorAll("[data-sound]").forEach(function (li) { li.addEventListener("click", function () { play(li.dataset.sound, .7); if (calm) { var c = $("video", li); c.paused ? c.play() : c.pause(); } }); });

  // Friends
  var crowd = $("[data-crowd]");
  if (crowd) "Loop Mochi Pip Miso Bun Puddle Ribbit Noodle Donna Boo Bam Berry Socket Ember Daisy Nimbo Scoop Finley Ziggy Imp Shelly Cosmo Regal Nova".split(" ").forEach(function (n, i) {
    var b = doc.createElement("button"); b.type = "button"; b.style.setProperty("--i", i); b.innerHTML = "<i></i><span>" + n + "</span>"; var off;
    b.addEventListener("click", function () { b.classList.remove("hey"); void b.offsetWidth; b.classList.add("hey"); clearTimeout(off); off = setTimeout(function () { b.classList.remove("hey"); }, 900); play("note" + i % 13, .7); });
    crowd.appendChild(b);
  });

  // A small Climb: the same rules and numbers as the first gates of the real one.
  var box = $("[data-play]"); if (!box) return;
  var cv = $("canvas", box), g = cv.getContext("2d"), hint = $("[data-hint]", box), label = $(".score", box), W = 10, H = 13, K = cv.width / W;
  var TUNE = [0, 2, 4, 5, 4, 7, 5, 9, 7, 5, 8, 7, 10, 9, 7, 12], faces = {}; [0, 1, 2, 4].forEach(function (m) { faces[m] = new Image(); faces[m].src = "media/loop" + m + ".webp"; });
  var CANDY = [["#FF6F5E", "#FFD0B8", "#D93F4C"], ["#7A6BFF", "#D2CCFF", "#4B3BD1"]], best = 0, s, last = 0, seen = true, tap = 0; try { best = +localStorage.getItem("best") || 0; } catch (e) {}
  function ring(i) { var small = i % 3 === 2, dir = i % 2 ? 1 : -1; return { y: 7.6 + i * 7.4, r: small ? 2.15 : 2.6, a: i ? i * 1.9 + .4 : .25, w: dir * Math.min(.42 + i * .05, 1.1), gap: Math.max(1.9 - i * .04, 1.3), star: i % 2 === 1, done: false }; }
  function fresh() { s = { y: 2.2, v: 0, cam: 0, t: s ? s.t : 0, n: 0, state: "idle", face: 0, faceT: 0, sq: 0, sv: 0, rings: [0, 1, 2, 3].map(ring), next: 4, bits: [], dead: 0, turn: 0 }; label.textContent = "0"; }
  function puff(n, c, y) { for (var i = 0; i < n; i++) s.bits.push({ x: 5 + (Math.random() - .5) * .8, y: y, vx: (Math.random() - .5) * (c ? 9 : 3), vy: c ? Math.random() * 9 - 2 : -2 - Math.random() * 2, r: .08 + Math.random() * .13, c: c || "rgba(255,255,255,.85)", t: 0 }); }
  function hop() {
    if (s.state === "dead") { if (s.dead > .6) { fresh(); } else return; }
    if (s.state === "idle") { s.state = "run"; box.classList.add("on"); hint.classList.add("gone"); }
    s.v = 7.7; s.sv = 5; tap = (tap + 1) % 3; play("tap" + tap, .45); puff(4, null, s.y - .45);
  }
  function die() { s.state = "dead"; s.dead = 0; s.v = 5; s.face = 4; play("die", .7); puff(18, "#FF8FA3", s.y); if (s.n > best) { best = s.n; keep("best", best); } hint.textContent = s.n ? "Again? Best " + best : "Again?"; setTimeout(function () { if (s.state === "dead") hint.classList.remove("gone"); }, 600); }
  function step(d) {
    s.t += d; s.sv += (-s.sq * 260 - s.sv * 15) * d; s.sq += s.sv * d; if (s.faceT > 0 && (s.faceT -= d) <= 0 && s.state !== "dead") s.face = 0;
    s.bits = s.bits.filter(function (b) { b.t += d; b.x += b.vx * d; b.y += b.vy * d; if (b.c[0] === "#") b.vy -= 20 * d; return b.t < .55; });
    if (s.state === "idle") { s.y = 2.6 + (calm ? 0 : Math.sin(s.t * 2.4) * .18); return; }
    s.v -= 24 * d; s.y += s.v * d;
    if (s.state === "dead") { s.dead += d; s.turn += 7 * d; return; }
    s.cam += (Math.max(s.cam, s.y - 5) - s.cam) * Math.min(1, 9 * d); if (s.y < s.cam - .4) return die();
    s.rings.forEach(function (q) {
      var dy = s.y - q.y, a = Math.atan2(dy, 0), hit = .27 + .37;
      for (var i = 0; i < 2; i++) {
        var mid = q.a + q.w * s.t + i * Math.PI, span = Math.PI / 2 - q.gap / 2, off = Math.atan2(Math.sin(a - mid), Math.cos(a - mid)), near;
        if (Math.abs(off) <= span) near = Math.abs(Math.abs(dy) - q.r); else { var e = mid + (off > 0 ? span : -span); near = Math.hypot(Math.cos(e) * q.r, Math.sin(e) * q.r - dy); }
        if (near < hit && s.state === "run") die();
      }
      if (q.star && Math.abs(dy) < .8) { q.star = false; s.face = 1; s.faceT = .7; play("star", .6); puff(8, "#FFD23F", q.y); }
      if (!q.done && s.y > q.y + q.r + .3 && s.state === "run") { q.done = true; s.n++; s.face = 1; s.faceT = .6; label.textContent = s.n; label.classList.remove("pop"); void label.offsetWidth; label.classList.add("pop"); play("note" + TUNE[(s.n - 1) % 16], .8); }
    });
    if (s.rings[0].y + 4 < s.cam) { s.rings.shift(); s.rings.push(ring(s.next++)); }
  }
  function arc(x, y, r, a0, a1, c) {
    g.lineCap = "round"; g.lineWidth = .54 * K; g.strokeStyle = "rgba(43,35,80,.14)"; g.beginPath(); g.arc(x, y + .12 * K, r, a0, a1); g.stroke();
    g.strokeStyle = c[0]; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke();
    var o = .27 * K, e = .7 * K / r, w = .3 * K / r, sk = .11 * K / r, P = function (rr, z) { g.lineTo(x + Math.cos(z) * rr, y + Math.sin(z) * rr); }; g.fillStyle = c[1]; for (var a = a0 + e * .35; a < a1 - w; a += e) { g.beginPath(); P(r - o, a - sk); P(r, a); P(r + o, a + sk); P(r + o, a + w + sk); P(r, a + w); P(r - o, a + w - sk); g.fill(); }
    g.lineCap = "round"; g.lineWidth = .07 * K; g.strokeStyle = "rgba(255,255,255,.65)"; g.beginPath(); g.arc(x, y, r + .13 * K, a0, a1); g.stroke();
  }
  function star(x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(s.t * 2) * .14, q = i % 2 ? r * .55 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = "round"; g.lineWidth = .3 * K; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = .14 * K; g.strokeStyle = g.fillStyle = "#FFC93C"; g.stroke(); g.fill(); }
  function cloud(x, y, r) { g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r * 1.1, y - r * .35, r * 1.15, 0, 7); g.arc(x + r * 2.3, y, r * .9, 0, 7); g.rect(x, y, r * 2.3, r * .95); g.fill(); }
  function draw() {
    var h = cv.height, Y = function (y) { return h - (y - s.cam) * K; }, sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#6FD3FF"); sky.addColorStop(.65, "#B5F0F2"); sky.addColorStop(1, "#FFF6C9"); g.fillStyle = sky; g.fillRect(0, 0, cv.width, h);
    g.fillStyle = "#FFEDA6"; g.beginPath(); g.arc(8.2 * K, 2.4 * K, 1.05 * K, 0, 7); g.fill();
    for (var i = 0; i < 6; i++) { var cy = ((i * 3.1 + s.cam * .35) % 17) - 2; cloud(((i * 3.7) % 9 - .8) * K, cy * K, (.42 + i % 3 * .14) * K); }
    var gy = h + s.cam * K * .9; g.fillStyle = "#9BE8B4"; g.beginPath(); g.ellipse(2 * K, gy + .6 * K, 6 * K, 2.6 * K, 0, 0, 7); g.fill(); g.fillStyle = "#5FCF8E"; g.beginPath(); g.ellipse(7 * K, gy + 1 * K, 8 * K, 2.4 * K, 0, 0, 7); g.fill();
    s.rings.forEach(function (q) { for (var i = 0; i < 2; i++) { var mid = -(q.a + q.w * s.t + i * Math.PI), span = Math.PI / 2 - q.gap / 2; arc(5 * K, Y(q.y), q.r * K, mid - span, mid + span, CANDY[i]); } if (q.star) star(5 * K, Y(q.y), .38 * K); });
    s.bits.forEach(function (b) { g.globalAlpha = 1 - b.t / .55; g.fillStyle = b.c; g.beginPath(); g.arc(b.x * K, Y(b.y), b.r * K, 0, 7); g.fill(); g.globalAlpha = 1; });
    var f = faces[s.face], z = 1.95 * K; if (f.complete && f.naturalWidth) { g.save(); g.translate(5 * K, Y(s.y)); g.rotate(s.turn); g.scale(1 - s.sq * .5, 1 + s.sq * .5); g.drawImage(f, -z / 2, -z / 2, z, z); g.restore(); }
  }
  function loop(now) { var d = Math.min(.05, (now - last) / 1000 || 0); last = now; if (seen && !doc.hidden) { for (var left = d; left > 0; left -= 1 / 240) step(Math.min(left, 1 / 240)); draw(); } requestAnimationFrame(loop); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (l) { seen = l[0].isIntersecting; }).observe(box);
  // A finger that scrolls the page is not a hop: touch counts when it lifts without having moved.
  var from = null; box.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch" && s.state === "idle") { from = [e.clientX, e.clientY]; return; } from = null; hop(); });
  box.addEventListener("pointerup", function (e) { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 12) hop(); from = null; });
  cv.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); hop(); } });
  fresh(); window.__hop = { s: function () { return s; }, hop: hop }; requestAnimationFrame(loop);
})();
