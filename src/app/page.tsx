"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Activity, ArrowDownToLine, ArrowUp, Bot, Check, Code2, Cpu, Gauge,
  Image as ImageIcon, LoaderCircle, Search, Settings, ShieldCheck,
  Sparkles, Trash2, Video, X, Zap
} from "lucide-react";
import { models, type ModelEntry, type ModelKind, type SafetyProfile } from "@/lib/catalog";

type ChatMessage = { role: "user" | "assistant"; content: string };
type Tab = ModelKind;
type OutputAsset = { kind: "image" | "video"; url: string; filename: string };
type CustomModel = {
  id: string;
  name: string;
  modelId: string;
  modelUrl: string;
  modelLibUrl: string;
  kind: "text" | "code";
  safety: "standard" | "less-restricted";
  vramMb?: number;
};
type Preferences = {
  temperature: number;
  topP: number;
  maxTokens: number;
  repetitionPenalty: number;
  systemPrompt: string;
  cacheBackend: "cache" | "indexeddb" | "opfs";
  remember: boolean;
};
type ChatRole = "system" | "user" | "assistant";
type ChatCompletionOptions = {
  messages: Array<{ role: ChatRole; content: string }>;
  temperature: number;
  top_p: number;
  max_tokens: number;
  repetition_penalty: number;
  stream: true;
};
type ChatCompletionChunk = { choices?: Array<{ delta?: { content?: string } }> };
type LocalEngine = {
  chat: { completions: { create: (options: ChatCompletionOptions) => Promise<AsyncIterable<ChatCompletionChunk>> } };
};
type ImageLoadResponse = { ok?: boolean; message?: string; backendUsed?: string; data?: { ok?: boolean; message?: string; backendUsed?: string } };
type ImageGenerateResponse = { ok?: boolean; blob?: Blob; message?: string; data?: { ok?: boolean; blob?: Blob; message?: string } };
type ImageClient = {
  detect: () => Promise<{ webgpu: boolean; shaderF16: boolean; wasm: boolean }>;
  load: (model: string, options?: { backendPreference?: string[] }, onProgress?: (event: unknown) => void) => Promise<ImageLoadResponse>;
  unload: () => Promise<void>;
  generate: (params: { prompt: string }, onProgress?: (event: unknown) => void) => { promise: Promise<ImageGenerateResponse>; abort: () => Promise<void> };
  terminate?: () => void;
};
type WebGPUAdapterLike = { features?: { has: (feature: string) => boolean }; limits?: { maxBufferSize?: number } };

const tabs: { id: Tab; label: string; icon: typeof Bot }[] = [
  { id: "text", label: "Chat", icon: Bot },
  { id: "code", label: "Code", icon: Code2 },
  { id: "image", label: "Image", icon: ImageIcon },
  { id: "video", label: "Video", icon: Video }
];
const defaultPreferences: Preferences = {
  temperature: 0.7,
  topP: 0.9,
  maxTokens: 512,
  repetitionPenalty: 1.05,
  systemPrompt: "You are HitBoy AI, a helpful, direct assistant. Be accurate, explain uncertainty, and follow the user's requested format.",
  cacheBackend: "cache",
  remember: false
};

function formatProgress(value: unknown): string {
  if (!value) return "Working locally…";
  if (typeof value === "string") return value;
  const details = typeof value === "object" ? value as Record<string, unknown> : {};
  const label = [details.text, details.message, details.status, details.phase]
    .find((item): item is string => typeof item === "string") || "Loading model";
  const progress = typeof details.progress === "number" ? details.progress : typeof details.pct === "number" ? details.pct : null;
  const percent = progress === null ? null : progress <= 1 ? progress * 100 : progress;
  return percent === null ? label : `${label} · ${Math.round(percent)}%`;
}

function safetyLabel(profile: SafetyProfile): string {
  if (profile === "less-restricted") return "LESS-RESTRICTED FINE-TUNE";
  if (profile === "standard") return "STANDARD INSTRUCT";
  return "POLICY / BEHAVIOUR VARIES";
}

async function blobToImage(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob);
}

