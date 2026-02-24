import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { productsService, categoriesService } from '../services/api'
import toast from 'react-hot-toast'
import { useForm } from 'react-hook-form'

const ProductForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState([])
  const { register, handleSubmit, setValue, watch } = useForm()

  useEffect(() => {
    loadCategories()
    if (id) {
      loadProduct()
    }
  }, [id])

  const loadCategories = async () => {
    try {
      const data = await categoriesService.getAll()
      setCategories(data)
    } catch (error) {
      toast.error('Failed to load categories')
    }
  }

  const loadProduct = async () => {
    try {
      const product = await productsService.getById(id)
      Object.keys(product).forEach((key) => {
        if (key !== 'images' && key !== 'category') {
          setValue(key, product[key])
        }
      })
      if (product.category) {
        setValue('categoryId', product.category.id)
      }
    } catch (error) {
      toast.error('Failed to load product')
    }
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      if (id) {
        await productsService.update(id, data)
        toast.success('Product updated')
      } else {
        await productsService.create(data)
        toast.success('Product created')
      }
      navigate('/products')
    } catch (error) {
      toast.error(error.message || 'Failed to save product')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">
        {id ? 'Edit Product' : 'New Product'}
      </h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name *</label>
              <input
                {...register('name', { required: true })}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">SKU *</label>
              <input
                {...register('sku', { required: true })}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category *</label>
              <select
                {...register('categoryId', { required: true })}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Price *</label>
              <input
                type="number"
                step="0.01"
                {...register('price', { required: true })}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Discount (%)</label>
              <input
                type="number"
                step="0.01"
                {...register('discount')}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Brand</label>
              <input
                {...register('brand')}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              {...register('description')}
              rows={4}
              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
            />
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              {...register('status')}
              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700"
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="px-4 py-2 border rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default ProductForm
