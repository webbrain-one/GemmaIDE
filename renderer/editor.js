import { EditorState, Compartment } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { defaultKeymap } from "@codemirror/commands";
import { basicSetup } from "codemirror";
import { oneDark } from "@codemirror/theme-one-dark";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { php } from "@codemirror/lang-php";

const languageCompartment = new Compartment();
const editorRoot = document.getElementById("editor-root");
const tabsRoot = document.getElementById("editor-tabs");
const fileLabel = document.getElementById("current-file-label");
const newBtn = document.getElementById("new-btn");
const openBtn = document.getElementById("open-btn");
const saveBtn = document.getElementById("save-btn");

const extensionMap = {
  ".js": javascript,
  ".mjs": javascript,
  ".cjs": javascript,
  ".ts": javascript,
  ".jsx": javascript,
  ".tsx": javascript,
  ".py": python,
  ".html": html,
  ".htm": html,
  ".css": css,
  ".php": php
};

let currentFilePath = null;
let currentFileName = "untitled.js";
let activeTabId = "tab-1";
let untitledCount = 1;
const openTabs = new Map([
  [
    "tab-1",
    {
      id: "tab-1",
      filePath: null,
      fileName: "untitled.js",
      content: ""
    }
  ]
]);

function getExtensionFromPath(filePath) {
  if (!filePath) return "";
  const dot = filePath.lastIndexOf(".");
  return dot === -1 ? "" : filePath.slice(dot).toLowerCase();
}

function createLanguageExtension(filePath) {
  const ext = getExtensionFromPath(filePath || currentFileName);
  const langFactory = extensionMap[ext] || javascript;
  return langFactory();
}

const view = new EditorView({
  state: EditorState.create({
    doc: "",
    extensions: [
      basicSetup,
      oneDark,
      keymap.of(defaultKeymap),
      languageCompartment.of(createLanguageExtension(currentFileName))
    ]
  }),
  parent: editorRoot
});

function updateFileLabel() {
  fileLabel.textContent = currentFileName;
}

function setEditorDoc(content) {
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: content ?? "" }
  });
}

function setLanguageForFile(filePathOrName) {
  view.dispatch({
    effects: languageCompartment.reconfigure(createLanguageExtension(filePathOrName))
  });
}

function setCurrentFile(filePath) {
  currentFilePath = filePath;
  currentFileName = filePath ? filePath.split(/[\\/]/).pop() : "untitled.js";
  updateFileLabel();
  setLanguageForFile(filePath || currentFileName);
  window.dispatchEvent(new CustomEvent("editor:active-file-changed", { detail: currentFilePath }));
}

function saveCurrentTabState() {
  const tab = openTabs.get(activeTabId);
  if (!tab) return;
  tab.content = view.state.doc.toString();
}

function renderTabs() {
  tabsRoot.innerHTML = "";
  for (const tab of openTabs.values()) {
    const tabEl = document.createElement("div");
    tabEl.className = `editor-tab ${tab.id === activeTabId ? "active" : ""}`;

    const name = document.createElement("span");
    name.className = "tab-name";
    name.textContent = tab.fileName;

    const closeBtn = document.createElement("button");
    closeBtn.className = "tab-close";
    closeBtn.textContent = "x";
    closeBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      closeTab(tab.id);
    });

    tabEl.appendChild(name);
    tabEl.appendChild(closeBtn);
    tabEl.addEventListener("click", () => switchTab(tab.id));
    tabsRoot.appendChild(tabEl);
  }
}

function switchTab(tabId) {
  if (!openTabs.has(tabId)) return;
  saveCurrentTabState();

  const tab = openTabs.get(tabId);
  activeTabId = tabId;
  setCurrentFile(tab.filePath);
  setEditorDoc(tab.content);
  setLanguageForFile(tab.filePath || tab.fileName);
  renderTabs();
}

function closeTab(tabId) {
  if (!openTabs.has(tabId)) return;
  if (openTabs.size === 1) return;

  const wasActive = tabId === activeTabId;
  openTabs.delete(tabId);

  if (wasActive) {
    const nextTab = openTabs.values().next().value;
    activeTabId = nextTab.id;
    setCurrentFile(nextTab.filePath);
    setEditorDoc(nextTab.content);
    setLanguageForFile(nextTab.filePath || nextTab.fileName);
  }
  renderTabs();
}

function upsertTab(filePath, content) {
  const existing = [...openTabs.values()].find((t) => t.filePath && t.filePath === filePath);
  if (existing) {
    existing.content = content;
    existing.fileName = filePath.split(/[\\/]/).pop() || existing.fileName;
    switchTab(existing.id);
    return;
  }

  saveCurrentTabState();
  const id = `tab-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  openTabs.set(id, {
    id,
    filePath,
    fileName: filePath.split(/[\\/]/).pop() || "untitled.js",
    content
  });
  switchTab(id);
}

function openFileFromPath(filePath, content) {
  upsertTab(filePath, content);
}

function newFile() {
  saveCurrentTabState();
  untitledCount += 1;
  const fileName = `untitled-${untitledCount}.js`;
  const id = `tab-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  openTabs.set(id, { id, filePath: null, fileName, content: "" });
  activeTabId = id;
  setCurrentFile(null);
  currentFileName = fileName;
  updateFileLabel();
  setLanguageForFile(fileName);
  setEditorDoc("");
  renderTabs();
}

async function openFile() {
  const result = await window.electronAPI.openFile();
  if (!result) return;
  upsertTab(result.filePath, result.content);
}

async function saveFile() {
  const content = view.state.doc.toString();
  const activeTab = openTabs.get(activeTabId);
  if (activeTab) {
    activeTab.content = content;
  }

  if (currentFilePath) {
    await window.electronAPI.saveFile(currentFilePath, content);
    return;
  }

  const result = await window.electronAPI.saveFileDialog(currentFileName, content);
  if (result?.success && result.filePath) {
    setCurrentFile(result.filePath);
    if (activeTab) {
      activeTab.filePath = result.filePath;
      activeTab.fileName = result.filePath.split(/[\\/]/).pop() || activeTab.fileName;
    }
    renderTabs();
  }
}

newBtn.addEventListener("click", newFile);
openBtn.addEventListener("click", openFile);
saveBtn.addEventListener("click", () => {
  void saveFile();
});

window.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    void saveFile();
  }
});

updateFileLabel();
renderTabs();

window.GemmaIDEEditor = {
  getCode: () => view.state.doc.toString(),
  getCurrentFileName: () => currentFileName,
  openFileFromPath
};
