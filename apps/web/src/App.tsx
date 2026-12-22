import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import "./App.css";

import SearchPage from "./pages/SearchPage";
import SearchResultsPage from "./pages/SearchResultsPage";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<SearchPage />} />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
