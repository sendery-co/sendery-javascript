import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyWebhook } from "../dist/index.js";

test("checks the original body and timestamp", async () => {
    const key = Buffer.alloc(32);
    const secret = "whsec_" + key.toString("base64");
    const body = "日本語";
    for (const offset of [0, -310, 310]) {
        const timestamp = String(Math.floor(Date.now() / 1000) + offset);
        const signature = createHmac("sha256", key)
            .update("evt." + timestamp + "." + body)
            .digest("base64");
        const headers = new Headers({
            "Webhook-Id": "evt",
            "webhook-timestamp": timestamp,
            "Webhook-Signature": "v1,old v1," + signature,
        });
        assert.equal(await verifyWebhook(secret, body, headers), offset === 0);
        assert.equal(await verifyWebhook(secret, body + " ", headers), false);
        assert.equal(await verifyWebhook("whsec_", body, headers), false);
    }
});
