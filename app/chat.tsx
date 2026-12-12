"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { supabase } from "./supabase";
import Mic from "./mic";
import Photo from "./photo";

type Role = "user" | "assistant";
type Tier = "fast" | "smart";
type Message = { id: string; role: Role; content: string; hadPhoto?: boolean };
type ChatT = { id: string; title: string; messages: Message[]; updatedAt: number };

const STORAGE_KEY = "inkwell-chats-v1";

const STARTERS = [
  "Explain how vaccines work in simple terms",
  "Help me write a polite message asking my landlord to fix the heating",
  "Give me a 3-day beginner workout plan",
  "What's the best way to start learning to code?",
];

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function Icon({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  menu: "M4 6h16M4 12h16M4 18h16",
  plus: "M12 5v14M5 12h14",
  send: "M12 19V5M5 12l7-7 7 7",
  stop: "M7 7h10v10H7z",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
};

export default function Chat() {
  const [chats, setChats] = useState<ChatT[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [ready, setReady] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tier, setTier] = useState<Tier>("fast");
  const [plan, setPlan] = useState<string>("free");
  const [photo, setPhoto] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);

  const active = chats.find((c) => c.id === activeId) ?? null;

  // Load saved chats once.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatT[];
        setChats(parsed);
        setActiveId(parsed[0]?.id ?? null);
      }
    } catch {
      // ignore corrupt storage
    }
    setReady(true);
  }, []);

  // Find out which plan this person is on.
  useEffect(() => {
    supabase.rpc("my_plan").then(({ data }) => {
      if (typeof data === "string") setPlan(data);
    });
  }, []);

  // Save on every change.
  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  }, [chats, ready]);

  // Keep the newest text in view while streaming.
  useEffect(() => {
    const el = threadRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [active?.messages, activeId]);

  // Grow the text box with its content.
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [input]);

  function onThreadScroll() {
    const el = threadRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  function pickTier(t: Tier) {
    if (t === "smart" && plan !== "pro") {
      setError("The Smart model is part of the Pro plan.");
      return;
    }
    setError(null);
    setTier(t);
  }

  function patch(chatId: string, msgId: string, content: string) {
    setChats((prev) =>
      prev.map((c) =>
        c.id !== chatId
          ? c
          : { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, content } : m)) }
      )
    );
  }

  function dropIfEmpty(chatId: string, msgId: string) {
    setChats((prev) =>
      prev.map((c) =>
        c.id !== chatId
          ? c
          : { ...c, messages: c.messages.filter((m) => !(m.id === msgId && m.content === "")) }
      )
    );
  }

  async function send(text: string) {
    const content = text.trim() || (photo ? "What's in this photo?" : "");
    if (!content || busy) return;

    const sentPhoto = photo;
    setError(null);
    setInput("");
    setPhoto(null);
    stickRef.current = true;

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content,
      hadPhoto: Boolean(sentPhoto),
    };
    const botMsg: Message = { id: uid(), role: "assistant", content: "" };

    let chatId = activeId;
    let history: Message[];

    if (!chatId) {
      chatId = uid();
      const created: ChatT = {
        id: chatId,
        title: content.slice(0, 40),
        messages: [userMsg, botMsg],
        updatedAt: Date.now(),
      };
      history = [userMsg];
      setChats((prev) => [created, ...prev]);
      setActiveId(chatId);
    } else {
      const id = chatId;
      history = [...(active?.messages ?? []), userMsg];
      setChats((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, messages: [...c.messages, userMsg, botMsg], updatedAt: Date.now() }
            : c
        )
      );
    }

    const id = chatId;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token ?? "";

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tier,
          image: sentPhoto ?? undefined,
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error((await res.text()) || "The request failed.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        patch(id, botMsg.id, acc);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setError((e as Error).message || "Something went wrong. Try again.");
      }
    } finally {
      dropIfEmpty(id, botMsg.id);
      abortRef.current = null;
      setBusy(false);
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  function newChat() {
    stop();
    setActiveId(null);
    setInput("");
    setPhoto(null);
    setError(null);
    setDrawer(false);
  }

  function openChat(id: string) {
    stop();
    setActiveId(id);
    setError(null);
    setDrawer(false);
    stickRef.current = true;
  }

  function removeChat(id: string) {
    if (id === activeId) stop();
    const next = chats.filter((c) => c.id !== id);
    setChats(next);
    if (id === activeId) setActiveId(next[0]?.id ?? null);
  }

  async function copy(m: Message) {
    try {
      await navigator.clipboard.writeText(m.content);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId((cur) => (cur === m.id ? null : cur)), 1500);
    } catch {
      // clipboard blocked; nothing to do
    }
  }

  const messages = active?.messages ?? [];
  const lastId = messages[messages.length - 1]?.id;

  return (
    <div className="app">
      <header className="topbar">
        <button className="iconbtn" onClick={() => setDrawer(true)} aria-label="Open chats">
          <Icon d={ICONS.menu} />
        </button>
        <span className="brand">Inkwell</span>
        <span className="spacer" />
        <button className="iconbtn" onClick={newChat} aria-label="New chat">
          <Icon d={ICONS.plus} />
        </button>
      </header>

      <div className="thread" ref={threadRef} onScroll={onThreadScroll}>
        {messages.length === 0 ? (
          <div className="empty">
            <h1>What&rsquo;s on your mind?</h1>
            <div className="chips">
              {STARTERS.map((s) => (
                <button key={s} className="chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="msg user">
                <div className="bubble">
                  {m.hadPhoto && (
                    <div style={{ opacity: 0.85, fontSize: "0.85rem", marginBottom: 4 }}>
                      Photo attached
                    </div>
                  )}
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={m.id} className="msg">
                {m.content === "" ? (
                  <span className="typing" role="status" aria-label="Inkwell is typing">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : (
                  <div className="answer">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                )}
                {m.content !== "" && !(busy && m.id === lastId) && (
                  <button className="copy" onClick={() => copy(m)}>
                    {copiedId === m.id ? "Copied" : "Copy"}
                  </button>
                )}
              </div>
            )
          )
        )}
      </div>

      <div className="composer">
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {photo && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt="Attached photo"
              style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 12 }}
            />
            <button
              className="iconbtn small"
              onClick={() => setPhoto(null)}
              aria-label="Remove photo"
            >
              <Icon d="M6 6l12 12M18 6L6 18" size={18} />
            </button>
          </div>
        )}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <div className="tiers" role="group" aria-label="Model" style={{ marginLeft: 0 }}>
            <button
              className={"tier" + (tier === "fast" ? " on" : "")}
              aria-pressed={tier === "fast"}
              onClick={() => pickTier("fast")}
            >
              Fast
            </button>
            <button
              className={"tier" + (tier === "smart" ? " on" : "")}
              aria-pressed={tier === "smart"}
              onClick={() => pickTier("smart")}
            >
              {plan === "pro" ? "Smart" : "Smart · Pro"}
            </button>
          </div>
          <Photo onPick={(d) => setPhoto(d)} onError={(m) => setError(m)} />
        </div>
        <div className="composer-box">
          <textarea
            ref={taRef}
            rows={1}
            value={input}
            placeholder={photo ? "Ask about your photo" : "Message Inkwell"}
            aria-label="Message"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                window.matchMedia("(pointer: fine)").matches
              ) {
                e.preventDefault();
                send(input);
              }
            }}
          />
          <Mic
            onText={(t) => setInput((cur) => (cur ? cur + " " : "") + t)}
            onError={(m) => setError(m)}
          />
          {busy ? (
            <button className="send" onClick={stop} aria-label="Stop">
              <Icon d={ICONS.stop} size={18} />
            </button>
          ) : (
            <button
              className="send"
              onClick={() => send(input)}
              disabled={!input.trim() && !photo}
              aria-label="Send"
            >
              <Icon d={ICONS.send} />
            </button>
          )}
        </div>
        <p className="note">Answers can be wrong. Check anything important.</p>
      </div>

      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      <aside className={"drawer" + (drawer ? " open" : "")} aria-hidden={!drawer}>
        <button className="newchat" onClick={newChat}>
          <Icon d={ICONS.plus} size={18} /> New chat
        </button>
        <nav className="chatlist" aria-label="Your chats">
          {chats.length === 0 && <p className="muted">Your chats will show up here.</p>}
          {chats.map((c) => (
            <div key={c.id} className={"row" + (c.id === activeId ? " current" : "")}>
              <button className="rowmain" onClick={() => openChat(c.id)}>
                {c.title || "New chat"}
              </button>
              <button
                className="iconbtn small"
                onClick={() => removeChat(c.id)}
                aria-label={`Delete chat: ${c.title}`}
              >
                <Icon d={ICONS.trash} size={18} />
              </button>
            </div>
          ))}
        </nav>
        <button className="newchat" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </aside>
    </div>
  );
}