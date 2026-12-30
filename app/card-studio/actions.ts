"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  CARD_BUCKET,
  RARITY_COLUMNS,
  type Card,
  type PackChance,
  type Rarity,
  type SaveResult,
} from "@/lib/cards";
import { createClient } from "@/lib/supabase/server";

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim();

async function removeImages(...imageIds: (string | null | undefined)[]) {
  const paths = imageIds
    .filter(Boolean)
    .flatMap((id) => [`${id}/full`, `${id}/thumb`, `${id}/mask`]);
  if (!paths.length) return;
  const supabase = await createClient();
  await supabase.storage.from(CARD_BUCKET).remove(paths);
}

export async function savePack(formData: FormData): Promise<SaveResult> {
  const id = text(formData, "pack_id");
  const imageId = text(formData, "image_id");
  const fields = {
    name: text(formData, "name"),
    description: text(formData, "description"),
    cards_per_pack: Number(text(formData, "cards_per_pack")),
    ...(imageId && { image_id: imageId }),
  };
  const supabase = await createClient();

  const { data: old } = id
    ? await supabase
        .from("card_packs")
        .select("image_id")
        .eq("id", id)
        .maybeSingle<{ image_id: string | null }>()
    : { data: null };
  const { data, error } = await (
    id
      ? supabase.from("card_packs").update(fields).eq("id", id)
      : supabase.from("card_packs").insert(fields)
  ).select("id");

  if (error?.code === "23505") {
    return { ok: false, message: "That pack name is taken." };
  }
  if (error || !data.length) {
    return { ok: false, message: "Could not save the pack. Try again." };
  }

  if (imageId) await removeImages(old?.image_id);
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Pack saved." : "Pack created." };
}

export async function deletePack(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("card_packs")
    .delete()
    .eq("id", text(formData, "pack_id"))
    .select("image_id");
  if (error || !data.length) return "Could not delete the pack. Try again.";

  await removeImages(data[0].image_id);
  revalidatePath("/", "layout");
  redirect("/card-studio/packs");
}

export async function savePackChances(
  packId: string,
  chances: PackChance[],
): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_pack_chances", {
    target_pack: packId,
    chances,
  });
  if (error?.message.includes("invalid_total")) {
    return { ok: false, message: "The chances must add up to 100%." };
  }
  if (error) {
    return { ok: false, message: "Could not save the chances. Try again." };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Chances saved." };
}

export async function savePackCards(
  packId: string,
  cardIds: string[],
): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_pack_cards", {
    target_pack: packId,
    card_ids: cardIds,
  });
  if (error) {
    return { ok: false, message: "Could not save the cards. Try again." };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Cards saved." };
}

export async function saveRarities(
  rarities: (Omit<Rarity, "id"> & { id: string | null })[],
): Promise<SaveResult & { rarities?: Rarity[] }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_rarities", {
    new_rarities: rarities,
  });

  if (error?.code === "23505") {
    return { ok: false, message: "Two rarities have the same name." };
  }
  if (error?.code === "23503") {
    return {
      ok: false,
      message: "A rarity used by cards or packs can't be removed.",
    };
  }
  if (error) {
    return { ok: false, message: "Could not save the rarities. Try again." };
  }

  const { data } = await supabase
    .from("rarities")
    .select(RARITY_COLUMNS)
    .order("rank")
    .overrideTypes<Rarity[], { merge: false }>();
  revalidatePath("/", "layout");
  return { ok: true, message: "Rarities saved.", rarities: data ?? undefined };
}

export async function saveCard(formData: FormData): Promise<SaveResult> {
  const id = text(formData, "card_id");
  const imageId = text(formData, "image_id");
  const maskId = text(formData, "mask_id");
  const rating = text(formData, "rating");
  const fields = {
    player_name: text(formData, "player_name"),
    nickname: text(formData, "nickname") || null,
    rarity_id: text(formData, "rarity_id"),
    season_id: text(formData, "season_id"),
    team_id: text(formData, "team_id") || null,
    position: text(formData, "position") || null,
    rating: rating ? Number(rating) : null,
    ...(imageId && { image_id: imageId }),
    ...(maskId && { mask_id: maskId }),
  };
  if (!fields.player_name) {
    return { ok: false, message: "Write the player's name." };
  }
  if (!id && !imageId) return { ok: false, message: "Choose the card image." };

  const supabase = await createClient();
  const { data: old } = id
    ? await supabase
        .from("cards")
        .select("image_id, mask_id")
        .eq("id", id)
        .maybeSingle<Pick<Card, "image_id" | "mask_id">>()
    : { data: null };
  const { data, error } = await (
    id
      ? supabase.from("cards").update(fields).eq("id", id)
      : supabase.from("cards").insert(fields)
  ).select("id");

  if (error) {
    return { ok: false, message: "Could not save the card. Try again." };
  }
  if (!data.length) {
    return { ok: false, message: "Only admins can change a published card." };
  }

  await removeImages(imageId && old?.image_id, maskId && old?.mask_id);
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: id ? "Card saved." : `${fields.player_name} saved as a draft.`,
  };
}

export async function deleteCard(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cards")
    .delete()
    .eq("id", text(formData, "card_id"))
    .select("image_id, mask_id");
  if (error || !data.length) return "Could not delete the card. Try again.";

  await removeImages(data[0].image_id, data[0].mask_id);
  revalidatePath("/", "layout");
  redirect("/card-studio");
}

export async function setPublished(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_card_published", {
    target_card: text(formData, "card_id"),
    published: formData.get("published") === "true",
  });
  if (error) return "Could not change the card. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function publishDrafts(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("publish_cards", {
    card_ids: formData.getAll("card_id"),
  });
  if (error) return "Could not publish the drafts. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function setCardMaker(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_card_maker", {
    target_profile: text(formData, "profile_id"),
    card_maker: formData.get("card_maker") === "true",
  });
  if (error) return "Could not change the role. Try again.";

  revalidatePath("/", "layout");
  return "";
}