async function renderStoryboardVideo(frames: Blob[], onProgress: (message: string) => void): Promise<Blob> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("This browser cannot record a local WebM video. Try the latest Chrome or Edge.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a video canvas.");
  const bitmaps = await Promise.all(frames.map(blobToImage));
  const stream = canvas.captureStream(24);
  const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  const durationMs = Math.max(6000, frames.length * 1800);

  return await new Promise<Blob>((resolve, reject) => {
    let animationFrame = 0;
    let startedAt = 0;
    recorder.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data); };
    recorder.onerror = () => reject(new Error("The browser video recorder failed."));
    recorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      bitmaps.forEach(bitmap => bitmap.close());
      if (animationFrame) cancelAnimationFrame(animationFrame);
      const output = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      if (output.size === 0) reject(new Error("The browser produced an empty video file."));
      else resolve(output);
    };

    const draw = (timestamp: number) => {
      if (!startedAt) startedAt = timestamp;
      const elapsed = timestamp - startedAt;
      const clipProgress = Math.min(1, elapsed / durationMs);
      const framePosition = clipProgress * bitmaps.length;
      const frameIndex = Math.min(bitmaps.length - 1, Math.floor(framePosition));
      const localProgress = framePosition - frameIndex;
      const current = bitmaps[frameIndex];
      const next = bitmaps[Math.min(bitmaps.length - 1, frameIndex + 1)];

      const drawCover = (bitmap: ImageBitmap, alpha: number, zoom: number, drift: number) => {
        const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height) * zoom;
        const width = bitmap.width * scale;
        const height = bitmap.height * scale;
        const x = (canvas.width - width) / 2 + drift;
        const y = (canvas.height - height) / 2;
        context.globalAlpha = alpha;
        context.drawImage(bitmap, x, y, width, height);
      };

      context.fillStyle = "#05070a";
      context.fillRect(0, 0, canvas.width, canvas.height);
      const zoom = 1.02 + localProgress * 0.055;
      const drift = Math.sin(localProgress * Math.PI) * 9;
      drawCover(current, 1, zoom, drift);
      if (frameIndex < bitmaps.length - 1 && localProgress > 0.78) {
        drawCover(next, (localProgress - 0.78) / 0.22, 1.02, -drift);
      }
      context.globalAlpha = 1;

      if (elapsed >= durationMs) {
        onProgress("Finalizing local WebM clip…");
        recorder.stop();
        return;
      }
      if (Math.floor(elapsed / 1000) !== Math.floor((elapsed - 1000 / 24) / 1000)) {
        onProgress(`Compositing video · ${Math.round(clipProgress * 100)}%`);
      }
      animationFrame = requestAnimationFrame(draw);
    };

    recorder.start(250);
    animationFrame = requestAnimationFrame(draw);
  });
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("text");
  const [modelId, setModelId] = useState(models[0].id);
  const [search, setSearch] = useState("");
  const [safetyFilter, setSafetyFilter] = useState<"all" | "standard" | "less-restricted">("all");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [gpu, setGpu] = useState<{ state: "checking" | "ready" | "unavailable"; shaderF16: boolean; maxBufferMb?: number }>({ state: "checking", shaderF16: false });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [externalStudioOpen, setExternalStudioOpen] = useState(false);
  const [customModelOpen, setCustomModelOpen] = useState(false);
  const [customError, setCustomError] = useState("");
  const [customModels, setCustomModels] = useState<CustomModel[]>([]);
  const [customModelsLoaded, setCustomModelsLoaded] = useState(false);
  const [customDraft, setCustomDraft] = useState({ name: "", modelId: "", modelUrl: "", modelLibUrl: "", kind: "text" as "text" | "code", safety: "less-restricted" as "standard" | "less-restricted", vramMb: "" });
  const [preferences, setPreferences] = useState<Preferences>(() => {
    if (typeof window === "undefined") return defaultPreferences;
    try {
      const stored = localStorage.getItem("hitboy-ai-lab-v1-settings");
      return stored ? { ...defaultPreferences, ...JSON.parse(stored), remember: true } : defaultPreferences;
    } catch {
      return defaultPreferences;
    }
  });
  const [asset, setAsset] = useState<OutputAsset | null>(null);
  const engineRef = useRef<LocalEngine | null>(null);
  const llmWorkerRef = useRef<Worker | null>(null);
  const loadedTextModelRef = useRef("");
  const imageClientRef = useRef<ImageClient | null>(null);
  const loadedImageModelRef = useRef("");
  const assetUrlRef = useRef<string | null>(null);

  const allModels = useMemo<ModelEntry[]>(() => [
    ...models,
    ...customModels.map(model => ({
      id: model.id, name: model.name, publisher: "Custom MLC model", family: "Custom",
      kind: model.kind, size: model.vramMb ? `~${(model.vramMb / 1024).toFixed(1)} GB VRAM` : "Custom MLC",
      vramMb: model.vramMb, status: "ready" as const, engine: "webllm" as const,
      runtimeId: model.modelId, safety: model.safety, description: "User-registered MLC model. Runs in the browser using the supplied model repository and WebGPU WASM library.",
      tags: ["custom", "local WebGPU", model.safety === "less-restricted" ? "less restrictive" : "standard"]
    }))
  ], [customModels]);
  const selected = allModels.find(model => model.id === modelId) || allModels[0];
  const visibleModels = useMemo(() => allModels.filter(model => {
    if (model.kind !== tab) return false;
    if (safetyFilter === "standard" && model.safety !== "standard") return false;
    if (safetyFilter === "less-restricted" && model.safety !== "less-restricted") return false;
    const haystack = `${model.name} ${model.publisher} ${model.family} ${model.tags.join(" ")}`.toLowerCase();
    return haystack.includes(search.toLowerCase());
  }), [allModels, tab, safetyFilter, search]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const gpuApi = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<WebGPUAdapterLike | null> } }).gpu;
        const adapter = gpuApi ? await gpuApi.requestAdapter() : null;
        if (!active) return;
        setGpu({
          state: adapter ? "ready" : "unavailable",
          shaderF16: Boolean(adapter?.features?.has?.("shader-f16")),
          maxBufferMb: adapter?.limits?.maxBufferSize ? Math.round(adapter.limits.maxBufferSize / 1024 / 1024) : undefined
        });
      } catch {
        if (active) setGpu({ state: "unavailable", shaderF16: false });
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (preferences.remember) localStorage.setItem("hitboy-ai-lab-v1-settings", JSON.stringify(preferences));
    else localStorage.removeItem("hitboy-ai-lab-v1-settings");
  }, [preferences]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("hitboy-ai-lab-v1-custom-models") || "[]");
      if (Array.isArray(saved)) setCustomModels(saved);
    } catch { /* Ignore invalid local model metadata. */ }
    setCustomModelsLoaded(true);
  }, []);

  useEffect(() => {
    if (customModelsLoaded) localStorage.setItem("hitboy-ai-lab-v1-custom-models", JSON.stringify(customModels));
  }, [customModels, customModelsLoaded]);

  useEffect(() => () => {
    llmWorkerRef.current?.terminate();
    imageClientRef.current?.terminate?.();
    if (assetUrlRef.current) URL.revokeObjectURL(assetUrlRef.current);
  }, []);

  function clearOutput() {
    if (assetUrlRef.current) URL.revokeObjectURL(assetUrlRef.current);
    assetUrlRef.current = null;
    setAsset(null);
  }

  function setOutput(blob: Blob, kind: "image" | "video") {
    if (assetUrlRef.current) URL.revokeObjectURL(assetUrlRef.current);
    const url = URL.createObjectURL(blob);
    assetUrlRef.current = url;
    setAsset({ kind, url, filename: `hitboy-ai-lab-${Date.now()}.${kind === "image" ? "png" : "webm"}` });
  }

  function selectTab(next: Tab) {
    setExternalStudioOpen(false);
    clearOutput();
    setMessages([]);
    setTab(next);
    setSearch("");
    setSafetyFilter("all");
    setError("");
    setProgress("");
    const first = models.find(model => model.kind === next);
    if (first) setModelId(first.id);
  }

  async function ensureTextEngine(model: ModelEntry): Promise<LocalEngine> {
    if (!model.runtimeId || model.engine !== "webllm") throw new Error("This entry is not a runnable WebLLM model yet.");
    if (gpu.state !== "ready") throw new Error("WebGPU is not available. Use an up-to-date Chrome or Edge browser with hardware acceleration enabled.");
    if (engineRef.current && loadedTextModelRef.current === model.runtimeId) return engineRef.current;

    llmWorkerRef.current?.terminate();
    engineRef.current = null;
    loadedTextModelRef.current = "";
    setProgress(`Preparing ${model.name}…`);

    const webllm = await import("@mlc-ai/web-llm");
    const prebuiltRecord = webllm.prebuiltAppConfig.model_list.find(record => record.model_id === model.runtimeId);
    const custom = customModels.find(record => record.modelId === model.runtimeId);
    if (!prebuiltRecord && !custom) throw new Error(`${model.name} is not included in the installed WebLLM registry. Add it as a custom MLC model with a compatible model repository and WebGPU WASM library.`);
    if (prebuiltRecord?.required_features?.includes("shader-f16") && !gpu.shaderF16) {
      throw new Error(`${model.name} requires the WebGPU shader-f16 feature, which this GPU/browser does not expose. Choose a compatible model variant or another device.`);
    }
    const baseIds = new Set(webllm.prebuiltAppConfig.model_list.map(record => record.model_id));
    const customRecords = customModels.filter(record => !baseIds.has(record.modelId)).map(record => ({
      model: record.modelUrl,
      model_id: record.modelId,
      model_lib: record.modelLibUrl,
      vram_required_MB: record.vramMb || 4096,
      low_resource_required: false,
      overrides: { context_window_size: 4096 }
    }));

    const worker = new Worker(new URL("../workers/webllm.worker.ts", import.meta.url), { type: "module" });
    llmWorkerRef.current = worker;
    try {
      const engine = await webllm.CreateWebWorkerMLCEngine(worker, model.runtimeId, {
        appConfig: { ...webllm.prebuiltAppConfig, model_list: [...webllm.prebuiltAppConfig.model_list, ...customRecords], cacheBackend: preferences.cacheBackend },
        initProgressCallback: (report: unknown) => setProgress(formatProgress(report))
      });
      engineRef.current = engine as unknown as LocalEngine;
      loadedTextModelRef.current = model.runtimeId;
      setProgress(`${model.name} loaded in browser memory. Model files are cached locally.`);
      return engineRef.current;
    } catch (cause) {
      worker.terminate();
      if (llmWorkerRef.current === worker) llmWorkerRef.current = null;
      throw cause;
    }
  }

  async function ensureImageClient(modelRuntimeId: string): Promise<ImageClient> {
    if (gpu.state !== "ready") throw new Error("WebGPU is unavailable in this browser or GPU driver.");
    if (!imageClientRef.current) {
      const library = await import("web-txt2img");
      imageClientRef.current = library.Txt2ImgWorkerClient.createDefault() as unknown as ImageClient;
    }
    const client = imageClientRef.current;
    const capabilities = await client.detect();
    if (!capabilities.webgpu) throw new Error("The image runtime could not detect a usable WebGPU backend.");
    if (loadedImageModelRef.current !== modelRuntimeId) {
      if (loadedImageModelRef.current) await client.unload();
      setProgress(`Loading ${modelRuntimeId}. First download can be large; later runs use browser cache.`);
      const result = await client.load(modelRuntimeId, { backendPreference: ["webgpu"] }, event => setProgress(formatProgress(event)));
      const loadResult = result?.data ?? result;
      if (!loadResult?.ok) throw new Error(loadResult?.message || "The selected image model could not load on WebGPU.");
      loadedImageModelRef.current = modelRuntimeId;
      setProgress(`${modelRuntimeId} loaded locally with ${loadResult.backendUsed || "WebGPU"}.`);
    }
    return client;
  }

  async function generateStill(promptText: string, modelRuntimeId: string): Promise<Blob> {
    const client = await ensureImageClient(modelRuntimeId);
    const generated = client.generate({ prompt: promptText }, event => setProgress(formatProgress(event)));
    const raw = await generated.promise;
    const result = raw?.data ?? raw;
    if (!result?.ok || !(result.blob instanceof Blob)) throw new Error(result?.message || "The image model did not return an image.");
    return result.blob;
  }

  async function runText(promptText: string) {
    const nextMessages = [...messages, { role: "user" as const, content: promptText }];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    const engine = await ensureTextEngine(selected);
    const system = tab === "code"
      ? `${preferences.systemPrompt}\nYou are operating in Code Lab. Prioritize correct, runnable code, explain important assumptions, and use fenced code blocks.`
      : preferences.systemPrompt;
    const stream = await engine.chat.completions.create({
      messages: [
        { role: "system", content: system },
        ...nextMessages.map(message => ({ role: message.role, content: message.content }))
      ],
      temperature: preferences.temperature,
      top_p: preferences.topP,
      max_tokens: preferences.maxTokens,
      repetition_penalty: preferences.repetitionPenalty,
      stream: true
    });
    let answer = "";
    for await (const chunk of stream) {
      answer += chunk.choices?.[0]?.delta?.content || "";
      setMessages([...nextMessages, { role: "assistant", content: answer }]);
    }
    if (!answer.trim()) setMessages([...nextMessages, { role: "assistant", content: "The model returned an empty response." }]);
    setProgress("Response generated locally on your device.");
  }

  async function runImage(promptText: string) {
    if (selected.status !== "ready" || selected.engine !== "web-txt2img" || !selected.runtimeId) {
      throw new Error(`${selected.name} is in the model library, but it does not have a verified browser WebGPU runtime in v1.`);
    }
    const image = await generateStill(promptText, selected.runtimeId);
    setOutput(image, "image");
    setProgress("Image generated locally. No inference server was used.");
  }

  async function runVideo(promptText: string) {
    if (selected.id !== "local-storyboard-video") {
      throw new Error(`${selected.name} is catalogued for future support, but it does not have a browser-ready WebGPU video runtime in v1.`);
    }
    const imageModel = models.find(model => model.id === "janus-pro-1b");
    if (!imageModel?.runtimeId) throw new Error("The local Janus Pro frame model is missing from the catalog.");
    const shotPrompts = [
      `${promptText}. cinematic wide establishing shot, opening frame, consistent art direction, no text`,
      `${promptText}. medium shot, same scene and visual style, subject slightly closer, cinematic composition, no text`,
      `${promptText}. close-up action detail, same scene and visual style, cinematic lighting, no text`,
      `${promptText}. final wide hero shot, same scene and visual style, cinematic ending frame, no text`
    ];
    const frames: Blob[] = [];
    for (let index = 0; index < shotPrompts.length; index += 1) {
      setProgress(`Generating Janus Pro storyboard frame ${index + 1}/${shotPrompts.length} locally…`);
      frames.push(await generateStill(shotPrompts[index], imageModel.runtimeId));
    }
    const video = await renderStoryboardVideo(frames, setProgress);
    setOutput(video, "video");
    setProgress("Local WebM clip created from AI-generated keyframes.");
  }

  async function run() {
    const text = prompt.trim();
    if (!text || busy) return;
    setPrompt("");
    setError("");
    setBusy(true);
    try {
      if (selected.status !== "ready") throw new Error(`${selected.name} is a future model target. Its browser WebGPU conversion is not included in v1, so it is not marked as runnable.`);
      if (tab === "text" || tab === "code") await runText(text);
      else if (tab === "image") await runImage(text);
      else await runVideo(text);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Local generation failed.";
      setError(message);
      setProgress("");
      if (tab === "text" || tab === "code") {
        setMessages(current => {
          const withoutEmptyAssistant = current.filter((item, index) => !(item.role === "assistant" && item.content === "" && index === current.length - 1));
          return [...withoutEmptyAssistant, { role: "assistant", content: `Error: ${message}` }];
        });
      }
    } finally {
      setBusy(false);
    }
  }

  function unloadModels() {
    llmWorkerRef.current?.terminate();
    llmWorkerRef.current = null;
    engineRef.current = null;
    loadedTextModelRef.current = "";
    if (imageClientRef.current && loadedImageModelRef.current) {
      void imageClientRef.current.unload().catch(() => undefined);
    }
    loadedImageModelRef.current = "";
    setProgress("Models unloaded from active workers. Browser cache is retained for faster future loading.");
  }

  function resetPreferences() {
    setPreferences({ ...defaultPreferences, remember: false });
  }

  function addCustomModel() {
    const name = customDraft.name.trim();
    const modelId = customDraft.modelId.trim();
    const modelUrl = customDraft.modelUrl.trim();
    const modelLibUrl = customDraft.modelLibUrl.trim();
    if (!name || !modelId || !modelUrl || !modelLibUrl) {
      setCustomError("Fill in the model name, model ID, model repository URL and model WASM library URL.");
      return;
    }
    if (models.some(model => model.runtimeId === modelId)) {
      setCustomError("That model ID is already included in the built-in registry.");
      return;
    }
    const vramValue = customDraft.vramMb.trim() ? Number(customDraft.vramMb) : undefined;
    if (vramValue !== undefined && (!Number.isFinite(vramValue) || vramValue < 256)) {
      setCustomError("Estimated VRAM must be a number of at least 256 MB.");
      return;
    }
    try {
      const repo = new URL(modelUrl);
      const library = new URL(modelLibUrl);
      if (repo.protocol !== "https:" || library.protocol !== "https:") throw new Error("Use HTTPS URLs for public model artifacts.");
      if (!library.pathname.toLowerCase().endsWith(".wasm")) throw new Error("The model library URL must point directly to a WebGPU .wasm file.");
      const custom: CustomModel = {
        id: `custom-${Date.now()}`, name, modelId, modelUrl: repo.toString().replace(/\/$/, ""),
        modelLibUrl: library.toString(), kind: customDraft.kind, safety: customDraft.safety,
        vramMb: vramValue
      };
      setCustomModels(current => [...current.filter(item => item.modelId !== modelId), custom]);
      setTab(custom.kind);
      setModelId(custom.id);
      setCustomModelOpen(false);
      setCustomError("");
      setCustomDraft({ name: "", modelId: "", modelUrl: "", modelLibUrl: "", kind: "text", safety: "less-restricted", vramMb: "" });
      setProgress("Custom MLC model registered in this browser. It will download its model files when you first run it.");
    } catch (cause) {
      setCustomError(cause instanceof Error ? cause.message : "Invalid model URL.");
    }
  }

  const currentTab = tabs.find(item => item.id === tab);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Sparkles size={19} /></div><div><b>hitboy</b><span>AI LAB</span></div></div>
        <button className="new-session" onClick={() => { setMessages([]); clearOutput(); setError(""); setProgress(""); }}><span>＋ New session</span><kbd>Ctrl K</kbd></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list">{tabs.map(item => {
          const Icon = item.icon;
          return <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => selectTab(item.id)}><Icon size={17} />{item.label}</button>;
        })}</nav>
        <div className="nav-label">PREFERENCES</div>
        <button className="nav-item" onClick={() => setSettingsOpen(true)}><Settings size={17} /> Settings</button>
        <button className="nav-item" onClick={() => { setCustomError(""); setCustomModelOpen(true); }}><Cpu size={17} /> Add MLC model</button>
        <button className="nav-item" onClick={unloadModels}><Zap size={17} /> Unload models</button>
        <div className="sidebar-bottom">
          <div className="gpu-status"><span className={gpu.state === "ready" ? "status-dot" : "status-dot off"} />
            <div><b>{gpu.state === "ready" ? "WebGPU available" : gpu.state === "checking" ? "Checking GPU…" : "WebGPU unavailable"}</b>
              <small>{gpu.state === "ready" ? `${gpu.shaderF16 ? "FP16 shaders" : "Standard shaders"}${gpu.maxBufferMb ? ` · ${gpu.maxBufferMb} MB max buffer` : ""}` : "Use a supported browser / driver"}</small></div>
          </div>
          <div className="profile"><div className="avatar">H</div><div><b>HitBoy</b><small>Private local workspace</small></div><ShieldCheck size={16} /></div>
        </div>
      </aside>

      <section className="main">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{currentTab?.label} Lab</b></div>
          <div className="topbar-right"><span><ShieldCheck size={14} /> Local inference only</span><button className="settings-button" onClick={() => setSettingsOpen(true)}><Settings size={15} /> Settings</button></div>
        </header>
        <div className="page-content">
          <section className="hero"><div className="eyebrow"><i /> HITBOY AI LAB · V1.0</div>
            <h1>{tab === "text" ? "Your models. Your machine." : tab === "code" ? "Build with local intelligence." : tab === "image" ? "Create images on your GPU." : "Generate video on your GPU."}</h1>
            <p>Browser-local AI powered by WebGPU. No API keys, no .env files, no hosted inference. Model files download once and stay cached by your browser.</p>
          </section>
          <div className="tabs">{tabs.map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={tab === item.id ? "tab active" : "tab"} onClick={() => selectTab(item.id)}><Icon size={16} />{item.label}</button>;
          })}</div>

          <div className="workspace">
            <section className="work-area">
              <div className="active-model"><div className="active-model-icon"><Cpu size={18} /></div>
                <div className="active-model-info"><small>SELECTED MODEL</small><b>{selected.name}</b><span>{selected.publisher} · {selected.size}{selected.vramMb ? ` · ~${(selected.vramMb / 1024).toFixed(1)} GB VRAM` : ""}</span></div>
                {selected.engine === "external-browser" ? <button className="launch-studio-button" onClick={() => setExternalStudioOpen(true)}>Open local studio ↗</button> : <span className={selected.status === "ready" ? "pill-ready" : "pill-experimental"}>{selected.status === "ready" ? "BROWSER READY" : "CONVERSION NEEDED"}</span>}
              </div>

              {selected.engine === "external-browser" && selected.runtimeId && <div className="external-studio-card">
                {!externalStudioOpen ? <>
                  <div className="external-studio-icon"><Zap size={20} /></div>
                  <h3>{selected.name}</h3>
                  <p>This model runs in a separate browser-local studio. The studio UI is hosted externally, but prompts and model inference run in your browser on your GPU. Model weights download directly and are cached by that studio.</p>
                  <div className="external-studio-actions"><button onClick={() => setExternalStudioOpen(true)}>Embed studio <ArrowUp size={14} /></button><a href={selected.runtimeId} target="_blank" rel="noreferrer">Open standalone ↗</a></div>
                </> : <>
                  <div className="external-studio-header"><div><b>{selected.name}</b><small>External UI · browser-local inference</small></div><div><a href={selected.runtimeId} target="_blank" rel="noreferrer">Open standalone ↗</a><button onClick={() => setExternalStudioOpen(false)}><X size={15} /> Close</button></div></div>
                  <iframe className="external-studio-frame" src={selected.runtimeId} title={selected.name} loading="lazy" allow="webgpu; fullscreen; clipboard-read; clipboard-write" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                  <p className="external-studio-fallback">If the embedded studio is blocked by browser frame or GPU permissions, <a href={selected.runtimeId} target="_blank" rel="noreferrer">open it in a new tab</a>.</p>
                </>}
              </div>}

              {selected.engine !== "external-browser" && (tab === "text" || tab === "code") && <>
                <div className="conversation">{messages.length === 0 ? <div className="conversation-empty"><Bot size={21} /><b>Your local session is ready</b><span>Choose a model, load it with your first prompt, and chat privately in this browser.</span></div> : messages.map((message, index) => <article key={`${index}-${message.role}`} className={`message ${message.role}`}><small>{message.role === "user" ? "YOU" : "HITBOY AI"}</small><p>{message.content || (busy ? "Generating…" : "")}</p></article>)}</div>
              </>}

              {selected.engine !== "external-browser" && <div className="composer"><textarea rows={tab === "text" || tab === "code" ? 4 : 3} value={prompt} onChange={event => setPrompt(event.target.value)}
                onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void run(); } }}
                placeholder={tab === "code" ? "Ask a coding question, generate a function, or debug a snippet…" : tab === "image" ? "Describe the image you want to generate…" : tab === "video" ? "Describe a scene for your local AI storyboard clip…" : "Message your local model…"} />
                <div className="composer-footer"><span>Shift + Enter for a new line</span><button onClick={() => void run()} disabled={busy || !prompt.trim() || gpu.state === "checking"}>{busy ? <><LoaderCircle className="spin" size={14} /> Working…</> : <>Run locally <ArrowUp size={15} /></>}</button></div>
              </div>}

              {selected.engine !== "external-browser" && progress && <div className="progress"><Activity size={14} />{progress}</div>}
              {selected.engine !== "external-browser" && error && <div className="error-box">{error}</div>}
              {asset && <div className="generated-output">{asset.kind === "image" ? <Image src={asset.url} alt="Generated locally" width={512} height={512} unoptimized /> : <video src={asset.url} controls playsInline />}
                <div className="output-footer"><span>{asset.kind === "image" ? "Generated image" : "Locally assembled WebM video"}</span><a href={asset.url} download={asset.filename}><ArrowDownToLine size={14} /> Download {asset.kind === "image" ? "PNG" : "WebM"}</a></div>
              </div>}

              {selected.engine !== "external-browser" && tab === "image" && <div className="info-box"><ImageIcon size={19} /><div><b>Browser-ready image models</b><p>Janus Pro 1B runs locally through WebGPU. The Browser Image Studio offers additional local FLUX.2 klein, SDXL and Stable Diffusion workflows. Pony, NoobAI and Animagine are listed as conversion targets in the built-in runtime. Model-level safety behaviour varies; the app does not add a universal image safety filter.</p></div></div>}
              {selected.engine !== "external-browser" && tab === "video" && <div className="info-box"><Video size={19} /><div><b>Local video generation options</b><p>Open the Browser Video Studio for native local LTX-Video 2B and Wan 2.2 TI2V-5B generation. The built-in storyboard option uses Janus Pro keyframes and Canvas to make a WebM clip; it is a compositor, not a temporal video diffusion model. Larger video models need substantial GPU memory.</p></div></div>}

              {selected.engine !== "external-browser" && (tab === "text" || tab === "code") && messages.length === 0 && <div className="quick-start"><small>QUICK START</small><div>{(tab === "code" ? ["Write a TypeScript debounce function", "Debug a Python traceback", "Design a small REST API"] : ["Explain WebGPU in simple terms", "Give me five unusual project ideas", "Compare Qwen and Hermes"]).map(value => <button key={value} onClick={() => setPrompt(value)}>{value}<span>↗</span></button>)}</div></div>}
            </section>

            <aside className="model-panel">
              <div className="panel-heading"><div><small>MODEL EXPLORER</small><h2>Local model library</h2></div><button className="add-model-button" onClick={() => { setCustomError(""); setCustomModelOpen(true); }}>+ Custom</button><span>{visibleModels.length}</span></div>
              <label className="search-box"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search models…" /></label>
              <div className="safety-filters"><button className={safetyFilter === "all" ? "active" : ""} onClick={() => setSafetyFilter("all")}>All</button><button className={safetyFilter === "standard" ? "active" : ""} onClick={() => setSafetyFilter("standard")}>Standard</button><button className={safetyFilter === "less-restricted" ? "active" : ""} onClick={() => setSafetyFilter("less-restricted")}>Less-restricted</button></div>
              <div className="model-list">{visibleModels.map(model => {
                const Icon = model.kind === "text" ? Bot : model.kind === "code" ? Code2 : model.kind === "image" ? ImageIcon : Video;
                return <button key={model.id} className={modelId === model.id ? "model-card selected" : "model-card"} onClick={() => { setModelId(model.id); setExternalStudioOpen(false); clearOutput(); setError(""); setProgress(""); }}>
                  <div className={`model-icon ${model.kind}`}><Icon size={16} /></div>
                  <div className="model-details"><b>{model.name}</b><small>{model.publisher} · {model.size}</small><p>{model.description}</p>
                    <div className="chips"><i className={model.safety === "less-restricted" ? "uncensored" : ""}>{safetyLabel(model.safety)}</i><i className={model.status === "ready" ? "" : "experimental"}>{model.engine === "external-browser" ? "EXTERNAL BROWSER STUDIO" : model.status === "ready" ? "WEBGPU PATH" : "NOT RUNNABLE YET"}</i></div>
                  </div>
                </button>;
              })}</div>
              <div className="panel-note"><ShieldCheck size={14} />Model files are fetched from public model repositories, but prompts and inference stay on this device. Check each model&apos;s license and model card.</div>
            </aside>
          </div>
          <footer className="footer"><span>HITBOY AI LAB · V1.0 · LOCAL FIRST</span><span><Gauge size={13} /> {gpu.state === "ready" ? "WebGPU detected" : gpu.state === "checking" ? "Checking WebGPU" : "WebGPU unavailable"}</span></footer>
        </div>
      </section>

      {customModelOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setCustomModelOpen(false); }}>
        <section className="settings-modal custom-model-modal"><header><div><small>ADVANCED MODEL REGISTRY</small><h2>Add a custom MLC model</h2></div><button className="icon-button" onClick={() => setCustomModelOpen(false)} aria-label="Close custom model dialog"><X size={18} /></button></header>
          <div className="settings-content">
            <p className="custom-model-intro">Register your own MLC-compiled model, including Qwen Abliterated or Dolphin conversions. This needs MLC model artifacts plus a compatible WebGPU WASM library. GGUF and raw Safetensors files cannot be loaded directly by WebLLM.</p>
            <div className="setting-group"><label>Display name</label><input value={customDraft.name} onChange={event => setCustomDraft({ ...customDraft, name: event.target.value })} placeholder="Qwen 3 Abliterated 4B" /></div>
            <div className="setting-group"><label>MLC model ID</label><input value={customDraft.modelId} onChange={event => setCustomDraft({ ...customDraft, modelId: event.target.value })} placeholder="My-Qwen-Abliterated-4B-q4f16_1-MLC" /></div>
            <div className="setting-group"><label>Model repository URL</label><input value={customDraft.modelUrl} onChange={event => setCustomDraft({ ...customDraft, modelUrl: event.target.value })} placeholder="https://huggingface.co/your-name/your-mlc-model" /></div>
            <div className="setting-group"><label>WebGPU model library URL (.wasm)</label><input value={customDraft.modelLibUrl} onChange={event => setCustomDraft({ ...customDraft, modelLibUrl: event.target.value })} placeholder="https://your-domain/model_lib.wasm" /></div>
            <div className="custom-model-grid"><div className="setting-group"><label>Workspace</label><select value={customDraft.kind} onChange={event => setCustomDraft({ ...customDraft, kind: event.target.value as "text" | "code" })}><option value="text">Text / Chat</option><option value="code">Code</option></select></div>
              <div className="setting-group"><label>Model profile</label><select value={customDraft.safety} onChange={event => setCustomDraft({ ...customDraft, safety: event.target.value as "standard" | "less-restricted" })}><option value="less-restricted">Less-restricted fine-tune</option><option value="standard">Standard</option></select></div></div>
            <div className="setting-group"><label>Estimated VRAM in MB <span>optional</span></label><input value={customDraft.vramMb} onChange={event => setCustomDraft({ ...customDraft, vramMb: event.target.value })} placeholder="4096" inputMode="numeric" /></div>
            {customError && <div className="error-box custom-form-error">{customError}</div>}
            <div className="settings-foot"><span><ShieldCheck size={14} /> Saved in this browser only.</span><button onClick={addCustomModel}><Check size={13} /> Add model</button></div>
          </div>
        </section>
      </div>}

      {settingsOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false); }}>
        <section className="settings-modal"><header><div><small>LOCAL WORKSPACE</small><h2>Settings</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={18} /></button></header>
          <div className="settings-content">
            <div className="setting-group"><label>Model cache storage</label><p>Choose where WebLLM stores downloaded model files in this browser.</p><select value={preferences.cacheBackend} onChange={event => setPreferences({ ...preferences, cacheBackend: event.target.value as Preferences["cacheBackend"] })}><option value="cache">Cache API · default</option><option value="indexeddb">IndexedDB</option><option value="opfs">Origin Private File System · browser support varies</option></select></div>
            <div className="setting-group"><label>Maximum output tokens <b>{preferences.maxTokens}</b></label><input type="range" min="64" max="2048" step="64" value={preferences.maxTokens} onChange={event => setPreferences({ ...preferences, maxTokens: Number(event.target.value) })} /></div>
            <div className="setting-group"><label>Temperature <b>{preferences.temperature.toFixed(1)}</b></label><input type="range" min="0" max="1.5" step="0.1" value={preferences.temperature} onChange={event => setPreferences({ ...preferences, temperature: Number(event.target.value) })} /></div>
            <div className="setting-group"><label>Top P <b>{preferences.topP.toFixed(2)}</b></label><input type="range" min="0.1" max="1" step="0.05" value={preferences.topP} onChange={event => setPreferences({ ...preferences, topP: Number(event.target.value) })} /></div>
            <div className="setting-group"><label>Repetition penalty <b>{preferences.repetitionPenalty.toFixed(2)}</b></label><input type="range" min="1" max="1.5" step="0.01" value={preferences.repetitionPenalty} onChange={event => setPreferences({ ...preferences, repetitionPenalty: Number(event.target.value) })} /></div>
            <div className="setting-group"><label>System prompt</label><textarea rows={3} value={preferences.systemPrompt} onChange={event => setPreferences({ ...preferences, systemPrompt: event.target.value })} /></div>
            <label className="toggle-row"><span><b>Remember settings</b><small>Save preferences in this browser only.</small></span><input type="checkbox" checked={preferences.remember} onChange={event => setPreferences({ ...preferences, remember: event.target.checked })} /></label>
            <div className="settings-foot"><span><ShieldCheck size={14} /> No cloud account or API key required.</span><button onClick={resetPreferences}><Trash2 size={13} /> Reset settings</button></div>
          </div>
        </section>
      </div>}
    </main>
  );
}
