const chatMessages = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");
const clearChatBtn = document.getElementById("clear-chat-btn");
const includeEditorToggle = document.getElementById("include-editor-toggle");
const statusEl = document.getElementById("ollama-status");

const OLLAMA_CHAT_URL = "http://localhost:11434/api/chat";
const OLLAMA_TAGS_URL = "http://localhost:11434/api/tags";
const MODEL_NAME = "gemma4";
const OFFLINE_HELP_MESSAGE = `⚠️ Ollama is not connected.

Run these local offline steps:
1) Install Ollama from: https://ollama.com/download
2) Start Ollama server:
\`\`\`
ollama serve
\`\`\`
3) Pull Gemma 4 model once:
\`\`\`
ollama pull gemma4
\`\`\`
4) Test locally:
\`\`\`
ollama run gemma4
\`\`\`
5) Return here and send your prompt again.

Everything runs offline on your local machine after model download.`;

let conversationHistory = [];
let isStreaming = false;

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function createMessageWrap(role) {
  const wrap = document.createElement("div");
  wrap.className = `message-wrap ${role}`;

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";

  const time = document.createElement("div");
  time.className = "message-time";
  time.textContent = formatTime();

  wrap.appendChild(bubble);
  wrap.appendChild(time);
  chatMessages.appendChild(wrap);

  return { wrap, bubble, time };
}

function appendTextWithCodeBlocks(container, text) {
  container.textContent = "";
  const parts = text.split("```");

  parts.forEach((part, index) => {
    const isCode = index % 2 === 1;
    if (!isCode) {
      if (part.length > 0) {
        const span = document.createElement("span");
        span.textContent = part;
        container.appendChild(span);
      }
      return;
    }

    let code = part;
    const firstBreak = part.indexOf("\n");
    if (firstBreak !== -1) {
      code = part.slice(firstBreak + 1);
    }

    const block = document.createElement("div");
    block.className = "code-block";

    const blockHeader = document.createElement("div");
    blockHeader.className = "code-block-header";

    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-code-btn";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1200);
      } catch (_error) {
        copyBtn.textContent = "Failed";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1200);
      }
    });

    const pre = document.createElement("pre");
    pre.textContent = code;

    blockHeader.appendChild(copyBtn);
    block.appendChild(blockHeader);
    block.appendChild(pre);
    container.appendChild(block);
  });
}

function addMessage(role, content) {
  const { bubble } = createMessageWrap(role);
  appendTextWithCodeBlocks(bubble, content);
  scrollToBottom();
}

function setStatus(online, models = []) {
  statusEl.classList.toggle("online", online);
  statusEl.classList.toggle("offline", !online);
  statusEl.querySelector(".status-text").textContent = online ? "Online" : "Offline";

  if (online && models.length > 0) {
    statusEl.title = `Available models: ${models.join(", ")}`;
  } else if (online) {
    statusEl.title = "Ollama is reachable";
  } else {
    statusEl.title = "Ollama unavailable";
  }
}

async function checkOllamaStatus() {
  try {
    const response = await fetch(OLLAMA_TAGS_URL);
    if (!response.ok) {
      throw new Error(`Status check failed (${response.status})`);
    }
    const data = await response.json();
    const models = Array.isArray(data.models) ? data.models.map((m) => m.name) : [];
    setStatus(true, models);
  } catch (_error) {
    setStatus(false);
  }
}

function createTypingIndicator() {
  const { wrap, bubble } = createMessageWrap("assistant");
  const indicator = document.createElement("div");
  indicator.className = "typing-indicator";
  indicator.innerHTML = `
    <span class="typing-dot"></span>
    <span class="typing-dot"></span>
    <span class="typing-dot"></span>
  `;
  bubble.appendChild(indicator);
  scrollToBottom();
  return wrap;
}

function buildUserMessage(rawText) {
  if (!includeEditorToggle.checked) {
    return rawText;
  }

  const code = window.GemmaIDEEditor?.getCode?.() ?? "";
  return `Here is my current code:\n\`\`\`\n${code}\n\`\`\`\n\n${rawText}`;
}

async function sendMessage() {
  if (isStreaming) return;

  const rawMessage = chatInput.value.trim();
  if (!rawMessage) return;

  chatInput.value = "";
  addMessage("user", rawMessage);
  window.dispatchEvent(new CustomEvent("gemma:user-prompt", { detail: rawMessage }));

  const userMessage = {
    role: "user",
    content: buildUserMessage(rawMessage)
  };
  conversationHistory.push(userMessage);

  const typingWrap = createTypingIndicator();
  isStreaming = true;
  sendBtn.disabled = true;

  try {
    const response = await fetch(OLLAMA_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: conversationHistory,
        stream: true
      })
    });

    if (!response.ok || !response.body) {
      throw new Error(`Chat request failed (${response.status})`);
    }

    typingWrap.remove();
    const { bubble } = createMessageWrap("assistant");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let assistantText = "";
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed);
          const chunk = parsed?.message?.content || "";
          if (chunk) {
            assistantText += chunk;
            appendTextWithCodeBlocks(bubble, assistantText);
            scrollToBottom();
          }
        } catch (_parseError) {
          // Ignore malformed chunks and continue streaming.
        }
      }
    }

    if (buffer.trim()) {
      try {
        const parsed = JSON.parse(buffer.trim());
        const chunk = parsed?.message?.content || "";
        assistantText += chunk;
      } catch (_error) {
        // Ignore last malformed chunk.
      }
    }

    appendTextWithCodeBlocks(bubble, assistantText);
    conversationHistory.push({ role: "assistant", content: assistantText });
    scrollToBottom();
  } catch (_error) {
    typingWrap.remove();
    addMessage("assistant", OFFLINE_HELP_MESSAGE);
  } finally {
    isStreaming = false;
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

sendBtn.addEventListener("click", () => {
  void sendMessage();
});

chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    void sendMessage();
  }
});

clearChatBtn.addEventListener("click", () => {
  conversationHistory = [];
  chatMessages.innerHTML = "";
});

void checkOllamaStatus();
setInterval(() => {
  void checkOllamaStatus();
}, 30000);
