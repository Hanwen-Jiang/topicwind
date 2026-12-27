// The server markup is for metadata and no-script readers only. Hydrate the
// complete application without waiting for a pointer, tap or scroll.
void import("./mountApp")
  .then(({ mountTopicWindApp }) => mountTopicWindApp())
  .catch(() => {
    const root = document.getElementById("root");
    if (!root) return;
    const retry = document.createElement("a");
    retry.href = window.location.href;
    retry.textContent = document.documentElement.lang === "en"
      ? "The page failed to load. Retry"
      : "页面加载失败，点击重试";
    root.replaceChildren(retry);
    document.documentElement.removeAttribute("data-tw-loading");
  });
