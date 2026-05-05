import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const client = new Anthropic();
  const { error, code, language } = await req.json();

  if (!error?.trim()) {
    return NextResponse.json({ error: "Error message is required" }, { status: 400 });
  }

  const prompt = `You are an expert debugger. A developer has an error. Give a direct, no-fluff response.

${language ? `Language: ${language}` : ""}

Error message:
\`\`\`
${error}
\`\`\`

${code?.trim() ? `Code:\n\`\`\`\n${code}\n\`\`\`` : ""}

Respond in this exact JSON format:
{
  "fix": "The exact change to make (be specific — file, line, what to change)",
  "explanation": "Why this error happens (2-3 sentences max)",
  "solution": "Minimal working code snippet that demonstrates the fix"
}

Be brutal and specific. No preamble. Just the JSON.`;

  try {
    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Failed to parse response" }, { status: 500 });
    }

    const result = JSON.parse(jsonMatch[0]);
    return NextResponse.json(result);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "API error" }, { status: 500 });
  }
}
