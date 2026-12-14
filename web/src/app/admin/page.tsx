import AdminPanel from "./AdminPanel";

export const metadata = { title: "مدیریت سایت", robots: { index: false } };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <AdminPanel />
    </div>
  );
}
