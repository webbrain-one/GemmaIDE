const openFolderBtn = document.getElementById("open-folder-btn");
const refreshTreeBtn = document.getElementById("refresh-tree-btn");
const fileTree = document.getElementById("file-tree");
const workspaceLabel = document.getElementById("workspace-label");
const gemmaWorkList = document.getElementById("gemma-work-list");

let activeWorkspacePath = null;
let treeCache = null;
const expandedDirs = new Set();
let activeFilePath = null;

function renderTreeNode(node, level = 0, isRoot = false) {
  const row = document.createElement("div");
  row.className = `tree-row ${node.type}`;
  row.style.paddingLeft = `${8 + level * 14}px`;
  row.title = node.path;

  if (node.type === "directory") {
    const isExpanded = isRoot || expandedDirs.has(node.path);
    row.textContent = `${isExpanded ? "▾" : "▸"} ${node.name}`;
    row.addEventListener("click", () => {
      if (expandedDirs.has(node.path)) {
        expandedDirs.delete(node.path);
      } else {
        expandedDirs.add(node.path);
      }
      renderTree(treeCache);
    });
  } else {
    row.textContent = `• ${node.name}`;
    if (activeFilePath && activeFilePath === node.path) {
      row.classList.add("active");
    }
  }

  if (node.type === "file") {
    row.addEventListener("click", async () => {
      const loaded = await window.electronAPI.readFileByPath(node.path);
      if (loaded?.filePath) {
        activeFilePath = loaded.filePath;
        window.GemmaIDEEditor?.openFileFromPath?.(loaded.filePath, loaded.content || "");
        renderTree(treeCache);
      }
    });
  }

  fileTree.appendChild(row);

  const isExpanded = isRoot || expandedDirs.has(node.path);
  if (
    node.type === "directory" &&
    isExpanded &&
    Array.isArray(node.children) &&
    node.children.length > 0
  ) {
    node.children.forEach((child) => renderTreeNode(child, level + 1, false));
  }
}

function renderTree(tree) {
  fileTree.innerHTML = "";
  if (!tree) {
    fileTree.innerHTML = `<div class="tree-empty">Open a folder to view files.</div>`;
    return;
  }

  renderTreeNode(tree, -1, true);
}

async function loadTree() {
  if (!activeWorkspacePath) return;
  treeCache = await window.electronAPI.getDirectoryTree(activeWorkspacePath);
  renderTree(treeCache);
}

openFolderBtn.addEventListener("click", async () => {
  const folderPath = await window.electronAPI.openFolder();
  if (!folderPath) return;

  activeWorkspacePath = folderPath;
  expandedDirs.clear();
  expandedDirs.add(folderPath);
  workspaceLabel.textContent = folderPath;
  await loadTree();
});

refreshTreeBtn.addEventListener("click", async () => {
  await loadTree();
});

window.addEventListener("gemma:user-prompt", (event) => {
  const text = String(event.detail || "").trim();
  if (!text) return;

  if (gemmaWorkList.querySelector(".muted")) {
    gemmaWorkList.innerHTML = "";
  }

  const item = document.createElement("div");
  item.className = "work-item";
  item.textContent = text.length > 140 ? `${text.slice(0, 140)}...` : text;
  gemmaWorkList.prepend(item);

  while (gemmaWorkList.children.length > 12) {
    gemmaWorkList.removeChild(gemmaWorkList.lastChild);
  }
});

window.addEventListener("editor:active-file-changed", (event) => {
  activeFilePath = event.detail || null;
  renderTree(treeCache);
});

renderTree(null);
