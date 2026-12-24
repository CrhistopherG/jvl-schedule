"use client";

import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

export default function LoginButton({
  large = false,
  next = "/",
}: {
  large?: boolean;
  next?: string;
}) {
  async function handleLogin() {
    const supabase = createClient();
    const callback = new URL("/auth/callback", window.location.origin);
    if (next !== "/") callback.searchParams.set("next", next);

    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: callback.toString() },
    });
  }

  if (large) {
    return (
      <button type="button" onClick={handleLogin} className="btn-discord">
        <Image
          src="/discord-logo.svg"
          alt=""
          width={22}
          height={22}
          className="brightness-0 invert"
        />
        Sign in with Discord
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogin}
      className="btn-discord px-3 py-2 flex cursor-pointer items-center"
    >
      Sign in
      <Image src="/discord-logo.svg" alt="" className="brightness-0 invert" width={16} height={16} />
    </button>
  );
}