
import { Link } from "react-router-dom";
import { useState } from "react";
import { logoutUser } from "../services/authService";

interface StoredUser {
  id: string;
  username: string;
  email: string;
  role: "user" | "admin";
  points: number;
}

const Navbar = () => {
  const [currentUser, setCurrentUser] = useState<StoredUser | null>(() => {
    const storedUser = localStorage.getItem("user");

    try {
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="text-2xl font-extrabold tracking-tight">
          <span className="text-emerald-600">KrikBuzz</span>
          <span className="text-slate-900">Live</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-semibold text-slate-600 sm:flex">
          <Link to="/" className="transition hover:text-emerald-600">
            Home
          </Link>

          <a href="#live-matches" className="transition hover:text-emerald-600">
            Live Matches
          </a>

          <a
            href="#upcoming-matches"
            className="transition hover:text-emerald-600"
          >
            Upcoming
          </a>
        </div>

        <div className="flex items-center gap-2">
          {currentUser ? (
            <>
              <span className="hidden text-sm font-semibold text-slate-700 sm:block">
                Hi, {currentUser.username}
              </span>

              {currentUser.role === "admin" && (
                <Link
                  to="/admin"
                  className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Admin
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg border border-emerald-600 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
