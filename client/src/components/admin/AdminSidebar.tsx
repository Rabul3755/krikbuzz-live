
import { NavLink } from "react-router-dom";

const AdminSidebar = () => {
  const navItems = [
    {
      name: "Dashboard",
      path: "/admin",
    },
    {
      name: "Manage Matches",
      path: "/admin/matches",
    },
    {
      name: "Create Match",
      path: "/admin/create-match",
    },
  ];

  return (
    <aside className="w-64 min-h-screen bg-slate-900 text-white p-5">
      <h2 className="text-2xl font-bold mb-8">
        KrikBuzz <span className="text-green-400">Admin</span>
      </h2>

      <nav className="flex flex-col gap-3">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/admin"}
            className={({ isActive }) =>
              `px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? "bg-green-500 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`
            }
          >
            {item.name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default AdminSidebar;
