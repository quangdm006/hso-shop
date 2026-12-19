import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import RequireAuth from './components/RequireAuth';
import Home from './pages/Home';
import Listings from './pages/Listings';
import ListingDetail from './pages/ListingDetail';
import PostListing from './pages/PostListing';
import MyListings from './pages/MyListings';
import Seller from './pages/Seller';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Pricing from './pages/Pricing';
import Verify from './pages/Verify';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <Header />
      <main className="container main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nick" element={<Listings />} />
          <Route path="/nick/:id" element={<ListingDetail />} />
          <Route path="/dang-tin" element={<RequireAuth><PostListing /></RequireAuth>} />
          <Route path="/nick/:id/sua" element={<RequireAuth><PostListing /></RequireAuth>} />
          <Route path="/tin-cua-toi" element={<RequireAuth><MyListings /></RequireAuth>} />
          <Route path="/tai-khoan" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/nguoi-ban/:username" element={<Seller />} />
          <Route path="/bang-gia" element={<Pricing />} />
          <Route path="/xac-minh" element={<RequireAuth><Verify /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
          <Route path="/dang-nhap" element={<Login />} />
          <Route path="/dang-ky" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
