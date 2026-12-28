export default function StaffRoleFields({
  official = false,
  media = false,
}: {
  official?: boolean;
  media?: boolean;
}) {
  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="official" defaultChecked={official} />
        Official
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="media" defaultChecked={media} />
        Media
      </label>
    </>
  );
}