import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductForm from './pages/ProductForm'
import Categories from './pages/Categories'
import Featured from './pages/Featured'
import Settings from './pages/Settings'
import Translations from './pages/Translations'
import About from './pages/About'
import Media from './pages/Media'
import Reviews from './pages/Reviews'
import Catalogue from './pages/Catalogue'
import Layout from './components/layout/Layout'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="categories" element={<Categories />} />
            <Route path="featured" element={<Featured />} />
            <Route path="settings" element={<Settings />} />
            <Route path="translations" element={<Translations />} />
            <Route path="about" element={<About />} />
            <Route path="media" element={<Media />} />
            <Route path="catalogue" element={<Catalogue />} />
            <Route path="reviews" element={<Reviews />} />
          </Route>
        </Routes>
        <Toaster position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
