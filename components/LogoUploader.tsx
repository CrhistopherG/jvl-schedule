"use client";

import { useRef, useState, useTransition } from "react";
import { removeLogo, uploadLogo } from "@/app/team/actions";
import TeamLogo from "./TeamLogo";

const SIZE = 256;

// Recorta la imagen al centro y la convierte en un PNG de 256x256
async function toSquarePng(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Invalid image"))),
      "image/png",
    ),
  );
}

export default function LogoUploader({
  teamId,
  name,
  path,
}: {
  teamId: string;
  name: string;
  path: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function handleFile(file: File | undefined) {
    if (!file) return;
    setMessage("");
    startTransition(async () => {
      try {
        const png = await toSquarePng(file);
        const formData = new FormData();
        formData.set("team_id", teamId);
        formData.set("logo", new File([png], "logo.png", { type: "image/png" }));
        setMessage(await uploadLogo(formData));
      } catch {
        setMessage("Could not upload this image. Try another one.");
      }
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  function handleRemove() {
    if (!window.confirm("Remove the team logo?")) return;
    startTransition(async () => setMessage(await removeLogo(teamId)));
  }

  return (
    <section className="card flex flex-wrap items-center gap-4">
      <TeamLogo name={name} path={path} size={80} />
      <div className="flex flex-col gap-2">
        <h2 className="section-title">Team logo</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="btn"
          >
            {pending ? "Saving..." : path ? "Change logo" : "Upload logo"}
          </button>
          {path && (
            <button
              type="button"
              disabled={pending}
              onClick={handleRemove}
              className="btn-danger"
            >
              Remove
            </button>
          )}
        </div>
        <p aria-live="polite" className="muted">
          {message || "PNG, JPG or WebP. It will be cropped to a square."}
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        aria-label="Team logo file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </section>
  );
}