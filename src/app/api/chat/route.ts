import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  messages: z.array(z.any()).min(1).max(80),
  model: z.string().min(2).max(160)
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return Response.json({ error: "Invalid chat request." }, { status: 400 });
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL) {
    return Response.json({ error: "Add AI_GATEWAY_API_KEY locally, or deploy on Vercel with AI Gateway enabled." }, { status: 503 });
  }
  try {
    const result = streamText({
      model: parsed.data.model,
      messages: await convertToModelMessages(parsed.data.messages as UIMessage[]),
      maxOutputTokens: 4096
    });
    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("AI Gateway request failed", error);
    return Response.json({ error: "Model request failed. Verify its Gateway model ID and provider access." }, { status: 502 });
  }
}
