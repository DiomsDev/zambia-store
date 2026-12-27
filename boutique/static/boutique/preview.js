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

  function choice(id) {
    return document.querySelector(`#${id} option:checked`)?.textContent.trim().toLowerCase() || "";
  }

  // Grain de maille : plus visible quand le grammage est élevé.
  function knitTexture(THREE) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#808080";
    pen.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 8) {
      for (let y = 0; y < 64; y += 8) {
        pen.fillStyle = "#c0c0c0";
        pen.fillRect(x + 1, y, 3, 7);
        pen.fillStyle = "#404040";
        pen.fillRect(x + 5, y, 2, 7);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(14, 14);
    return texture;
  }

  // Construit le tee-shirt en volume selon le style, la taille et le grammage.
   function buildShirt(THREE, material, gsm, picked) {
    const style = picked?.style ?? choice("style");
    const sizes = { xs: 0.9, s: 0.95, m: 1, l: 1.05, xl: 1.1, xxl: 1.15, xxxl: 1.2 };
    const scale = sizes[picked?.size ?? choice("size")] || 1;
    const loose = style.includes("oversize") ? 1.18 : 1;
    const thickness = 0.01 + Math.max(gsm - 120, 0) / 5000;
    const dipDepth = /\bv\b/.test(style) ? 0.34 : 0.09;
    const shirt = new THREE.Group();
    const add = (geometry) => shirt.add(new THREE.Mesh(geometry, material));
    const SEGMENTS = 64;

    // Creux de l'encolure sur le devant.
    const dip = (angle) => {
      const near = Math.max(0, 1 - Math.abs(angle - Math.PI / 2) / (Math.PI / 2));
      return dipDepth * (dipDepth > 0.2 ? near : Math.sin((near * Math.PI) / 2));
    };

    // Buste : anneaux elliptiques [hauteur, demi-largeur, demi-profondeur].
    const rings = [
      [-1.2, 0.7, 0.28], [-0.6, 0.66, 0.26], [0.1, 0.7, 0.3], [0.55, 0.76, 0.3],
      [0.8, 0.74, 0.24], [0.96, 0.55, 0.19], [1.08, 0.28, 0.17],
    ];
    // Demi-largeur et demi-profondeur du buste à une hauteur donnée.
    const profile = (y) => {
      const found = rings.findIndex((ring) => ring[0] >= y - 1e-6);
      const next = found < 0 ? rings.length - 1 : Math.max(1, found);
      const [y0, w0, d0] = rings[next - 1];
      const [y1, w1, d1] = rings[next];
      const t = (y - y0) / (y1 - y0);
      return [w0 + (w1 - w0) * t, d0 + (d1 - d0) * t];
    };
    // Point du buste : le haut est abaissé sur le devant pour ouvrir le col.
    const point = (angle, height) => {
      const top = 1.08 - dip(angle);
      const y = height <= 0.1 ? height : 0.1 + ((height - 0.1) * (top - 0.1)) / 0.98;
      const [width, depth] = profile(y);
      const wide = y < 0.9 ? width * loose : width;
      return new THREE.Vector3(wide * Math.cos(angle), y, depth * Math.sin(angle));
    };
    const vertices = [], uvs = [], faces = [];
    rings.forEach(([height], row) => {
      for (let i = 0; i <= SEGMENTS; i++) {
        const angle = (i / SEGMENTS) * Math.PI * 2;
        vertices.push(...point(angle, height).toArray());
        uvs.push(i / SEGMENTS, row / (rings.length - 1));
        if (row && i) {
          const a = row * (SEGMENTS + 1) + i;
          const below = a - SEGMENTS - 1;
          faces.push(below - 1, a - 1, below, below, a - 1, a);
        }
      }
    });
    const torso = new THREE.BufferGeometry();
    torso.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    torso.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    torso.setIndex(faces);
    torso.computeVertexNormals();
    add(torso);

    // Ourlets et col : tubes dont l'épaisseur suit le grammage.
    const border = (points, radius) =>
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 96, radius, 10, true));
    border(
      Array.from({ length: 64 }, (_, i) => point((i / 64) * Math.PI * 2, -1.2)),
      thickness,
    );
    const neck = Array.from({ length: 64 }, (_, i) => point((i / 64) * Math.PI * 2, 1.08));
    border(neck, thickness * 1.6);

    // Manches.
    const length = 0.74 * loose;
    for (const side of [-1, 1]) {
      const direction = new THREE.Vector3(side * 0.78, -0.62, 0).normalize();
      const joint = new THREE.Vector3(side * 0.48 * loose, 0.68, 0);
      const sleeve = new THREE.CylinderGeometry(0.27, 0.19 * loose, length, 48, 1, true);
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), direction);
      sleeve.scale(1, 1, 0.82); // manche légèrement aplatie
      sleeve.applyQuaternion(turn);
      const center = joint.clone().addScaledVector(direction, length / 2);
      sleeve.translate(center.x, center.y, center.z);
      add(sleeve);
      const cuff = new THREE.TorusGeometry(0.19 * loose, thickness, 10, 48);
      cuff.rotateX(Math.PI / 2);
      cuff.scale(1, 1, 0.82);
      cuff.applyQuaternion(turn);
      const end = joint.clone().addScaledVector(direction, length);
      cuff.translate(end.x, end.y, end.z);
      add(cuff);
    }

    if (style.includes("polo")) {
      for (const side of [-1, 1]) {
        const flap = new THREE.Shape();
        flap.moveTo(0, 0);
        flap.lineTo(side * 0.3, 0.1);
        flap.lineTo(side * 0.24, -0.2);
        const piece = new THREE.ExtrudeGeometry(flap, { depth: thickness, bevelEnabled: false });
        piece.translate(side * 0.01, 1.0, 0.21);
        add(piece);
      }
    }
    shirt.scale.setScalar(scale);
    return shirt;
  }

  async function start3D(root) {
    const box = root.querySelector("#preview-3d");
    const THREE = await import(THREE_URL);
    if (!box.isConnected) return;

    const size = box.clientWidth;
    const gsm = Number(root.dataset.gsm);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    box.replaceChildren(renderer.domElement);

    const material = new THREE.MeshStandardMaterial({
      color: selectedColor(), roughness: 0.95, side: THREE.DoubleSide,
      bumpMap: knitTexture(THREE), bumpScale: Math.max(gsm - 100, 20) / 25,
    });
    let shirt = buildShirt(THREE, material, gsm);
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(2, 3, 4);
    const back = new THREE.DirectionalLight(0xffffff, 1);
    back.position.set(-3, 1, -3);
    scene.add(shirt, light, back, new THREE.AmbientLight(0xffffff, 1.1));

    const zoom = root.querySelector("#zoom3d");
    const draw = () => {
      camera.position.z = Number(zoom.value) / 10;
      renderer.render(scene, camera);
    };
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
    zoom.addEventListener("input", draw);
    document.getElementById("color")?.addEventListener("change", () => {
      material.color.set(selectedColor());
      draw();
    });
    for (const id of ["style", "size"]) {
      document.getElementById(id)?.addEventListener("change", () => {
        const { x, y } = shirt.rotation;
        scene.remove(shirt);
        shirt.children.forEach((mesh) => mesh.geometry.dispose());
        shirt = buildShirt(THREE, material, gsm);
        shirt.rotation.set(x, y, 0);
        scene.add(shirt);
        draw();
      });
    }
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

  // Catalogue : au survol, l'article passe en 3D et suit la souris.
  let hover = null; // un seul moteur 3D, déplacé d'une carte à l'autre

  async function showHover(card, clientX) {
    const visual = card.querySelector(".product-visual");
    const THREE = await import(THREE_URL);
    if (!card.matches(":hover")) return;

    if (!hover) {
      const view = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      view.domElement.className = "hover-3d";
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.z = 5;
      hover = { view, camera };
    }
    if (hover.visual !== visual) {
      const gsm = Number(visual.dataset.gsm);
      const material = new THREE.MeshStandardMaterial({
        color: visual.dataset.color || "#777777", roughness: 0.95, side: THREE.DoubleSide,
      });
      const shirt = buildShirt(THREE, material, gsm, {
        style: visual.dataset.style.toLowerCase(), size: "m",
      });
      const light = new THREE.DirectionalLight(0xffffff, 2);
      light.position.set(2, 3, 4);
      const scene = new THREE.Scene();
      scene.add(shirt, light, new THREE.AmbientLight(0xffffff, 1.3));
      hover.shirt?.children.forEach((mesh) => mesh.geometry.dispose());
      Object.assign(hover, { visual, scene, shirt });
      const size = visual.clientWidth;
      hover.view.setSize(size, size);
      visual.append(hover.view.domElement);
    }
    const box = visual.getBoundingClientRect();
    hover.shirt.rotation.y = ((clientX - box.left) / box.width - 0.5) * Math.PI * 2;
    hover.view.render(hover.scene, hover.camera);
  }

  function hideHover() {
    hover?.view.domElement.remove();
    if (hover) hover.visual = null;
  }

  
  // Au survol : les photos défilent ; avec une seule photo, elle pivote.
  function showPhotos(card, clientX) {
    const visual = card.querySelector(".product-visual");
    const image = visual?.querySelector("img");
    if (!image) return false;
    image.dataset.front ||= image.getAttribute("src");
    const others = visual.dataset.photos?.trim();
    const box = visual.getBoundingClientRect();
    const position = Math.max(0, Math.min(0.999, (clientX - box.left) / box.width));
    if (others) {
      const frames = [image.dataset.front, ...others.split(/\s+/)];
      const src = frames[Math.floor(position * frames.length)];
      if (image.getAttribute("src") !== src) image.src = src;
    } else {
      image.style.transform = `perspective(600px) rotateY(${(position - 0.5) * 50}deg) scale(1.06)`;
    }
    return true;
  }

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const card = event.target.closest(".product-card");
    // Les cartes quittées reprennent leur photo de face, bien à plat.
    document.querySelectorAll("img[data-front]").forEach((image) => {
      if (card?.contains(image)) return;
      image.src = image.dataset.front;
      image.style.transform = "";
    });
    if (!card || showPhotos(card, event.clientX)) hideHover();
    else showHover(card, event.clientX).catch(hideHover);
  });

  document.addEventListener("turbo:before-render", () => {
    hideHover();
    hover?.view.dispose();
    hover?.view.forceContextLoss();
    hover = null;
  });

  // Catalogue : au survol, l'article passe en 3D et suit la souris.
 


  function init() {
    const root = document.getElementById("preview");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    startTryOn(root);
    if (!root.querySelector("#preview-3d")) return;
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