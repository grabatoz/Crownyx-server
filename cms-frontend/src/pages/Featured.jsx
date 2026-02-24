import { useState, useEffect } from 'react'
import { featuredService, productsService } from '../services/api'
import toast from 'react-hot-toast'

const Featured = () => {
  const [featured, setFeatured] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [featuredData, productsData] = await Promise.all([
        featuredService.get().catch(() => null),
        productsService.getAll({ limit: 100 }),
      ])
      setFeatured(featuredData)
      setProducts(productsData.data)
    } catch (error) {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Featured Product</h1>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <p>Featured product management coming soon...</p>
        </div>
      )}
    </div>
  )
}

export default Featured
