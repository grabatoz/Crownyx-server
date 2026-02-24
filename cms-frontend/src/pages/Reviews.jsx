import { useState, useEffect } from 'react'
import { reviewsService } from '../services/api'
import toast from 'react-hot-toast'

const Reviews = () => {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadReviews()
  }, [])

  const loadReviews = async () => {
    try {
      const data = await reviewsService.getAll()
      setReviews(data.data)
    } catch (error) {
      toast.error('Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Reviews</h1>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <p>Reviews management coming soon...</p>
        </div>
      )}
    </div>
  )
}

export default Reviews
