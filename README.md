# HitBoy AI Lab

A clean, dark multi-model workspace for text, code, image and video generation.

## Included now

- HitBoy AI Lab branded Next.js dashboard with a clean responsive UI.
- Searchable model library with hosted Gateway models and self-hosted open-weight entries.
- Streaming text/code chat through Vercel AI Gateway.
- Image generation through AI Gateway's `generateImage`.
- Video generation through AI Gateway's `experimental_generateVideo`.
- Generated images and videos saved to Vercel Blob when configured.
- `CONTINUE.md` handoff notes for future development.

## Architecture

Vercel hosts the Next.js app and lightweight API routes. Vercel AI Gateway provides hosted model access across many model providers and supports text, image and video modalities. The AI Gateway model catalog is dynamic, so verify model IDs and provider availability before relying on a particular entry.

Large open-weight video models are not executed by Vercel Functions themselves. For Wan, HunyuanVideo, CogVideoX, LTX Video and other open models, deploy a separate GPU inference service (for example on a GPU cloud host) and add a secured adapter. WebGPU is reserved for compatible smaller client-side models in supported browsers, not large video diffusion workloads.

## Setup

1. Use Node.js 22.18+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add `AI_GATEWAY_API_KEY` for local development. On Vercel, connect AI Gateway and use project OIDC or an API key.
5. Add a Vercel Blob store and set `BLOB_READ_WRITE_TOKEN` for generated media persistence, especially video.
6. Run `npm run dev`.
7. Import the repository into Vercel and add the environment variables.

## Models and less-restricted variants

The library includes open-weight and community fine-tune families such as Qwen Abliterated, Dolphin, SDXL, Animagine, Pony Diffusion, NoobAI-XL, FLUX.1 Dev, Wan, HunyuanVideo, CogVideoX and LTX Video. The self-hosted entries are discovery/catalog entries, not magically hosted endpoints. They are intentionally disabled in the selector until you connect a compatible GPU inference service.

"Uncensored" is not a standardized model feature. Actual behavior depends on the model weights/fine-tune, license, inference host and any provider moderation. The project is designed to let you choose open-weight models and control your own lawful deployment, while still preventing illegal content and non-consensual sexual imagery. Check each model card and license before deploying or exposing it publicly.

## Important deployment notes

- Image generation uses Vercel AI Gateway's AI SDK integration.
- Video generation can take several minutes. The route has a 300-second maximum configured, but your Vercel plan's function duration limits and Gateway/provider requirements still apply. For robust production use, move long jobs to a durable workflow/queue and poll status.
- Video output is stored in Vercel Blob because returning large MP4 data directly from a function is unreliable.
- Add authentication, per-user quotas, rate limiting, spending limits and abuse controls before making this public.
- Update `src/lib/catalog.ts` with currently available Gateway model IDs. Some catalog entries are deliberately self-hosted only.

## Next development steps

1. Connect self-hosted model endpoints and enable their catalog entries.
2. Add async video jobs, status polling and retry handling.
3. Add uploads for image-to-image and image-to-video.
4. Add output history/gallery, prompt presets, seeds and generation parameters.
5. Add WebGPU local inference for small models that fit browser memory.
6. Add account sign-in, private generations, billing and per-user quotas.
