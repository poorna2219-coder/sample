(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const levelLabelEl = document.getElementById("level-label");
  const levelTitleEl = document.getElementById("level-title");
  const levelHintEl = document.getElementById("level-hint");
  const btnFlow = document.getElementById("btn-flow");
  const btnReset = document.getElementById("btn-reset");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const overlayEl = document.getElementById("overlay-msg");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayDescEl = document.getElementById("overlay-desc");
  const btnOverlayAction = document.getElementById("btn-overlay-action");

  // Homepage & Modal Elements
  const homepageEl = document.getElementById("homepage");
  const appEl = document.getElementById("app");
  const btnHome = document.getElementById("btn-home");
  const menuPlay = document.getElementById("menu-play");
  const menuLevels = document.getElementById("menu-levels");
  const menuInstructions = document.getElementById("menu-instructions");
  const menuSettings = document.getElementById("menu-settings");
  const menuAbout = document.getElementById("menu-about");
  const homeModal = document.getElementById("home-modal");
  const modalClose = document.getElementById("modal-close");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");

  const settings = {
    beamGlow: true,
    animatedFog: true
  };

  const GRID_COLS = 15;
  const GRID_ROWS = 9;
  const CELL = 56;
  const OFFSET_X = (canvas.width - GRID_COLS * CELL) / 2;
  const OFFSET_Y = (canvas.height - GRID_ROWS * CELL) / 2;

  const DIRS = [
    { dx: 1, dy: 0 },  // 0: Right
    { dx: 0, dy: 1 },  // 1: Down
    { dx: -1, dy: 0 }, // 2: Left
    { dx: 0, dy: -1 }  // 3: Up
  ];

  const COLORS = {
    amber: "#ffb347",
    cyan: "#38e8ff",
    white: "#f4f8ff",
    water: "#29b6f6",
    brass: "#d4a359"
  };

  // Levels: each optic has { type: 'mirror'|'fresnel'|'prism', x, y, dir, fixed? }
  // mirror: dir 0 = '/', dir 1 = '\'
  // fresnel: dir 0/2 = horizontal lens (focuses/passes straight & splits +-90 if perpendicular),
  //          specifically: a Fresnel splitter passes straight AND bends 90 deg clockwise!
  // prism: splits white beam into amber (straight) and cyan (90 deg clockwise)
  const LEVELS = [
    {
      title: "First Refraction",
      hint: "Click the mirror to angle the amber beam into the optical valve, then press Start Flow.",
      emitters: [{ x: 1, y: 2, dir: 0, color: "amber" }],
      optics: [
        { type: "mirror", x: 6, y: 2, dir: 0 } // needs dir 1 ('\') to go down to (6,5)
      ],
      valves: [{ id: "v1", x: 6, y: 5, color: "amber" }],
      basins: [
        { x: 10, y: 6, w: 3, h: 2, target: 0.75, valveId: "v1", rate: 0.28 }
      ]
    },
    {
      title: "Fresnel Splitter",
      hint: "The Fresnel lens passes half the beam straight and bends half 90°. Power both valves!",
      emitters: [{ x: 1, y: 3, dir: 0, color: "amber" }],
      optics: [
        { type: "fresnel", x: 5, y: 3, dir: 0 }, // straight -> (9,3), bent -> down to (5,6)
        { type: "mirror", x: 9, y: 3, dir: 0 }   // needs dir 1 ('\') -> down to (9,6)
      ],
      valves: [
        { id: "v1", x: 5, y: 6, color: "amber" },
        { id: "v2", x: 9, y: 6, color: "amber" }
      ],
      basins: [
        { x: 11, y: 5, w: 2, h: 3, target: 0.7, valveId: "v1", rate: 0.16 },
        { x: 1, y: 6, w: 2, h: 2, target: 0.7, valveId: "v2", rate: 0.16 }
      ]
    },
    {
      title: "Chromatic Clepsydra",
      hint: "A Prism splits white light into Amber (straight) and Cyan (90°). Match each valve's color.",
      emitters: [{ x: 1, y: 2, dir: 0, color: "white" }],
      optics: [
        { type: "prism", x: 5, y: 2, dir: 0 },  // amber -> (9,2), cyan -> down to (5,6)
        { type: "mirror", x: 9, y: 2, dir: 0 }, // needs dir 1 ('\') -> down to (9,6)
        { type: "mirror", x: 5, y: 6, dir: 1 }  // needs dir 1 ('\')? Wait: down (dir 1) hitting '\' goes right (dir 0) to (7,6)
      ],
      valves: [
        { id: "v1", x: 9, y: 6, color: "amber" },
        { id: "v2", x: 7, y: 6, color: "cyan" }
      ],
      basins: [
        { x: 11, y: 5, w: 2, h: 3, target: 0.8, valveId: "v1", rate: 0.22 },
        { x: 1, y: 6, w: 2, h: 2, target: 0.8, valveId: "v2", rate: 0.22 }
      ]
    },
    {
      title: "Twin Mirrors",
      hint: "Route the cyan beam around the chamber to unlock the clepsydra valve.",
      emitters: [{ x: 1, y: 7, dir: 3, color: "cyan" }],
      optics: [
        { type: "mirror", x: 1, y: 2, dir: 1 }, // up -> right needs '/' (dir 0)
        { type: "mirror", x: 8, y: 2, dir: 0 }, // right -> down needs '\' (dir 1)
        { type: "mirror", x: 8, y: 6, dir: 0 }  // down -> right needs '\' (dir 1)
      ],
      valves: [{ id: "v1", x: 11, y: 6, color: "cyan" }],
      basins: [
        { x: 12, y: 3, w: 2, h: 3, target: 0.75, valveId: "v1", rate: 0.26 }
      ]
    },
    {
      title: "Grand Clepsydra",
      hint: "Combine the Prism, Fresnel lens, and Mirrors to balance both basins.",
      emitters: [{ x: 1, y: 2, dir: 0, color: "white" }],
      optics: [
        { type: "prism", x: 4, y: 2, dir: 0 },   // amber -> right, cyan -> down
        { type: "fresnel", x: 8, y: 2, dir: 0 }, // amber straight -> (11,2), bent -> down (8,6)
        { type: "mirror", x: 4, y: 6, dir: 0 },  // cyan down -> right needs '\' (dir 1) -> (6,6)
        { type: "mirror", x: 11, y: 2, dir: 0 }  // amber right -> down needs '\' (dir 1) -> (11,5)
      ],
      valves: [
        { id: "v1", x: 6, y: 6, color: "cyan" },
        { id: "v2", x: 11, y: 5, color: "amber" }
      ],
      basins: [
        { x: 1, y: 6, w: 2, h: 2, target: 0.75, valveId: "v1", rate: 0.22 },
        { x: 13, y: 5, w: 2, h: 3, target: 0.75, valveId: "v2", rate: 0.22 }
      ]
    }
  ];

  let currentLevelIdx = 0;
  let state = null;
  let lastTime = performance.now();

  function loadLevel(idx) {
    currentLevelIdx = (idx + LEVELS.length) % LEVELS.length;
    const lvl = LEVELS[currentLevelIdx];
    state = {
      emitters: lvl.emitters.map(e => ({ ...e })),
      optics: lvl.optics.map(o => ({ ...o })),
      valves: lvl.valves.map(v => ({ ...v, open: false })),
      basins: lvl.basins.map(b => ({ ...b, fill: 0, locked: false })),
      beams: [],
      flowing: false,
      status: "playing" // 'playing' | 'won'
    };

    levelLabelEl.textContent = `Level ${currentLevelIdx + 1} / ${LEVELS.length}`;
    levelTitleEl.textContent = lvl.title;
    levelHintEl.textContent = lvl.hint;
    btnFlow.textContent = "▶ Start Flow";
    overlayEl.classList.add("hidden");
    recomputeBeams();
  }

  function recomputeBeams() {
    state.beams = [];
    state.valves.forEach(v => (v.open = false));

    const queue = state.emitters.map(e => ({
      x: e.x,
      y: e.y,
      dir: e.dir,
      color: e.color,
      depth: 0
    }));

    while (queue.length > 0) {
      const ray = queue.shift();
      if (ray.depth > 24) continue;

      let cx = ray.x;
      let cy = ray.y;
      const d = DIRS[ray.dir];
      const points = [{ x: cx, y: cy }];

      for (let step = 0; step < 30; step++) {
        cx += d.dx;
        cy += d.dy;

        if (cx < 0 || cx >= GRID_COLS || cy < 0 || cy >= GRID_ROWS) {
          points.push({ x: cx - d.dx * 0.5, y: cy - d.dy * 0.5 });
          break;
        }

        const optic = state.optics.find(o => o.x === cx && o.y === cy);
        if (optic) {
          points.push({ x: cx, y: cy });
          if (optic.type === "mirror") {
            // dir 0: '/'  (0->3, 3->0, 1->2, 2->1)
            // dir 1: '\'  (0->1, 1->0, 2->3, 3->2)
            let newDir = ray.dir;
            if (optic.dir === 0) {
              newDir = [3, 2, 1, 0][ray.dir];
            } else {
              newDir = [1, 0, 3, 2][ray.dir];
            }
            queue.push({ x: cx, y: cy, dir: newDir, color: ray.color, depth: ray.depth + 1 });
          } else if (optic.type === "fresnel") {
            // Passes straight AND bends 90 deg clockwise
            queue.push({ x: cx, y: cy, dir: ray.dir, color: ray.color, depth: ray.depth + 1 });
            queue.push({ x: cx, y: cy, dir: (ray.dir + 1) % 4, color: ray.color, depth: ray.depth + 1 });
          } else if (optic.type === "prism") {
            if (ray.color === "white") {
              queue.push({ x: cx, y: cy, dir: ray.dir, color: "amber", depth: ray.depth + 1 });
              queue.push({ x: cx, y: cy, dir: (ray.dir + 1) % 4, color: "cyan", depth: ray.depth + 1 });
            } else {
              queue.push({ x: cx, y: cy, dir: ray.dir, color: ray.color, depth: ray.depth + 1 });
            }
          }
          break;
        }

        const valve = state.valves.find(v => v.x === cx && v.y === cy);
        if (valve) {
          points.push({ x: cx, y: cy });
          if (valve.color === ray.color || ray.color === "white") {
            valve.open = true;
          }
          break;
        }
      }

      state.beams.push({ points, color: ray.color });
    }
  }

  function cellCenter(gx, gy) {
    return {
      px: OFFSET_X + (gx + 0.5) * CELL,
      py: OFFSET_Y + (gy + 0.5) * CELL
    };
  }

  function update(dt) {
    if (!state || state.status !== "playing") return;

    if (state.flowing) {
      let allBalanced = true;
      for (const b of state.basins) {
        const valve = state.valves.find(v => v.id === b.valveId);
        if (valve && valve.open && b.fill < b.target) {
          b.fill = Math.min(b.target, b.fill + b.rate * dt);
        }
        if (b.fill < b.target - 0.001) {
          allBalanced = false;
        }
      }

      if (allBalanced) {
        state.status = "won";
        state.flowing = false;
        btnFlow.textContent = "▶ Start Flow";
        overlayTitleEl.textContent =
          currentLevelIdx === LEVELS.length - 1 ? "Grand Clepsydra Mastered!" : "Clepsydra Balanced";
        overlayDescEl.textContent =
          currentLevelIdx === LEVELS.length - 1
            ? "You aligned every Fresnel lens and balanced all chambers."
            : "The optical valves aligned and the basin reached equilibrium.";
        btnOverlayAction.textContent =
          currentLevelIdx === LEVELS.length - 1 ? "Play Again" : "Next Level";
        overlayEl.classList.remove("hidden");
      }
    }
  }

  function drawGrid() {
    ctx.strokeStyle = "rgba(212, 163, 89, 0.08)";
    ctx.lineWidth = 1;
    for (let c = 0; c <= GRID_COLS; c++) {
      const x = OFFSET_X + c * CELL;
      ctx.beginPath();
      ctx.moveTo(x, OFFSET_Y);
      ctx.lineTo(x, OFFSET_Y + GRID_ROWS * CELL);
      ctx.stroke();
    }
    for (let r = 0; r <= GRID_ROWS; r++) {
      const y = OFFSET_Y + r * CELL;
      ctx.beginPath();
      ctx.moveTo(OFFSET_X, y);
      ctx.lineTo(OFFSET_X + GRID_COLS * CELL, y);
      ctx.stroke();
    }
  }

  function drawBeams() {
    for (const beam of state.beams) {
      if (beam.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = COLORS[beam.color] || COLORS.white;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = COLORS[beam.color] || COLORS.white;
      ctx.shadowBlur = settings.beamGlow ? 12 : 0;
      ctx.beginPath();
      beam.points.forEach((pt, idx) => {
        const { px, py } = cellCenter(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEmitters() {
    for (const e of state.emitters) {
      const { px, py } = cellCenter(e.x, e.y);
      ctx.save();
      ctx.fillStyle = "#1d2738";
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS[e.color];
      ctx.shadowColor = COLORS[e.color];
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawOptics() {
    for (const o of state.optics) {
      const { px, py } = cellCenter(o.x, o.y);
      ctx.save();
      ctx.translate(px, py);

      // Subtle interactive ring
      ctx.strokeStyle = "rgba(212, 163, 89, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();

      if (o.type === "mirror") {
        ctx.rotate(o.dir === 0 ? -Math.PI / 4 : Math.PI / 4);
        ctx.strokeStyle = "#9be7ff";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(16, 0);
        ctx.stroke();
      } else if (o.type === "fresnel") {
        ctx.strokeStyle = "#d4a359";
        ctx.fillStyle = "rgba(56, 232, 255, 0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Fresnel ridges
        ctx.beginPath();
        ctx.moveTo(-4, -12);
        ctx.lineTo(-4, 12);
        ctx.moveTo(4, -12);
        ctx.lineTo(4, 12);
        ctx.stroke();
      } else if (o.type === "prism") {
        ctx.fillStyle = "rgba(244, 248, 255, 0.16)";
        ctx.strokeStyle = "#f4f8ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.lineTo(16, 13);
        ctx.lineTo(-16, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawValves() {
    for (const v of state.valves) {
      const { px, py } = cellCenter(v.x, v.y);
      ctx.save();
      ctx.fillStyle = v.open ? "rgba(41, 182, 246, 0.25)" : "#151d2b";
      ctx.strokeStyle = COLORS[v.color];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.rect(px - 16, py - 16, 32, 32);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = v.open ? COLORS[v.color] : "#44536b";
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBasins() {
    for (const b of state.basins) {
      const x = OFFSET_X + b.x * CELL + 6;
      const y = OFFSET_Y + b.y * CELL + 6;
      const w = b.w * CELL - 12;
      const h = b.h * CELL - 12;

      ctx.save();
      // Glass container
      ctx.fillStyle = "rgba(15, 23, 36, 0.85)";
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 2.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      // Water fill
      const fillH = h * b.fill;
      if (fillH > 0) {
        const grad = ctx.createLinearGradient(x, y + h - fillH, x, y + h);
        grad.addColorStop(0, "rgba(56, 232, 255, 0.8)");
        grad.addColorStop(1, "rgba(21, 101, 192, 0.9)");
        ctx.fillStyle = grad;
        ctx.fillRect(x + 2, y + h - fillH, w - 4, fillH - 2);
      }

      // Target line
      const targetY = y + h * (1 - b.target);
      ctx.strokeStyle = "#ffb347";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 4, targetY);
      ctx.lineTo(x + w + 4, targetY);
      ctx.stroke();
      ctx.restore();
    }
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawBasins();
    drawBeams();
    drawEmitters();
    drawOptics();
    drawValves();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener("click", (ev) => {
    if (state.status !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (ev.clientX - rect.left) * scaleX;
    const my = (ev.clientY - rect.top) * scaleY;

    const gx = Math.floor((mx - OFFSET_X) / CELL);
    const gy = Math.floor((my - OFFSET_Y) / CELL);

    const optic = state.optics.find(o => o.x === gx && o.y === gy);
    if (optic && optic.type === "mirror") {
      optic.dir = (optic.dir + 1) % 2;
      recomputeBeams();
    }
  });

  btnFlow.addEventListener("click", () => {
    if (state.status !== "playing") return;
    state.flowing = !state.flowing;
    btnFlow.textContent = state.flowing ? "⏸ Pause Flow" : "▶ Start Flow";
  });

  btnReset.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnPrev.addEventListener("click", () => loadLevel(currentLevelIdx - 1));
  btnNext.addEventListener("click", () => loadLevel(currentLevelIdx + 1));
  btnOverlayAction.addEventListener("click", () => {
    if (currentLevelIdx === LEVELS.length - 1) loadLevel(0);
    else loadLevel(currentLevelIdx + 1);
  });

  function showGame(levelIdx = currentLevelIdx) {
    homepageEl.classList.add("hidden");
    homeModal.classList.add("hidden");
    appEl.classList.remove("hidden");
    loadLevel(levelIdx);
  }

  function showHome() {
    if (state) state.flowing = false;
    appEl.classList.add("hidden");
    homepageEl.classList.remove("hidden");
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    homeModal.classList.remove("hidden");
  }

  menuPlay.addEventListener("click", () => showGame(0));
  btnHome.addEventListener("click", showHome);
  modalClose.addEventListener("click", () => homeModal.classList.add("hidden"));
  homeModal.addEventListener("click", (e) => {
    if (e.target === homeModal) homeModal.classList.add("hidden");
  });

  menuLevels.addEventListener("click", () => {
    const tiles = LEVELS.map(
      (lvl, i) =>
        `<button class="level-tile" data-lvl="${i}"><small>Level ${i + 1}</small><strong>${lvl.title}</strong></button>`
    ).join("");
    openModal("Select Chamber", `<div class="level-grid">${tiles}</div>`);
    modalBody.querySelectorAll(".level-tile").forEach((btn) => {
      btn.addEventListener("click", () => showGame(Number(btn.dataset.lvl)));
    });
  });

  menuInstructions.addEventListener("click", () => {
    openModal(
      "Instructions",
      `<p><strong>1. Align the Optics:</strong> Click mirrors on the grid to rotate them (<code>/</code> or <code>\\</code>).</p>
       <p style="margin-top:8px;"><strong>2. Fresnel &amp; Prisms:</strong> Fresnel lenses split a beam straight and 90°; Prisms split white light into Amber and Cyan.</p>
       <p style="margin-top:8px;"><strong>3. Balance the Clepsydra:</strong> Power every optical valve with its matching beam color, then press <strong>Start Flow</strong> to fill each basin to its amber target line.</p>`
    );
  });

  menuSettings.addEventListener("click", () => {
    openModal(
      "Settings",
      `<div class="setting-row">
         <span>Optical Beam Glow</span>
         <input type="checkbox" id="set-glow" ${settings.beamGlow ? "checked" : ""} />
       </div>
       <div class="setting-row">
         <span>Animated Coastal Fog</span>
         <input type="checkbox" id="set-fog" ${settings.animatedFog ? "checked" : ""} />
       </div>`
    );
    document.getElementById("set-glow").addEventListener("change", (e) => {
      settings.beamGlow = e.target.checked;
    });
    document.getElementById("set-fog").addEventListener("change", (e) => {
      settings.animatedFog = e.target.checked;
      document.querySelectorAll(".fog").forEach((el) => {
        el.style.display = settings.animatedFog ? "block" : "none";
      });
    });
  });

  menuAbout.addEventListener("click", () => {
    openModal(
      "About G0677: Fresnel Clepsydra",
      `<p><strong>G0677: Fresnel Clepsydra</strong> is a 2D optical-hydraulic puzzle adventure built with pure HTML5, CSS3, and JavaScript.</p>
       <p style="margin-top:8px;">Guide the coastal beacon's refracted light through ancient brass chambers to awaken the water clocks of time.</p>`
    );
  });

  loadLevel(0);
  requestAnimationFrame(loop);
})();
