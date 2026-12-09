import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import tsNode from "ts-node";

tsNode.register({
    transpileOnly: true,
    compilerOptions: { module: "CommonJS", moduleResolution: "node" },
});
const load = createRequire(import.meta.url);
const { BOUNTY_CATEGORIES, getBountyCategoryLabel, inferBountyCategory } = load("../src/lib/bounty-categories.ts");
const { classifyWithOllama, reviewBountyQuality } = load("../src/lib/ai.ts");
const { validateBountyDraft } = load("../src/lib/bounty-draft.ts");

test("the local classifier covers every category and prioritizes the task over the venue", () => {
    const examples = [
        ["Is the café open for lunch?", "food"],
        ["Has the concert at the restaurant started?", "event"],
        ["Is the road flooded near the festival?", "safety"],
        ["I lost my wallet at the concert", "lost-found"],
        ["Check the price of coffee at the café", "price-check"],
        ["Check the line for the DJ set", "nightlife"],
        ["Is the sign visible?", "other"],
    ];
    assert.deepEqual(new Set(examples.map(([, category]) => category)), new Set(BOUNTY_CATEGORIES));
    for (const [description, expected] of examples) {
        assert.equal(inferBountyCategory(description), expected, description);
    }
});

test("legacy and unknown categories have a readable label", () => {
    for (const value of [undefined, null, "unknown", "constructor"]) {
        assert.equal(getBountyCategoryLabel(value), "Other");
    }
    assert.equal(getBountyCategoryLabel("lost-found"), "Lost & found");
});

function configureProvider(t, model) {
    const originalModel = process.env.OLLAMA_MODEL;
    const originalUrl = process.env.OLLAMA_BASE_URL;
    process.env.OLLAMA_MODEL = model;
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434/";
    t.after(() => {
        if (originalModel === undefined) delete process.env.OLLAMA_MODEL;
        else process.env.OLLAMA_MODEL = originalModel;
        if (originalUrl === undefined) delete process.env.OLLAMA_BASE_URL;
        else process.env.OLLAMA_BASE_URL = originalUrl;
    });
}

test("an unconfigured provider leaves the local classification alone", async (t) => {
    configureProvider(t, "");
    const fetch = t.mock.method(globalThis, "fetch", () => assert.fail("Unexpected provider request"));
    assert.equal(await classifyWithOllama("Check the queue"), null);
    assert.equal(fetch.mock.callCount(), 0);
});

test("Ollama receives a bounded description and returns a validated category", async (t) => {
    configureProvider(t, "fixture-model");
    const description = "x".repeat(3000);
    const fetch = t.mock.method(globalThis, "fetch", async () => (
        Response.json({ message: { content: JSON.stringify({ category: "event" }) } })
    ));
    assert.equal(await classifyWithOllama(description), "event");
    const [url, options] = fetch.mock.calls[0].arguments;
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "fixture-model");
    assert.deepEqual(payload.messages.filter(({ role }) => role === "user"), [
        { role: "user", content: description.slice(0, 2000) },
    ]);
    assert.deepEqual(payload.format.properties.category.enum, BOUNTY_CATEGORIES);
    assert.ok(options.signal instanceof AbortSignal);
});

test("failed requests and malformed model responses preserve the fallback", async (t) => {
    configureProvider(t, "fixture-model");
    const replies = [
        () => Promise.reject(new DOMException("Timed out", "TimeoutError")),
        () => new Response(null, { status: 503 }),
        () => new Response("malformed"),
        () => Response.json({}),
        () => Response.json({ message: { content: "event" } }),
        () => Response.json({ message: { content: '{"category":"invalid"}' } }),
        () => Response.json({ message: { content: '{"category":"event","extra":1}' } }),
    ];
    const fetch = t.mock.method(globalThis, "fetch");
    for (const reply of replies) {
        fetch.mock.mockImplementation(reply);
        assert.equal(await classifyWithOllama("Check the queue"), null);
    }
    assert.equal(fetch.mock.callCount(), replies.length);
});

test("draft validation accepts zero coordinates and six-decimal rewards", () => {
    assert.deepEqual(validateBountyDraft("Check the posted opening hours", ".000001", 0, 0), {});
    const errors = validateBountyDraft("   ", "0.0000001", 91, null);
    assert.deepEqual(Object.keys(errors), ["description", "reward", "location"]);
    assert.ok(validateBountyDraft("Check the board", "1e3", 1, 1).reward);
});

test("the optional wording review falls back to local suggestions for unknown hints", async (t) => {
    configureProvider(t, "fixture-model");
    const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({
        message: { content: '{"hints":["invented-note"]}' },
    }));
    assert.deepEqual(await reviewBountyQuality("Check the line"), {
        reviewed: false, hints: ["subject", "observation", "timing"],
    });
    fetch.mock.mockImplementation(async () => Response.json({
        message: { content: '{"hints":["timing","timing"]}' },
    }));
    assert.deepEqual(await reviewBountyQuality("Check the line"), {
        reviewed: true, hints: ["subject", "observation", "timing"],
    });
});
