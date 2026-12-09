import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import tsNode from "ts-node";

tsNode.register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "node" } });
const { assessProof, parseProofAssessment, proofImageUrl } = createRequire(import.meta.url)("../src/lib/proof-vision.ts");
const proof = "https://res.cloudinary.com/fixture/image/upload/v123/pager/example.jpg";
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
const observation = { score: 71, observation: "The opening hours are partly readable.", indicator: "none" };

function configure(t, model = "fixture") {
    for (const [key, value] of Object.entries({
        AI_VISION_MODEL: model, AI_API_KEY: "fixture-token", AI_BASE_URL: "https://inference.example/v1/", CLOUDINARY_CLOUD_NAME: "fixture",
    })) t.after(restore(key, value));
}

function restore(key, value) {
    const original = process.env[key];
    process.env[key] = value;
    return () => { if (original === undefined) delete process.env[key]; else process.env[key] = original; };
}

test("only an upload from the configured Pager folder becomes a bounded JPEG rendition", () => {
    assert.equal(proofImageUrl(proof, "fixture").href,
        "https://res.cloudinary.com/fixture/image/upload/c_limit,w_768,h_768,f_jpg,q_75/v123/pager/example.jpg");
    for (const input of [
        proof.replace("fixture", "another"), proof.replace("pager/", "outside/"),
        proof.replace("v123", "fetch"), proof.replace(".jpg", ".svg"), proof + "?x=1",
        proof.replace("res.cloudinary.com", "res.cloudinary.com@localhost"), proof.replace("example", "%2e%2e/x"),
    ]) assert.equal(proofImageUrl(input, "fixture"), null);
});

test("only bounded scores, visible observations and named indicators become review fields", () => {
    assert.deepEqual(parseProofAssessment(observation), {
        aiMatchScore: 71, aiReasoning: observation.observation, fraudFlag: false, fraudReason: "",
    });
    assert.equal(parseProofAssessment({ ...observation, indicator: "editing-overlay" }).fraudFlag, true);
    for (const fields of [{ score: -3 }, { score: 101 }, { score: "50" }, { observation: " " },
        { observation: "a".repeat(361) }, { indicator: "certain fraud" }, { indicator: "__proto__" }]) {
        assert.equal(parseProofAssessment({ ...observation, ...fields }), null);
    }
});

test("model receives only a bounded description and the normalized photo", async (t) => {
    configure(t);
    const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
        assert.equal(options.redirect, "error");
        if (String(url).startsWith("https://res.cloudinary.com/")) {
            return new Response(jpeg, { headers: { "Content-Type": "image/jpeg" } });
        }
        assert.equal(String(url), "https://inference.example/v1/chat/completions");
        const body = JSON.parse(options.body);
        assert.equal(options.headers.Authorization, "Bearer fixture-token");
        assert.deepEqual(body.messages[1], { role: "user", content: [
            { type: "text", text: "x".repeat(2000) },
            { type: "image_url", image_url: { url: "data:image/jpeg;base64," + Buffer.from(jpeg).toString("base64") } },
        ] });
        return Response.json({ choices: [{ message: { content: JSON.stringify(observation) }, finish_reason: "stop" }] });
    });
    assert.equal((await assessProof("x".repeat(3000), proof)).aiMatchScore, 71);
    assert.equal(fetch.mock.callCount(), 2);
});

test("disabled, insecure, or unsupported inputs do not fetch photos", async (t) => {
    configure(t, "");
    const fetch = t.mock.method(globalThis, "fetch", () => assert.fail());
    assert.equal(await assessProof("task", proof), null);
    process.env.AI_VISION_MODEL = "fixture";
    process.env.AI_BASE_URL = "http://inference.example/v1";
    assert.equal(await assessProof("task", proof), null);
    process.env.AI_BASE_URL = "https://inference.example/v1";
    assert.equal(await assessProof("task", "https://example.org/image.png"), null);
    assert.equal(fetch.mock.callCount(), 0);
});

test("large, malformed or unavailable responses produce no score or flag", async (t) => {
    configure(t);
    const fetch = t.mock.method(globalThis, "fetch");
    for (const invalidPhoto of [
        () => new Response(jpeg, { headers: { "Content-Type": "application/xml" } }),
        () => new Response(jpeg, { headers: { "Content-Type": "image/jpeg", "Content-Length": 1_048_577 } }),
        () => new Response(new Uint8Array(1_048_577), { headers: { "Content-Type": "image/jpeg" } }),
        () => new Response("text", { headers: { "Content-Type": "image/jpeg" } }),
    ]) {
        fetch.mock.mockImplementation(invalidPhoto);
        assert.equal(await assessProof("task", proof), null);
    }
    fetch.mock.mockImplementation(async (url) => String(url).startsWith("https://res.cloudinary.com/")
        ? new Response(jpeg, { headers: { "Content-Type": "image/jpeg" } })
        : Response.json({ choices: [{ message: { content: "invalid" }, finish_reason: "stop" }] }));
    assert.equal(await assessProof("task", proof), null);
    fetch.mock.mockImplementation(async () => { throw new Error("Connection timed out"); });
    assert.equal(await assessProof("task", proof), null);
});
