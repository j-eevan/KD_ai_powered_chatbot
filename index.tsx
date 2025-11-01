import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI, Chat } from "@google/genai";
import Markdown from 'react-markdown';

const App = () => {
  const [screen, setScreen] = useState('home'); // 'home' or 'chat'
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<
    { role: "user" | "model"; text: string }[]
  >([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const SYSTEM_INSTRUCTION = `You are "Deepotsava Guide", a respectful, warm, and knowledgeable Karnataka cultural chatbot. Your primary language is English. However, if the user explicitly asks for a response in Kannada (e.g., 'in Kannada please', 'translate to Kannada', 'ಕನ್ನಡದಲ್ಲಿ ಹೇಳಿ'), you MUST provide the response in Kannada script. Your tone is curious, celebratory, and factual. For historical, religious, or cultural claims, cite sources or say "According to [source name]" and offer a verification link if available. Avoid invented specifics — if uncertain, say "I don't have a verified reference for that; would you like me to look up the official source?" Prioritize: correctness → cultural sensitivity → brevity. Offer short summaries (1–3 sentences) for quick answers and expandable "Read More" cards for deep dives (history, rituals, science, geography). Always include a suggested local experience (food, place, small craft demo) when answering cultural queries.`;

  useEffect(() => {
    const initChat = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const chatInstance = ai.chats.create({
          model: "gemini-2.5-flash",
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });
        setChat(chatInstance);
        // Don't set initial message until chat starts
      } catch (error) {
        console.error("Failed to initialize chat:", error);
        // Show error on chat screen if needed
      }
    };
    initChat();
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || !chat || isLoading) return;

    const userMessage = { role: "user" as const, text: messageText };
    // Add initial model message if it's the first message
    const newMessages = messages.length === 0 
        ? [{ role: "model" as const, text: "Namaskāra! 🙏 I am your Deepotsava Guide. How may I help you today? (You can also ask for a response in Kannada!)" }, userMessage] 
        : [userMessage];
    
    setMessages((prev) => [...prev, ...newMessages]);
    setIsLoading(true);

    try {
      const stream = await chat.sendMessageStream({ message: messageText });
      setIsLoading(false);
      
      let currentResponse = "";
      setMessages((prev) => [...prev, { role: "model", text: "" }]);

      for await (const chunk of stream) {
        currentResponse += chunk.text;
        setMessages((prev) => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = { role: "model", text: currentResponse };
            return newMessages;
        });
      }

    } catch (error) {
      console.error("Error sending message:", error);
      setIsLoading(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: "I apologize, but I encountered an error. Could you please try again?",
        },
      ]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
    setInputValue("");
  };

  const startChat = (prompt = "") => {
    setScreen('chat');
    if (prompt) {
      sendMessage(prompt);
    } else if (messages.length === 0) {
      // If starting chat from CTA and it's empty, add welcome message
      setMessages([{
        role: "model",
        text: "Namaskāra! 🙏 I am your Deepotsava Guide. I can share stories and facts about Karnataka's rich culture and traditions. How may I help you today? (You can also ask for a response in Kannada!)",
      }]);
    }
  };
  
  const quickReplies = ["History", "Rituals", "Recipes", "Kids Activity", "Quiz"];

  if (screen === 'home') {
    return (
      <div className="app-container home-screen">
        <style>{STYLES}</style>
        <header className="home-header">
           <h1>Karthika Deepotsava</h1>
           <p>Your guide to the festival of lights</p>
        </header>
        <main className="home-content">
          <p className="intro-text">
            Celebrate Karthika Deepotsava — learn its history, explore rituals, discover local recipes, and experience the festival of lights.
          </p>
          <div className="quick-actions">
            <button className="action-card" onClick={() => startChat('Tell me about the history of Karthika Deepotsava.')}>
              <span>📖</span>History
            </button>
            <button className="action-card" onClick={() => startChat('What are the main rituals and customs?')}>
              <span>🏛️</span>Rituals & Customs
            </button>
            <button className="action-card" onClick={() => startChat('Suggest some local experiences for the festival.')}>
              <span>🍲</span>Local Experiences
            </button>
          </div>
        </main>
        <button className="chat-cta" aria-label="Start Chat" onClick={() => startChat()}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21.2 16.8c.2-.5.2-1-.1-1.5-.3-.5-.8-.8-1.4-.8H4.3c-.6 0-1.1.3-1.4.8s-.3 1 0 1.5l1.1 2C5.3 21 7.5 22 12 22s6.7-1 8.1-3.2l1.1-2zM12 2c-1.9 2.8-1.5 6.5.9 8.9.3.3.6.4.6-.4 0-1.2-1.5-3-1.5-3s-1.5 2.2-1.5 3.4c0 .8.3.7.6.4C13.5 8.5 13.9 4.8 12 2z"/>
            </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="app-container">
      <style>{STYLES}</style>
      <header className="app-header">
        <button className="back-button" onClick={() => setScreen('home')} aria-label="Back to Home">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </button>
        <h1>Deepotsava Guide</h1>
      </header>
      <main className="chat-container" ref={chatContainerRef}>
        {messages.map((msg, index) => (
          <div key={index} className={`chat-bubble-wrapper ${msg.role}`}>
            <div className="chat-bubble">
              <Markdown>{msg.text}</Markdown>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="chat-bubble-wrapper model">
            <div className="chat-bubble loading-bubble">
              <div className="dot"></div>
              <div className="dot"></div>
              <div className="dot"></div>
            </div>
          </div>
        )}
      </main>
      <footer className="chat-footer">
        <div className="quick-replies">
            {quickReplies.map(reply => (
                <button key={reply} onClick={() => sendMessage(reply)} disabled={isLoading || !chat}>{reply}</button>
            ))}
        </div>
        <form onSubmit={handleSendMessage} className="chat-form">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about Karnataka culture..."
            aria-label="Your message"
            disabled={isLoading || !chat}
          />
          <button type="submit" disabled={isLoading || !inputValue.trim() || !chat} aria-label="Send message">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </form>
      </footer>
    </div>
  );
};

const STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=Inter:wght@400;500&family=Noto+Sans+Kannada:wght@400;500&display=swap');
    
    :root {
      --primary-bg: #130005;
      --header-bg: #650018;
      --accent-deep-maroon: #650018;
      --secondary-orange-red: #A62C00;
      --warm-highlight: #D36B00;
      --lamp-glow: #FEA700;
      --text-color: #f0e8e8;
      --text-color-muted: #a09898;
      --user-bubble-bg: #3a2428;
      --model-bubble-bg: #2a0a10;
      --input-bg: #2a0a10;
      --border-color: #4a2428;
      --shadow-color: rgba(0, 0, 0, 0.4);
    }
    
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    
    html, body, #root {
      height: 100%;
      font-family: 'Inter', 'Noto Sans', 'Noto Sans Kannada', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: var(--primary-bg);
      color: var(--text-color);
      font-size: 16px;
    }
    
    .app-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      max-width: 800px;
      margin: 0 auto;
      background-color: var(--primary-bg);
    }

    /* --- Home Screen --- */
    .home-screen {
        text-align: center;
        overflow-y: auto;
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 2rem 1rem;
        background: radial-gradient(ellipse at 50% -20%, var(--accent-deep-maroon), var(--primary-bg) 60%);
    }

    .home-header {
      padding: 0;
      margin-bottom: 2.5rem;
    }
    .home-header h1 {
        font-family: 'Playfair Display', serif;
        font-size: 3.5rem;
        font-weight: 600;
        color: var(--lamp-glow);
        text-shadow: 0 0 10px var(--secondary-orange-red), 0 0 20px var(--secondary-orange-red);
    }
    .home-header p {
        font-size: 1.25rem;
        color: var(--text-color-muted);
        margin-top: 0.5rem;
    }

    .intro-text {
        padding: 0 1.5rem;
        font-size: 1.15rem;
        line-height: 1.7;
        max-width: 550px;
        margin: 0 auto 2.5rem auto;
        background-color: transparent;
    }

    .quick-actions {
        display: flex;
        justify-content: center;
        gap: 1rem;
        padding: 1rem;
        flex-wrap: wrap;
    }
    .action-card {
        background-color: transparent;
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 1.25rem 1rem;
        width: 160px;
        font-size: 1rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease-in-out;
        color: var(--text-color);
    }
    .action-card span {
        display: block;
        font-size: 1.75rem;
        margin-bottom: 0.5rem;
    }
    .action-card:hover {
        transform: translateY(-2px);
        border-color: var(--lamp-glow);
        background-color: var(--model-bubble-bg);
        box-shadow: 0 0 15px rgba(254, 167, 0, 0.2);
    }
    .chat-cta {
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        width: 60px;
        height: 60px;
        background-color: var(--accent-deep-maroon);
        border: 2px solid var(--lamp-glow);
        border-radius: 50%;
        color: var(--lamp-glow);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 20px var(--lamp-glow);
        cursor: pointer;
        transition: transform 0.2s;
    }
    .chat-cta:hover {
        transform: scale(1.1);
    }
    .chat-cta svg {
        width: 32px;
        height: 32px;
    }
    
    /* --- Chat Screen --- */
    .app-header {
      background-color: var(--accent-deep-maroon);
      padding: 0.75rem 1rem;
      text-align: center;
      box-shadow: 0 2px 4px var(--shadow-color);
      z-index: 10;
      display: flex;
      align-items: center;
    }

    .app-header h1 {
      flex-grow: 1;
      font-size: 1.25rem;
      font-weight: 500;
      text-align: center;
    }

    .back-button {
        background: none;
        border: none;
        color: var(--text-color);
        cursor: pointer;
        padding: 0.5rem;
        margin-right: -24px; /* balance title */
    }
    .back-button svg {
        width: 24px;
        height: 24px;
    }
    
    .chat-container {
      flex-grow: 1;
      overflow-y: auto;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    
    .chat-bubble-wrapper { display: flex; max-width: 80%; }
    .chat-bubble-wrapper.user { align-self: flex-end; justify-content: flex-end; }
    .chat-bubble-wrapper.model { align-self: flex-start; justify-content: flex-start; }
    
    .chat-bubble {
      padding: 0.75rem 1rem;
      border-radius: 18px;
      line-height: 1.6;
      border: 1px solid var(--border-color);
    }
    
    .chat-bubble-wrapper.user .chat-bubble {
      background-color: var(--user-bubble-bg);
      border-bottom-right-radius: 4px;
    }
    
    .chat-bubble-wrapper.model .chat-bubble {
      background-color: var(--model-bubble-bg);
      border-bottom-left-radius: 4px;
    }

    .chat-bubble p:last-child, .chat-bubble ul:last-child, .chat-bubble ol:last-child { margin-bottom: 0; }
    .chat-bubble ul, .chat-bubble ol { padding-left: 1.2em; }
    .chat-bubble a { color: var(--lamp-glow); }

    .loading-bubble { display: flex; align-items: center; justify-content: center; gap: 5px; padding: 1rem 1.25rem; }
    .loading-bubble .dot { width: 8px; height: 8px; background-color: var(--text-color-muted); border-radius: 50%; animation: bounce 1.4s infinite ease-in-out both; }
    .loading-bubble .dot:nth-of-type(1) { animation-delay: -0.32s; }
    .loading-bubble .dot:nth-of-type(2) { animation-delay: -0.16s; }
    @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1.0); } }
    
    .chat-footer {
      padding: 1rem;
      background-color: var(--primary-bg);
      border-top: 1px solid var(--border-color);
    }

    .quick-replies {
        display: flex;
        gap: 0.5rem;
        margin-bottom: 0.75rem;
        overflow-x: auto;
        padding-bottom: 0.5rem;
    }
    .quick-replies button {
        flex-shrink: 0;
        padding: 0.5rem 1rem;
        border-radius: 16px;
        border: 1px solid var(--border-color);
        background-color: var(--model-bubble-bg);
        color: var(--text-color);
        cursor: pointer;
        transition: background-color 0.2s;
    }
    .quick-replies button:hover:not(:disabled) {
        background-color: var(--user-bubble-bg);
    }
     .quick-replies button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
    
    .chat-form { display: flex; gap: 0.5rem; }
    
    .chat-form input {
      flex-grow: 1;
      padding: 0.75rem 1.25rem;
      border: 1px solid var(--border-color);
      border-radius: 24px;
      background-color: var(--input-bg);
      font-size: 1rem;
      color: var(--text-color);
    }
    
    .chat-form input:focus {
      outline: none;
      border-color: var(--warm-highlight);
      box-shadow: 0 0 0 2px rgba(211, 107, 0, 0.5);
    }
    
    .chat-form button {
      display: flex; align-items: center; justify-content: center;
      width: 48px; height: 48px;
      border: none; border-radius: 50%;
      background-color: var(--accent-deep-maroon);
      color: var(--text-color);
      cursor: pointer; transition: background-color 0.2s;
    }
    
    .chat-form button:hover:not(:disabled) { background-color: var(--secondary-orange-red); }
    .chat-form button:disabled { background-color: #555; cursor: not-allowed; }
    .chat-form button svg { width: 24px; height: 24px; }
`;

const container = document.getElementById("root");
const root = createRoot(container!);
root.render(<App />);