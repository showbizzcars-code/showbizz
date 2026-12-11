import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { emailAndPasswordEnabled } from "./email-password.ts";

const authDir = dirname(fileURLToPath(import.meta.url));

test("self-hosted Better Auth uses email/password with no Grok auth dependencies", () => {
  assert.equal(emailAndPasswordEnabled, true);

  const serverSource = readFileSync(join(authDir, "server.ts"), "utf8");
  const clientSource = readFileSync(join(authDir, "client.ts"), "utf8");
  const gatesSource = readFileSync(join(authDir, "gates.tsx"), "utf8");

  assert.match(serverSource, /emailAndPassword/);
  assert.match(serverSource, /disableSignUp:\s*true/);
  assert.doesNotMatch(serverSource, /grok|genericOAuth|gateIdentity/i);
  assert.doesNotMatch(clientSource, /grok|genericOAuth|bearer/i);
  assert.doesNotMatch(gatesSource, /grok|gateSession/i);
});
