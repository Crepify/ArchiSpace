import { NextResponse } from "next/server";
import path from "path";
import sharp from "sharp";
import { createWorker } from "tesseract.js";
import { parseAmritaMarksText } from "@/lib/amrita-grading";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "Please attach a screenshot image (PNG, JPG, or WebP)." }, { status: 400 });
    }

    if (file.size > 12 * 1024 * 1024) {
      return NextResponse.json({ error: "Screenshot must be under 12 MB." }, { status: 400 });
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());

    // Upscale + normalize + sharpen so portal table text & decimals OCR cleanly
    const processed = await sharp(inputBuffer)
      .resize({ width: 2800, withoutEnlargement: false })
      .grayscale()
      .normalize()
      .sharpen()
      .png()
      .toBuffer();

    const langPath = path.join(process.cwd(), "node_modules/@tesseract.js-data/eng/4.0.0_best_int");
    worker = await createWorker("eng", 1, { langPath, cachePath: "/tmp", gzip: true });

    const { data } = await worker.recognize(processed);
    const parsed = parseAmritaMarksText(data.text);

    return NextResponse.json({
      rawText: data.text,
      confidence: data.confidence,
      termDetected: parsed.termDetected,
      rows: parsed.rows,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not process screenshot.";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // ignore cleanup error
      }
    }
  }
}
