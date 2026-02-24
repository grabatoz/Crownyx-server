import { useState, useEffect } from 'react'
import { aboutService } from '../services/api'
import toast from 'react-hot-toast'

const About = () => {
  const [about, setAbout] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAbout()
  }, [])

  const loadAbout = async () => {
    try {
      const data = await aboutService.get()
      setAbout(data)
    } catch (error) {
      toast.error('Failed to load about page')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">About Page</h1>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <p>About page management coming soon...</p>
        </div>
      )}
    </div>
  )
}

export default About
