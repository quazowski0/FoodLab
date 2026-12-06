import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Summary from './pages/Summary.jsx';
import PantryHub from './pages/PantryHub.jsx';
import Recipes from './pages/Recipes.jsx';
import RecipePage from './pages/RecipePage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import { PantryProvider } from './features/spizarnia';
import SettingsProvider from './features/makro/SettingsProvider.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import EnergyToggle from './components/EnergyToggle.jsx';
import Footer from './components/Footer.jsx';

const NotFound = () => (
  <section className="page page--center">
    <h2>Nie ma takiej strony</h2>
    <p>Sprawdź adres albo wróć na stronę główną.</p>
    <Link to="/" className="btn btn--primary">Strona główna</Link>
  </section>
);

const navItems = [
  { to: '/spizarnia', label: 'Spiżarnia' },
  { to: '/przepisy', label: 'Przepisy' },
  { to: '/podsumowanie', label: 'Filtry i makro' },
];

function AppShell() {
  const location = useLocation();

  return (
    <div className="app">
      <header className="topbar">
        <div className="container topbar__inner">
          <Link to="/" className="brand" aria-label="FoodLab, strona główna">
            <span>FoodLab</span>
          </Link>

          {/* Główna nawigacja projektu */}
          <nav className="nav" aria-label="Główna nawigacja">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className="nav__link">
                {item.label}
              </NavLink>
            ))}
          </nav>
          {/* ustawienia globalne (useSettings): jednostka energii i motyw */}
          <div className="topbar__tools">
            <EnergyToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Dynamiczne renderowanie widoków */}
      {/* key = adres, żeby każda podstrona wjeżdżała z animacją */}
      <main className="container main route-fade" key={location.pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/spizarnia" element={<PantryHub />} />
          {/* stary adres bazy produktów: baza jest teraz częścią spiżarni */}
          <Route path="/baza" element={<Navigate to="/spizarnia?zakladka=baza" replace />} />
          <Route path="/produkt/:kod" element={<ProductPage />} />
          <Route path="/przepisy" element={<Recipes />} />
          <Route path="/przepisy/:id" element={<RecipePage />} />
          <Route path="/podsumowanie" element={<Summary />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <Router>
      {/* ustawienia widoczne w całej aplikacji (motyw, kcal/kJ): useSettings() */}
      <SettingsProvider>
        {/* wspólny stan spiżarni dla wszystkich modułów: usePantry() */}
        <PantryProvider>
          <AppShell />
        </PantryProvider>
      </SettingsProvider>
    </Router>
  );
}

export default App;
