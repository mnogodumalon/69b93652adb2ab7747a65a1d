import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import MitarbeiterverwaltungPage from '@/pages/MitarbeiterverwaltungPage';
import WerkzeugkatalogPage from '@/pages/WerkzeugkatalogPage';
import WerkzeugausleihePage from '@/pages/WerkzeugausleihePage';
import WartungUndPruefungPage from '@/pages/WartungUndPruefungPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="mitarbeiterverwaltung" element={<MitarbeiterverwaltungPage />} />
          <Route path="werkzeugkatalog" element={<WerkzeugkatalogPage />} />
          <Route path="werkzeugausleihe" element={<WerkzeugausleihePage />} />
          <Route path="wartung-und-pruefung" element={<WartungUndPruefungPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}