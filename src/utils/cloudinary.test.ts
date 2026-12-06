import { describe, it, expect } from "vitest";
import { getOptimizedImageUrl, getResponsiveSrcSet } from "./cloudinary";

describe("cloudinary image optimization helpers", () => {
  it("injects f_auto, q_auto, and width transforms into Cloudinary URLs", () => {
    const raw = "https://res.cloudinary.com/kotekwema/image/upload/v1700000000/projects/house.jpg";
    const optimized = getOptimizedImageUrl(raw, {
      width: 800,
      crop: "limit",
      quality: "auto",
      format: "auto",
    });

    expect(optimized).toBe(
      "https://res.cloudinary.com/kotekwema/image/upload/f_auto,q_auto,w_800,c_limit/v1700000000/projects/house.jpg"
    );
  });

  it("replaces existing Cloudinary transforms cleanly without duplication", () => {
    const transformed =
      "https://res.cloudinary.com/kotekwema/image/upload/w_400,c_fill/v1700000000/projects/house.jpg";
    const optimized = getOptimizedImageUrl(transformed, { width: 1400 });

    expect(optimized).toBe(
      "https://res.cloudinary.com/kotekwema/image/upload/f_auto,q_auto,w_1400,c_limit/v1700000000/projects/house.jpg"
    );
  });

  it("optimizes Unsplash URLs with auto=format and requested width", () => {
    const unsplash = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&fit=crop&q=80";
    const optimized = getOptimizedImageUrl(unsplash, { width: 600 });

    expect(optimized).toContain("w=600");
    expect(optimized).toContain("auto=format");
  });

  it("builds responsive srcSet for Cloudinary URLs and omits it for local paths", () => {
    const cloudinary = "https://res.cloudinary.com/kotekwema/image/upload/v1/projects/a.jpg";
    const srcSet = getResponsiveSrcSet(cloudinary, [400, 800]);
    expect(srcSet).toContain("w_400,c_limit/v1/projects/a.jpg 400w");
    expect(srcSet).toContain("w_800,c_limit/v1/projects/a.jpg 800w");

    expect(getResponsiveSrcSet("/assets/hero.jpg")).toBeUndefined();
  });
});
