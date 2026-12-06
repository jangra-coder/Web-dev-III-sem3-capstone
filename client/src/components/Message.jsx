// src/components/Message.jsx - green (success) or red (error) message box
// msg = { text: "...", error: true/false } or null
function Message({ msg }) {
  if (!msg) return null;
  return <p className={msg.error ? "message error" : "message success"}>{msg.text}</p>;
}

export default Message;
