import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader } from './components/Bits';
import { ShopLayout } from './components/Layout';
import { CartProvider } from './lib/cart';
import { ToastProvider } from './lib/toast';
import Basket from './pages/shop/Basket';
import Custom from './pages/shop/Custom';
import Home from './pages/shop/Home';
import NotFound from './pages/shop/NotFound';
import ProductPage from './pages/shop/ProductPage';
import Shop from './pages/shop/Shop';
import Track, { OrderPlacedPage } from './pages/shop/Track';

// the admin space is loaded only when someone opens it
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Login = lazy(() => import('./pages/admin/Login'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Orders = lazy(() => import('./pages/admin/Orders'));
const Products = lazy(() => import('./pages/admin/Products'));
const ProductEditor = lazy(() => import('./pages/admin/ProductEditor'));
const Requests = lazy(() => import('./pages/admin/Requests'));

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <CartProvider>
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route element={<ShopLayout />}>
                <Route index element={<Home />} />
                <Route path="shop" element={<Shop />} />
                <Route path="product/:slug" element={<ProductPage />} />
                <Route path="basket" element={<Basket />} />
                <Route path="order/:code" element={<OrderPlacedPage />} />
                <Route path="track" element={<Track />} />
                <Route path="custom" element={<Custom />} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="admin/login" element={<Login />} />
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="orders" element={<Orders />} />
                <Route path="products" element={<Products />} />
                <Route path="products/:id" element={<ProductEditor />} />
                <Route path="requests" element={<Requests />} />
              </Route>
            </Routes>
          </Suspense>
        </CartProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
