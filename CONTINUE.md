# HitBoy AI Lab - Continuation Notes

## Project purpose

HitBoy AI Lab is a browser-local AI workspace deployed as a static site on Vercel. It contains text, code, image, and video workspaces. The design requirement is local inference only: use WebGPU/browser runtimes, do not add hosted inference APIs, API keys, or `.env` requirements.

## Architecture

- Next.js 15.5.29 with static export in `next.config.ts`.
- Node.js 22.x is pinned in `package.json`.
- Text/code inference: `@mlc-ai/web-llm`, with its worker in `src/workers/webllm.worker.ts`.
- Image inference: `web-txt2img` worker, with Transformers.js and ONNX Runtime Web peer dependencies.
- Video: local storyboard compositor creates a WebM from Janus Pro WebGPU keyframes. It is not temporal video diffusion.
- Model catalogue: `src/lib/catalog.ts`; `check-catalog.mjs` validates IDs and runnable engine metadata.
- User settings and custom model metadata are stored in browser localStorage. Model weights are cached by the browser runtimes.

## Latest deployment fixes

- Commit `ba984c99a45c507aace65ff736d356b580df3696`: fixed ESLint errors in `src/app/page.tsx`, typed WebGPU and inference callbacks, switched the generated image preview to Next Image with `unoptimized`, and escaped the model-library apostrophe.
- Commit `b6158ad4fe3feb7d525ea64c0149e6c7f1a44634`: restored `@huggingface/transformers@3.8.1`, `@xenova/transformers@2.17.2`, and `onnxruntime-web@1.22.0`, which are peer runtimes referenced by `web-txt2img`; updated ESLint to 9.39.1.
- Previous Vercel log: Next.js compilation succeeded, then ESLint failed on explicit `any` annotations and an unescaped apostrophe. The missing optional runtime peer modules also generated Webpack resolution warnings.
- The current fixes have been pushed to `main`. A clean Vercel production build has not yet been confirmed. Check the new deployment log before claiming success.

## Build and verification

Run in a network-enabled Node 22 environment:

```bash
npm install
npm run validate:catalog
npm run typecheck
npm run lint
npm run build
```

Or run the combined checks:

```bash
npm run check
```

Do not fabricate a `package-lock.json`. Generate it with `npm install` and commit it only after a real dependency resolution.

## Important implementation notes

- Do not reintroduce server API routes for chat or media. Vercel serves the static app; all inference stays in the browser.
- The package `web-txt2img` declares optional peers. They are explicitly installed because its registry statically references adapter modules during Next.js bundling.
- The Janus Pro dynamic dependency expression may still produce a non-fatal Webpack critical-dependency warning. Investigate the library's worker/module-loading contract before attempting to suppress or patch it.
- Keep experimental or unsupported models marked experimental. Never label a model runnable unless its exact runtime is available.
- Check GPU availability and required features before loading large models. Browser memory limits vary by device and browser.
- Every subsequent build/release should include an updated `CONTINUE.md` handoff file so work can resume after a chat limit.

## Next steps

1. Confirm the new Vercel build completes through lint, type-checking, and static export.
2. If npm install fails, inspect the exact peer/runtime install error rather than using `--force` or `--legacy-peer-deps`.
3. If TypeScript fails after lint is clear, fix the actual type mismatch rather than disabling type checking.
4. Smoke-test text/code generation, Janus Pro image generation, browser video studio launch, and storyboard WebM export on a WebGPU-capable browser.
5. Check that browser model caching, unload, custom model registration, and settings persistence work after a reload.


## Native-only UI update

- Removed all external-browser model entries from the selectable catalogue.
- Removed embedded iframe, standalone links, and external studio launch UI from the main page.
- Kept only HitBoy-owned interface components. Model weights still download directly from model repositories, but inference stays in the browser.
- Text/code uses WebLLM on WebGPU; image and storyboard frame generation use Janus Pro via the local WebGPU worker. The storyboard video output is composed locally with Canvas and MediaRecorder, not a full temporal video diffusion model.
- Replaced the previous green accent theme with a black, royal-blue and royal-purple palette.
- Native video diffusion is still future work. Do not claim Wan/LTX or another temporal video model is integrated until a verified in-page WebGPU runtime is implemented.
