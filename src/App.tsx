
import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import "./App.css";

const SOCKET_SERVER_URL = "http://localhost:3000";

function App() {
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [username, setUsername] = useState<string>("");
  const [usernameSet, setUsernameSet] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!usernameSet) return;
    const socket = io(SOCKET_SERVER_URL);
    socketRef.current = socket;

    // Emit user:connect event with username
    socket.emit("user:connect", username);

    socket.on("message", (msg: string) => {
      setMessages((prev) => {
        // Use a callback to access the latest typingUser value
        if (typingUser) {
          setTypingUser(null);
          if (typingTimeout.current) {
            clearTimeout(typingTimeout.current);
            typingTimeout.current = null;
          }
        }
        return [...prev, msg];
      });
    });

    // Listen for user:connect and user:disconnect events
    socket.on("user:connect", (uname?: string) => {
      setMessages((prev) => [...prev, `🔵 ${uname || "A user"} connected`]);
    });
    socket.on("user:disconnect", (uname?: string) => {
      setMessages((prev) => [...prev, `🔴 ${uname || "A user"} disconnected`]);
    });

    // Listen for typing events
    socket.on("user:typing", (uname: string) => {
      if (uname !== username) {
        setTypingUser(uname);
        if (typingTimeout.current) clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => setTypingUser(null), 1500);
      }
    });

    return () => {
      // Emit user:disconnect event before disconnecting
      socket.emit("user:disconnect", username);
      socket.disconnect();
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
    };
    // Only re-run when usernameSet or username changes
  }, [usernameSet, username]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && socketRef.current) {
      socketRef.current.emit("message", `${username}: ${input}`);
      setInput("");
    }
  };

  // Emit typing event when user types
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    if (socketRef.current && usernameSet) {
      socketRef.current.emit("user:typing", username);
    }
  };

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!usernameSet) {
    return (
      <div className="chat-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <form
          onSubmit={e => {
            e.preventDefault();
            if (username.trim()) setUsernameSet(true);
          }}
          style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}
        >
          <div className="chat-header">Enter your username</div>
          <input
            className="chat-input"
            style={{ maxWidth: 220, margin: '32px 0 12px 0', textAlign: 'center' }}
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Your name..."
            autoFocus
          />
          <button className="chat-send-btn" type="submit" style={{ width: 120 }}>Join Chat</button>
        </form>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <div className="chat-header">envoy</div>
      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-message ${msg.startsWith(username + ':') ? 'user' : 'bot'}`}>
            <span>{msg}</span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      {typingUser && (
        <div className="chat-typing-indicator">
          <span>{typingUser} is typing...</span>
        </div>
      )}
      <form className="chat-input-area" onSubmit={sendMessage}>
        <input
          type="text"
          className="chat-input"
          value={input}
          onChange={handleInputChange}
          placeholder="Type your message..."
        />
        <button className="chat-send-btn" type="submit">Send</button>
      </form>
    </div>
  );
}

export default App;
