export type Model = {
  id: string;
  name: string;
  provider: string;
  type: "text" | "code" | "image" | "video";
  description: string;
  tags: string[];
  availability: "gateway" | "self-host";
};

export const models: Model[] = [
  // Hosted text and code models
  {id:"deepseek/deepseek-v3.2",name:"DeepSeek V3.2",provider:"DeepSeek",type:"text",description:"General-purpose chat and reasoning.",tags:["chat","reasoning"],availability:"gateway"},
  {id:"meta/llama-3.3-70b-instruct",name:"Llama 3.3 70B",provider:"Meta",type:"text",description:"Open-weight instruction model.",tags:["open weights","chat"],availability:"gateway"},
  {id:"qwen/qwen2.5-72b-instruct",name:"Qwen 2.5 72B",provider:"Qwen",type:"text",description:"Multilingual general assistant.",tags:["open weights","multilingual"],availability:"gateway"},
  {id:"nousresearch/hermes-3-llama-3.1-405b",name:"Nous Hermes 3",provider:"Nous Research",type:"text",description:"Community fine-tune family; check live provider availability.",tags:["fine-tune","roleplay"],availability:"self-host"},
  {id:"cognitivecomputations/dolphin-llama-3.1-8b",name:"Dolphin Llama",provider:"Cognitive Computations",type:"text",description:"Less-restrictive community fine-tune; self-host or connect a compatible endpoint.",tags:["fine-tune","less restrictive"],availability:"self-host"},
  {id:"huihui-ai/qwen3-abliterated",name:"Qwen Abliterated",provider:"Community fine-tune",type:"text",description:"Abliterated Qwen variants; bring your own inference host.",tags:["abliterated","self-host"],availability:"self-host"},
  {id:"qwen/qwen2.5-coder-32b-instruct",name:"Qwen Coder 32B",provider:"Qwen",type:"code",description:"Code generation, explanation and debugging.",tags:["coding","open weights"],availability:"gateway"},
  {id:"deepseek/deepseek-r1",name:"DeepSeek R1",provider:"DeepSeek",type:"code",description:"Reasoning-focused coding and problem solving.",tags:["reasoning","coding"],availability:"gateway"},
  {id:"mistral/codestral",name:"Codestral",provider:"Mistral",type:"code",description:"Code completion and generation.",tags:["coding"],availability:"gateway"},
  {id:"qwen/qwen3-coder",name:"Qwen3 Coder",provider:"Qwen",type:"code",description:"Newer coding model family; check exact current Gateway slug.",tags:["agentic coding"],availability:"self-host"},

  // Image generation: hosted through Gateway, plus self-hostable fine-tunes.
  {id:"bfl/flux-kontext-pro",name:"FLUX Kontext Pro",provider:"Black Forest Labs",type:"image",description:"Hosted image generation and editing.",tags:["text to image","image editing"],availability:"gateway"},
  {id:"google/imagen-4.0-generate-001",name:"Imagen 4",provider:"Google",type:"image",description:"Hosted photorealistic image generation.",tags:["text to image","photoreal"],availability:"gateway"},
  {id:"recraft/recraft-v3",name:"Recraft V3",provider:"Recraft",type:"image",description:"Design and illustration-oriented image generation.",tags:["design","illustration"],availability:"gateway"},
  {id:"stabilityai/stable-diffusion-xl-base-1.0",name:"Stable Diffusion XL",provider:"Stability ecosystem",type:"image",description:"Open model family with a large ecosystem of community fine-tunes.",tags:["open weights","self-host"],availability:"self-host"},
  {id:"cagliostrolab/animagine-xl-3.1",name:"Animagine XL",provider:"Community fine-tune",type:"image",description:"Anime-focused SDXL fine-tune; self-host on a compatible GPU.",tags:["anime","fine-tune"],availability:"self-host"},
  {id:"LyliaEngine/Pony_Diffusion_V6_XL",name:"Pony Diffusion XL",provider:"Community fine-tune",type:"image",description:"Community SDXL fine-tune; review model card and license.",tags:["illustration","fine-tune"],availability:"self-host"},
  {id:"NoobAI-XL",name:"NoobAI-XL",provider:"Community fine-tune",type:"image",description:"Community image model family; bring your own GPU inference host.",tags:["illustration","fine-tune"],availability:"self-host"},
  {id:"FLUX.1-dev",name:"FLUX.1 Dev",provider:"Black Forest Labs",type:"image",description:"Open-weight image model; check license and serving terms.",tags:["open weights","self-host"],availability:"self-host"},

  // Video generation: Gateway hosted options and open-weight models for a separate GPU host.
  {id:"google/veo-3.1-fast-generate-001",name:"Veo 3.1 Fast",provider:"Google",type:"video",description:"Hosted text-to-video generation.",tags:["text to video","audio"],availability:"gateway"},
  {id:"google/veo-3.1-generate-001",name:"Veo 3.1",provider:"Google",type:"video",description:"Hosted high-quality video generation.",tags:["text to video","audio"],availability:"gateway"},
  {id:"klingai/kling-v2.6-t2v",name:"Kling 2.6",provider:"Kling AI",type:"video",description:"Hosted text-to-video generation.",tags:["text to video"],availability:"gateway"},
  {id:"xai/grok-imagine-video",name:"Grok Imagine Video",provider:"xAI",type:"video",description:"Hosted video generation and editing where supported.",tags:["text to video","image to video"],availability:"gateway"},
  {id:"wan2.2",name:"Wan 2.2",provider:"Alibaba / open model ecosystem",type:"video",description:"Open video model family; requires a dedicated GPU inference host.",tags:["open weights","self-host"],availability:"self-host"},
  {id:"hunyuanvideo",name:"HunyuanVideo",provider:"Tencent",type:"video",description:"Open video model family; requires a dedicated GPU inference host.",tags:["open weights","self-host"],availability:"self-host"},
  {id:"cogvideox",name:"CogVideoX",provider:"THUDM",type:"video",description:"Open video generation family; check model variant and license.",tags:["open weights","self-host"],availability:"self-host"},
  {id:"ltx-video",name:"LTX Video",provider:"Lightricks",type:"video",description:"Open video model family with faster generation variants.",tags:["open weights","self-host"],availability:"self-host"}
];

export const categories = ["all", "text", "code", "image", "video"] as const;
