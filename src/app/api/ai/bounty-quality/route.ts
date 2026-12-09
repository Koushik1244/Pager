import { id } from "ethers";
import { reviewBountyQuality } from "@/lib/ai";
import { aiConfigured } from "@/lib/ai-provider";
import { verifyWalletSignature, WalletSignatureError } from "@/lib/auth";

export function GET() {
    return Response.json({ enabled: aiConfigured("text") }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const description = body?.description;
    if (typeof description !== "string" || !description.trim() || description.length > 2000) {
        return Response.json({ error: "Provide a description of up to 2,000 characters." }, { status: 400 });
    }
    try {
        verifyWalletSignature(body, "bounty/quality", id(description));
    } catch (error) {
        if (error instanceof WalletSignatureError) return Response.json({ error: error.message }, { status: error.status });
        throw error;
    }
    return Response.json(await reviewBountyQuality(description), { headers: { "Cache-Control": "no-store" } });
}
