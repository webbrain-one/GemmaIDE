const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  openFile: () => ipcRenderer.invoke("open-file"),
  saveFile: (filePath, content) => ipcRenderer.invoke("save-file", { filePath, content }),
  saveFileDialog: (defaultName, content) =>
    ipcRenderer.invoke("save-file-dialog", { defaultName, content }),
  openFolder: () => ipcRenderer.invoke("open-folder"),
  getDirectoryTree: (folderPath) => ipcRenderer.invoke("get-directory-tree", folderPath),
  readFileByPath: (filePath) => ipcRenderer.invoke("read-file-by-path", filePath)
});
