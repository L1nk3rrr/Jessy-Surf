import test from "node:test";
import assert from "node:assert/strict";
import config from "../vite.config.ts";
test("Pages assets use the repository path", () =>
  assert.equal(config.base, "/Jessy-Surf/"));
