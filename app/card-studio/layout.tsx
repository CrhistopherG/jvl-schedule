import AdminTabs from "@/components/AdminTabs";
import StudioTabs from "@/components/StudioTabs";
import { getStudioAccess } from "@/lib/studio";

export default async function CardStudioLayout({
  children,
}: LayoutProps<"/card-studio">) {
  const { isAdmin } = await getStudioAccess();

  return (
    <div className="flex flex-col gap-8">
      {isAdmin && (
        <>
          <AdminTabs />
          <StudioTabs />
        </>
      )}
      {children}
    </div>
  );
}