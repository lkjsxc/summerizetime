import assert from "node:assert/strict";
import test from "node:test";
import { compactBands } from "../dist/web/audio.js";

test("spreads low voice energy across the waveform", () => {
  const data = new Uint8Array(64);
  data[0] = 180;
  data[1] = 160;
  data[2] = 120;
  data[3] = 80;

  const bands = compactBands(data);

  assert.equal(bands.length, 24);
  assert.ok(bands.filter((value) => value > 5).length > 10);
  assert.ok(Math.max(...bands) > Math.min(...bands));
});
