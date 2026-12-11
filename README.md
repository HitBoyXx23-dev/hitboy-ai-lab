# HitBoy AI Lab v1.0

A local-first AI workspace for text, code, image generation and browser-local video generation. Vercel hosts the website only. There are no `.env` files, API keys, inference API routes, hosted model endpoints, or server-side inference functions.

## v1 features

- WebLLM-powered local text and code inference on WebGPU, with streaming output.
- A selectable MLC model library including Qwen 2.5 / 3 / 3.5, Qwen Coder, Llama, Phi, Gemma 4, Ministral 3, SmolLM, StableLM, Hermes, NeuralHermes and OpenHermes variants.
- Standard and less-restricted community fine-tune filters. “Less-restricted” is descriptive, not a promise of zero refusals or unrestricted behaviour.
- Local image generation through `web-txt2img` using the Janus Pro 1B WebGPU path, plus an optional embedded browser-local image studio with FLUX.2 klein, SDXL and Stable Diffusion workflows.
- Native browser-local video studio option for LTX-Video 2B and Wan 2.2 TI2V-5B, embedded from the open-source SpawnDev.ILGPU.ML browser demo. This studio has its own UI and downloads model weights directly; inference runs in the browser.
- Built-in storyboard fallback: generates four keyframes with Janus Pro 1B and composites them into a WebM clip using Canvas + MediaRecorder. This is a frame-based video composer, not a temporal video diffusion model.
- Experimental built-in model catalog for SDXL, Pony, NoobAI, Animagine, FLUX, HunyuanVideo and CogVideoX. Wan 2.2 and LTX-Video are available through the optional external browser video studio, not through HitBoy-owned runtime code.
- Settings for temperature, top-p, repetition penalty, output tokens, system prompt, model cache backend and optional local preference persistence.
- Custom MLC model registration for user-hosted WebGPU model artifacts, including community abliterated/Dolphin conversions once compiled.
- Model unload control and browser GPU capability display.

## Requirements

- Node.js 22.x (pinned for consistent Vercel builds).
- A current WebGPU-enabled browser. Chrome or Edge on a supported GPU/driver is the recommended baseline.
- Several GB of free GPU memory for larger 3B–8B text models. Janus Pro 1B has a large ONNX repository; the runtime selects quantized components, but the actual first download can still be multiple gigabytes. Exact storage and memory use vary by browser and selected dtype.
- A secure origin (localhost or HTTPS). Vercel deployments use HTTPS automatically.

## Automated checks\n\n`npm run validate:catalog` checks unique model IDs and prevents a model with no runtime from being marked runnable. `npm run check` runs catalogue validation, TypeScript, ESLint and the production build. GitHub Actions runs the same individual checks on pushes and pull requests.\n\n## Run locally

```bash
npm install
npm run dev
```

No environment file is needed. No API key is needed.

## Deploy to Vercel

1. Push this folder to a GitHub repository. The included GitHub Actions workflow runs typecheck, lint and production build checks on pushes and pull requests.
2. Import the repository into Vercel.
3. Use the default Next.js build settings.
4. Deploy. No environment variables are required. The `postinstall` script applies the upstream WebLLM Next.js compatibility cleanup to avoid Node-only `require()` expressions being parsed in the browser bundle.

Next.js is configured with `output: "export"`, so Vercel serves a static site only. It does not deploy HitBoy inference API routes or server-side model functions. Built-in model files are downloaded directly by the user's browser from public model repositories on first use and cached locally. The optional SpawnDev studios are separate browser UIs embedded from their public demo site; their model inference runs on the user's GPU, not on Vercel or an inference API. The studios may fetch weights from their static model host or Hugging Face.

## Optional external browser-local studios

The model explorer includes three optional studios maintained by the SpawnDev.ILGPU.ML project:

- **On-device GGUF chat:** `https://lostbeard.github.io/SpawnDev.ILGPU.ML/ai-chat` for local GGUF models, including compatible community fine-tunes.
- **Image studio:** `https://lostbeard.github.io/SpawnDev.ILGPU.ML/generate` for browser-local FLUX.2 klein, SDXL and Stable Diffusion workflows.
- **Video studio:** `https://lostbeard.github.io/SpawnDev.ILGPU.ML/video` for local LTX-Video 2B and Wan 2.2 TI2V-5B workflows.

These are separately maintained browser interfaces, not HitBoy-owned inference code. They are embedded as an optional convenience, with a standalone link if browser frame permissions block embedding. Their published project documentation describes on-device WebGPU inference and direct model downloads. Check the current model status and each weight's license before use.

## Model library and actual runtime status\n\nThe built-in MLC model IDs are checked against WebLLM's runtime registry before the app downloads weights. The installed package version determines which IDs are actually present at runtime. If a model is not in the installed registry, the app shows a useful message rather than silently attempting a download.

### Runnable in v1

- Text/code: MLC WebLLM prebuilt models, with the model ID checked against the installed `prebuiltAppConfig` before loading. An optional browser-local GGUF studio can load user-selected GGUF fine-tunes such as Dolphin/Qwen abliterated variants.
- Image: `janus-pro-1b` through the `web-txt2img` browser worker, plus the optional external browser image studio for FLUX.2 klein / SDXL / Stable Diffusion. SD-Turbo is not enabled in this public build pending license review.
- Video: external browser-local LTX-Video 2B / Wan 2.2 studio, plus a local storyboard-to-WebM fallback.

