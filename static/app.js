const fileInput = document.querySelector("#file-input");
const dropzone = document.querySelector("#dropzone");
const uploadFeedback = document.querySelector("#upload-feedback");
const documentList = document.querySelector("#document-list");
const documentEmpty = document.querySelector("#document-empty");
const fileCount = document.querySelector("#file-count");
const chatForm = document.querySelector("#chat-form");
const questionInput = document.querySelector("#question-input");
const sendButton = document.querySelector("#send-button");
const welcome = document.querySelector("#welcome");
const messageList = document.querySelector("#message-list");
const conversation = document.querySelector("#conversation");
const toast = document.querySelector("#toast");
const connectionLabel = document.querySelector("#connection-label");
const sidebar = document.querySelector("#sidebar");

let isBusy = false;
let toastTimer;
const uploadedFiles = new Set();

function setBusy(busy) {
  isBusy = busy;
  sendButton.disabled = busy || !questionInput.value.trim();
  questionInput.disabled = busy;
  connectionLabel.textContent = busy ? "Working..." : "Ready to chat";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function setUploadMessage(message, kind = "") {
  uploadFeedback.textContent = message;
  uploadFeedback.className = `upload-feedback${kind ? ` is-${kind}` : ""}`;
}

function addDocument(name) {
  if (uploadedFiles.has(name)) return;
  uploadedFiles.add(name);
  const item = document.createElement("li");
  item.className = "document-item";
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.innerHTML = '<path d="M7 3.75h7l4 4v12.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"/><path d="M14 3.75v4h4M8.5 12h7M8.5 15.5h4"/>';
  const label = document.createElement("span");
  label.textContent = name;
  label.title = name;
  item.append(icon, label);
  documentList.append(item);
  documentEmpty.hidden = true;
  fileCount.textContent = String(uploadedFiles.size);
}

async function uploadFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf")) {
    setUploadMessage("Please choose a PDF file.", "error");
    return;
  }

  setBusy(true);
  dropzone.disabled = true;
  setUploadMessage(`Uploading and indexing ${file.name}...`);
  const body = new FormData();
  body.append("file", file);

  try {
    const response = await fetch("/upload", { method: "POST", body });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "The PDF could not be uploaded.");
    addDocument(file.name);
    setUploadMessage(`${file.name} is ready. Ask a question to get started.`, "success");
    welcome.querySelector(".upload-dropzone").classList.add("has-uploaded");
    showToast("Your document is ready to chat with.");
    questionInput.focus();
  } catch (error) {
    setUploadMessage(error.message || "Upload failed. Please try again.", "error");
  } finally {
    setBusy(false);
    dropzone.disabled = false;
    fileInput.value = "";
  }
}

function appendMessage(role, text, options = {}) {
  const row = document.createElement("article");
  row.className = `message-row ${role}`;
  if (role === "assistant") {
    const avatar = document.createElement("span");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 3.75h7l4 4v12.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"/><path d="M14 3.75v4h4M8.5 12h7"/></svg>';
    row.append(avatar);
  }

  const content = document.createElement("div");
  content.className = "message-body";
  if (!options.typing) {
    const label = document.createElement("p");
    label.className = "message-label";
    label.textContent = role === "user" ? "YOU" : "DOCUMENT AI";
    content.append(label);
  }

  if (options.typing) {
    const indicator = document.createElement("div");
    indicator.className = "typing-indicator";
    indicator.setAttribute("aria-label", "Document AI is thinking");
    indicator.innerHTML = "<span></span><span></span><span></span>";
    content.append(indicator);
  } else {
    const paragraph = document.createElement("p");
    paragraph.className = `message-text${options.error ? " message-error" : ""}`;
    paragraph.textContent = text;
    content.append(paragraph);
  }
  row.append(content);
  messageList.append(row);
  conversation.scrollTop = conversation.scrollHeight;
  return row;
}

async function askQuestion(question) {
  const cleanQuestion = question.trim();
  if (!cleanQuestion || isBusy) return;
  welcome.hidden = true;
  appendMessage("user", cleanQuestion);
  questionInput.value = "";
  resizeInput();
  setBusy(true);
  const pending = appendMessage("assistant", "", { typing: true });

  try {
    const params = new URLSearchParams({ question: cleanQuestion });
    const response = await fetch(`/chatbot?${params.toString()}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "The question could not be answered.");
    pending.remove();
    appendMessage("assistant", result.Ai_Response || "I couldn't find an answer in the uploaded documents.");
  } catch (error) {
    pending.remove();
    appendMessage("assistant", error.message || "Something went wrong. Please try again.", { error: true });
  } finally {
    setBusy(false);
    questionInput.focus();
  }
}

function resizeInput() {
  questionInput.style.height = "auto";
  questionInput.style.height = `${Math.min(questionInput.scrollHeight, 120)}px`;
  sendButton.disabled = isBusy || !questionInput.value.trim();
}

function clearConversation() {
  messageList.replaceChildren();
  welcome.hidden = false;
  questionInput.value = "";
  resizeInput();
  showToast("Conversation cleared.");
}

dropzone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => uploadFile(fileInput.files[0]));
dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("is-dragging");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragging"));
dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropzone.classList.remove("is-dragging");
  uploadFile(event.dataTransfer.files[0]);
});
chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  askQuestion(questionInput.value);
});
questionInput.addEventListener("input", resizeInput);
questionInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});
document.querySelectorAll(".suggestion-card").forEach((button) => {
  button.addEventListener("click", () => {
    questionInput.value = button.dataset.question;
    resizeInput();
    chatForm.requestSubmit();
  });
});
document.querySelector("#new-chat").addEventListener("click", clearConversation);
document.querySelector("#clear-button").addEventListener("click", clearConversation);
document.querySelector("#help-button").addEventListener("click", () => {
  showToast("Upload a PDF, then ask a question about its contents.");
});
document.querySelector("#menu-button").addEventListener("click", () => {
  sidebar.classList.toggle("is-open");
});
document.addEventListener("click", (event) => {
  if (window.innerWidth <= 680 && sidebar.classList.contains("is-open")
      && !sidebar.contains(event.target) && !event.target.closest("#menu-button")) {
    sidebar.classList.remove("is-open");
  }
});

resizeInput();
