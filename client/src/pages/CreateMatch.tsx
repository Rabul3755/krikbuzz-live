
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../components/admin/AdminSidebar";
import CreateMatchForm from "../components/admin/CreateMatchForm";

const CreateMatch = () => {
  const navigate = useNavigate();

  const handleMatchCreated = () => {
    navigate("/admin");
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      <AdminSidebar />

      <main className="flex-1 p-6 md:p-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Create Match
          </h1>

          <p className="text-slate-500 mt-2">
            Add a new cricket match to KrikBuzz Live.
          </p>
        </div>

        <CreateMatchForm onMatchCreated={handleMatchCreated} />
      </main>
    </div>
  );
};

export default CreateMatch;
