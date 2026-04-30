const layout = document.querySelector(".main-layout");
const splitLeft = document.getElementById("split-left");
const splitRight = document.getElementById("split-right");
const explorerPanel = document.querySelector(".explorer-panel");
const chatPanel = document.querySelector(".chat-panel");

const LIMITS = {
  explorerMin: 200,
  explorerMax: 480,
  chatMin: 280,
  chatMax: 620,
  editorMin: 360
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getLayoutWidth() {
  return layout.getBoundingClientRect().width;
}

function setExplorerWidth(px) {
  layout.style.setProperty("--explorer-width", `${px}px`);
}

function setChatWidth(px) {
  layout.style.setProperty("--chat-width", `${px}px`);
}

function beginDrag(handle, onMove) {
  handle.classList.add("active");
  const onMouseMove = (event) => onMove(event);
  const onMouseUp = () => {
    handle.classList.remove("active");
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
  };

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

splitLeft.addEventListener("mousedown", (event) => {
  event.preventDefault();
  beginDrag(splitLeft, (moveEvent) => {
    const layoutRect = layout.getBoundingClientRect();
    const layoutWidth = getLayoutWidth();
    const chatWidth = chatPanel.getBoundingClientRect().width;

    const maxByEditor = layoutWidth - chatWidth - LIMITS.editorMin - 8;
    const newWidth = clamp(
      moveEvent.clientX - layoutRect.left,
      LIMITS.explorerMin,
      Math.min(LIMITS.explorerMax, maxByEditor)
    );
    setExplorerWidth(newWidth);
  });
});

splitRight.addEventListener("mousedown", (event) => {
  event.preventDefault();
  beginDrag(splitRight, (moveEvent) => {
    const layoutRect = layout.getBoundingClientRect();
    const layoutWidth = getLayoutWidth();
    const explorerWidth = explorerPanel.getBoundingClientRect().width;

    const widthFromRight = layoutRect.right - moveEvent.clientX;
    const maxByEditor = layoutWidth - explorerWidth - LIMITS.editorMin - 8;
    const newWidth = clamp(
      widthFromRight,
      LIMITS.chatMin,
      Math.min(LIMITS.chatMax, maxByEditor)
    );
    setChatWidth(newWidth);
  });
});
