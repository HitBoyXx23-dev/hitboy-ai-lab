# HitBoy AI Lab

HitBoy AI Lab is a single, integrated AI website. The interface and all inference controls are part of this project. There are no embedded third-party studios, external studio launch buttons, hosted inference services, API routes, API keys, or `.env` requirements.

## Product principles

- One HitBoy-owned website and interface for every workspace.
- Run inference in the user's browser on WebGPU.
- Download model weights directly from their published model repositories and cache them in the browser.
- Never send prompts to a hosted inference API.
- Show unsupported model families as experimental rather than pretending they work.
- Keep the visual identity black with royal blue and royal purple accents.

## Integrated workspaces

- **Text / Code:** One unified workspace tab containing both chat and coding models. Select either model type from the shared model explorer; both use WebLLM local inference with streaming responses.
- **Image:** Janus Pro 1B through the integrated `web-txt2img` worker using WebGPU.
- **Video:** local AI storyboard generation. Janus Pro generates the keyframes using WebGPU, then Canvas and MediaRecorder assemble them into a WebM clip. This is a keyframe compositor, not a temporal video diffusion model.

## Model catalogue

The catalogue contains built-in WebLLM models for text and code, Janus Pro 1B for image/keyframe generation, and clearly marked experimental targets for model families that do not yet have a verified native browser runtime.

Third-party studio model entries have been removed. No iframe, standalone studio link, or external studio UI is part of the website.

## Architecture

- Next.js 15.5.29 with static export in `next.config.ts`.
- Node.js 22.x.
- Text/code: `@mlc-ai/web-llm` and the worker in `src/workers/webllm.worker.ts`.
- Image/keyframes: `web-txt2img` browser worker with WebGPU.
- Catalogue: `src/lib/catalog.ts`.
- Catalogue validation: `check-catalog.mjs`.
- Settings and custom MLC model metadata are stored in browser localStorage.
- Model weights are cached by the browser runtime.
- Vercel hosts the static website only. No server inference functions are deployed.

## Requirements

- Current WebGPU-capable Chrome or Edge.
- Updated GPU drivers and browser hardware acceleration.
- HTTPS or localhost.
- Enough free GPU memory for the selected model. Larger models can require several GB.

## Run locally

```bash
npm install
npm run dev
```

No API key or environment file is required.

## Verify a build

```bash
npm run validate:catalog
npm run typecheck
npm run lint
npm run build
```

Or run all checks with `npm run check`.

GitHub Actions runs the same validation, typecheck, lint, and production build checks on pushes and pull requests.

## Local inference and downloads

“Local” means prompts and model inference stay on the user's device. First-time use still requires internet access so the browser can download model weights, tokenizer files, and runtime assets. Browser cache retention and offline availability depend on the browser and selected cache backend.

## Current limitations

- Janus Pro 1B is the integrated image model. SDXL, FLUX, Pony, NoobAI, Animagine and other image families are not enabled until a native WebGPU runtime is integrated and verified.
- The video workspace is a local AI storyboard compositor. It does not yet run a temporal video diffusion model such as Wan or LTX.
- Community GGUF checkpoints cannot be loaded directly by WebLLM. A compatible MLC-compiled model and WebGPU WASM library are required for custom registration.
- Model behaviour, memory requirements, licenses and performance vary by checkpoint and device.

## Continuation

See `CONTINUE.md` for the current architecture, build history and next development tasks. Update it with every build.
