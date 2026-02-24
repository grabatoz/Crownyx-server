import { useState, useEffect } from 'react'
import { mediaService } from '../services/api'
import toast from 'react-hot-toast'

const Media = () => {
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadMedia()
  }, [])

  const loadMedia = async () => {
    try {
      const data = await mediaService.getAll()
      setMedia(data.data)
    } catch (error) {
      toast.error('Failed to load media')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Media Library</h1>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {media.map((item) => (
            <div key={item.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-2">
              <img src={item.url} alt={item.filename} className="w-full h-32 object-cover rounded" />
              <p className="text-xs mt-2 truncate">{item.filename}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Media
