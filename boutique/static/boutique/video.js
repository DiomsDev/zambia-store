// Transforme la photo d'un article en courte vidéo animée et brandée (dans le navigateur).
(function () {
  const SECONDS = 6;

  // Progression de 0 à 1 entre les secondes « start » et « start + length ».
  const ease = (time, start, length = 0.8) => {
    const x = Math.max(0, Math.min(1, (time - start) / length));
    return 1 - (1 - x) ** 3;
  };

  function draw(ctx, photo, data, time) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 0, 720, 900);

    // Photo : apparaît puis zoome doucement.
    const fit = Math.min(640 / photo.width, 560 / photo.height);
    const zoom = fit * (1 + 0.12 * (time / SECONDS));
    const width = photo.width * zoom, height = photo.height * zoom;
    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 130, 640, 560);
    ctx.clip();
    ctx.globalAlpha = ease(time, 0.3);
    ctx.drawImage(photo, 360 - width / 2, 410 - height / 2, width, height);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ff6b00";
    ctx.font = "bold 52px Arial";
    ctx.fillText("ZAMBIA STORE", 360, -30 + 110 * ease(time, 0));
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 42px Arial";
    ctx.fillText(data.name, 1080 - 720 * ease(time, 1.2), 755, 660);
    ctx.globalAlpha = ease(time, 2.4);
    ctx.fillStyle = "#ff6b00";
    ctx.fillText(data.price + " FCFA", 360, 815);
    ctx.globalAlpha = ease(time, 3.8);
    ctx.fillStyle = "#ffffff";
    ctx.font = "28px Arial";
    ctx.fillText("Commandez maintenant", 360, 865);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ff6b00";
    ctx.fillRect(0, 892, 720 * (time / SECONDS), 8);
  }

  function load(source) {
    const url = new URL(source, location.href);
    const photo = new Image();
    photo.crossOrigin = "anonymous";
    // Les photos du dossier static sont lues sur le site affiché.
    photo.src = url.pathname.startsWith("/static/") ? url.pathname : url.href;
    return photo.decode().then(() => photo);
  }

  async function record(button) {
    const box = document.getElementById("video-box");
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 900;
    canvas.className = "w-100 rounded";
    const ctx = canvas.getContext("2d");
    const photo = await load(button.dataset.image);
    box.replaceChildren(canvas);

    const type = MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4" : "video/webm";
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type });
    const parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const finished = new Promise((resolve) => (recorder.onstop = resolve));
    draw(ctx, photo, button.dataset, 0);
    recorder.start();
    const start = performance.now();
    await new Promise((resolve) => {
      const frame = (now) => {
        const time = Math.max(0, Math.min(SECONDS, (now - start) / 1000));
        draw(ctx, photo, button.dataset, time);
        if (time < SECONDS && canvas.isConnected) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    recorder.stop();
    await finished;

    const video = document.createElement("video");
    video.src = URL.createObjectURL(new Blob(parts, { type }));
    Object.assign(video, { controls: true, autoplay: true, muted: true, loop: true, playsInline: true });
    video.className = "w-100 rounded";
    const link = document.createElement("a");
    link.href = video.src;
    link.download = "zambia-store." + type.split("/")[1];
    link.className = "btn btn-outline-dark w-100 mt-2";
    link.textContent = "Télécharger la vidéo";
    box.replaceChildren(video, link);
  }

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("#make-video");
    if (!button) return;
    button.disabled = true;
    try {
      await record(button);
    } catch {
      document.getElementById("video-box").textContent =
        "Vidéo impossible avec cette photo ou ce navigateur.";
    }
    button.disabled = false;
  });
})();