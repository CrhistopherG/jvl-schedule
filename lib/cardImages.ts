import { CARD_BUCKET, type ImageSize } from "@/lib/cards";
import { createClient } from "@/lib/supabase/client";

const SIZES = {
  full: { width: 800, height: 1200 },
  thumb: { width: 300, height: 450 },
  mask: { width: 400, height: 600 },
};

function brightnessToAlpha(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const brightness =
      data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    data[i + 3] = (brightness * data[i + 3]) / 255;
    data[i] = data[i + 1] = data[i + 2] = 255;
  }
  context.putImageData(image, 0, 0);
}

async function resize(image: ImageBitmap, size: ImageSize) {
  const { width, height } = SIZES[size];
  const scale = Math.min(width / image.width, height / image.height, 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (size === "mask") brightnessToAlpha(context);

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Invalid image"))),
      "image/webp",
      0.9,
    ),
  );
}

export async function uploadCardImage(file: File, sizes: ImageSize[]) {
  const image = await createImageBitmap(file);
  const blobs = await Promise.all(sizes.map((size) => resize(image, size)));
  image.close();

  const imageId = crypto.randomUUID();
  const bucket = createClient().storage.from(CARD_BUCKET);
  const uploads = await Promise.all(
    sizes.map((size, index) =>
      bucket.upload(`${imageId}/${size}`, blobs[index], {
        contentType: blobs[index].type,
        cacheControl: "31536000",
      }),
    ),
  );

  if (uploads.some(({ error }) => error)) {
    await removeCardImages([imageId]);
    throw new Error("Upload failed");
  }
  return imageId;
}

export async function removeCardImages(imageIds: string[]) {
  if (!imageIds.length) return;
  await createClient()
    .storage.from(CARD_BUCKET)
    .remove(
      imageIds.flatMap((id) => [`${id}/full`, `${id}/thumb`, `${id}/mask`]),
    );
}