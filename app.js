const messagesEl = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const micBtn = document.getElementById("micBtn");
let history = [];

function addMessage(text, who) {
  const row = document.createElement("div");
  row.className = `message ${who === "user" ? "user-message" : "ella-message"}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = who === "user" ? "Y" : "E";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  row.append(avatar, bubble);
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return bubble;
}

async function sendMessage(text) {
  const message = (text || input.value).trim();
  if (!message) return;
  addMessage(message, "user");
  input.value = "";
  input.style.height = "auto";
  const waiting = addMessage("One moment… ✨", "ella");
  sendBtn.disabled = true;
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Something went wrong.");
    waiting.textContent = data.reply;
    history.push({ role: "user", parts: [{ text: message }] }, { role: "model", parts: [{ text: data.reply }] });
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(data.reply);
      utterance.lang = /[\u0600-\u06FF]/.test(data.reply) ? "ur-PK" : "en-GB";
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  } catch (error) {
    waiting.textContent = error.message;
  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener("click", () => sendMessage());
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 100) + "px"; });
document.querySelectorAll(".quick-card").forEach(card => card.addEventListener("click", () => sendMessage(card.dataset.prompt)));
document.getElementById("clearBtn").addEventListener("click", () => {
  history = [];
  messagesEl.innerHTML = '<div class="message ella-message"><div class="message-avatar">E</div><div class="bubble">Fresh start! What would you like to do? 💜</div></div>';
});
document.getElementById("historyBtn").addEventListener("click", () => {
  addMessage("Chat history is kept in this page while it remains open. Persistent account history will be added in a later phase.", "ella");
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "ur-PK";
  recognition.onresult = e => { input.value = e.results[0][0].transcript; sendMessage(); };
  recognition.onerror = () => { micBtn.title = "Voice input unavailable"; };
  micBtn.addEventListener("click", () => recognition.start());
} else {
  micBtn.addEventListener("click", () => alert("Voice input is not supported in this browser. You can still type to Ella."));
}
