"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { cardImageUrl, type Effect } from "@/lib/cards";
import styles from "./LiveCard.module.css";

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export default function LiveCard({
  name,
  imageId,
  maskId,
  effect,
}: {
  name: string;
  imageId: string;
  maskId: string | null;
  effect: Effect;
}) {
  const cardRef = useRef<HTMLButtonElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const flip = useRef(0);

  useEffect(() => {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0;
    let last = 0;
    let x = 0;
    let y = 0;
    let turn = flip.current;

    function draw(time: number) {
      const still = reducedMotion.matches;
      const ease = 1 - Math.exp(-(time - last) / 120);
      const idleX = still ? 0 : Math.sin((time / 3250) * Math.PI * 2);
      last = time;
      x += ((pointer.current?.x ?? idleX) - x) * ease;
      y += ((pointer.current?.y ?? 0) - y) * ease;
      turn = still ? flip.current : turn + (flip.current - turn) * ease;

      const style = cardRef.current?.style;
      style?.setProperty("--tilt-x", `${-y * 14}deg`);
      style?.setProperty("--tilt-y", `${x * 20 + turn}deg`);
      style?.setProperty("--light-x", `${50 + x * 45}%`);
      style?.setProperty("--light-y", `${50 + y * 45}%`);
      request = requestAnimationFrame(draw);
    }

    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, []);

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: clamp(((event.clientX - box.left) / box.width) * 2 - 1),
      y: clamp(((event.clientY - box.top) / box.height) * 2 - 1),
    };
    if (
      press.current &&
      Math.hypot(
        event.clientX - press.current.x,
        event.clientY - press.current.y,
      ) > 8
    ) {
      dragged.current = true;
    }
  }

  function handleLeave() {
    pointer.current = null;
    press.current = null;
  }

  return (
    <div
      className={styles.stage}
      onPointerDown={(event) => {
        press.current = { x: event.clientX, y: event.clientY };
        dragged.current = false;
      }}
      onPointerMove={handleMove}
      onPointerUp={(event) => {
        press.current = null;
        if (event.pointerType !== "mouse") pointer.current = null;
      }}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
    >
      <button
        ref={cardRef}
        type="button"
        aria-label={`Flip the ${name} card`}
        onClick={() => {
          if (!dragged.current) flip.current += 180;
          dragged.current = false;
        }}
        className={`${styles.card} ${maskId ? "" : styles.unmasked}`}
        style={
          maskId
            ? ({
                "--mask": `url("${cardImageUrl(maskId, "mask")}")`,
              } as React.CSSProperties)
            : undefined
        }
      >
        <span className={styles.face}>
          <Image
            src={cardImageUrl(imageId, "full")}
            alt={`${name} card`}
            width={800}
            height={1200}
            unoptimized
            draggable={false}
          />
          {effect !== "tilt" && (
            <span className={`${styles.layer} ${styles.sweep}`} />
          )}
          {effect === "holo" && (
            <span className={`${styles.layer} ${styles.rainbow}`} />
          )}
          <span className={styles.glare} />
        </span>
        <span className={`${styles.face} ${styles.back}`}>
          <Image
            src="/jvl-logo.png"
            alt=""
            width={200}
            height={200}
            draggable={false}
          />
        </span>
      </button>
    </div>
  );
}