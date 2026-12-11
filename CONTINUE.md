# HitBoy AI Lab - Continuation Notes

## Product requirement

HitBoy AI Lab must remain one HitBoy-owned website. Do not embed external studios, add standalone studio links, use third-party UI pages, or route prompts to hosted inference services. All user-facing inference controls belong in this website. Inference runs locally in the browser on WebGPU.

The visual identity is black with royal blue and royal purple accents.

## Architecture

- Next.js 15.5.29 with static export in `next.config.ts`.
- Node.js 22.x in `package.json`.
- Text/code inference: `@mlc-ai/web-llm`, worker in `src/workers/webllm.worker.ts`.
- Image/keyframe inference: integrated `web-txt2img` worker using Janus Pro 1B and WebGPU.
- Video: local storyboard. Generate frames through Janus Pro WebGPU, then compose WebM with Canvas and MediaRecorder. This is not temporal video diffusion.
- Catalogue: `src/lib/catalog.ts`.
- Validation: `check-catalog.mjs`.
- Browser preferences and custom MLC model metadata use localStorage; browser runtime manages model caching.
- Vercel serves static files only. Do not add server inference routes, API keys, or `.env` configuration.

## Native-only website changes

- Removed all external-browser model entries from the selectable catalogue.
- Removed all embedded iframe, standalone links, and external studio launch UI from `src/app/page.tsx`.
- Removed the `external-browser` engine from the model catalogue type.
- Applied a black, royal-blue and royal-purple palette in `src/app/globals.css`.
- Rewrote README to document the native-only product architecture.
- Model weights still download directly from their published model repositories. This is a first-run asset download, not hosted inference.

## Current functionality boundaries

- Text and code: WebLLM WebGPU.
- Image generation: Janus Pro 1B through the integrated browser WebGPU worker.
- Video: AI-generated Janus Pro keyframes composed locally into WebM. Do not call this temporal video diffusion.
- SDXL, FLUX, Pony, NoobAI, Animagine, Wan, LTX and other experimental families are not runnable until an integrated, verified native WebGPU runtime is added.
- Do not mark an entry ready unless the selected model is supported by the actual integrated runtime.

## Build and verification

Run on a network-enabled Node 22 environment:

```bash
npm install
npm run validate:catalog
npm run typecheck
npm run lint
npm run build
```

Or run `npm run check`.

A successful Vercel build has to be confirmed from its deployment status/logs. Do not claim a deployment is successful merely because commits were pushed.

## Next tasks

1. Verify the new deployment passes typecheck, ESLint and Next.js production export.
2. Smoke-test text/code streaming with WebLLM on WebGPU.
3. Smoke-test Janus Pro image generation and local storyboard WebM export.
4. Improve the integrated image pipeline with more native WebGPU image models.
5. Research and implement a real temporal video diffusion runtime that runs in-page on WebGPU. Do not substitute an external studio.
6. Keep unsupported models labelled honestly as experimental/conversion targets.
7. Update this file in every subsequent build so work can continue after chat limits.

## Latest build: unified Text / Code workspace

- Replaced the separate Chat and Code navigation tabs with one **Text / Code** tab.
- The combined workspace model explorer shows both text/chat and coding models together, including when a code model is selected.
- Selecting a text model switches the prompt guidance and quick starts to chat; selecting a code model switches to coding guidance and code quick starts. The workspace itself does not navigate away.
- Image and Video remain separate workspaces.
- Text and Code still use the existing WebLLM worker and browser-local WebGPU inference path. No inference architecture or network routing was changed.

### Verification notes

- Reviewed the page state and model filtering paths after the UI change.
- Run `npm run validate:catalog`, `npm run typecheck`, `npm run lint`, and `npm run build` in a Node.js 22 environment before release. A GitHub commit alone does not confirm a successful production build.
