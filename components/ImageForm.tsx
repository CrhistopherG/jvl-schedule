"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { removeCardImages, uploadCardImage } from "@/lib/cardImages";
import { cardImageUrl, type ImageSize, type SaveResult } from "@/lib/cards";

type ImageField = {
  name: string;
  label: string;
  hint: string;
  imageId?: string | null;
  sizes: ImageSize[];
};

type Picked = { file: File; url: string };

export default function ImageForm({
  action,
  images,
  button,
  resetFields = [],
  children,
}: {
  action: (formData: FormData) => Promise<SaveResult>;
  images: ImageField[];
  button: string;
  resetFields?: string[];
  children: React.ReactNode;
}) {
  const [picked, setPicked] = useState<Record<string, Picked>>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function pick(name: string, file: File | undefined) {
    if (!file) return;
    if (picked[name]) URL.revokeObjectURL(picked[name].url);
    setPicked({ ...picked, [name]: { file, url: URL.createObjectURL(file) } });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setMessage("");

    startTransition(async () => {
      const uploaded: string[] = [];
      try {
        for (const { name, sizes } of images) {
          if (!picked[name]) continue;
          const imageId = await uploadCardImage(picked[name].file, sizes);
          uploaded.push(imageId);
          formData.set(name, imageId);
        }
      } catch {
        await removeCardImages(uploaded);
        setMessage("Could not upload this image. Try another one.");
        return;
      }

      try {
        const result = await action(formData);
        setMessage(result.message);
        if (!result.ok) {
          await removeCardImages(uploaded);
          return;
        }
      } catch {
        setMessage("Could not save. Check your connection and try again.");
        return;
      }

      Object.values(picked).forEach(({ url }) => URL.revokeObjectURL(url));
      setPicked({});
      for (const name of resetFields) {
        const field = form.elements.namedItem(name);
        if (field instanceof HTMLInputElement) field.value = "";
      }
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset
        disabled={pending}
        className="flex min-w-0 flex-col gap-6 sm:flex-row"
      >
        <div className="flex shrink-0 justify-center gap-4">
          {images.map(({ name, label, hint, imageId, sizes }) => {
            const src =
              picked[name]?.url ??
              (imageId && cardImageUrl(imageId, sizes[sizes.length - 1]));

            return (
              <div key={name} className="flex w-32 flex-col gap-2 text-center">
                <span className="text-sm font-medium">{label}</span>
                <span className="flex aspect-2/3 items-center justify-center overflow-hidden rounded-lg bg-black text-sm text-zinc-400">
                  {src ? (
                    <Image
                      src={src}
                      alt={label}
                      width={300}
                      height={450}
                      unoptimized
                      className="size-full object-contain"
                    />
                  ) : (
                    "No image"
                  )}
                </span>
                <label className="btn-secondary focus-within:ring-2 focus-within:ring-zinc-500">
                  {src ? "Change" : "Choose"}
                  <input
                    type="file"
                    aria-label={label}
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      pick(name, event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {hint}
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex min-w-0 grow flex-col gap-4">
          {children}
          <button className="btn self-start">
            {pending ? "Saving..." : button}
          </button>
          <p aria-live="polite" className="muted">
            {message}
          </p>
        </div>
      </fieldset>
    </form>
  );
}