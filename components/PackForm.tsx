import { savePack } from "@/app/card-studio/actions";
import ImageForm from "@/components/ImageForm";
import type { Pack } from "@/lib/cards";

export default function PackForm({ pack }: { pack?: Pack }) {
  return (
    <ImageForm
      action={savePack}
      images={[
        {
          name: "image_id",
          label: "Pack image",
          hint: "1000 × 1500 px",
          imageId: pack?.image_id,
          sizes: ["full", "thumb"],
        },
      ]}
      button={pack ? "Save pack" : "Create pack"}
      resetFields={pack ? [] : ["name", "description"]}
    >
      <input type="hidden" name="pack_id" value={pack?.id ?? ""} />
      <label className="label">
        Name
        <input
          name="name"
          defaultValue={pack?.name}
          required
          minLength={2}
          maxLength={40}
          placeholder="Base pack"
          className="input"
        />
      </label>
      <label className="label">
        Description
        <input
          name="description"
          defaultValue={pack?.description}
          maxLength={200}
          placeholder="Base cards of every team"
          className="input"
        />
      </label>
      <label className="label">
        Cards per pack
        <input
          name="cards_per_pack"
          type="number"
          defaultValue={pack?.cards_per_pack ?? 3}
          required
          min={1}
          max={10}
          className="input w-24"
        />
      </label>
    </ImageForm>
  );
}