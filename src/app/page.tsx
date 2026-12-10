'use client';

import { useMemo, useState } from "react";
import { Bot, Code2, Image as ImageIcon, Video, Search, Settings2, Sparkles, ArrowUp, Paperclip, SlidersHorizontal, ChevronDown, Cpu, ShieldCheck, Menu, Plus, PanelLeftClose, Zap } from "lucide-react";
import { models, categories } from "@/lib/catalog";

type Tab = Exclude<typeof categories[number], "all">;
type CatalogFilter = typeof categories[number];
type Message = { role: "user" | "assistant"; content: string };
type Asset = { kind: "image" | "video"; url: string };

const icons = { text: Bot, code: Code2, image: ImageIcon, video: Video };
const samplePrompts: Record<string,string> = {
  text: "Ask anything. Compare models, explore ideas, or work through a difficult problem.",
  code: "Describe what you want to build, paste code, or ask for a debugging session.",
  image: "A cinematic still of a lone astronaut standing in a field of wildflowers beneath a violet nebula, detailed film lighting",
  video: "A slow cinematic tracking shot through a neon-lit rainy city street at night"
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("text");
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>("all");
  const [query, setQuery] = useState("");
  const [model, setModel] = useState("deepseek/deepseek-v3.2");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [asset, setAsset] = useState<Asset | null>(null);
  const [sidebar, setSidebar] = useState(true);
  const filtered = useMemo(() => models.filter(m => (catalogFilter === "all" || m.type === catalogFilter) && (m.name + m.provider + m.description + m.tags.join(" ")).toLowerCase().includes(query.toLowerCase())), [catalogFilter,query]);
  const activeModels = models.filter(m => m.type === tab && m.availability === "gateway");
  function changeTab(next: Tab) {
    setTab(next);
    const first = models.find(m => m.type === next && m.availability === "gateway");
    if (first) setModel(first.id);
    setNotice("");
  }
  const selected = models.find(m => m.id === model && m.type === tab && m.availability === "gateway") || activeModels[0] || models[0];

  async function send() {
    if (!prompt.trim() || busy) return;
    const text = prompt.trim(); setPrompt(""); setNotice("");
    if (tab === "image" || tab === "video") {
      if (selected.availability !== "gateway") {
        setNotice("This is a self-hosted model entry. Connect a compatible GPU inference endpoint before selecting it for generation.");
        return;
      }
      setBusy(true); setAsset(null);
      try {
        const response = await fetch("/api/media", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:tab,model:selected.id,prompt:text,aspectRatio:"16:9",duration:5})});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Generation failed");
        setAsset({kind:tab,url:data.url || data.dataUrl});
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "Generation failed");
      } finally { setBusy(false); }
      return;
    }
    const next = [...messages, {role:"user" as const,content:text}];
    setMessages(next); setBusy(true);
    try {
      const response = await fetch("/api/chat", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model,messages:next.map(m=>({role:m.role,parts:[{type:"text",text:m.content}]}))})});
      if (!response.ok) { const data = await response.json().catch(()=>({})); throw new Error(data.error || "Request failed"); }
      const reader = response.body?.getReader(); if (!reader) throw new Error("No response stream");
      const decoder = new TextDecoder(); let answer = "";
      setMessages([...next,{role:"assistant",content:""}]);
      while (true) {
        const {done,value} = await reader.read(); if (done) break;
        const chunk = decoder.decode(value,{stream:true});
        for (const line of chunk.split("
")) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6); if (payload === "[DONE]") continue;
          try { const part = JSON.parse(payload); if (part.type === "text-delta") answer += part.delta || ""; } catch {}
        }
        setMessages([...next,{role:"assistant",content:answer}]);
      }
    } catch (e) { setMessages([...next,{role:"assistant",content:`Error: ${e instanceof Error ? e.message : "Unknown error"}`}]); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    {sidebar && <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Sparkles size={19}/></div><div><b>hitboy</b><span>AI LAB</span></div><button className="icon-btn close-side" onClick={()=>setSidebar(false)} aria-label="Close sidebar"><PanelLeftClose size={17}/></button></div>
      <button className="new-chat" onClick={()=>{setMessages([]);setNotice("");changeTab("text")}}><Plus size={17}/> New session <span>⌘ K</span></button>
      <div className="side-label">WORKSPACE</div>
      <nav className="nav">
        {(["text","code","image","video"] as Tab[]).map(k=>{const Icon=icons[k];return <button key={k} className={tab===k?"nav-item active":"nav-item"} onClick={()=>{changeTab(k);setNotice("")}}><Icon size={17}/><span>{k==="text"?"Chat":k==="code"?"Code lab":k==="image"?"Image lab":"Video lab"}</span></button>})}
        <button className="nav-item" onClick={()=>setNotice("Model library is shown in the catalog panel on the right.")}><Cpu size={17}/><span>Model library</span></button>
      </nav>
      <div className="side-label recent-label">RECENT</div>
      <div className="empty-recent">Your sessions will appear here.</div>
      <div className="side-bottom"><div className="profile"><div className="avatar">H</div><div><b>HitBoy</b><span>Personal workspace</span></div><Settings2 size={16}/></div></div>
    </aside>}
    <section className="main">
      <header className="topbar">
        <div className="crumb">{!sidebar && <button className="icon-btn" onClick={()=>setSidebar(true)}><Menu size={18}/></button>}<span>Workspace</span><span className="slash">/</span><b>{tab==="text"?"Chat":tab==="code"?"Code lab":tab==="image"?"Image lab":tab==="video"?"Video lab":"Explore"}</b></div>
        <div className="top-actions"><span className="status-dot"></span><span>Multi-model workspace</span><button className="settings"><Settings2 size={16}/> Settings</button></div>
      </header>
      <div className="content">
        <div className="welcome">
          <div className="eyebrow"><span className="eyebrow-line"></span> YOUR CREATIVE WORKSPACE</div>
          <h1>{tab==="text"?"Think without limits.":tab==="code"?"Build something brilliant.":tab==="image"?"Make your ideas visual.":"Bring your ideas to life."}</h1>
          <p>{tab==="text"?"One workspace. A wide range of models. Find the right intelligence for every task.":tab==="code"?"Explore coding models for architecture, debugging, refactoring and more.":tab==="image"?"Explore image models, styles and workflows in one place.":"Explore open and hosted video generation models in one place."}</p>
        </div>
        <div className="mode-switch">
          {(["text","code","image","video"] as Tab[]).map(k=>{const Icon=icons[k];return <button key={k} className={tab===k?"mode active":"mode"} onClick={()=>{changeTab(k);setNotice("")}}><Icon size={16}/>{k==="text"?"Chat":k==="code"?"Code":k==="image"?"Image": "Video"}</button>})}
        </div>
        <div className="workspace-grid">
          <div className="work-area">
            <div className="composer-card">
              <div className="composer-top"><div className="model-select-wrap"><span className="model-dot"></span><select value={model} onChange={e=>setModel(e.target.value)} aria-label="Select model">{models.filter(m=>m.type===tab && m.availability==="gateway").map(m=><option key={m.id} value={m.id}>{m.name} · {m.provider}</option>)}</select><ChevronDown size={14}/></div><button className="tune"><SlidersHorizontal size={15}/> Parameters</button></div>
              {asset && <div className="generated-asset">{asset.kind==="image" ? <img src={asset.url} alt="Generated artwork"/> : <video src={asset.url} controls playsInline/>}<a href={asset.url} target="_blank" rel="noreferrer">Open generated {asset.kind}</a></div>}
              {messages.length>0 && <div className="messages">{messages.map((m,i)=><div key={i} className={`message ${m.role}`}><div className="message-role">{m.role==="user"?"YOU":"HITBOY AI"}</div><div className="message-content">{m.content || (busy?"Thinking…":"")}</div></div>)}</div>}
              <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}}} placeholder={samplePrompts[tab] || "Start exploring..."} rows={4}/>
              <div className="composer-bottom"><div className="composer-tools"><button className="tool-btn" title="Attach file"><Paperclip size={16}/></button><span className="hint">Shift + Enter for a new line</span></div><button className="send-btn" onClick={send} disabled={busy || !prompt.trim()}>{busy?(tab==="video"?"Generating…":"Working"):"Run"}<ArrowUp size={16}/></button></div>
            </div>
            {notice && <div className="notice">{notice}</div>}
            {messages.length===0 && <div className="suggestions"><div className="section-kicker">TRY SOMETHING</div><div className="suggestion-grid">
              {(tab==="text"?["Explain a complex idea simply","Compare two open-weight models","Help me plan a new project"]:tab==="code"?["Build a REST API with auth","Find a bug in this code","Design a scalable app architecture"]:tab==="image"?["A surreal editorial portrait in soft studio light","An atmospheric fantasy environment","A clean product render on a neutral backdrop"]:["A cinematic drone shot over a coastal city","A macro shot of a flower opening in time-lapse","A moody sci-fi establishing shot"]).map((s,i)=><button key={s} className="suggestion" onClick={()=>setPrompt(s)}><span>{["✳","◈","↗"][i]}</span>{s}</button>)}
            </div></div>}
          </div>
          <aside className="catalog-panel">
            <div className="panel-head"><div><div className="section-kicker">DISCOVER</div><h3>Model library</h3></div><span className="count">{filtered.length} models</span></div>
            <div className="searchbox"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search models..."/></div>
            <div className="filter-row">{(["all","text","code","image","video"] as CatalogFilter[]).map(k=><button key={k} onClick={()=>setCatalogFilter(k)} className={catalogFilter===k?"filter active":"filter"}>{k==="all"?"All":k[0].toUpperCase()+k.slice(1)}</button>)}</div>
            <div className="model-list">{filtered.map(m=>{const Icon=icons[m.type];return <button key={m.id} disabled={m.availability!=="gateway"} className={`model-row ${model===m.id?"chosen":""} ${m.availability!=="gateway"?"model-disabled":""}`} onClick={()=>{if(m.availability==="gateway"){setModel(m.id);setTab(m.type)}}}><div className={`model-icon ${m.type}`}><Icon size={16}/></div><div className="model-info"><b>{m.name}</b><span>{m.provider} · {m.type}</span><small>{m.description}</small><div className="tags">{m.tags.slice(0,2).map(t=><i key={t}>{t}</i>)}{m.availability==="self-host"&&<i className="local-tag">GPU HOST NEEDED</i>}</div></div><span className="model-arrow">↗</span></button>})}</div>
            <div className="panel-foot"><ShieldCheck size={14}/><span>Hosted models are selectable. Self-hosted models need a compatible GPU endpoint and license review.</span></div>
          </aside>
        </div>
        <footer className="footer"><span>HITBOY AI LAB <span className="muted">· PRIVATE WORKSPACE</span></span><span><Zap size={13}/> Built for Vercel + WebGPU</span></footer>
      </div>
    </section>
  </main>;
}
