(function () {
  'use strict';

  var TARGET = Date.parse('2027-01-01T00:00:00-03:00');
  var END = Date.parse('2027-01-03T00:00:00-03:00');
  var STORE_KEY = 'divina-virada-2027';

  if (!(Date.now() < END)) return;

  var doc = document;
  var win = window;
  var mqReduce = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var mqSmall = win.matchMedia ? win.matchMedia('(max-width: 600px)') : null;
  var reduced = !!(mqReduce && mqReduce.matches);
  var small = !!(mqSmall && mqSmall.matches);

  var PALETTES = [
    [[255, 217, 138], [212, 150, 83], [255, 243, 214]],
    [[255, 243, 214], [240, 194, 122], [232, 163, 90]],
    [[255, 200, 120], [200, 80, 58], [255, 243, 214]],
    [[212, 150, 83], [255, 231, 180], [176, 112, 58]]
  ];
  var KINDS = ['sphere', 'sphere', 'ring', 'willow'];
  var CONFETTI = ['#d49653', '#f3e2bd', '#fff6e4', '#b83a2e', '#8f5a2a'];

  var ICON_FX =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2.1 2.1M10.5 10.5l2.1 2.1M12.6 3.4l-2.1 2.1M5.5 10.5l-2.1 2.1"/>' +
    '<path class="virada-slash" d="M2 14L14 2"/></svg>';
  var ICON_MIN =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M3.5 8h9"/></svg>';

  var prefs = loadPrefs();
  if (typeof prefs.min !== 'boolean') prefs.min = small;

  var root, chip, chipTime, titleEl, fxBtn, minBtn, lights, sparkles, canvas, ctx;
  var nums = {};
  var lightCount = 0;
  var W = 0;
  var H = 0;
  var DPR = 1;
  var rockets = [];
  var sparks = [];
  var flashes = [];
  var confetti = [];
  var raf = 0;
  var last = 0;
  var tickTimer = 0;
  var launchTimer = 0;
  var finaleTimer = 0;
  var resizeTimer = 0;
  var mode = 'calm';
  var done = false;
  var dead = false;

  function rnd(a, b) {
    return a + Math.random() * (b - a);
  }

  function pick(list) {
    return list[(Math.random() * list.length) | 0];
  }

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function make(tag, cls) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    return node;
  }

  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }

  function loadPrefs() {
    var value = null;
    try {
      value = JSON.parse(win.localStorage.getItem(STORE_KEY));
    } catch (e) {}
    return value && typeof value === 'object' ? value : {};
  }

  function savePrefs() {
    try {
      win.localStorage.setItem(STORE_KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function fxOn() {
    return !reduced && prefs.fx !== false && !doc.hidden && !dead;
  }

  function build() {
    root = make('aside', 'virada');
    root.setAttribute('aria-label', 'Contagem regressiva para 2027');

    var cells = '';
    var units = [['d', 'dias'], ['h', 'horas'], ['m', 'min'], ['s', 'seg']];
    for (var i = 0; i < units.length; i++) {
      cells +=
        '<div class="virada-cell"><span class="virada-num" data-u="' + units[i][0] + '">00</span>' +
        '<span class="virada-lbl">' + units[i][1] + '</span></div>';
    }

    root.innerHTML =
      '<div class="virada-card">' +
        '<div class="virada-head">' +
          '<span class="virada-title">Faltam para 2027</span>' +
          '<span class="virada-actions">' +
            '<button type="button" class="virada-btn" data-act="fx" aria-pressed="true" aria-label="Fogos de artifício" title="Fogos de artifício">' + ICON_FX + '</button>' +
            '<button type="button" class="virada-btn" data-act="min" aria-label="Minimizar contagem regressiva" title="Minimizar">' + ICON_MIN + '</button>' +
          '</span>' +
        '</div>' +
        '<div class="virada-grid" role="timer">' + cells + '</div>' +
        '<div class="virada-done">Que o novo ano seja divino.</div>' +
      '</div>' +
      '<button type="button" class="virada-chip" aria-label="Abrir contagem regressiva para 2027"><b>2027</b><span class="virada-chip-time"></span></button>';

    titleEl = root.querySelector('.virada-title');
    fxBtn = root.querySelector('[data-act="fx"]');
    minBtn = root.querySelector('[data-act="min"]');
    chip = root.querySelector('.virada-chip');
    chipTime = root.querySelector('.virada-chip-time');
    var found = root.querySelectorAll('.virada-num');
    for (var j = 0; j < found.length; j++) nums[found[j].getAttribute('data-u')] = found[j];

    root.addEventListener('click', function (event) {
      var button = event.target && event.target.closest ? event.target.closest('button') : null;
      if (!button) return;
      if (button === chip) {
        prefs.min = false;
        savePrefs();
        applyMin();
        minBtn.focus();
      } else if (button === minBtn) {
        prefs.min = true;
        savePrefs();
        applyMin();
        chip.focus();
      } else if (button === fxBtn) {
        setFx(prefs.fx === false);
      }
    });

    doc.body.appendChild(root);
    applyMin();
  }

  function applyMin() {
    root.classList.toggle('is-min', !!prefs.min);
  }

  function applyFx() {
    fxBtn.setAttribute('aria-pressed', prefs.fx === false ? 'false' : 'true');
    if (sparkles) sparkles.hidden = prefs.fx === false || reduced;
  }

  function setFx(value) {
    prefs.fx = value;
    savePrefs();
    applyFx();
    if (value) scheduleLaunch(true);
    else stopFx();
  }

  function applyDone() {
    root.classList.add('is-done');
    setText(titleEl, 'Feliz 2027');
    setText(chipTime, 'Feliz ano novo');
    chip.setAttribute('aria-label', 'Abrir mensagem de Feliz 2027');
  }

  function renderTime(ms) {
    var total = Math.floor(ms / 1000);
    var d = Math.floor(total / 86400);
    total -= d * 86400;
    var h = Math.floor(total / 3600);
    total -= h * 3600;
    var m = Math.floor(total / 60);
    var s = total - m * 60;
    setText(nums.d, pad(d));
    setText(nums.h, pad(h));
    setText(nums.m, pad(m));
    setText(nums.s, pad(s));
    setText(chipTime, d + 'd ' + pad(h) + 'h ' + pad(m) + 'm ' + pad(s) + 's');
  }

  function tick() {
    clearTimeout(tickTimer);
    if (dead) return;
    var now = Date.now();
    if (now >= END) {
      teardown();
      return;
    }
    var left = TARGET - now;
    if (left > 0) {
      renderTime(left);
      mode = left <= 60000 ? 'rush' : 'calm';
    } else if (!done) {
      done = true;
      mode = 'party';
      applyDone();
      if (now - TARGET < 120000) celebrate();
    }
    tickTimer = setTimeout(tick, 1000 - (Date.now() % 1000) + 10);
  }

  function buildLights() {
    lights = make('div', 'virada-lights');
    lights.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(lights);
    layoutLights();
  }

  function layoutLights() {
    var count = Math.max(1, Math.floor(win.innerWidth / 56));
    if (count === lightCount) return;
    lightCount = count;
    lights.textContent = '';
    for (var i = 0; i < count; i++) {
      var bulb = make('i', 'virada-bulb c' + (i % 4));
      bulb.style.left = i * 56 + 25 + 'px';
      bulb.style.animationDelay = (i * 370) % 2600 + 'ms';
      lights.appendChild(bulb);
    }
  }

  function buildSparkles() {
    sparkles = make('div', 'virada-sparkles');
    sparkles.setAttribute('aria-hidden', 'true');
    var count = small ? 8 : 15;
    for (var i = 0; i < count; i++) {
      var star = doc.createElement('i');
      star.style.setProperty('--x', rnd(2, 98).toFixed(1) + '%');
      star.style.setProperty('--s', rnd(6, 12).toFixed(1) + 'px');
      star.style.setProperty('--d', rnd(13, 23).toFixed(1) + 's');
      star.style.setProperty('--l', '-' + rnd(0, 23).toFixed(1) + 's');
      star.style.setProperty('--dx', rnd(-70, 70).toFixed(0) + 'px');
      star.style.setProperty('--r', rnd(-200, 200).toFixed(0) + 'deg');
      star.style.setProperty('--o', rnd(0.55, 0.95).toFixed(2));
      sparkles.appendChild(star);
    }
    doc.body.appendChild(sparkles);
    applyFx();
  }

  function ensureCanvas() {
    if (canvas || reduced) return;
    var node = make('canvas', 'virada-fx');
    node.setAttribute('aria-hidden', 'true');
    var context = node.getContext ? node.getContext('2d') : null;
    if (!context) return;
    canvas = node;
    ctx = context;
    doc.body.appendChild(canvas);
    sizeCanvas(true);
  }

  function sizeCanvas(force) {
    if (!canvas) return;
    var nw = win.innerWidth;
    var nh = win.innerHeight;
    if (!force && nw === W && nh <= H && nh >= H - 160) return;
    W = nw;
    H = nh;
    DPR = Math.min(win.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }

  function wake() {
    if (!raf && canvas && !doc.hidden) {
      last = 0;
      raf = win.requestAnimationFrame(frame);
    }
  }

  function scheduleLaunch(first) {
    clearTimeout(launchTimer);
    if (!fxOn()) return;
    var wait;
    if (first) wait = 900;
    else if (mode === 'rush') wait = rnd(1100, 2200);
    else if (mode === 'party') wait = rnd(1800, 3600);
    else wait = rnd(3400, 7000);
    launchTimer = setTimeout(function () {
      if (fxOn()) launch();
      scheduleLaunch(false);
    }, wait);
  }

  function launch() {
    if (!canvas) ensureCanvas();
    if (!canvas || rockets.length > 6) return;
    var x = W * rnd(0.1, 0.9);
    var start = H + 12;
    var target = H * rnd(0.12, 0.42);
    var g = 430;
    rockets.push({
      x: x,
      y: start,
      vx: rnd(-16, 16),
      vy: -Math.sqrt(2 * g * (start - target)),
      g: g,
      ty: target,
      pal: pick(PALETTES),
      t: [x, start, x, start, x, start, x, start]
    });
    wake();
  }

  function burst(x, y, pal) {
    var room = (small ? 360 : 640) - sparks.length;
    if (room < 24) return;
    var kind = pick(KINDS);
    var scale = Math.max(0.62, Math.min(1.15, W / 1200));
    var count = Math.min(room, small ? 52 : 86);
    flashes.push({ x: x, y: y, life: 0.4, max: 0.4, r: (kind === 'willow' ? 90 : 125) * scale, c: pal[0] });
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed;
      var life;
      var drag;
      var grav;
      var size;
      var color = pal[(Math.random() * pal.length) | 0];
      var twinkle = Math.random() < 0.35;
      if (kind === 'ring') {
        angle = (i / count) * Math.PI * 2;
        speed = 190 * scale;
        life = rnd(0.9, 1.2);
        drag = 1.6;
        grav = 40;
        size = 1.6;
      } else if (kind === 'willow') {
        speed = rnd(40, 170) * scale;
        life = rnd(2.1, 3);
        drag = 1.1;
        grav = 90;
        size = 1.3;
        color = pal[0];
        twinkle = true;
      } else {
        speed = (Math.random() < 0.72 ? rnd(180, 260) : rnd(40, 180)) * scale;
        life = rnd(0.9, 1.6);
        drag = 1.9;
        grav = 90;
        size = rnd(1.3, 2.1);
      }
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: life,
        max: life,
        drag: drag,
        grav: grav,
        size: size,
        c: color,
        tw: twinkle,
        t: [x, y, x, y, x, y]
      });
    }
  }

  function confettiBurst() {
    if (!canvas) ensureCanvas();
    if (!canvas) return;
    var count = small ? 70 : 140;
    for (var i = 0; i < count; i++) {
      confetti.push({
        x: rnd(0, W),
        y: -rnd(10, H * 0.5),
        vx: rnd(-50, 50),
        vy: rnd(70, 170),
        rot: rnd(0, 6.28),
        vr: rnd(-6, 6),
        ph: rnd(0, 6.28),
        fl: rnd(0, 6.28),
        w: rnd(5, 9),
        h: rnd(9, 14),
        c: pick(CONFETTI),
        life: rnd(5, 8)
      });
    }
    wake();
  }

  function finale() {
    var until = Date.now() + 22000;
    clearTimeout(finaleTimer);
    (function step() {
      if (Date.now() > until || !fxOn()) return;
      var n = 1 + (Math.random() < 0.4 ? 1 : 0) + (Math.random() < 0.2 ? 1 : 0);
      for (var i = 0; i < n; i++) launch();
      finaleTimer = setTimeout(step, rnd(260, 620));
    })();
    confettiBurst();
    setTimeout(function () {
      if (fxOn()) confettiBurst();
    }, 7000);
  }

  function frame(time) {
    raf = 0;
    if (!ctx || !canvas) return;
    var dt = last ? Math.min((time - last) / 1000, 0.05) : 0.016;
    last = time;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    stepFlashes(dt);
    stepConfetti(dt);
    stepSparks(dt);
    stepRockets(dt);
    if (rockets.length || sparks.length || flashes.length || confetti.length) {
      raf = win.requestAnimationFrame(frame);
    } else {
      last = 0;
    }
  }

  function stepFlashes(dt) {
    for (var i = flashes.length - 1; i >= 0; i--) {
      var f = flashes[i];
      f.life -= dt;
      if (f.life <= 0) {
        flashes.splice(i, 1);
        continue;
      }
      var a = (f.life / f.max) * 0.38;
      var grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      grad.addColorStop(0, 'rgba(' + f.c[0] + ',' + f.c[1] + ',' + f.c[2] + ',' + a.toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(' + f.c[0] + ',' + f.c[1] + ',' + f.c[2] + ',0)');
      ctx.fillStyle = grad;
      ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
  }

  function stepConfetti(dt) {
    for (var i = confetti.length - 1; i >= 0; i--) {
      var p = confetti[i];
      p.life -= dt;
      p.ph += dt * 3;
      p.fl += dt * 6;
      p.rot += p.vr * dt;
      p.x += (p.vx + Math.sin(p.ph) * 38) * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || p.y > H + 24) {
        confetti[i] = confetti[confetti.length - 1];
        confetti.pop();
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 1.2);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.fl));
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  function stepSparks(dt) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        sparks[i] = sparks[sparks.length - 1];
        sparks.pop();
        continue;
      }
      var t = p.t;
      t[4] = t[2];
      t[5] = t[3];
      t[2] = t[0];
      t[3] = t[1];
      t[0] = p.x;
      t[1] = p.y;
      var k = Math.exp(-p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var a = Math.min(1, (p.life / p.max) * 1.7);
      if (p.tw && p.life < p.max * 0.55 && Math.random() < 0.4) a *= 0.3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(t[0], t[1]);
      ctx.lineTo(t[2], t[3]);
      ctx.lineTo(t[4], t[5]);
      ctx.lineWidth = p.size + 1.8;
      ctx.strokeStyle = 'rgba(28,16,6,' + (a * 0.26).toFixed(2) + ')';
      ctx.stroke();
      ctx.lineWidth = p.size;
      ctx.strokeStyle = 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + a.toFixed(2) + ')';
      ctx.stroke();
    }
  }

  function stepRockets(dt) {
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      var t = r.t;
      t[6] = t[4];
      t[7] = t[5];
      t[4] = t[2];
      t[5] = t[3];
      t[2] = t[0];
      t[3] = t[1];
      t[0] = r.x;
      t[1] = r.y;
      r.vy += r.g * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (r.vy >= -60 || r.y <= r.ty) {
        rockets.splice(i, 1);
        burst(r.x, r.y, r.pal);
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(t[0], t[1]);
      ctx.lineTo(t[2], t[3]);
      ctx.lineTo(t[4], t[5]);
      ctx.lineTo(t[6], t[7]);
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = 'rgba(28,16,6,0.28)';
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = 'rgba(255,226,170,0.92)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r.x, r.y, 1.9, 0, 6.2832);
      ctx.fillStyle = '#fff6df';
      ctx.fill();
    }
  }

  function stopFx() {
    clearTimeout(launchTimer);
    clearTimeout(finaleTimer);
    if (raf) {
      win.cancelAnimationFrame(raf);
      raf = 0;
    }
    rockets.length = 0;
    sparks.length = 0;
    flashes.length = 0;
    confetti.length = 0;
    last = 0;
    if (ctx && canvas) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function showGreeting() {
    var greet = make('div', 'virada-greet');
    greet.setAttribute('role', 'status');
    greet.innerHTML =
      '<div class="virada-greet-inner">' +
        '<div class="virada-greet-title">Feliz 2027</div>' +
        '<div class="virada-greet-sub">Que o novo ano seja divino.</div>' +
      '</div>';
    doc.body.appendChild(greet);
    setTimeout(function () {
      greet.classList.add('is-out');
    }, 6500);
    setTimeout(function () {
      if (greet.parentNode) greet.parentNode.removeChild(greet);
    }, 8300);
  }

  function celebrate() {
    showGreeting();
    if (fxOn()) finale();
  }

  function syncMotion() {
    fxBtn.hidden = reduced;
    if (reduced) {
      stopFx();
      if (canvas) canvas.style.display = 'none';
      if (sparkles) sparkles.hidden = true;
      return;
    }
    if (canvas) canvas.style.display = '';
    if (!sparkles) buildSparkles();
    else applyFx();
    scheduleLaunch(true);
  }

  function teardown() {
    dead = true;
    clearTimeout(tickTimer);
    clearTimeout(resizeTimer);
    stopFx();
    var nodes = [root, canvas, sparkles, lights];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i] && nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
  }

  function onChange(query, handler) {
    if (!query) return;
    if (query.addEventListener) query.addEventListener('change', handler);
    else if (query.addListener) query.addListener(handler);
  }

  function init() {
    build();
    buildLights();
    applyFx();
    renderTime(Math.max(0, TARGET - Date.now()));
    tick();
    syncMotion();

    win.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        sizeCanvas(false);
        layoutLights();
      }, 120);
    });

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        stopFx();
        return;
      }
      tick();
      scheduleLaunch(true);
    });

    win.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        tick();
        scheduleLaunch(true);
      }
    });

    onChange(mqReduce, function (event) {
      reduced = event.matches;
      syncMotion();
    });

    onChange(mqSmall, function (event) {
      small = event.matches;
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
