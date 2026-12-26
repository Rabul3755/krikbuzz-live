import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import MatchDetails from "./pages/MatchDetails";
import AdminDashboard from "./pages/AdminDashboard";
import CreateMatch from "./pages/CreateMatch";
import Login from "./pages/Login";
import LiveScoring from "./pages/LiveScoring";
import Signup from "./pages/Signup";

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}

        <Route path="/" element={<Home />} />
        <Route path="/matches/:matchId" element={<MatchDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        {/* Admin routes */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/create-match" element={<CreateMatch />} />
        <Route path="/admin/scoring/:matchId" element={<LiveScoring />} />

        <Route
          path="/admin/matches"
          element={<Navigate to="/admin" replace />}
        />

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
