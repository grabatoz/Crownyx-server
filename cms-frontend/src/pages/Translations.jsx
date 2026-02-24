import { useState, useEffect } from 'react'
import { translationsService } from '../services/api'
import toast from 'react-hot-toast'

const Translations = () => {
  const [translations, setTranslations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTranslations()
  }, [])

  const loadTranslations = async () => {
    try {
      const data = await translationsService.getAll()
      setTranslations(data)
    } catch (error) {
      toast.error('Failed to load translations')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Translations</h1>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <p>Translations management coming soon...</p>
        </div>
      )}
    </div>
  )
}

export default Translations
