import Image from "next/image";
import { cardImageUrl } from "@/lib/cards";

export default function CardImage({
  imageId,
  alt,
}: {
  imageId: string | null;
  alt: string;
}) {
  if (!imageId) {
    return (
      <span className="flex aspect-2/3 w-full items-center justify-center rounded-lg bg-zinc-100 text-sm text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
        No image
      </span>
    );
  }

  return (
    <Image
      src={cardImageUrl(imageId, "thumb")}
      alt={alt}
      width={300}
      height={450}
      unoptimized
      className="aspect-2/3 w-full object-contain"
    />
  );
}