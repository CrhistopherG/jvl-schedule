import { setCardMaker } from "@/app/card-studio/actions";
import ActionForm from "@/components/ActionForm";
import { createClient } from "@/lib/supabase/server";

type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  is_card_maker: boolean;
};

export default async function CardMakers() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, username, display_name, is_card_maker")
    .overrideTypes<Profile[], { merge: false }>();

  const people = (data ?? [])
    .map(({ id, username, display_name, is_card_maker }) => ({
      id,
      is_card_maker,
      name: display_name ? `${display_name} (${username})` : username,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const makers = people.filter((person) => person.is_card_maker);

  return (
    <section className="card flex flex-col gap-4">
      <div>
        <h2 className="section-title">Card makers ({makers.length})</h2>
        <p className="muted">
          They can add and edit drafts. Only admins can publish cards and manage
          packs.
        </p>
      </div>
      <ActionForm action={setCardMaker} className="flex flex-wrap gap-2">
        <input type="hidden" name="card_maker" value="true" />
        <select
          key={makers.length}
          name="profile_id"
          aria-label="Person"
          defaultValue=""
          required
          className="input w-full sm:w-72"
        >
          <option value="" disabled>
            Choose a person
          </option>
          {people
            .filter((person) => !person.is_card_maker)
            .map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
        </select>
        <button className="btn">Add card maker</button>
      </ActionForm>
      {makers.length > 0 && (
        <ul className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
          {makers.map((person) => (
            <li
              key={person.id}
              className="flex items-center justify-between gap-4 py-2 text-sm"
            >
              <span className="min-w-0 wrap-break-word">{person.name}</span>
              <ActionForm
                action={setCardMaker}
                confirm={`Remove ${person.name} from the card makers?`}
              >
                <input type="hidden" name="profile_id" value={person.id} />
                <input type="hidden" name="card_maker" value="false" />
                <button className="cursor-pointer font-medium text-red-700 hover:underline dark:text-red-400">
                  Remove
                </button>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
