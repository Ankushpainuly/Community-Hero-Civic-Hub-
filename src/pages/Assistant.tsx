import React, { useState, useEffect, useRef } from "react";
import { collection, getDocs, limit, query, orderBy } from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import { CivicIssue } from "../types";
import { Bot, Send, Sparkles, User, HelpCircle, Loader } from "lucide-react";
import axios from "axios";
import { handleFirestoreError, OperationType } from "../utils/firebaseError";

interface Message {
  role: "user" | "model";
  text: string;
}

export default function Assistant() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      text: "Hello! I am **CivicAssistant**, your hyperlocal AI helper. I have access to our live city report database.\n\nYou can ask me things like:\n* *How do I earn points for reporting or verifying?*\n* *How does the community verification threshold work?*\n* *Why does my reported issue show Pending?*"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeIssues, setActiveIssues] = useState<CivicIssue[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load active issues as context
    const fetchIssues = async () => {
      try {
        const q = query(collection(db, "issues"), orderBy("createdAt", "desc"), limit(25));
        const snap = await getDocs(q);
        const fetched: CivicIssue[] = [];
        snap.forEach((doc) => {
          fetched.push({ id: doc.id, ...doc.data() } as CivicIssue);
        });
        setActiveIssues(fetched);
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, "issues");
      }
    };
    fetchIssues();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userQuery = input.trim();
    setInput("");
    
    // Add User Message
    const updatedMessages = [...messages, { role: "user" as const, text: userQuery }];
    setMessages(updatedMessages);
    setLoading(true);

    try {
      const response = await axios.post("/api/assistant", {
        message: userQuery,
        chatHistory: updatedMessages.slice(-6), // Send last 3 rounds of conversation
        activeIssues: activeIssues
      });

      setMessages(prev => [...prev, { role: "model", text: response.data.response }]);
    } catch (err: any) {
      console.error("Assistant Error:", err);
      setMessages(prev => [
        ...prev, 
        { 
          role: "model", 
          text: "I'm sorry, I'm having trouble connecting to my civic knowledge base right now. Please ensure your Gemini API Key is configured in settings." 
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    "How does the community verification threshold work?",
    "Why does my reported issue show Pending?",
    "How can I earn points on Community Hero?"
  ];

  const triggerSamplePrompt = (promptText: string) => {
    setInput(promptText);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 h-[85vh] flex flex-col justify-between gap-6 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="w-12 h-12 bg-blue-50 border border-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-sm">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-950 flex items-center gap-1.5 leading-none">
            CivicAssistant
            <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-100">
              <Sparkles className="w-2.5 h-2.5 text-blue-600" /> Gemini Powered
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">Ask questions about city regulations, reported issues, and earn rewards</p>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-grow overflow-y-auto bg-slate-50/50 border border-slate-200/60 rounded-3xl p-5 space-y-4 shadow-inner">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 items-start ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              msg.role === "user" ? "bg-blue-600 text-white" : "bg-white text-blue-600 border border-slate-200/80 shadow-sm"
            }`}>
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble */}
            <div className={`max-w-[75%] p-4 rounded-2xl text-sm leading-relaxed border ${
              msg.role === "user" 
                ? "bg-blue-600 text-white border-blue-500 rounded-tr-none font-medium" 
                : "bg-white text-slate-800 border-slate-100 rounded-tl-none shadow-sm"
            }`}>
              <div className="whitespace-pre-line prose max-w-none">
                {msg.text}
              </div>
            </div>

          </div>
        ))}

        {loading && (
          <div className="flex gap-3 items-start animate-pulse">
            <div className="w-8 h-8 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-blue-600 shrink-0">
              <Loader className="w-4 h-4 animate-spin" />
            </div>
            <div className="max-w-[75%] p-4 bg-white border border-slate-100 rounded-2xl rounded-tl-none text-xs font-semibold text-slate-400 shadow-sm">
              CivicAssistant is thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls & Quick suggestion prompts */}
      <div className="space-y-4">
        {messages.length === 1 && !loading && (
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Suggested Questions</span>
            <div className="flex flex-wrap gap-2">
              {samplePrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => triggerSamplePrompt(prompt)}
                  className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-blue-700 bg-white border border-slate-200 hover:border-blue-200 hover:bg-blue-50 px-3.5 py-2 rounded-xl transition-all cursor-pointer font-medium"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSend} className="flex gap-3">
          <input
            type="text"
            required
            disabled={loading}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your civic question here..."
            className="flex-grow border border-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 bg-white text-slate-800 text-sm rounded-2xl px-4 py-3.5 shadow-sm transition-all"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white p-4.5 rounded-2xl flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-blue-600/15 cursor-pointer shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>

    </div>
  );
}
