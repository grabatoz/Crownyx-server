import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardService } from '../services/api'
import toast from 'react-hot-toast'
import {
  Package,
  FolderTree,
  ShoppingCart,
  MessageSquare,
  FileText,
  Edit,
} from 'lucide-react'

const Dashboard = () => {
  const [stats, setStats] = useState(null)
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      const data = await dashboardService.getStats()
      setStats(data.stats)
      setRecentActivity(data.recentActivity)
    } catch (error) {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Loading...</div>
  }

  const statCards = [
    {
      name: 'Total Products',
      value: stats?.totalProducts || 0,
      icon: Package,
      color: 'bg-blue-500',
      href: '/products',
    },
    {
      name: 'Categories',
      value: stats?.totalCategories || 0,
      icon: FolderTree,
      color: 'bg-green-500',
      href: '/categories',
    },
    {
      name: 'Orders',
      value: stats?.totalOrders || 0,
      icon: ShoppingCart,
      color: 'bg-yellow-500',
      href: '#',
    },
    {
      name: 'Pending Reviews',
      value: stats?.pendingReviews || 0,
      icon: MessageSquare,
      color: 'bg-red-500',
      href: '/reviews',
    },
    {
      name: 'Published',
      value: stats?.publishedProducts || 0,
      icon: FileText,
      color: 'bg-purple-500',
      href: '/products?status=PUBLISHED',
    },
    {
      name: 'Drafts',
      value: stats?.draftProducts || 0,
      icon: Edit,
      color: 'bg-gray-500',
      href: '/products?status=DRAFT',
    },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Dashboard
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Link
              key={stat.name}
              to={stat.href}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center">
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {stat.name}
                  </p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Recent Activity
          </h2>
        </div>
        <div className="p-6">
          {recentActivity.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-4">
              No recent activity
            </p>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0"
                >
                  <div>
                    <Link
                      to={`/products/${product.id}/edit`}
                      className="font-medium text-gray-900 dark:text-white hover:text-blue-600"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {product.category?.name} •{' '}
                      {new Date(product.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded ${
                      product.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {product.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
