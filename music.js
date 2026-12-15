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
export function setupMusic($) {
  $("tune").onclick = () => {
    $("music").showModal();
    $("url").focus();
  };
  $("dismiss").onclick = () => $("music").close();
  $("stop").onclick = () => {
    $("player").replaceChildren();
    $("musicBox").hidden = true;
    $("tune").textContent = "♫ Música";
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
    $("player").replaceChildren(frame);
    $("musicBox").hidden = false;
    $("warning").textContent = "";
    $("music").close();
    $("tune").textContent = "♫ Trocar";
  };
}
