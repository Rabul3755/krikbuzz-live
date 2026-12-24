import { Link } from "react-router-dom";

const Navbar = () => {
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

          <a href="#upcoming-matches" className="transition hover:text-emerald-600">
            Upcoming
          </a>
        </div>

        <div className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
          CRICKET CENTER
        </div>
      </div>
    </nav>
  );
};

export default Navbar;