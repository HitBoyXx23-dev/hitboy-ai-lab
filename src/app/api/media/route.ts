import { generateImage, experimental_generateVideo as generateVideo } from "ai";
import { put } from "@vercel/blob";
import { z } from "zod";

export const runtime = "nodejs";
// Video models may take several minutes. Check your Vercel plan's function duration limits.
export const maxDuration = 300;

const schema = z.object({
  kind: z.enum(["image", "video"]),
  model: z.string().min(3).max(160),
  prompt: z.string().min(1).max(5000),
  aspectRatio: z.enum(["1:1", "16:9", "9:16", "4:3", "3:4"]).default("1:1"),
  duration: z.number().int().min(3).max(10).optional()
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return Response.json({ error: "Invalid generation request." }, { status: 400 });
  const { kind, model, prompt, aspectRatio, duration } = parsed.data;
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL) {
    return Response.json({ error: "Configure Vercel AI Gateway or AI_GATEWAY_API_KEY." }, { status: 503 });
  }
  if (kind === "video" && !process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ error: "Add a Vercel Blob store and BLOB_READ_WRITE_TOKEN before generating videos. Video files are too large to reliably return inline." }, { status: 503 });
  }
  try {
    if (kind === "image") {
      const result = await generateImage({ model, prompt, aspectRatio });
      const image = result.image;
      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const blob = await put(`hitboy-ai-lab/images/${Date.now()}.png`, image.uint8Array, {
          access: "public", token: process.env.BLOB_READ_WRITE_TOKEN,
          addRandomSuffix: true, contentType: image.mediaType || "image/png"
        });
        return Response.json({ kind, url: blob.url, model });
      }
      return Response.json({ kind, dataUrl: `data:${image.mediaType || "image/png"};base64,${image.base64}`, model });
    }

    const result = await generateVideo({
      model,
      prompt,
      aspectRatio,
      duration: duration || 5
    });
    const video = result.video || result.videos?.[0];
    if (!video) return Response.json({ error: "The selected model returned no video." }, { status: 502 });
    const blob = await put(`hitboy-ai-lab/videos/${Date.now()}.mp4`, video.uint8Array, {
      access: "public", token: process.env.BLOB_READ_WRITE_TOKEN!,
      addRandomSuffix: true, contentType: "video/mp4"
    });
    return Response.json({ kind, url: blob.url, model });
  } catch (error) {
    console.error(`${kind} generation failed`, error);
    return Response.json({ error: error instanceof Error ? error.message : "Generation failed. Check model support, provider access and credits." }, { status: 502 });
  }
}
