import test from "node:test";
import assert from "node:assert/strict";
import { evaluateImageReadiness } from "./qa/image-readiness";

test("D1-IMG-01: evaluateImageReadiness passes when all visible images are complete, decoded, and naturalWidth > 0", () => {
  const report = evaluateImageReadiness([
    {
      src: "https://www.prepford.com/_next/image?url=%2Fhero.png&w=1080&q=75",
      visible: true,
      complete: true,
      naturalWidth: 1080,
      naturalHeight: 720,
      decodeOk: true,
      httpStatus: 200,
    },
    {
      src: "https://www.prepford.com/hidden-icon.png",
      visible: false,
      complete: false,
      naturalWidth: 0,
      decodeOk: false,
    },
  ]);

  assert.equal(report.totalVisibleImages, 1);
  assert.equal(report.readyImages, 1);
  assert.equal(report.brokenImages.length, 0);
});

test("D1-IMG-02: evaluateImageReadiness still fails genuine broken images even when HTTP status is 200", () => {
  const report = evaluateImageReadiness([
    {
      src: "https://www.prepford.com/_next/image?url=%2Fcorrupt.png&w=640&q=75",
      visible: true,
      complete: true,
      naturalWidth: 0,
      decodeOk: false,
      decodeError: "Image failed to load (naturalWidth === 0)",
      httpStatus: 200,
    },
    {
      src: "https://www.prepford.com/_next/image?url=%2Fbad-decode.webp&w=640&q=75",
      visible: true,
      complete: true,
      naturalWidth: 640,
      decodeOk: false,
      decodeError: "EncodingError: The source image cannot be decoded.",
      httpStatus: 200,
    },
  ]);

  assert.equal(report.totalVisibleImages, 2);
  assert.equal(report.readyImages, 0);
  assert.equal(report.brokenImages.length, 2);
  assert.equal(report.brokenImages[0].httpStatus, 200);
  assert.equal(report.brokenImages[1].decodeOk, false);
  assert.match(report.brokenImages[1].decodeError ?? "", /cannot be decoded/);
});

test("D1-IMG-03: evaluateImageReadiness flags timed-out lazy images with diagnostic state", () => {
  const report = evaluateImageReadiness([
    {
      src: "https://www.prepford.com/_next/image?url=%2Fslow.png&w=640&q=75",
      loading: "lazy",
      visible: true,
      complete: false,
      naturalWidth: 0,
      decodeOk: false,
      timedOut: true,
      decodeError: "Image did not complete loading within 8000ms",
    },
  ]);

  assert.equal(report.brokenImages.length, 1);
  assert.equal(report.brokenImages[0].timedOut, true);
  assert.equal(report.brokenImages[0].loading, "lazy");
});
