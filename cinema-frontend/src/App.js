import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';     // или откуда у тебя страницы
import SeatsPage from './pages/SeatsPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/seats/:sessionId" element={<SeatsPage />} />
        {/* другие роуты */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;   // ← вот это ключевое