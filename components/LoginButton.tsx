"use client";

import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

export default function LoginButton() {
  async function handleLogin() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <button
      type="button"
      onClick={handleLogin}
      className="flex cursor-pointer items-center gap-x-2 hover:text-(--color-primary)"
    >
      Log in
      <Image src="/discord-logo.svg" alt="" width={16} height={16} />
    </button>
  );
}