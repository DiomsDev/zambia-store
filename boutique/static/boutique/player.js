// Les formulaires restent des envois classiques.
if (window.Turbo) Turbo.config.forms.mode = "optin";
const audio = document.getElementById("music");
const toggle = document.getElementById("music-toggle");
const select = document.getElementById("music-track");

function remember(key, value) {
  try { localStorage.setItem(key, value); } catch (error) {}
}

function recall(key) {
  try { return localStorage.getItem(key); } catch (error) { return null; }
}

function showState() {
  toggle.textContent = audio.paused ? "▶ Musique" : "⏸ Pause";
}

const saved = recall("track");
if (saved && [...select.options].some((o) => o.value === saved)) {
  select.value = saved;
}
audio.src = select.value;

// Reprend là où le visiteur en était sur la page précédente.
audio.addEventListener("loadedmetadata", () => {
  audio.currentTime = Number(recall("time")) || 0;
  if (recall("playing") === "1") audio.play().catch(showState);
}, { once: true });

toggle.addEventListener("click", () => {
  if (audio.paused) {
    remember("playing", "1");
    audio.play().catch(showState);
  } else {
    remember("playing", "0");
    audio.pause();
  }
});

select.addEventListener("change", () => {
  remember("track", select.value);
  remember("time", 0);
  audio.src = select.value;
  if (recall("playing") === "1") audio.play().catch(showState);
});

audio.addEventListener("play", showState);
audio.addEventListener("pause", showState);
window.addEventListener("pagehide", () => remember("time", audio.currentTime));