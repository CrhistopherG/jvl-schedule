import Link from "next/link";
import { redirect } from "next/navigation";
import { setStaffRoles } from "@/app/staff/actions";
import ActionForm from "@/components/ActionForm";
import StaffRoleFields from "@/components/StaffRoleFields";
import { createClient } from "@/lib/supabase/server";

type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  is_official: boolean;
  is_media: boolean;
};

export default async function AdminStaffPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name, is_official, is_media")
    .overrideTypes<Profile[], { merge: false }>();

  const people = (profiles ?? [])
    .map((profile) => ({
      ...profile,
      name: profile.display_name
        ? `${profile.display_name} (${profile.username})`
        : profile.username,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const staff = people.filter(
    (person) => person.is_official || person.is_media,
  );
  const others = people.filter(
    (person) => !person.is_official && !person.is_media,
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin" className="muted">
          ← Back to admin
        </Link>
        <h1 className="page-title">Officials and media</h1>
        <p className="muted">
          Removing a role also removes that person from their upcoming matches
          in that role.
        </p>
      </div>

      <section className="card flex flex-col gap-4">
        <h2 className="section-title">Add a person</h2>
        <ActionForm
          action={setStaffRoles}
          className="flex flex-wrap items-center gap-4"
        >
          <select
            name="profile_id"
            aria-label="Person"
            defaultValue=""
            required
            className="input w-full sm:w-72"
          >
            <option value="" disabled>
              Choose a person
            </option>
            {others.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
          <StaffRoleFields />
          <button className="btn">Save roles</button>
        </ActionForm>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">Current staff ({staff.length})</h2>
        {staff.length === 0 && (
          <p className="card muted">Nobody has these roles yet.</p>
        )}
        <ul className="flex flex-col gap-3">
          {staff.map((person) => (
            <li
              key={`${person.id}-${person.is_official}-${person.is_media}`}
              className="card flex flex-wrap items-center justify-between gap-4"
            >
              <p className="min-w-0 font-medium wrap-break-word">
                {person.name}
              </p>
              <ActionForm
                action={setStaffRoles}
                className="flex flex-wrap items-center gap-4"
              >
                <input type="hidden" name="profile_id" value={person.id} />
                <StaffRoleFields
                  official={person.is_official}
                  media={person.is_media}
                />
                <button className="btn-secondary">Save</button>
              </ActionForm>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}