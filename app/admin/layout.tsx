import AdminTabs from "@/components/AdminTabs";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-col gap-8">
      <AdminTabs />
      {children}
    </div>
  );
}
