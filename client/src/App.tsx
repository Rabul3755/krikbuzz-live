import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import MatchDetails from "./pages/MatchDetails";

const App = () => {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route
          path="/matches/:matchId"
          element={<MatchDetails />}
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;