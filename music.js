export function videoId(input) {
  try {
    const url = new URL(
      input.trim().replace(/^(?!(?:https?):\/\/)/i, "https://"),
    );
    if (!["http:", "https:"].includes(url.protocol)) return;
    const host = url.hostname.replace(/^(?:www|m|music)\./, "");
    const [, route, segment] = url.pathname.split("/");
    const id =
      host === "youtu.be"
        ? route
        : ["youtube.com", "youtube-nocookie.com"].includes(host)
          ? route === "watch"
            ? url.searchParams.get("v")
            : ["embed", "live", "shorts"].includes(route)
              ? segment
              : null
          : null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(id || "")) return id;
  } catch {
    return;
  }
}
const titles = {
  alvorada: "Alvorada no Bosque",
  corrida: "Corrida dos Espinhos",
};
export function setupMusic($, context) {
  const slider = $("musicVolume");
  try {
    const value = Number(localStorage.getItem("magicats-music") ?? 36);
    if (Number.isFinite(value)) slider.value = String(value);
  } catch {}
  const cache = new Map();
  let scene = "alvorada",
    current,
    output,
    generation = 0,
    youtube = false,
    preview;
  function load(ac, track) {
    if (!cache.has(track)) {
      cache.set(
        track,
        fetch("/" + track + ".ogg")
          .then((res) => {
            if (!res.ok) throw Error(track);
            return res.arrayBuffer();
          })
          .then((data) => ac.decodeAudioData(data))
          .catch((error) => {
            cache.delete(track);
            throw error;
          }),
      );
    }
    return cache.get(track);
  }
  function fade(ac) {
    if (!current) return;
    const now = ac.currentTime;
    current.gain.gain.setTargetAtTime(0, now, 0.13);
    current.src.stop(now + 0.8);
    current = null;
  }
  async function sync() {
    const ac = context(),
      track = preview ?? scene;
    const active =
      !youtube &&
      !document.hidden &&
      $("audio").getAttribute("aria-pressed") === "true" &&
      Number(slider.value) > 0;
    $("nowPlaying").textContent = youtube
      ? "YouTube"
      : active
        ? titles[track]
        : "Trilha pausada";
    $("musicLevel").value = slider.value + "%";
    const id = ++generation;
    if (!ac) return;
    if (!active) return fade(ac);
    if (!output) {
      output = ac.createGain();
      output.gain.value = 0;
      output.connect(ac.destination);
    }
    output.gain.setTargetAtTime(
      (Number(slider.value) / 100) * (track === "corrida" ? 0.55 : 0.78),
      ac.currentTime,
      0.08,
    );
    if (current?.track === track) return;
    try {
      const buffer = await load(ac, track);
      if (id !== generation) return;
      fade(ac);
      const gain = ac.createGain(),
        src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      gain.gain.value = 0;
      src.connect(gain).connect(output);
      gain.gain.setTargetAtTime(1, ac.currentTime, 0.12);
      src.start();
      current = { track, src, gain };
    } catch {
      if (id === generation) {
        fade(ac);
        $("nowPlaying").textContent = "Erro ao tocar a faixa. Tente novamente.";
      }
    }
  }
  function unlock() {
    if (!context()) return;
    for (const e of ["pointerdown", "keydown"])
      removeEventListener(e, unlock, true);
    sync();
  }
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, unlock, true);
  document.addEventListener("visibilitychange", sync);
  $("audio").addEventListener("click", sync);
  slider.oninput = () => {
    try {
      localStorage.setItem("magicats-music", slider.value);
    } catch {}
    sync();
  };
  $("music").onclose = () => {
    preview = null;
    sync();
  };
  for (const button of $("song").querySelectorAll("[data-track]")) {
    button.onclick = () => {
      $("player").replaceChildren();
      $("musicBox").hidden = true;
      youtube = false;
      $("tune").textContent = "♫ Música";
      preview = button.dataset.track;
      if ($("audio").getAttribute("aria-pressed") !== "true")
        $("audio").click();
      if (!Number(slider.value)) slider.value = "36";
      slider.oninput();
    };
  }
  sync();

  $("tune").onclick = () => {
    $("music").showModal();
    slider.focus();
  };
  $("dismiss").onclick = () => $("music").close();
  $("stop").onclick = () => {
    $("player").replaceChildren();
    $("musicBox").hidden = true;
    $("tune").textContent = "♫ Música";
    youtube = false;
    sync();
  };
  $("song").onsubmit = (e) => {
    e.preventDefault();
    const id = videoId($("url").value);
    if (!id) {
      $("warning").textContent = "Cole o link de um vídeo do YouTube.";
      return;
    }
    const frame = document.createElement("iframe");
    frame.title = "Trilha do mapa no YouTube";
    frame.src =
      "https://www.youtube-nocookie.com/embed/" +
      id +
      "?autoplay=1&loop=1&playlist=" +
      id +
      "&playsinline=1";
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    youtube = true;
    preview = null;
    sync();
    $("player").replaceChildren(frame);
    $("musicBox").hidden = false;
    $("warning").textContent = "";
    $("music").close();
    $("tune").textContent = "♫ Trocar";
  };
  return (track) => {
    scene = track;
    preview = null;
    sync();
  };
}
