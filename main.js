const { app, BrowserWindow, ipcMain, dialog, Menu } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");

const IGNORED_DIRS = new Set(["node_modules", ".git"]);

async function buildDirectoryTree(dirPath, maxDepth = 6, depth = 0) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const sorted = entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name);
  });

  const children = [];
  for (const entry of sorted) {
    if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (depth >= maxDepth) {
        children.push({ name: entry.name, path: fullPath, type: "directory", children: [] });
      } else {
        children.push({
          name: entry.name,
          path: fullPath,
          type: "directory",
          children: await buildDirectoryTree(fullPath, maxDepth, depth + 1)
        });
      }
    } else {
      children.push({ name: entry.name, path: fullPath, type: "file" });
    }
  }

  return children;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    icon: path.join(__dirname, "assets", "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      allowRunningInsecureContent: true,
      preload: path.join(__dirname, "preload.js")
    }
  });

  win.loadFile(path.join(__dirname, "renderer", "index.html"));
}

ipcMain.handle("open-file", async () => {
  const result = await dialog.showOpenDialog({
    title: "Open File",
    properties: ["openFile"]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, "utf8");
  return { filePath, content };
});

ipcMain.handle("save-file", async (_event, payload) => {
  if (!payload || !payload.filePath) {
    return false;
  }

  await fs.writeFile(payload.filePath, payload.content ?? "", "utf8");
  return true;
});

ipcMain.handle("save-file-dialog", async (_event, payload) => {
  const defaultName = payload?.defaultName || "untitled.js";
  const content = payload?.content ?? "";

  const result = await dialog.showSaveDialog({
    title: "Save File",
    defaultPath: defaultName
  });

  if (result.canceled || !result.filePath) {
    return null;
  }

  await fs.writeFile(result.filePath, content, "utf8");
  return { success: true, filePath: result.filePath };
});

ipcMain.handle("open-folder", async () => {
  const result = await dialog.showOpenDialog({
    title: "Open Folder",
    properties: ["openDirectory"]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }
  return result.filePaths[0];
});

ipcMain.handle("get-directory-tree", async (_event, folderPath) => {
  if (!folderPath) return null;
  const children = await buildDirectoryTree(folderPath);
  return {
    name: path.basename(folderPath),
    path: folderPath,
    type: "directory",
    children
  };
});

ipcMain.handle("read-file-by-path", async (_event, filePath) => {
  if (!filePath) return null;
  const content = await fs.readFile(filePath, "utf8");
  return { filePath, content };
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
