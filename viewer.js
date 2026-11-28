(() => {
  const canvas = document.querySelector("#structure");
  const context = canvas.getContext("2d");
  if (!context) return;
  const atoms = carbon.atoms;
  const bonds = carbon.bonds;
  const defaultAngle = { yaw: -0.44, pitch: 0.24 };
  const angle = { ...defaultAngle };
  document.querySelector("#atom-count").textContent = atoms.length.toLocaleString("en-GB") + " atoms";

  // Batch geometry by depth so the whole simulation cell can rotate on a 2D canvas.
  const layers = Array.from({ length: 48 }, (_, index) => {
    const light = index / 47;
    return {
      atoms: [],
      bonds: [],
      atomColour: "hsl(154 29% " + (22 + 62 * light) + "%)",
      bondColour: "hsl(160 25% " + (16 + 47 * light) + "%)",
    };
  });
  const x = new Float32Array(atoms.length);
  const y = new Float32Array(atoms.length);
  const z = new Float32Array(atoms.length);
  let drag = null;
  let frame = null;

  function draw() {
    frame = null;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * density),
      pixelsHigh = Math.round(height * density);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    const cy = Math.cos(angle.yaw),
      sy = Math.sin(angle.yaw);
    const cp = Math.cos(angle.pitch),
      sp = Math.sin(angle.pitch);
    let halfWidth = 0,
      halfHeight = 0,
      halfDepth = 0;
    for (let i = 0; i < atoms.length; i++) {
      const [a, b, c] = atoms[i];
      const depth = c * cy - a * sy;
      x[i] = a * cy + c * sy;
      y[i] = depth * sp - b * cp;
      z[i] = b * sp + depth * cp;
      halfWidth = Math.max(halfWidth, Math.abs(x[i]));
      halfHeight = Math.max(halfHeight, Math.abs(y[i]));
      halfDepth = Math.max(halfDepth, Math.abs(z[i]));
    }
    const scale = 0.47 * Math.min(width / halfWidth, height / halfHeight);
    const depthIndex = (depth) => Math.round(((depth / halfDepth + 1) / 2) * (layers.length - 1));
    for (const layer of layers) {
      layer.atoms.length = 0;
      layer.bonds.length = 0;
    }
    for (let i = 0; i < atoms.length; i++) {
      layers[depthIndex(z[i])].atoms.push(i);
      x[i] = width / 2 + x[i] * scale;
      y[i] = height / 2 + y[i] * scale;
    }
    for (const pair of bonds) {
      layers[depthIndex((z[pair[0]] + z[pair[1]]) / 2)].bonds.push(pair);
    }
    context.lineWidth = 0.18 * scale;
    context.lineCap = "round";
    const atomRadius = 0.32 * scale;
    for (const layer of layers) {
      context.strokeStyle = layer.bondColour;
      context.beginPath();
      for (const [a, b] of layer.bonds) {
        context.moveTo(x[a], y[a]);
        context.lineTo(x[b], y[b]);
      }
      context.stroke();
      context.fillStyle = layer.atomColour;
      context.beginPath();
      for (const i of layer.atoms) {
        context.moveTo(x[i] + atomRadius, y[i]);
        context.arc(x[i], y[i], atomRadius, 0, Math.PI * 2);
      }
      context.fill();
    }
  }

  function requestDraw() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    angle.yaw += (event.clientX - drag.x) * 0.012;
    angle.pitch += (event.clientY - drag.y) * 0.012;
    drag.x = event.clientX;
    drag.y = event.clientY;
    requestDraw();
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
  });
  const rotations = {
    ArrowLeft: [-0.14, 0],
    ArrowRight: [0.14, 0],
    ArrowUp: [0, -0.14],
    ArrowDown: [0, 0.14],
  };
  canvas.addEventListener("keydown", (event) => {
    const turn = rotations[event.key];
    if (!turn) return;
    event.preventDefault();
    angle.yaw += turn[0];
    angle.pitch += turn[1];
    requestDraw();
  });
  document.querySelector("#reset").addEventListener("click", () => {
    Object.assign(angle, defaultAngle);
    requestDraw();
  });
  new ResizeObserver(requestDraw).observe(canvas);
  draw();
})();
