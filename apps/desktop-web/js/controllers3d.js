/* W3Labs-EmulAI 4.0.0 — Motor de Controles 3D (Three.js r149 UMD, window.THREE)
 * window.W3Controllers3D = { MODELS, mount(container, opts) -> stage }
 * Modelos procedurais: corpo extrudado com bevel, analógicos com haste+cap côncavo,
 * botões com letra/símbolo via CanvasTexture, D-pad em cruz, gatilhos atrás,
 * tiras de luz emissivas, sombra suave, fundo transparente (alpha).
 * IDs: a b x y c z lb rb lt rt l1 r1 l2 r2 dpad-* ls rs home menu view share
 *      options create triangle circle cross square analog start select plus
 *      minus capture mode turbo clear (aliases resolvidos em setPressed).
 */
(function () {
  'use strict';

  var MODELS = [
    { id: 'gamesir-cyclone', name: 'GameSir Cyclone', maker: 'gamesir', desc: 'Branco/dourado, anéis vermelhos e luz verde-limão' },
    { id: 'xbox-series', name: 'Xbox Series', maker: 'xbox', desc: 'Branco, ABXY coloridos, D-pad facetado e Share' },
    { id: 'xbox-360', name: 'Xbox 360', maker: 'xbox', desc: 'Branco/cinza com guia central e anel de LEDs verdes' },
    { id: 'dualsense', name: 'DualSense', maker: 'playstation', desc: 'Branco/preto, touchpad e lightbar azul' },
    { id: 'dualshock4', name: 'DualShock 4', maker: 'playstation', desc: 'Preto, touchpad e lightbar' },
    { id: 'dualshock2', name: 'DualShock 2', maker: 'playstation', desc: 'Preto, botão ANALOG com LED vermelho' },
    { id: 'ps1-original', name: 'PlayStation Original', maker: 'playstation', desc: 'Cinza, sem analógicos, com cabo' },
    { id: 'nintendo-pro', name: 'Nintendo Switch Pro', maker: 'nintendo', desc: 'Preto, ABXY, +/−, Home e Capture' },
    { id: 'snes-pad', name: 'SNES Pad', maker: 'nintendo', desc: 'Cinza/roxo, ABXY roxos e lilás' },
    { id: 'joycon-pair', name: 'Joy-Con (par)', maker: 'nintendo', desc: 'Azul e vermelho neon com grip central' },
    { id: 'sega-genesis', name: 'SEGA Genesis 6-Button', maker: 'sega', desc: 'Preto, ABC/XYZ, D-pad circular, Start vermelho' },
    { id: 'dreamcast', name: 'Dreamcast', maker: 'sega', desc: 'Branco, analógico, ABXY coloridos e tela VMU' },
    { id: 'gamesir-g8', name: 'GameSir G8', maker: 'gamesir', desc: 'Telescópico cinza com celular no meio' },
    { id: 'gamesir-x2', name: 'GameSir X2', maker: 'gamesir', desc: 'Telescópico preto com celular' }
  ];

  /* ---------------- utilidades ---------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var ALIAS_GROUPS = [
    ['a', 'cross'], ['b', 'circle'], ['x', 'square'], ['y', 'triangle'],
    ['lb', 'l1', 'l'], ['rb', 'r1', 'r'], ['lt', 'l2', 'zl'], ['rt', 'r2', 'zr'],
    ['menu', 'options', 'start', 'plus'], ['view', 'share', 'select', 'minus', 'create']
  ];
  function aliasCandidates(id) {
    var out = [id];
    for (var i = 0; i < ALIAS_GROUPS.length; i++) {
      if (ALIAS_GROUPS[i].indexOf(id) >= 0) {
        for (var j = 0; j < ALIAS_GROUPS[i].length; j++)
          if (out.indexOf(ALIAS_GROUPS[i][j]) < 0) out.push(ALIAS_GROUPS[i][j]);
      }
    }
    return out;
  }

  /* ---------------- texturas em canvas ---------------- */
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function drawSymbol(ctx, sym, color, cx, cy, s) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = s * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var r = s * 0.5;
    if (sym === 'triangle') {
      ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.92, cy + r * 0.75);
      ctx.lineTo(cx - r * 0.92, cy + r * 0.75); ctx.closePath(); ctx.stroke();
    } else if (sym === 'circle') {
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); ctx.stroke();
    } else if (sym === 'cross') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.7, cy - r * 0.7); ctx.lineTo(cx + r * 0.7, cy + r * 0.7);
      ctx.moveTo(cx + r * 0.7, cy - r * 0.7); ctx.lineTo(cx - r * 0.7, cy + r * 0.7); ctx.stroke();
    } else if (sym === 'square') {
      ctx.strokeRect(cx - r * 0.72, cy - r * 0.72, r * 1.44, r * 1.44);
    } else if (sym === 'plus') {
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
    } else if (sym === 'minus') {
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    } else if (sym === 'home') {
      ctx.beginPath(); ctx.moveTo(cx - r, cy + r * 0.1); ctx.lineTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r * 0.1); ctx.lineTo(cx + r * 0.62, cy + r * 0.1);
      ctx.lineTo(cx + r * 0.62, cy + r); ctx.lineTo(cx - r * 0.62, cy + r);
      ctx.lineTo(cx - r * 0.62, cy + r * 0.1); ctx.closePath(); ctx.fill();
    } else if (sym === 'capture') {
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2); ctx.fill();
    } else if (sym === 'menu') {
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(cx - r, cy + i * r * 0.62);
        ctx.lineTo(cx + r, cy + i * r * 0.62); ctx.stroke();
      }
    } else if (sym === 'view') {
      ctx.strokeRect(cx - r, cy - r * 0.55, r * 1.15, r * 1.1);
      ctx.strokeRect(cx - r * 0.15, cy - r, r * 1.15, r * 1.1);
    } else if (sym === 'share') {
      ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy - r * 0.45);
      ctx.moveTo(cx - r * 0.55, cy - r * 0.1); ctx.lineTo(cx, cy - r * 0.75);
      ctx.lineTo(cx + r * 0.55, cy - r * 0.1); ctx.stroke();
      ctx.strokeRect(cx - r * 0.8, cy - r * 0.05, r * 1.6, r * 1.05);
    } else if (sym === 'xbox') { /* X curvo dentro do círculo (logo desenhado à parte) */
      ctx.lineWidth = s * 0.17;
      ctx.beginPath(); ctx.moveTo(cx - r * 0.85, cy - r * 0.95);
      ctx.quadraticCurveTo(cx - r * 0.15, cy - r * 0.1, cx + r * 0.85, cy + r * 0.95);
      ctx.moveTo(cx + r * 0.85, cy - r * 0.95);
      ctx.quadraticCurveTo(cx + r * 0.15, cy - r * 0.1, cx - r * 0.85, cy + r * 0.95);
      ctx.stroke();
    }
    ctx.restore();
  }
  /* textura circular de topo de botão: letra ou símbolo */
  function faceTexture(label, fg, symbol) {
    return canvasTex(256, 256, function (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      if (symbol) { drawSymbol(ctx, symbol, fg, 128, 128, 118); return; }
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var size = label.length > 2 ? 62 : (label.length > 1 ? 92 : 128);
      ctx.font = '700 ' + size + 'px "Segoe UI", Arial, sans-serif';
      ctx.fillText(label, 128, 134);
    });
  }
  function textTexture(text, fg, weight, spacing) {
    return canvasTex(1024, 192, function (ctx) {
      ctx.clearRect(0, 0, 1024, 192);
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = (weight || 700) + ' 104px "Segoe UI", Arial, sans-serif';
      try { ctx.letterSpacing = (spacing || 0) + 'px'; } catch (e) {}
      ctx.fillText(text, 512, 100);
    });
  }
  function logoTexture(kind) {
    return canvasTex(256, 256, function (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      if (kind === 'gamesir') {
        var g = ctx.createLinearGradient(0, 0, 256, 256);
        g.addColorStop(0, '#b7e62e'); g.addColorStop(1, '#5da313');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(128, 128, 96, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3d4a3a'; ctx.font = '900 138px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('G', 126, 138);
        ctx.fillStyle = '#8ed31a'; ctx.beginPath();
        ctx.moveTo(150, 118); ctx.lineTo(222, 118); ctx.lineTo(222, 148); ctx.lineTo(168, 148);
        ctx.closePath(); ctx.fill();
      } else if (kind === 'xbox') {
        ctx.fillStyle = '#107c10'; ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.clip();
        drawSymbol(ctx, 'xbox', '#ffffff', 128, 128, 190); ctx.restore();
      } else if (kind === 'xbox360') {
        var g2 = ctx.createRadialGradient(96, 84, 10, 128, 128, 125);
        g2.addColorStop(0, '#fdfdfd'); g2.addColorStop(1, '#c9ccd1');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.clip();
        drawSymbol(ctx, 'xbox', '#7ab648', 128, 128, 175); ctx.restore();
      } else if (kind === 'ps') {
        ctx.fillStyle = '#2b2f36'; ctx.font = '900 italic 92px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PS', 128, 132);
      } else if (kind === 'nintendo') {
        ctx.strokeStyle = '#e8e8ea'; ctx.lineWidth = 13;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(18, 74, 220, 108, 54); else ctx.rect(18, 74, 220, 108);
        ctx.stroke();
        ctx.fillStyle = '#e8e8ea'; ctx.font = '800 54px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Nintendo', 128, 130);
      }
    });
  }
  function phoneScreenTexture() {
    return canvasTex(1024, 512, function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0b2a6b'); g.addColorStop(0.55, '#123f9e'); g.addColorStop(1, '#37b24d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      var rg = ctx.createRadialGradient(w * 0.72, h * 0.25, 10, w * 0.72, h * 0.25, 420);
      rg.addColorStop(0, 'rgba(183,230,46,0.55)'); rg.addColorStop(1, 'rgba(183,230,46,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '900 150px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('W3', w / 2, h / 2 - 42);
      ctx.font = '600 44px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('W3Labs-EmulAI', w / 2, h / 2 + 72);
      /* HUD de jogo discreto */
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '700 34px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('♥♥♥', 110, 52);
      ctx.textAlign = 'right'; ctx.fillText('SCORE 012340', w - 110, 52);
    });
  }
  function vmuTexture() {
    return canvasTex(256, 192, function (ctx, w, h) {
      ctx.fillStyle = '#9db8a4'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#22382a';
      var px = 16;
      function dot(x, y) { ctx.fillRect(x * px, y * px, px - 2, px - 2); }
      /* rostinho pixel */
      [[4,3],[5,3],[10,3],[11,3],[4,4],[5,4],[10,4],[11,4],
       [5,7],[6,8],[7,8],[8,8],[9,8],[10,7],[7,5],[8,5]].forEach(function (p) { dot(p[0], p[1]); });
      ctx.font = '700 26px monospace'; ctx.textAlign = 'center';
      ctx.fillText('VMU', w / 2, h - 18);
    });
  }

  /* ---------------- formas ---------------- */
  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function bodyShape(kind) {
    var s = new THREE.Shape();
    if (kind === 'retro') return roundedRectShape(3.3, 1.6, 0.34);
    if (kind === 'snes') return roundedRectShape(3.45, 1.62, 0.79);
    if (kind === 'joycon') return roundedRectShape(0.98, 2.35, 0.44);
    if (kind === 'sidegrip') return roundedRectShape(1.08, 2.2, 0.46);
    if (kind === 'phone') return roundedRectShape(2.75, 1.52, 0.2);
    if (kind === 'genesis') {
      s.moveTo(-1.15, 0.82);
      s.quadraticCurveTo(0, 1.02, 1.15, 0.82);
      s.bezierCurveTo(1.62, 0.68, 1.78, 0.3, 1.72, -0.12);
      s.bezierCurveTo(1.66, -0.55, 1.42, -0.92, 1.08, -0.98);
      s.bezierCurveTo(0.78, -1.02, 0.66, -0.78, 0.5, -0.62);
      s.quadraticCurveTo(0, -0.48, -0.5, -0.62);
      s.bezierCurveTo(-0.66, -0.78, -0.78, -1.02, -1.08, -0.98);
      s.bezierCurveTo(-1.42, -0.92, -1.66, -0.55, -1.72, -0.12);
      s.bezierCurveTo(-1.78, 0.3, -1.62, 0.68, -1.15, 0.82);
      return s;
    }
    if (kind === 'dreamcast') {
      s.moveTo(-1.05, 1.02);
      s.quadraticCurveTo(0, 1.12, 1.05, 1.02);
      s.bezierCurveTo(1.5, 0.92, 1.68, 0.55, 1.66, 0.05);
      s.bezierCurveTo(1.64, -0.5, 1.5, -0.95, 1.18, -1.08);
      s.bezierCurveTo(0.9, -1.18, 0.78, -0.9, 0.62, -0.72);
      s.quadraticCurveTo(0, -0.58, -0.62, -0.72);
      s.bezierCurveTo(-0.78, -0.9, -0.9, -1.18, -1.18, -1.08);
      s.bezierCurveTo(-1.5, -0.95, -1.64, -0.5, -1.66, 0.05);
      s.bezierCurveTo(-1.68, 0.55, -1.5, 0.92, -1.05, 1.02);
      return s;
    }
    /* modern / ps / dualsense: silhueta com grips */
    var top = kind === 'ps' ? 0.92 : 1.0;
    var topY = kind === 'dualsense' ? 1.02 : 0.97;
    var sideX = kind === 'ps' ? 1.56 : 1.7;
    var tipX = kind === 'ps' ? 1.32 : 1.42;
    var tipY = kind === 'ps' ? -1.3 : -1.05;
    var innerX = kind === 'ps' ? 0.74 : 0.86;
    s.moveTo(-top, topY);
    s.quadraticCurveTo(0, topY + 0.1, top, topY);
    s.bezierCurveTo(top + 0.42, topY - 0.06, sideX, 0.66, sideX + 0.02, 0.28);
    s.bezierCurveTo(sideX + 0.03, -0.12, sideX - 0.1, -0.6, tipX + 0.1, tipY + 0.22);
    s.bezierCurveTo(tipX + 0.02, tipY - 0.04, tipX - 0.34, tipY - 0.06, innerX + 0.14, tipY + 0.2);
    s.bezierCurveTo(innerX, tipY + 0.48, innerX - 0.08, -0.56, 0.58, -0.46);
    s.quadraticCurveTo(0, -0.36, -0.58, -0.46);
    s.bezierCurveTo(-(innerX - 0.08), -0.56, -innerX, tipY + 0.48, -(innerX + 0.14), tipY + 0.2);
    s.bezierCurveTo(-(tipX - 0.34), tipY - 0.06, -(tipX + 0.02), tipY - 0.04, -(tipX + 0.1), tipY + 0.22);
    s.bezierCurveTo(-(sideX - 0.1), -0.6, -(sideX + 0.03), -0.12, -(sideX + 0.02), 0.28);
    s.bezierCurveTo(-sideX, 0.66, -(top + 0.42), topY - 0.06, -top, topY);
    return s;
  }
  function extrude(shape, depth, bevel) {
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth, bevelEnabled: bevel > 0, bevelThickness: bevel,
      bevelSize: bevel * 0.88, bevelSegments: 5, curveSegments: 28, steps: 1
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  }

  /* ---------------- construtor de modelo ---------------- */
  function Builder() {
    this.group = new THREE.Group();
    this.pressables = {};   /* id -> entry */
    this.sticks = {};       /* ls/rs -> {pivot, cap, baseCapZ, x, y} */
    this.triggers = {};     /* lt/rt -> entry */
    this.lights = [];       /* materiais emissivos controlados por setLight */
    this.hits = [];         /* meshes raycastáveis */
    this.front = 0.38;
    this.analogLed = null;
  }
  Builder.prototype.mat = function (color, opts) {
    opts = opts || {};
    var col = new THREE.Color(color);
    var mx = Math.max(col.r, col.g, col.b);
    if (mx < 0.09) col.multiplyScalar(0.42);
    else if (mx < 0.22) col.multiplyScalar(0.62);
    var m = new THREE.MeshPhysicalMaterial({
      color: col,
      roughness: opts.rough != null ? opts.rough : 0.42,
      metalness: opts.metal != null ? opts.metal : 0.0,
      clearcoat: (opts.coat != null ? opts.coat : 0.12) * 0.18,
      clearcoatRoughness: 0.55,
      specularIntensity: 0.08,
      transparent: !!opts.transparent,
      opacity: opts.opacity != null ? opts.opacity : 1
    });
    if (opts.emissive != null) {
      m.emissive = new THREE.Color(opts.emissive);
      m.emissiveIntensity = opts.emissiveIntensity != null ? opts.emissiveIntensity : 1;
    }
    return m;
  };
  Builder.prototype.add = function (mesh, parent) {
    mesh.castShadow = true; mesh.receiveShadow = false;
    (parent || this.group).add(mesh);
    return mesh;
  };
  Builder.prototype.body = function (kind, color, opts) {
    opts = opts || {};
    var depth = opts.depth != null ? opts.depth : 0.42;
    var bevel = opts.bevel != null ? opts.bevel : 0.16;
    var mesh = new THREE.Mesh(extrude(bodyShape(kind), depth, bevel),
      this.mat(color, opts));
    mesh.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    if (opts.rz) mesh.rotation.z = opts.rz;
    this.add(mesh);
    if (!opts.noFront) this.front = depth / 2 + bevel;
    /* seam sutil acompanhando a silhueta */
    if (opts.seam !== false) {
      var pts = bodyShape(kind).getPoints(72).map(function (p) {
        return new THREE.Vector3(p.x * 0.965, p.y * 0.965, depth / 2 + bevel * 0.55);
      });
      var curve = new THREE.CatmullRomCurve3(pts, true);
      var seam = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 140, 0.008, 6, true),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14 }));
      seam.position.copy(mesh.position); seam.rotation.z = mesh.rotation.z;
      this.group.add(seam);
    }
    return mesh;
  };
  Builder.prototype.register = function (id, entry) {
    entry.id = id;
    entry.baseZ = entry.group.position.z;
    entry.baseY = entry.group.position.y;
    entry.baseRotX = entry.group.rotation.x;
    entry.baseRotY = entry.group.rotation.y;
    this.pressables[id] = entry;
    return entry;
  };
  Builder.prototype.hit = function (mesh, kind, id) {
    mesh.userData.hit = { kind: kind, id: id };
    this.hits.push(mesh);
  };
  /* botão redondo com letra/símbolo */
  Builder.prototype.button = function (id, x, y, r, color, label, fg, opts) {
    opts = opts || {};
    var g = new THREE.Group();
    g.position.set(x, y, opts.z != null ? opts.z : this.front);
    var mat = this.mat(color, { rough: opts.rough != null ? opts.rough : 0.38, coat: 0.5, metal: opts.metal || 0 });
    var cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, 0.1, 40), mat);
    cyl.rotation.x = Math.PI / 2; cyl.position.z = 0.02;
    this.add(cyl, g);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.014, 10, 44),
      this.mat(opts.rim != null ? opts.rim : color, { rough: 0.3, metal: 0.25, coat: 0.6 }));
    rim.position.z = 0.055; this.add(rim, g);
    if (label || opts.symbol) {
      var face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 40),
        new THREE.MeshBasicMaterial({
          map: faceTexture(label || '', fg || '#333333', opts.symbol),
          transparent: true, depthWrite: false
        }));
      face.position.z = 0.073; g.add(face); this.hit(face, 'button', id);
    }
    this.hit(cyl, 'button', id);
    this.group.add(g);
    this.register(id, { group: g, mats: [mat], kind: 'button' });
    return g;
  };
  /* botão pequeno em pílula (menu/view/start/select/+/−) */
  Builder.prototype.pill = function (id, x, y, w, color, label, fg, opts) {
    opts = opts || {};
    var g = new THREE.Group();
    g.position.set(x, y, opts.z != null ? opts.z : this.front);
    if (opts.rz) g.rotation.z = opts.rz;
    var mat = this.mat(color, { rough: 0.45, coat: 0.4 });
    var mesh = new THREE.Mesh(extrude(roundedRectShape(w, w * 0.44, w * 0.22), 0.045, 0.02), mat);
    this.add(mesh, g); this.hit(mesh, 'button', id);
    if (label || opts.symbol) {
      var face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, w * 0.42),
        new THREE.MeshBasicMaterial({
          map: opts.symbol ? faceTexture('', fg || '#333', opts.symbol)
                           : textTexture(label, fg || '#333', 700),
          transparent: true, depthWrite: false
        }));
      face.position.z = 0.05; g.add(face); this.hit(face, 'button', id);
    }
    this.group.add(g);
    this.register(id, { group: g, mats: [mat], kind: 'button' });
    return g;
  };
  /* analógico: base + anel + haste + cap côncavo */
  Builder.prototype.stick = function (id, x, y, opts) {
    opts = opts || {};
    var r = opts.r || 0.27;
    var baseColor = opts.base != null ? opts.base : 0x2a2d33;
    var capColor = opts.cap != null ? opts.cap : 0x3a3e46;
    var pivot = new THREE.Group();
    pivot.position.set(x, y, opts.z != null ? opts.z : this.front - 0.02);
    /* base circular */
    var base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.22, r * 1.3, 0.07, 44),
      this.mat(baseColor, { rough: 0.55, coat: 0.25 }));
    base.rotation.x = Math.PI / 2; base.position.z = 0.01; this.add(base, pivot);
    var dish = new THREE.Mesh(new THREE.CircleGeometry(r * 1.08, 44),
      this.mat(opts.dish != null ? opts.dish : baseColor, { rough: 0.7, coat: 0.1 }));
    dish.position.z = 0.048; pivot.add(dish);
    if (opts.ring != null) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, 0.026, 12, 52),
        this.mat(opts.ring, { rough: 0.5, coat: 0.15, emissive: opts.ring, emissiveIntensity: 0.04 }));
      ring.position.z = 0.045; this.add(ring, pivot);
    }
    var cap = new THREE.Group(); cap.position.z = 0.1; pivot.add(cap);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.42, 0.2, 24),
      this.mat(0x1c1e22, { rough: 0.6, coat: 0.1 }));
    stem.rotation.x = Math.PI / 2; stem.position.z = 0.02; this.add(stem, cap);
    var capMat = this.mat(capColor, { rough: 0.62, coat: 0.18 });
    var capMesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.82, 0.13, 44), capMat);
    capMesh.rotation.x = Math.PI / 2; capMesh.position.z = 0.14; this.add(capMesh, cap);
    var rimT = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, r * 0.17, 14, 48),
      this.mat(opts.rim != null ? opts.rim : capColor, { rough: 0.78, coat: 0.05 }));
    rimT.position.z = 0.2; this.add(rimT, cap);
    var cup = new THREE.Mesh(new THREE.CircleGeometry(r * 0.78, 40),
      this.mat(opts.cup != null ? opts.cup : capColor, { rough: 0.85, coat: 0.0 }));
    cup.position.z = 0.198; cap.add(cup);
    var cupShade = new THREE.Mesh(new THREE.RingGeometry(r * 0.45, r * 0.78, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
    cupShade.position.z = 0.2; cap.add(cupShade);
    this.hit(capMesh, 'stick', id); this.hit(rimT, 'stick', id); this.hit(cup, 'stick', id);
    this.group.add(pivot);
    this.sticks[id] = { pivot: pivot, cap: cap, baseCapZ: cap.position.z, x: 0, y: 0 };
    this.register(id, { group: cap, mats: [capMat], kind: 'stick' });
    return pivot;
  };
  /* D-pad em cruz extrudada (+ prato circular opcional) */
  Builder.prototype.dpad = function (x, y, opts) {
    opts = opts || {};
    var size = opts.size || 0.56, arm = size * 0.34;
    var g = new THREE.Group();
    g.position.set(x, y, opts.z != null ? opts.z : this.front);
    if (opts.dish) {
      var dish = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.66, size * 0.72, 0.05, 44),
        this.mat(opts.dish, { rough: 0.5, coat: 0.3 }));
      dish.rotation.x = Math.PI / 2; dish.position.z = -0.01; this.add(dish, g);
    }
    var s = new THREE.Shape(), a = arm / 2, h = size / 2;
    s.moveTo(-a, h); s.lineTo(a, h); s.lineTo(a, a); s.lineTo(h, a); s.lineTo(h, -a);
    s.lineTo(a, -a); s.lineTo(a, -h); s.lineTo(-a, -h); s.lineTo(-a, -a);
    s.lineTo(-h, -a); s.lineTo(-h, a); s.lineTo(-a, a); s.closePath();
    var mat = this.mat(opts.color != null ? opts.color : 0x2a2d33,
      { rough: opts.rough != null ? opts.rough : 0.45, metal: opts.metal || 0, coat: 0.45 });
    var cross = new THREE.Mesh(extrude(s, 0.07, 0.028), mat);
    cross.position.z = 0.03; this.add(cross, g);
    var pivotDot = new THREE.Mesh(new THREE.CircleGeometry(arm * 0.3, 28),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    pivotDot.position.z = 0.098; g.add(pivotDot);
    this.group.add(g);
    var dirs = [['dpad-up', 0, h * 0.62], ['dpad-down', 0, -h * 0.62],
                ['dpad-left', -h * 0.62, 0], ['dpad-right', h * 0.62, 0]];
    var self = this;
    dirs.forEach(function (d) {
      var hitMesh = new THREE.Mesh(new THREE.PlaneGeometry(arm * 1.5, arm * 1.5),
        new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.set(d[1], d[2], 0.12); g.add(hitMesh);
      self.hit(hitMesh, 'button', d[0]);
      self.register(d[0], { group: g, mats: [mat], kind: 'dpad', dir: d[0] });
    });
    return g;
  };
  /* bumpers (lb/rb) e gatilhos (lt/rt) atrás, visíveis ao girar */
  Builder.prototype.shoulders = function (opts) {
    opts = opts || {};
    var self = this;
    var bx = opts.bx || 0.98, by = opts.by || 1.0;
    [['lb', -1], ['rb', 1]].forEach(function (p) {
      var g = new THREE.Group();
      g.position.set(p[1] * bx, by, -0.04); g.rotation.z = -p[1] * 0.05;
      var mat = self.mat(opts.bumper != null ? opts.bumper : 0x2a2d33,
        { rough: 0.4, metal: opts.metal || 0, coat: 0.5 });
      var mesh = new THREE.Mesh(extrude(roundedRectShape(0.82, 0.24, 0.11), 0.36, 0.07), mat);
      self.add(mesh, g); self.hit(mesh, 'button', p[0]);
      self.group.add(g);
      self.register(p[0], { group: g, mats: [mat], kind: 'bumper' });
    });
    [['lt', -1], ['rt', 1]].forEach(function (p) {
      var g = new THREE.Group();
      g.position.set(p[1] * bx, by + 0.1, -0.3); g.rotation.x = 0.32;
      var mat = self.mat(opts.trigger != null ? opts.trigger : 0x1e2025,
        { rough: 0.38, metal: opts.metal || 0, coat: 0.55 });
      var mesh = new THREE.Mesh(extrude(roundedRectShape(0.64, 0.42, 0.16), 0.3, 0.08), mat);
      mesh.position.y = -0.08;
      self.add(mesh, g); self.hit(mesh, 'trigger', p[0]);
      self.group.add(g);
      var entry = self.register(p[0], { group: g, mats: [mat], kind: 'trigger', value: 0 });
      self.triggers[p[0]] = entry;
    });
  };
  /* tira de luz emissiva ao longo de uma curva */
  Builder.prototype.lightStrip = function (points, color, radius) {
    var curve = new THREE.CatmullRomCurve3(points.map(function (p) {
      return new THREE.Vector3(p[0], p[1], p[2]);
    }));
    var mat = new THREE.MeshStandardMaterial({
      color: color, emissive: new THREE.Color(color), emissiveIntensity: 0.9, roughness: 0.4
    });
    mat.userData.baseIntensity = 0.9;
    var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius || 0.028, 10), mat);
    this.group.add(tube);
    this.lights.push(mat);
    return tube;
  };
  Builder.prototype.led = function (x, y, r, color, z) {
    var mat = new THREE.MeshStandardMaterial({
      color: color, emissive: new THREE.Color(color), emissiveIntensity: 1.1, roughness: 0.35
    });
    mat.userData.baseIntensity = 1.1;
    var m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), mat);
    m.position.set(x, y, z != null ? z : this.front + 0.012);
    this.group.add(m); this.lights.push(mat);
    return mat;
  };
  Builder.prototype.text = function (str, x, y, w, fg, opts) {
    opts = opts || {};
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875),
      new THREE.MeshBasicMaterial({
        map: textTexture(str, fg, opts.weight, opts.spacing),
        transparent: true, depthWrite: false, opacity: opts.opacity != null ? opts.opacity : 1
      }));
    m.position.set(x, y, opts.z != null ? opts.z : this.front + 0.012);
    if (opts.rz) m.rotation.z = opts.rz;
    this.group.add(m);
    return m;
  };
  Builder.prototype.logo = function (kind, x, y, r, z) {
    var geo = kind === 'nintendo' ? new THREE.PlaneGeometry(r * 2.3, r * 1.15)
                                  : new THREE.CircleGeometry(r, 44);
    var m = new THREE.Mesh(geo,
      new THREE.MeshBasicMaterial({ map: logoTexture(kind), transparent: true, depthWrite: false }));
    m.position.set(x, y, z != null ? z : this.front + 0.014);
    this.group.add(m);
    return m;
  };
  Builder.prototype.screws = function (positions, z) {
    var self = this;
    positions.forEach(function (p) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 18),
        self.mat(0x9aa0a8, { rough: 0.3, metal: 0.85, coat: 0.2 }));
      m.rotation.x = Math.PI / 2;
      m.position.set(p[0], p[1], z != null ? z : self.front + 0.004);
      self.group.add(m);
      var slot = new THREE.Mesh(new THREE.PlaneGeometry(0.042, 0.009),
        new THREE.MeshBasicMaterial({ color: 0x3a3e44 }));
      slot.position.set(p[0], p[1], (z != null ? z : self.front + 0.004) + 0.012);
      slot.rotation.z = (p[0] * 7 + p[1] * 13) % 3;
      self.group.add(slot);
    });
  };
  /* touchpad (DualSense/DS4) */
  Builder.prototype.touchpad = function (x, y, w, h, color, id) {
    var g = new THREE.Group();
    g.position.set(x, y, this.front - 0.015);
    var mat = this.mat(color, { rough: 0.32, coat: 0.65 });
    var mesh = new THREE.Mesh(extrude(roundedRectShape(w, h, 0.14), 0.05, 0.03), mat);
    this.add(mesh, g);
    this.group.add(g);
    if (id) { this.hit(mesh, 'button', id); this.register(id, { group: g, mats: [mat], kind: 'button' }); }
    return g;
  };
  /* cluster ABXY / símbolos */
  Builder.prototype.abxy = function (cx, cy, spacing, r, defs) {
    /* defs: {top:[id,label,fg,color,symbol], right:..., bottom:..., left:...} */
    var pos = { top: [cx, cy + spacing], right: [cx + spacing, cy],
                bottom: [cx, cy - spacing], left: [cx - spacing, cy] };
    for (var k in defs) {
      var d = defs[k];
      this.button(d[0], pos[k][0], pos[k][1], r, d[3], d[1], d[2], { symbol: d[4] });
    }
  };

  /* ---------------- modelos ---------------- */
  var GOLD = 0xc7a86b, LIME = 0x76c900, RED = 0xd40000;

  function buildGamesirCyclone() {
    var b = new Builder();
    b.shoulders({ bumper: 0xe8e6e0, trigger: GOLD, metal: 0.55, by: 1.02 });
    b.body('modern', 0xf7f6f2, { rough: 0.24, coat: 0.85 });
    /* tiras de luz verde-limão nos grips (referência) */
    [-1, 1].forEach(function (s) {
      b.lightStrip([
        [s * 1.2, 0.44, b.front + 0.004], [s * 1.44, 0.0, b.front + 0.004],
        [s * 1.42, -0.44, b.front + 0.002], [s * 1.24, -0.78, b.front - 0.01]
      ], LIME, 0.032);
    });
    b.stick('ls', -0.98, 0.42, { base: 0xd8d8dc, dish: 0xc9c9ce, cap: 0x9fa3ab, rim: 0x878c95, cup: 0xabadb3, ring: RED });
    b.stick('rs', 0.52, -0.22, { base: 0xd8d8dc, dish: 0xc9c9ce, cap: 0x9fa3ab, rim: 0x878c95, cup: 0xabadb3, ring: RED });
    b.dpad(-0.48, -0.28, { color: GOLD, metal: 0.6, rough: 0.34, size: 0.6 });
    b.abxy(1.02, 0.42, 0.3, 0.145, {
      top: ['y', 'Y', '#5a5e66', 0xdcdde0], right: ['b', 'B', '#5a5e66', 0xdcdde0],
      bottom: ['a', 'A', '#5a5e66', 0xdcdde0], left: ['x', 'X', '#5a5e66', 0xdcdde0]
    });
    b.logo('gamesir', 0, 0.72, 0.17);
    b.pill('view', -0.42, 0.68, 0.2, 0xdcdde0, '', '#8a8e96', { symbol: 'view', rz: -0.5 });
    b.pill('menu', 0.42, 0.68, 0.2, 0xdcdde0, '', '#8a8e96', { symbol: 'menu', rz: 0.5 });
    b.pill('home', 0, 0.34, 0.24, 0xdcdde0, '', '#8a8e96', {});
    b.led(0, 0.12, 0.028, LIME);
    b.pill('mode', 0, -0.52, 0.2, 0xdcdde0, 'M', '#8a8e96', {});
    b.screws([[-1.42, -0.95], [1.42, -0.95]]);
    return b;
  }

  function buildXboxSeries() {
    var b = new Builder();
    b.shoulders({ bumper: 0xe9e9ec, trigger: 0xd7d8dc, by: 1.02 });
    b.body('modern', 0xf4f4f6, { rough: 0.34, coat: 0.55 });
    b.stick('ls', -0.98, 0.42, { base: 0x2b2e34, cap: 0x33373f, rim: 0x23262c, cup: 0x2b2e34 });
    b.stick('rs', 0.52, -0.24, { base: 0x2b2e34, cap: 0x33373f, rim: 0x23262c, cup: 0x2b2e34 });
    b.dpad(-0.48, -0.3, { color: 0x3a3e46, rough: 0.42, size: 0.56, dish: 0x2b2e34 });
    b.abxy(1.02, 0.42, 0.3, 0.145, {
      top: ['y', 'Y', '#f2c200', 0x2b2e34], right: ['b', 'B', '#e81123', 0x2b2e34],
      bottom: ['a', 'A', '#16c60c', 0x2b2e34], left: ['x', 'X', '#0078d7', 0x2b2e34]
    });
    b.button('home', 0, 0.74, 0.14, 0xffffff, '', null, {});
    b.logo('xbox', 0, 0.74, 0.125, b.front + 0.085);
    b.pill('view', -0.44, 0.42, 0.19, 0xe2e2e6, '', '#6a6e76', { symbol: 'view' });
    b.pill('menu', 0.44, 0.42, 0.19, 0xe2e2e6, '', '#6a6e76', { symbol: 'menu' });
    b.button('share', 0, 0.08, 0.11, 0x2b2e34, '', '#ffffff', { symbol: 'share' });
    return b;
  }

  function buildXbox360() {
    var b = new Builder();
    b.shoulders({ bumper: 0xd9dade, trigger: 0xc6c7ca, by: 1.0 });
    b.body('modern', 0xf0f0f1, { rough: 0.38, coat: 0.45 });
    b.stick('ls', -0.98, 0.42, { base: 0x8f9299, dish: 0x7c7f86, cap: 0x6e7178, rim: 0x5c5f66, cup: 0x7c7f86 });
    b.stick('rs', 0.52, -0.24, { base: 0x8f9299, dish: 0x7c7f86, cap: 0x6e7178, rim: 0x5c5f66, cup: 0x7c7f86 });
    b.dpad(-0.48, -0.3, { color: 0xa9abb1, rough: 0.5, size: 0.54, dish: 0x8f9299 });
    b.abxy(1.02, 0.42, 0.29, 0.14, {
      top: ['y', 'Y', '#ffffff', 0xe0a800], right: ['b', 'B', '#ffffff', 0xd81f36],
      bottom: ['a', 'A', '#ffffff', 0x0f9d58], left: ['x', 'X', '#ffffff', 0x1a66cc]
    });
    /* guia central com anel de LEDs verdes */
    b.button('home', 0, 0.52, 0.19, 0xe4e5e8, '', null, {});
    b.logo('xbox360', 0, 0.52, 0.165, b.front + 0.085);
    for (var i = 0; i < 4; i++) {
      var ang = Math.PI / 4 + i * Math.PI / 2;
      b.led(Math.cos(ang) * 0.26, 0.52 + Math.sin(ang) * 0.26, 0.032, 0x35c759);
    }
    b.pill('view', -0.46, 0.52, 0.18, 0xdcdde0, '', '#7a7e86', { symbol: 'view' });
    b.pill('menu', 0.46, 0.52, 0.18, 0xdcdde0, '', '#7a7e86', { symbol: 'menu' });
    return b;
  }

  function psSymbols(b, cx, cy, spacing, r, color, fg) {
    b.abxy(cx, cy, spacing, r, {
      top: ['triangle', '', fg || '#7ee2a8', color, 'triangle'],
      right: ['circle', '', fg || '#ff7a7a', color, 'circle'],
      bottom: ['cross', '', fg || '#8ab6ff', color, 'cross'],
      left: ['square', '', fg || '#ff9ad5', color, 'square']
    });
  }

  function buildDualSense() {
    var b = new Builder();
    b.shoulders({ bumper: 0xf2f2f4, trigger: 0xe4e4e8, by: 1.04, bx: 1.0 });
    b.body('dualsense', 0xf5f5f7, { rough: 0.3, coat: 0.7 });
    /* miolo preto central */
    var core = new THREE.Mesh(extrude(roundedRectShape(1.34, 1.5, 0.48), 0.1, 0.08),
      b.mat(0x141519, { rough: 0.42, coat: 0.5 }));
    core.position.set(0, 0.18, b.front - 0.1); b.add(core);
    b.touchpad(0, 0.66, 0.95, 0.5, 0x1b1c20, 'create');
    /* lightbar azul nas laterais do touchpad */
    [-1, 1].forEach(function (s) {
      b.lightStrip([
        [s * 0.58, 0.92, b.front + 0.01], [s * 0.66, 0.55, b.front + 0.02],
        [s * 0.6, 0.18, b.front + 0.02]
      ], 0x1e6bff, 0.022);
    });
    b.dpad(-1.08, 0.42, { color: 0xf0f0f2, rough: 0.35, size: 0.54 });
    psSymbols(b, 1.08, 0.42, 0.29, 0.135, 0xf0f0f2, '#3a3e46');
    b.stick('ls', -0.55, -0.28, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20 });
    b.stick('rs', 0.55, -0.28, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20 });
    b.pill('create', -0.72, 0.88, 0.16, 0xe8e8ec, '', '#6a6e76', { symbol: 'view' });
    b.pill('options', 0.72, 0.88, 0.16, 0xe8e8ec, '', '#6a6e76', { symbol: 'menu' });
    b.button('home', 0, -0.52, 0.11, 0x1b1c20, 'PS', '#d7d8dc', {});
    b.led(0.2, -0.52, 0.024, 0xffa726);
    return b;
  }

  function buildDualShock4() {
    var b = new Builder();
    b.shoulders({ bumper: 0x23252b, trigger: 0x17181c, by: 1.0 });
    b.body('ps', 0x1e2025, { rough: 0.42, coat: 0.45 });
    b.touchpad(0, 0.62, 1.0, 0.5, 0x2a2c32, 'share');
    /* lightbar no topo frontal */
    b.lightStrip([[-0.42, 0.9, b.front + 0.002], [0, 0.95, b.front + 0.002], [0.42, 0.9, b.front + 0.002]],
      0x1e6bff, 0.03);
    b.dpad(-1.05, 0.38, { color: 0x2e3038, rough: 0.45, size: 0.54 });
    psSymbols(b, 1.05, 0.38, 0.29, 0.135, 0x2e3038);
    b.stick('ls', -0.53, -0.3, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20 });
    b.stick('rs', 0.53, -0.3, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20 });
    b.pill('share', -0.68, 0.84, 0.17, 0x2e3038, '', '#c9ccd2', { symbol: 'share' });
    b.pill('options', 0.68, 0.84, 0.17, 0x2e3038, '', '#c9ccd2', { symbol: 'menu' });
    b.button('home', 0, -0.55, 0.12, 0x2e3038, 'PS', '#d7d8dc', {});
    return b;
  }

  function buildDualShock2() {
    var b = new Builder();
    b.shoulders({ bumper: 0x23252b, trigger: 0x17181c, by: 0.98, bx: 0.95 });
    b.body('ps', 0x1c1d21, { rough: 0.5, coat: 0.3 });
    b.dpad(-1.05, 0.4, { color: 0x2a2c32, rough: 0.5, size: 0.54, dish: 0x141519 });
    psSymbols(b, 1.05, 0.4, 0.29, 0.14, 0x2a2c32);
    b.stick('ls', -0.53, -0.32, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20, r: 0.25 });
    b.stick('rs', 0.53, -0.32, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20, r: 0.25 });
    b.pill('select', -0.34, 0.18, 0.22, 0x2a2c32, 'SELECT', '#c9ccd2', {});
    b.pill('start', 0.34, 0.18, 0.22, 0x2a2c32, 'START', '#c9ccd2', {});
    b.pill('analog', 0, -0.08, 0.26, 0x2a2c32, 'ANALOG', '#c9ccd2', {});
    b.analogLed = b.led(0, 0.08, 0.032, 0xff2222);
    b.text('DUALSHOCK 2', 0, 0.78, 0.95, '#8a8e96', { spacing: 8 });
    return b;
  }

  function buildPS1() {
    var b = new Builder();
    b.shoulders({ bumper: 0xb9b9bd, trigger: 0xa6a6ab, by: 0.98, bx: 0.95 });
    b.body('ps', 0xa9a9ae, { rough: 0.52, coat: 0.25 });
    /* cabo saindo do topo */
    var cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.0, -0.1), new THREE.Vector3(0.05, 1.45, -0.22),
      new THREE.Vector3(0.45, 1.85, -0.3), new THREE.Vector3(1.05, 2.05, -0.35)
    ]);
    var cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 40, 0.045, 10),
      b.mat(0x77777d, { rough: 0.65, coat: 0.1 }));
    b.add(cable);
    var plug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.22, 18),
      b.mat(0xa6a6ab, { rough: 0.55, coat: 0.2 }));
    plug.position.set(0, 1.02, -0.08); b.add(plug);
    b.dpad(-1.05, 0.32, { color: 0x83838a, rough: 0.55, size: 0.56, dish: 0x97979e });
    psSymbols(b, 1.05, 0.32, 0.3, 0.145, 0x9d9da3, '#3f4249');
    b.pill('select', -0.34, -0.05, 0.24, 0xa9a9ae, 'SELECT', '#55585f', {});
    b.pill('start', 0.34, -0.05, 0.24, 0xa9a9ae, 'START', '#55585f', {});
    b.logo('ps', 0, 0.62, 0.16);
    b.screws([[-1.25, -1.05], [1.25, -1.05], [-1.35, 0.55], [1.35, 0.55]]);
    return b;
  }

  function buildNintendoPro() {
    var b = new Builder();
    b.shoulders({ bumper: 0x2a2c32, trigger: 0x1b1c20, by: 1.02 });
    b.body('modern', 0x1d1f24, { rough: 0.42, coat: 0.4 });
    b.stick('ls', -0.98, 0.42, { base: 0x141519, cap: 0x2e3038, rim: 0x1b1c20, cup: 0x23252b });
    b.stick('rs', 0.52, -0.24, { base: 0x141519, cap: 0x2e3038, rim: 0x1b1c20, cup: 0x23252b });
    b.dpad(-0.48, -0.3, { color: 0x26282f, rough: 0.45, size: 0.54 });
    b.abxy(1.02, 0.42, 0.3, 0.145, {
      top: ['x', 'X', '#e8e9ec', 0x26282f], right: ['a', 'A', '#e8e9ec', 0x26282f],
      bottom: ['b', 'B', '#e8e9ec', 0x26282f], left: ['y', 'Y', '#e8e9ec', 0x26282f]
    });
    b.button('minus', -0.44, 0.66, 0.085, 0x26282f, '', '#e8e9ec', { symbol: 'minus' });
    b.button('plus', 0.44, 0.66, 0.085, 0x26282f, '', '#e8e9ec', { symbol: 'plus' });
    b.button('home', 0.3, 0.2, 0.11, 0x26282f, '', '#e8e9ec', { symbol: 'home' });
    b.led(0.3, 0.2, 0.1, 0x35c759, b.front + 0.005).emissiveIntensity = 0.25;
    b.button('capture', -0.3, 0.2, 0.11, 0x26282f, '', '#e8e9ec', { symbol: 'capture' });
    b.logo('nintendo', 0, -0.44, 0.19);
    return b;
  }

  function buildSNES() {
    var b = new Builder();
    b.shoulders({ bumper: 0x8f8f96, trigger: 0x8f8f96, by: 0.78, bx: 1.05 });
    b.body('snes', 0xc9c9cd, { rough: 0.5, coat: 0.3, depth: 0.34, bevel: 0.12 });
    /* área circular dos botões */
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 48),
      b.mat(0xbdbdc2, { rough: 0.55, coat: 0.2 }));
    disc.rotation.x = Math.PI / 2; disc.position.set(1.05, 0, b.front - 0.02); b.add(disc);
    b.dpad(-1.08, 0.02, { color: 0x2b2d33, rough: 0.5, size: 0.58 });
    b.abxy(1.05, 0, 0.32, 0.155, {
      top: ['x', 'X', '#ffffff', 0x8a7ab8], right: ['a', 'A', '#ffffff', 0x4a3a8c],
      bottom: ['b', 'B', '#ffffff', 0x4a3a8c], left: ['y', 'Y', '#ffffff', 0x8a7ab8]
    });
    b.pill('select', -0.32, -0.28, 0.26, 0x6e6e75, 'SELECT', '#e8e8ec', { rz: -0.55 });
    b.pill('start', 0.22, -0.28, 0.26, 0x6e6e75, 'START', '#e8e8ec', { rz: -0.55 });
    b.text('SUPER NINTENDO', -0.1, 0.52, 1.5, '#7a7a82', { spacing: 6 });
    b.screws([[-1.55, 0.45], [1.55, -0.45]]);
    return b;
  }

  function buildJoyconPair() {
    var b = new Builder();
    b.front = 0.3;
    /* grip central preto */
    var grip = new THREE.Mesh(extrude(roundedRectShape(1.5, 1.7, 0.3), 0.5, 0.12),
      b.mat(0x1b1c20, { rough: 0.5, coat: 0.3 }));
    grip.position.set(0, -0.15, -0.18); b.add(grip);
    var bridge = new THREE.Mesh(extrude(roundedRectShape(2.5, 0.5, 0.2), 0.34, 0.08),
      b.mat(0x23252b, { rough: 0.45, coat: 0.35 }));
    bridge.position.set(0, 0.72, -0.1); b.add(bridge);
    b.logo('nintendo', 0, -0.15, 0.27, 0.21);
    /* Joy-Con esquerdo azul / direito vermelho */
    b.body('joycon', 0x00a0c8, { rough: 0.32, coat: 0.7, x: -1.28, depth: 0.34, bevel: 0.13, noFront: true });
    b.body('joycon', 0xe8321e, { rough: 0.32, coat: 0.7, x: 1.28, depth: 0.34, bevel: 0.13, noFront: true });
    b.front = 0.3;
    b.stick('ls', -1.28, 0.62, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20, r: 0.21, z: 0.28 });
    b.stick('rs', 1.28, 0.05, { base: 0x141519, cap: 0x23252b, rim: 0x17181c, cup: 0x1b1c20, r: 0.21, z: 0.28 });
    /* botões direcionais (esq) e ABXY (dir) */
    var dirBtns = [['dpad-up', 0, 0.24], ['dpad-down', 0, -0.24], ['dpad-left', -0.24, 0], ['dpad-right', 0.24, 0]];
    dirBtns.forEach(function (d) {
      b.button(d[0], -1.28 + d[1], -0.18 + d[2], 0.1, 0x23252b, '', '#fff', { z: 0.3 });
    });
    b.abxy(1.28, 0.62, 0.24, 0.1, {
      top: ['x', 'X', '#fff', 0x23252b], right: ['a', 'A', '#fff', 0x23252b],
      bottom: ['b', 'B', '#fff', 0x23252b], left: ['y', 'Y', '#fff', 0x23252b]
    });
    /* abxy usou b.front; corrigir z dos botões direitos já ok (0.3) */
    b.button('minus', -0.95, 1.02, 0.07, 0x23252b, '', '#fff', { symbol: 'minus', z: 0.3 });
    b.button('plus', 0.95, 1.02, 0.07, 0x23252b, '', '#fff', { symbol: 'plus', z: 0.3 });
    b.button('capture', -1.28, -0.78, 0.09, 0x23252b, '', '#fff', { symbol: 'capture', z: 0.3 });
    b.button('home', 1.28, -0.78, 0.09, 0x23252b, '', '#fff', { symbol: 'home', z: 0.3 });
    b.led(1.28, -0.78, 0.075, 0x35c759, 0.31).emissiveIntensity = 0.2;
    /* SL/SR laterais como lb/rb */
    [['lb', -1.82], ['rb', 1.82]].forEach(function (p) {
      var g = new THREE.Group(); g.position.set(p[1], 0.35, 0);
      var mat = b.mat(0x23252b, { rough: 0.45, coat: 0.4 });
      var mesh = new THREE.Mesh(extrude(roundedRectShape(0.14, 0.7, 0.07), 0.3, 0.05), mat);
      b.add(mesh, g); b.hit(mesh, 'button', p[0]); b.group.add(g);
      b.register(p[0], { group: g, mats: [mat], kind: 'bumper' });
    });
    return b;
  }

  function buildGenesis() {
    var b = new Builder();
    b.body('genesis', 0x1d1e23, { rough: 0.42, coat: 0.5, depth: 0.4, bevel: 0.15 });
    /* prato circular do D-pad */
    var plate = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.07, 48),
      b.mat(0x2a2c33, { rough: 0.45, coat: 0.4 }));
    plate.rotation.x = Math.PI / 2; plate.position.set(-1.02, 0.05, b.front - 0.02); b.add(plate);
    b.dpad(-1.02, 0.05, { color: 0x26282f, rough: 0.45, size: 0.56 });
    /* 6 botões ABC / XYZ em arco */
    var rows = [
      [['x', 'X'], ['y', 'Y'], ['z', 'Z']],
      [['a', 'A'], ['b', 'B'], ['c', 'C']]
    ];
    rows.forEach(function (row, ri) {
      row.forEach(function (btn, ci) {
        var x = 0.62 + ci * 0.42, y = 0.34 - ri * 0.46 + (ci === 1 ? 0.07 : 0);
        b.button(btn[0], x, y, ri === 0 ? 0.125 : 0.155,
          ri === 0 ? 0x2e3038 : 0x23252c, btn[1], '#e8e9ec', {});
      });
    });
    b.pill('start', 0.05, -0.32, 0.3, 0xb81c1c, 'START', '#ffffff', {});
    b.pill('mode', 1.36, 0.68, 0.2, 0x2a2c33, 'MODE', '#c9ccd2', {});
    b.text('SEGA', -0.15, 0.62, 0.85, '#e8e9ec', { spacing: 22 });
    b.text('GENESIS', -0.15, 0.34, 0.8, '#8a8e96', { spacing: 10 });
    b.screws([[-1.5, -0.7], [1.5, -0.7]]);
    return b;
  }

  function buildDreamcast() {
    var b = new Builder();
    b.shoulders({ bumper: 0xe4e4e6, trigger: 0xd2d2d6, by: 1.04, bx: 1.0 });
    b.body('dreamcast', 0xf2f1ec, { rough: 0.34, coat: 0.55 });
    b.stick('ls', -0.95, 0.45, { base: 0xd8d7d2, dish: 0xc9c8c2, cap: 0xbdbcb6, rim: 0xa9a8a2, cup: 0xc4c3bd });
    b.dpad(-0.95, -0.32, { color: 0xd8d7d2, rough: 0.45, size: 0.52 });
    b.abxy(1.0, 0.45, 0.3, 0.15, {
      top: ['y', 'Y', '#ffffff', 0xe0a800], right: ['b', 'B', '#ffffff', 0xd81f36],
      bottom: ['a', 'A', '#ffffff', 0x0f9d58], left: ['x', 'X', '#ffffff', 0x1a66cc]
    });
    /* janela VMU com tela */
    var win = new THREE.Mesh(extrude(roundedRectShape(0.78, 0.62, 0.12), 0.05, 0.03),
      b.mat(0x2b2d33, { rough: 0.35, coat: 0.6 }));
    win.position.set(0, 0.52, b.front - 0.02); b.add(win);
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46),
      new THREE.MeshBasicMaterial({ map: vmuTexture() }));
    screen.position.set(0, 0.52, b.front + 0.045); b.group.add(screen);
    b.pill('start', 0, -0.18, 0.3, 0xd8d7d2, 'START', '#6a6c70', {});
    b.led(0, 0.02, 0.03, 0xff7a1a);
    /* espiral laranja (logo) */
    var spiralPts = [];
    for (var i = 0; i <= 60; i++) {
      var t = i / 60, ang = t * Math.PI * 5, rr = 0.02 + t * 0.13;
      spiralPts.push([Math.cos(ang) * rr, -0.44 + Math.sin(ang) * rr, b.front + 0.015]);
    }
    b.lightStrip(spiralPts, 0xe65100, 0.016).material.emissiveIntensity = 0.5;
    return b;
  }

  function telescopic(colorBody, colorAccent, isG8) {
    var b = new Builder();
    /* celular no meio */
    var phone = new THREE.Mesh(extrude(bodyShape('phone'), 0.14, 0.05),
      b.mat(0x101114, { rough: 0.28, coat: 0.8, metal: 0.3 }));
    phone.position.set(0, 0.05, 0.02); b.add(phone);
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.32),
      new THREE.MeshBasicMaterial({ map: phoneScreenTexture() }));
    screen.position.set(0, 0.05, 0.165); b.group.add(screen);
    var cam = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20),
      new THREE.MeshBasicMaterial({ color: 0x22242a }));
    cam.position.set(-1.22, 0.05, 0.17); b.group.add(cam);
    /* laterais telescópicas */
    b.body('sidegrip', colorBody, { rough: 0.38, coat: 0.6, x: -1.78, y: 0, depth: 0.42, bevel: 0.15, noFront: true });
    b.body('sidegrip', colorBody, { rough: 0.38, coat: 0.6, x: 1.78, y: 0, depth: 0.42, bevel: 0.15, noFront: true });
    b.front = 0.36;
    b.stick('ls', -1.82, 0.52, { base: 0x1b1c20, cap: 0x2e3038, rim: 0x1b1c20, cup: 0x23252b, r: 0.23, ring: isG8 ? LIME : null });
    b.stick('rs', 1.7, -0.42, { base: 0x1b1c20, cap: 0x2e3038, rim: 0x1b1c20, cup: 0x23252b, r: 0.23, ring: isG8 ? LIME : null });
    b.dpad(-1.82, -0.42, { color: colorAccent, rough: 0.42, size: 0.5 });
    b.abxy(1.82, 0.52, 0.26, 0.125, {
      top: ['y', 'Y', '#e8e9ec', 0x2e3038], right: ['b', 'B', '#e8e9ec', 0x2e3038],
      bottom: ['a', 'A', '#e8e9ec', 0x2e3038], left: ['x', 'X', '#e8e9ec', 0x2e3038]
    });
    /* gatilhos superiores das laterais */
    [['lb', -1.82], ['rb', 1.82]].forEach(function (p) {
      var g = new THREE.Group(); g.position.set(p[1], 1.14, -0.05);
      var mat = b.mat(colorAccent, { rough: 0.4, coat: 0.5 });
      var mesh = new THREE.Mesh(extrude(roundedRectShape(0.66, 0.2, 0.09), 0.34, 0.06), mat);
      b.add(mesh, g); b.hit(mesh, 'button', p[0]); b.group.add(g);
      b.register(p[0], { group: g, mats: [mat], kind: 'bumper' });
    });
    [['lt', -1.82], ['rt', 1.82]].forEach(function (p) {
      var g = new THREE.Group(); g.position.set(p[1], 1.2, -0.3); g.rotation.x = 0.32;
      var mat = b.mat(0x1b1c20, { rough: 0.4, coat: 0.5 });
      var mesh = new THREE.Mesh(extrude(roundedRectShape(0.52, 0.36, 0.14), 0.28, 0.07), mat);
      mesh.position.y = -0.06;
      b.add(mesh, g); b.hit(mesh, 'trigger', p[0]); b.group.add(g);
      b.triggers[p[0]] = b.register(p[0], { group: g, mats: [mat], kind: 'trigger', value: 0 });
    });
    b.pill('view', -1.45, 0.95, 0.16, 0x2e3038, '', '#c9ccd2', { symbol: 'view' });
    b.pill('menu', 1.45, 0.95, 0.16, 0x2e3038, '', '#c9ccd2', { symbol: 'menu' });
    b.button('turbo', -1.5, -0.95, 0.085, 0x2e3038, 'T', '#c9ccd2', {});
    b.button('clear', 1.5, -0.95, 0.085, 0x2e3038, 'C', '#c9ccd2', {});
    b.logo('gamesir', isG8 ? -1.82 : 1.82, isG8 ? -0.95 : -0.95, 0.11);
    if (isG8) {
      [-1, 1].forEach(function (s) {
        b.lightStrip([[s * 2.06, 0.52, 0.375], [s * 2.14, 0, 0.365], [s * 2.06, -0.55, 0.375]], LIME, 0.026);
      });
    }
    b.group.scale.setScalar(0.84);
    return b;
  }

  var BUILDERS = {
    'gamesir-cyclone': buildGamesirCyclone,
    'xbox-series': buildXboxSeries,
    'xbox-360': buildXbox360,
    'dualsense': buildDualSense,
    'dualshock4': buildDualShock4,
    'dualshock2': buildDualShock2,
    'ps1-original': buildPS1,
    'nintendo-pro': buildNintendoPro,
    'snes-pad': buildSNES,
    'joycon-pair': buildJoyconPair,
    'sega-genesis': buildGenesis,
    'dreamcast': buildDreamcast,
    'gamesir-g8': function () { return telescopic(0x767c86, 0x565c66, true); },
    'gamesir-x2': function () { return telescopic(0x1e2025, 0x2e3038, false); }
  };

  /* ---------------- palco (stage) ---------------- */
  function disposeBuilder(b) {
    if (!b) return;
    b.group.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
  }
  function noopStage(modelId) {
    return {
      setModel: function () {}, setPressed: function () {}, setAxes: function () {},
      setTrigger: function () {}, setLight: function () {}, setAutoRotate: function () {},
      resetCamera: function () {}, pause: function () {}, resume: function () {},
      dispose: function () {}, canvas: null,
      getModel: function () { return modelId; }
    };
  }

  function mount(container, opts) {
    opts = opts || {};
    var modelId = BUILDERS[opts.model] ? opts.model : 'gamesir-cyclone';
    if (!container || typeof THREE === 'undefined') {
      if (container) container.textContent = 'Controle 3D indisponível (WebGL/Three.js).';
      return noopStage(modelId);
    }
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      if (!renderer.getContext()) throw new Error('sem contexto WebGL');
    } catch (e) {
      container.textContent = 'Controle 3D indisponível neste dispositivo (WebGL).';
      return noopStage(modelId);
    }
    var interactive = opts.interactive !== false;
    var abort = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var listenerOpts = abort ? { signal: abort.signal } : undefined;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    var canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%'; canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = interactive ? 'grab' : 'default';
    container.appendChild(canvas);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3040, 0.44));
    var key = new THREE.DirectionalLight(0xffffff, 0.92);
    key.position.set(1.9, 4.4, 4.2); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3; key.shadow.camera.right = 3;
    key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
    key.shadow.camera.far = 16; key.shadow.bias = -0.0004; key.shadow.radius = 4;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xa8e10c, 0.55);
    rim.position.set(-4.5, 2.2, -3.5); scene.add(rim);
    var rim2 = new THREE.DirectionalLight(0x4d9fff, 0.4);
    rim2.position.set(4.5, 1.2, -3); scene.add(rim2);
    var fill = new THREE.DirectionalLight(0xdfe8ff, 0.18);
    fill.position.set(-3.5, 0.8, 4.5); scene.add(fill);

    var ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9),
      new THREE.ShadowMaterial({ opacity: 0.17 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1.68;
    ground.receiveShadow = true; scene.add(ground);

    var rig = new THREE.Group(); scene.add(rig);
    var builder = null;
    var lightState = { color: null, bright: 1, speed: 1, rainbow: false };
    var analogOn = true;
    var pressedState = {};

    function captureLights() {
      builder.lights.forEach(function (m) {
        m.userData.origColor = m.emissive.getHex();
        m.userData.baseIntensity = m.emissiveIntensity;
      });
    }
    function applyLights(hue) {
      if (!builder) return;
      builder.lights.forEach(function (m) {
        if (lightState.rainbow && hue != null) m.emissive.setHSL(hue, 0.95, 0.55);
        else if (lightState.color != null) m.emissive.set(lightState.color);
        else m.emissive.setHex(m.userData.origColor);
        m.color.copy(m.emissive);
        var inten = m.userData.baseIntensity * lightState.bright;
        if (builder.analogLed && m === builder.analogLed && !analogOn) inten = 0.04;
        m.emissiveIntensity = inten;
      });
    }
    function buildModel(id) {
      if (builder) { rig.remove(builder.group); disposeBuilder(builder); }
      modelId = id;
      builder = BUILDERS[id]();
      builder.group.rotation.x = -0.04;
      rig.add(builder.group);
      pressedState = {};
      analogOn = true;
      captureLights(); applyLights(null);
    }
    buildModel(modelId);

    /* câmera / órbita */
    var yaw = 0, pitch = 0.06, targetYaw = 0, targetPitch = 0.06;
    var velYaw = 0, velPitch = 0, zoomFactor = 1, dist = 6.4, fitDist = 6.4;
    var autoRotate = !!opts.autoRotate, autoPhase = 0;
    function resetCamera() {
      targetYaw = 0; targetPitch = 0.06; velYaw = 0; velPitch = 0; zoomFactor = 1;
    }

    function resolveEntry(id) {
      if (!builder) return null;
      var cands = aliasCandidates(id);
      for (var i = 0; i < cands.length; i++)
        if (builder.pressables[cands[i]]) return builder.pressables[cands[i]];
      return null;
    }
    function glowMats(entry, on, strength) {
      entry.mats.forEach(function (m) {
        if (m.userData.origEmissive == null) {
          m.userData.origEmissive = m.emissive ? m.emissive.getHex() : 0;
          m.userData.origEmissiveI = m.emissiveIntensity || 1;
        }
        if (on) { m.emissive.setHex(0x66cc22); m.emissiveIntensity = strength || 0.32; }
        else { m.emissive.setHex(m.userData.origEmissive); m.emissiveIntensity = m.userData.origEmissiveI; }
      });
    }
    function applyPressVisual(entry, on) {
      if (!entry) return;
      var g = entry.group;
      if (entry.kind === 'dpad') {
        g.position.z = entry.baseZ - (on ? 0.03 : 0);
        g.rotation.x = on ? (entry.dir === 'dpad-up' ? -0.09 : entry.dir === 'dpad-down' ? 0.09 : 0) : 0;
        g.rotation.y = on ? (entry.dir === 'dpad-left' ? -0.09 : entry.dir === 'dpad-right' ? 0.09 : 0) : 0;
      } else if (entry.kind === 'bumper') {
        g.position.y = entry.baseY - (on ? 0.045 : 0);
        g.position.z = entry.baseZ - (on ? 0.02 : 0);
      } else if (entry.kind === 'trigger') {
        applyTriggerVisual(entry, on ? 1 : 0);
        return;
      } else {
        g.position.z = entry.baseZ - (on ? 0.05 : 0);
      }
      glowMats(entry, on, 0.32);
    }
    function applyTriggerVisual(entry, v) {
      entry.value = v;
      var g = entry.group;
      g.rotation.x = entry.baseRotX + v * 0.3;
      g.position.y = entry.baseY - v * 0.07;
      g.position.z = entry.baseZ - v * 0.04;
      glowMats(entry, v > 0.02, 0.15 + v * 0.5);
    }
    function setPressed(id, on) {
      if (id === 'analog' && builder && builder.analogLed) {
        if (on) { analogOn = !analogOn; applyLights(null); }
      }
      var entry = resolveEntry(id);
      if (!entry) return;
      pressedState[entry.id] = !!on;
      applyPressVisual(entry, !!on);
    }
    function setTrigger(id, value) {
      var entry = resolveEntry(id);
      if (!entry || entry.kind !== 'trigger') return;
      applyTriggerVisual(entry, clamp(value || 0, 0, 1));
    }
    function setAxes(ls, rs) {
      [['ls', ls], ['rs', rs]].forEach(function (p) {
        var st = builder && builder.sticks[p[0]];
        if (!st || !p[1]) return;
        var x = clamp(p[1][0] || 0, -1, 1), y = clamp(p[1][1] || 0, -1, 1);
        st.x = x; st.y = y;
        st.pivot.rotation.y = x * 0.4;
        st.pivot.rotation.x = -y * 0.4;
      });
    }

    /* interação */
    var raycaster = new THREE.Raycaster();
    var pointers = new Map();
    var drag = null; /* {mode:'orbit'|'button'|'stick'|'trigger', id, entry, x, y, moved, pinchDist} */
    function pick(ev) {
      var rect = canvas.getBoundingClientRect();
      var ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      var hits = raycaster.intersectObjects(builder.hits, false);
      return hits.length ? hits[0].object.userData.hit : null;
    }
    function emitPress(id, on) { if (opts.onPress) { try { opts.onPress(id, on); } catch (e) {} } }
    function emitAxis(id, x, y) { if (opts.onAxis) { try { opts.onAxis(id, x, y); } catch (e) {} } }
    function emitTrigger(id, v) { if (opts.onTrigger) { try { opts.onTrigger(id, v); } catch (e) {} } }

    function endDrag(ev, cancelled) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.mode === 'button') {
        applyPressVisual(d.entry, false); pressedState[d.id] = false;
        emitPress(d.id, false);
      } else if (d.mode === 'trigger') {
        applyTriggerVisual(d.entry, 0); emitTrigger(d.id, 0); emitPress(d.id, false);
      } else if (d.mode === 'stick') {
        applyPressVisual(d.entry, false);
        setAxes(d.id === 'ls' ? [0, 0] : null, d.id === 'rs' ? [0, 0] : null);
        emitAxis(d.id, 0, 0);
        if (!d.moved) { emitPress(d.id, true); emitPress(d.id, false); }
      } else if (d.mode === 'orbit' && !cancelled) {
        /* inércia já está em velYaw/velPitch */
      }
      canvas.style.cursor = interactive ? 'grab' : 'default';
    }
    if (interactive) {
      canvas.addEventListener('pointerdown', function (ev) {
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
        pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (pointers.size === 2) {
          var pts = Array.from(pointers.values());
          drag = { mode: 'pinch', pinchDist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) };
          return;
        }
        var hit = pick(ev);
        velYaw = 0; velPitch = 0;
        if (hit && hit.kind === 'stick') {
          var stEntry = builder.pressables[hit.id];
          drag = { mode: 'stick', id: hit.id, entry: stEntry, x: ev.clientX, y: ev.clientY, moved: false };
          applyPressVisual(stEntry, true);
        } else if (hit && hit.kind === 'trigger') {
          var trEntry = builder.pressables[hit.id];
          drag = { mode: 'trigger', id: hit.id, entry: trEntry, x: ev.clientX, y: ev.clientY };
          applyTriggerVisual(trEntry, 1); emitTrigger(hit.id, 1); emitPress(hit.id, true);
        } else if (hit) {
          var entry = builder.pressables[hit.id];
          drag = { mode: 'button', id: hit.id, entry: entry, x: ev.clientX, y: ev.clientY };
          if (hit.id === 'analog' && builder.analogLed) { analogOn = !analogOn; applyLights(null); }
          applyPressVisual(entry, true); pressedState[hit.id] = true;
          emitPress(hit.id, true);
        } else {
          drag = { mode: 'orbit', x: ev.clientX, y: ev.clientY };
          canvas.style.cursor = 'grabbing';
        }
      }, listenerOpts);
      canvas.addEventListener('pointermove', function (ev) {
        if (pointers.has(ev.pointerId)) pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (!drag) return;
        if (drag.mode === 'pinch' && pointers.size === 2) {
          var pts = Array.from(pointers.values());
          var nd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (drag.pinchDist > 0) zoomFactor = clamp(zoomFactor * (drag.pinchDist / nd), 0.72, 1.4);
          drag.pinchDist = nd;
          return;
        }
        var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
        if (drag.mode === 'orbit') {
          var stepYaw = dx * 0.0052, stepPitch = dy * 0.0042;
          targetYaw = clamp(targetYaw + stepYaw, -1.22, 1.22);
          targetPitch = clamp(targetPitch + stepPitch, -0.44, 0.79);
          velYaw = stepYaw; velPitch = stepPitch;
          drag.x = ev.clientX; drag.y = ev.clientY;
        } else if (drag.mode === 'stick') {
          if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
          var ax = clamp(dx / 58, -1, 1), ay = clamp(-dy / 58, -1, 1);
          setAxes(drag.id === 'ls' ? [ax, ay] : null, drag.id === 'rs' ? [ax, ay] : null);
          emitAxis(drag.id, ax, ay);
        }
      }, listenerOpts);
      ['pointerup', 'pointercancel'].forEach(function (type) {
        canvas.addEventListener(type, function (ev) {
          pointers.delete(ev.pointerId);
          if (drag && drag.mode === 'pinch') { if (pointers.size < 2) drag = null; return; }
          endDrag(ev, type === 'pointercancel');
        }, listenerOpts);
      });
      canvas.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        zoomFactor = clamp(zoomFactor * (ev.deltaY > 0 ? 1.08 : 0.93), 0.72, 1.4);
      }, abort ? { signal: abort.signal, passive: false } : { passive: false });
    }

    /* tamanho / visibilidade */
    function resize() {
      var w = container.clientWidth || 320, h = container.clientHeight || 240;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      fitDist = camera.aspect >= 1.25 ? 6.2 : clamp(6.2 * Math.pow(1.25 / camera.aspect, 0.62), 6.2, 9.5);
      camera.updateProjectionMatrix();
    }
    resize();
    var ro = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(container);
    var visible = true, paused = false, rafId = null, disposed = false;
    var io = (typeof IntersectionObserver !== 'undefined')
      ? new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting; updateRunning();
        }, { threshold: 0.02 }) : null;
    if (io) io.observe(container);

    var lastT = performance.now(), hue = 0, readyFired = false;
    function frame(now) {
      rafId = null;
      if (disposed || paused || !visible) return;
      var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      if (autoRotate && (!drag || drag.mode !== 'orbit')) {
        autoPhase += dt * 0.45;
        targetYaw = Math.sin(autoPhase) * 1.0;
        targetPitch = 0.14 + Math.sin(autoPhase * 0.7) * 0.12;
      } else if (!drag) {
        targetYaw = clamp(targetYaw + velYaw, -1.22, 1.22);
        targetPitch = clamp(targetPitch + velPitch, -0.44, 0.79);
        velYaw *= 0.92; velPitch *= 0.92;
        if (Math.abs(velYaw) < 0.0001) velYaw = 0;
        if (Math.abs(velPitch) < 0.0001) velPitch = 0;
      }
      yaw = lerp(yaw, targetYaw, 0.14);
      pitch = lerp(pitch, targetPitch, 0.14);
      dist = lerp(dist, fitDist * zoomFactor, 0.12);
      rig.rotation.y = yaw; rig.rotation.x = pitch;
      camera.position.set(0, 0.55, dist);
      camera.lookAt(0, -0.08, 0);
      if (lightState.rainbow) {
        hue = (hue + dt * 0.12 * (lightState.speed || 1)) % 1;
        applyLights(hue);
      }
      renderer.render(scene, camera);
      if (!readyFired) {
        readyFired = true;
        if (opts.onReady) { try { opts.onReady(); } catch (e) {} }
      }
      rafId = requestAnimationFrame(frame);
    }
    function updateRunning() {
      if (!disposed && !paused && visible && rafId == null) {
        lastT = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    }
    updateRunning();

    return {
      setModel: function (id) { if (BUILDERS[id]) buildModel(id); },
      setPressed: setPressed,
      setAxes: setAxes,
      setTrigger: setTrigger,
      setLight: function (cfg) {
        cfg = cfg || {};
        if (cfg.color !== undefined) lightState.color = cfg.color;
        if (cfg.bright !== undefined) lightState.bright = clamp(cfg.bright, 0, 3);
        if (cfg.speed !== undefined) lightState.speed = cfg.speed;
        if (cfg.rainbow !== undefined) lightState.rainbow = !!cfg.rainbow;
        applyLights(lightState.rainbow ? hue : null);
      },
      setAutoRotate: function (on) {
        autoRotate = !!on;
        if (autoRotate) autoPhase = Math.asin(clamp(targetYaw, -1, 1));
      },
      resetCamera: resetCamera,
      pause: function () { paused = true; },
      resume: function () { paused = false; updateRunning(); },
      dispose: function () {
        if (disposed) return;
        disposed = true;
        if (rafId != null) cancelAnimationFrame(rafId);
        if (abort) abort.abort();
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        disposeBuilder(builder);
        ground.geometry.dispose(); ground.material.dispose();
        renderer.dispose();
        if (canvas.parentNode === container) container.removeChild(canvas);
      },
      canvas: canvas,
      getModel: function () { return modelId; }
    };
  }

  window.W3Controllers3D = { MODELS: MODELS, mount: mount };
})();
