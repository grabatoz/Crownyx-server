import { useState, useEffect } from 'react'
import { categoriesService } from '../services/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2 } from 'lucide-react'

const Categories = () => {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    try {
      const data = await categoriesService.getAll()
      setCategories(data)
    } catch (error) {
      toast.error('Failed to load categories')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Categories</h1>
        <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md">
          <Plus className="h-4 w-4 mr-2" />
          Add Category
        </button>
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category) => (
            <div
              key={category.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <h3 className="font-semibold text-lg">{category.name}</h3>
              {category.nameAr && (
                <p className="text-gray-600 dark:text-gray-400">{category.nameAr}</p>
              )}
              <div className="mt-4 flex space-x-2">
                <button className="text-blue-600">
                  <Edit className="h-4 w-4" />
                </button>
                <button className="text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Categories
