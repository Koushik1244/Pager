import { env } from "node:process";

type AiMode = "text" | "vision";
type UserContent = string | Array<
    { type: "text"; text: string } |
    { type: "image_url"; image_url: { url: string } }
>;

function providerConfig(mode: AiMode) {
    const key = env.AI_API_KEY?.trim();
    const model = (mode === "text" ? env.AI_TEXT_MODEL : env.AI_VISION_MODEL)?.trim();
    if (!key || !model) return null;

    const url = URL.parse(env.AI_BASE_URL?.trim() ?? "");
    if (!url || url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    url.pathname = url.pathname.replace(/\/+$/, "") + "/chat/completions";
    return { key, model, url };
}

export function aiConfigured(mode: AiMode) {
    return providerConfig(mode) !== null;
}

export async function readLimitedBody(response: Response, limit: number): Promise<Buffer> {
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit) {
        await response.body?.cancel();
        throw new Error("Response unavailable or too large");
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.length;
            if (total > limit) {
                await reader.cancel();
                throw new Error("Response exceeded size limit");
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    return Buffer.concat(chunks, total);
}

export async function requestAiJson(mode: AiMode, prompt: string, schema: object, content: UserContent): Promise<unknown> {
    const config = providerConfig(mode);
    if (!config) return null;

    try {
        const response = await fetch(config.url, {
            method: "POST",
            headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
            cache: "no-store",
            redirect: "error",
            signal: AbortSignal.timeout(mode === "text" ? 15_000 : 40_000),
            body: JSON.stringify({
                model: config.model,
                stream: false,
                temperature: 0,
                max_tokens: mode === "text" ? 128 : 384,
                response_format: { type: "json_object" },
                messages: [
                    { role: "system", content: `${prompt}\nReturn JSON matching this schema: ${JSON.stringify(schema)}` },
                    { role: "user", content },
                ],
            }),
        });
        const reply = JSON.parse((await readLimitedBody(response, 16_384)).toString("utf8"));
        const choice = reply?.choices?.[0];
        const result = choice?.message?.content;
        return choice?.finish_reason === "stop" && typeof result === "string" ? JSON.parse(result) : null;
    } catch {
        return null;
    }
}
