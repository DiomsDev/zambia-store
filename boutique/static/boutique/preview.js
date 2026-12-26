// Aperçu 3D du tee-shirt et essayage sur photo (tout reste dans le navigateur).
(function () {
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  // Contour du tee-shirt, centré sur (0, 0).
  const OUTLINE = [
    [-0.35, 1], [-0.9, 0.8], [-1.4, 0.3], [-1.05, -0.05], [-0.75, 0.2],
    [-0.75, -1.1], [0.75, -1.1], [0.75, 0.2], [1.05, -0.05], [1.4, 0.3],
    [0.9, 0.8], [0.35, 1], [0, 0.75],
  ];
  let renderer = null;

  function selectedColor() {
    const option = document.querySelector("#color option:checked");
    return option?.dataset.hex || "#777777";
  }

  async function start3D(root) {
    const box = root.querySelector("#preview-3d");
    const THREE = await import(THREE_URL);
    if (!box.isConnected) return;

    const size = box.clientWidth;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 5;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    box.replaceChildren(renderer.domElement);

    const shape = new THREE.Shape(OUTLINE.map(([x, y]) => new THREE.Vector2(x, y)));
    // L'épaisseur suit le grammage (représentation indicative).
    const depth = Number(root.dataset.gsm) / 900;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelThickness: 0.04, bevelSize: 0.03,
    });
    geometry.center();
    const material = new THREE.MeshStandardMaterial({ color: selectedColor(), roughness: 0.9 });
    const shirt = new THREE.Mesh(geometry, material);
    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(2, 3, 4);
    scene.add(shirt, light, new THREE.AmbientLight(0xffffff, 1.2));

    const draw = () => renderer.render(scene, camera);
    const canvas = renderer.domElement;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", (e) => canvas.setPointerCapture(e.pointerId));
    canvas.addEventListener("pointermove", (e) => {
      if (!e.buttons) return;
      shirt.rotation.y += e.movementX * 0.01;
      shirt.rotation.x += e.movementY * 0.01;
      draw();
    });
    root.querySelector("#angle").addEventListener("input", (e) => {
      shirt.rotation.set(0, (Number(e.target.value) * Math.PI) / 180, 0);
      draw();
    });
    document.getElementById("color")?.addEventListener("change", () => {
      material.color.set(selectedColor());
      draw();
    });
    draw();
  }

  function startTryOn(root) {
    const file = root.querySelector("#photo");
    const canvas = root.querySelector("#tryon");
    const zoom = root.querySelector("#zoom");
    const context = canvas.getContext("2d");
    const photo = new Image();
    const position = { x: 0, y: 0 };

    function draw() {
      if (!photo.width) return;
      context.globalAlpha = 1;
      context.drawImage(photo, 0, 0, canvas.width, canvas.height);
      const scale = (canvas.width * Number(zoom.value)) / 280;
      context.beginPath();
      for (const [x, y] of OUTLINE) {
        context.lineTo(position.x + x * scale, position.y - y * scale);
      }
      context.closePath();
      context.globalAlpha = 0.85;
      context.fillStyle = selectedColor();
      context.fill();
    }

    photo.onload = () => {
      canvas.width = 600;
      canvas.height = Math.round((600 * photo.height) / photo.width);
      position.x = canvas.width / 2;
      position.y = canvas.height / 2;
      canvas.classList.remove("d-none");
      zoom.classList.remove("d-none");
      draw();
      URL.revokeObjectURL(photo.src);
    };
    file.addEventListener("change", () => {
      if (file.files[0]) photo.src = URL.createObjectURL(file.files[0]);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!e.buttons) return;
      const ratio = canvas.width / canvas.clientWidth;
      position.x += e.movementX * ratio;
      position.y += e.movementY * ratio;
      draw();
    });
    zoom.addEventListener("input", draw);
    document.getElementById("color")?.addEventListener("change", draw);
  }

  function init() {
    const root = document.getElementById("preview");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    startTryOn(root);
    start3D(root).catch(() => {
      root.querySelector("#preview-3d").textContent = "Aperçu 3D indisponible sur cet appareil.";
    });
  }

  document.addEventListener("turbo:load", init);
  document.addEventListener("turbo:before-render", () => {
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer = null;
  });
})();