### Catalogued but not runnable in v1

- Text/code community variants such as Dolphin and other abliterated checkpoints that have not been compiled into a compatible MLC WebLLM package.
- Built-in image fine-tunes such as Pony, NoobAI and Animagine are not directly integrated. SDXL and FLUX workflows are available through the optional external browser studio; individual checkpoint availability and license terms vary.
- HunyuanVideo and CogVideoX remain catalogued future targets. Native Wan 2.2 and LTX-Video are offered only through the optional external browser studio; they are not implemented in HitBoy-owned inference code.

## Local inference and downloads

“Local-only” means prompts are sent to a model running in the browser, not to an inference API. The browser still needs internet access the first time it downloads model weights, tokenizer files and runtime assets. After caching, availability offline depends on browser cache retention and the runtime's storage backend.

## Custom MLC model registration

The model explorer includes an **Add MLC model** flow. To use it, compile a model into MLC format, publish the model repository and its matching WebGPU `.wasm` model library at HTTPS URLs with CORS enabled, then register the model ID, repository URL and `.wasm` URL. This is intended for Qwen Abliterated, Dolphin and other community checkpoints. GGUF or raw Safetensors files cannot be loaded directly by WebLLM; they must first be converted and compiled into matching MLC artifacts. Custom model metadata is saved in localStorage. Model files are downloaded by the browser and inference remains local.

## Less-restricted model notes

The model selector labels selected community fine-tunes as “less-restricted”. Some users call abliterated/Dolphin-style checkpoints “uncensored”, but behaviour is determined by the model weights and chat template, not by a toggle in HitBoy AI Lab. No label guarantees zero refusals. Every model's license, model card and acceptable-use terms should be checked before use.

## Troubleshooting

- **WebGPU unavailable:** use current Chrome/Edge, enable hardware acceleration, update GPU drivers, and open the site over HTTPS or localhost.
- **Model does not fit:** unload other models, close GPU-heavy tabs, select a smaller Q4 model, and lower the output token limit.
- **First load is slow:** initial model downloads can be large. Keep the tab open until the runtime reports the model is ready.
- **Image generation fails:** verify WebGPU support and available GPU memory. Janus Pro uses a large quantized model download. The optional external image studio has its own model cache and memory use.
- **Video recording unavailable:** use a browser with `MediaRecorder` and WebM support. Video output is WebM, not MP4.

## Continuation

See `CONTINUE.md` for architecture rules, verified functionality boundaries and next development tasks. Update it with every build.


## Build verification status

The source files pass TypeScript/TSX syntax transpilation and the model catalogue validation script. A full Next.js production build has **not** been completed in the authoring environment because npm registry DNS requests failed (`EAI_AGAIN`) and `next` could not be installed. After extracting the project in a network-enabled environment, run:

```bash
npm install
npm run check
```

Do not treat catalogue validation or syntax parsing as a substitute for the full Next.js build.


## Dependency footprint

The project uses WebLLM for text/code and `web-txt2img` for the local image worker. Unused duplicate Transformers.js and standalone ONNX Runtime dependencies were removed to reduce dependency installation time and avoid downloading runtimes that the app does not import. A package lockfile should be generated with `npm install` on Node 22 and committed so Vercel can use deterministic `npm ci` installs.


## Vercel dependency resolution
The project pins TypeScript to `5.9.3` and uses an npm override to prevent a transitive dependency from selecting TypeScript 6.x. `next` and `eslint-config-next` are pinned to the same exact `15.5.29` release, and Node is pinned to `22.x`.

After changing dependency versions, run `npm install` once in a network-enabled Node 22 environment and commit the generated `package-lock.json`. Vercel can then use the lockfile for reproducible installs. Do not manually fabricate a lockfile.


## Browser inference dependencies

The built-in image worker uses `web-txt2img`. Its optional runtime peers are installed explicitly so Next.js can resolve the Janus Pro and SD-Turbo adapter modules during production bundling:

- `@huggingface/transformers` 3.8.1 for Janus Pro.
- `@xenova/transformers` 2.17.2 for SD-Turbo tokenization.
- `onnxruntime-web` 1.22.0 for the browser ONNX/WebGPU adapter.

These are browser inference dependencies. The app does not add a server inference API, API keys, or environment-variable configuration. Prompts and inference remain in the browser; model weights are downloaded from their public model repositories and cached locally.

## Current Vercel build fixes

- Replaced the page's explicit `any` types with narrow callback and runtime response types.
- Changed generated image preview to Next.js `Image` with `unoptimized`, which is appropriate for a browser-created Blob URL.
- Escaped the model-library apostrophe that failed React's lint rule.
- Updated ESLint to 9.39.1 to avoid the deprecated 9.0.0 release.
- Added the optional `web-txt2img` peer runtimes that were missing from the previous dependency set.

A full production deployment still needs to complete on Vercel after these commits. The dynamic-import warning inside the third-party Janus adapter is non-fatal by itself; the missing-module warnings should be resolved by the explicit peer dependencies above.
