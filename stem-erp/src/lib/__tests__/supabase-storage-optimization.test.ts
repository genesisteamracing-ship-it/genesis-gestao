import { describe, it } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {
  buildEngineeringImagePath,
  MAX_ENGINEERING_STORED_IMAGE_BYTES,
  optimizeEngineeringImageToWebp,
} from "../supabase-storage";

sharp.concurrency(1);

describe("supabase-storage WebP optimization", () => {
  it("gera caminho de armazenamento sempre com extensão .webp", () => {
    const path = buildEngineeringImagePath({
      teamId: "team-abc",
      category: "wheels",
    });

    assert.match(path, /^team-abc\/wheels\/[0-9a-f-]+\.webp$/);
  });

  it("converte PNG grande para WebP, redimensiona para <= 1280px e respeita teto de 500 KB", async () => {
    const largePng = await sharp({
      create: {
        width: 1600,
        height: 1200,
        channels: 3,
        background: { r: 28, g: 92, b: 168 },
      },
    })
      .png()
      .toBuffer();

    const optimized = await optimizeEngineeringImageToWebp(largePng);
    const metadata = await sharp(optimized).metadata();

    assert.equal(metadata.format, "webp");
    assert.ok((metadata.width ?? 0) <= 1280);
    assert.ok((metadata.height ?? 0) <= 1280);
    assert.ok(optimized.byteLength <= MAX_ENGINEERING_STORED_IMAGE_BYTES);
  });

  it("rejeita buffer vazio", async () => {
    await assert.rejects(() =>
      optimizeEngineeringImageToWebp(Buffer.alloc(0))
    );
  });
});
