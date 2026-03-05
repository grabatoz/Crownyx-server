import { useState, useEffect } from 'react'
import { brandingService } from '../services/api'
import toast from 'react-hot-toast'

const ICON_OPTIONS = ['zap', 'sparkles', 'shield', 'globe', 'check', 'star', 'truck', 'award']

const Settings = () => {
  const [branding, setBranding] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadBranding()
  }, [])

  const loadBranding = async () => {
    try {
      const data = await brandingService.get()
      setBranding(data)
    } catch (error) {
      toast.error('Failed to load branding settings')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (path, value) => {
    if (!branding) return
    if (path === 'whyChooseTitle') setBranding({ ...branding, whyChooseTitle: value })
    else if (path === 'whyChooseTitleAr') setBranding({ ...branding, whyChooseTitleAr: value })
    else if (path === 'whyChooseSubtitle') setBranding({ ...branding, whyChooseSubtitle: value })
    else if (path === 'whyChooseSubtitleAr') setBranding({ ...branding, whyChooseSubtitleAr: value })
    else if (path.startsWith('feature.')) {
      const [, index, field] = path.split('.')
      const i = parseInt(index, 10)
      const features = [...(branding.whyChooseFeatures || [])]
      while (features.length <= i) features.push({ icon: 'zap', title: '', description: '', titleAr: '', descriptionAr: '' })
      features[i] = { ...features[i], [field]: value }
      setBranding({ ...branding, whyChooseFeatures: features })
    }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!branding) return
    setSaving(true)
    try {
      const raw = branding.whyChooseFeatures || []
      const padded = Array.from({ length: 4 }, (_, i) => raw[i] || { icon: 'zap', title: '', description: '', titleAr: null, descriptionAr: null })
      const payload = {
        whyChooseTitle: branding.whyChooseTitle || null,
        whyChooseTitleAr: branding.whyChooseTitleAr || null,
        whyChooseSubtitle: branding.whyChooseSubtitle || null,
        whyChooseSubtitleAr: branding.whyChooseSubtitleAr || null,
        whyChooseFeatures: padded.map((f) => ({
          icon: f.icon || 'zap',
          title: f.title || '',
          description: f.description || '',
          titleAr: f.titleAr || null,
          descriptionAr: f.descriptionAr || null,
        })),
      }
      await brandingService.update(payload)
      toast.success('Branding saved')
      loadBranding()
    } catch (error) {
      toast.error(error?.message || 'Failed to save branding')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">Settings</h1>
        <div className="text-gray-500">Loading...</div>
      </div>
    )
  }

  const features = branding?.whyChooseFeatures || []

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Site Settings</h1>

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Why Choose Our Products</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Section title</label>
              <input
                value={branding?.whyChooseTitle ?? ''}
                onChange={(e) => handleChange('whyChooseTitle', e.target.value)}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                placeholder="Why Choose Our Products"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Section title (Arabic)</label>
              <input
                value={branding?.whyChooseTitleAr ?? ''}
                onChange={(e) => handleChange('whyChooseTitleAr', e.target.value)}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                placeholder="لماذا تختار منتجاتنا"
                dir="rtl"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Section subtitle</label>
              <input
                value={branding?.whyChooseSubtitle ?? ''}
                onChange={(e) => handleChange('whyChooseSubtitle', e.target.value)}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                placeholder="Discover what makes our products stand out"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Section subtitle (Arabic)</label>
              <input
                value={branding?.whyChooseSubtitleAr ?? ''}
                onChange={(e) => handleChange('whyChooseSubtitleAr', e.target.value)}
                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                placeholder="اكتشف ما يميز منتجاتنا"
                dir="rtl"
              />
            </div>
          </div>

          <h3 className="text-md font-medium mt-6 mb-3">Feature cards (4)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => {
              const f = features[i] || { icon: 'zap', title: '', description: '', titleAr: '', descriptionAr: '' }
              return (
                <div key={i} className="border dark:border-gray-600 rounded-lg p-4 space-y-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Icon</label>
                    <select
                      value={f.icon || 'zap'}
                      onChange={(e) => handleChange(`feature.${i}.icon`, e.target.value)}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    >
                      {ICON_OPTIONS.map((ico) => (
                        <option key={ico} value={ico}>{ico}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Title</label>
                    <input
                      value={f.title ?? ''}
                      onChange={(e) => handleChange(`feature.${i}.title`, e.target.value)}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      placeholder="Feature title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Title (Arabic)</label>
                    <input
                      value={f.titleAr ?? ''}
                      onChange={(e) => handleChange(`feature.${i}.titleAr`, e.target.value)}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      placeholder="العنوان بالعربية"
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={f.description ?? ''}
                      onChange={(e) => handleChange(`feature.${i}.description`, e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      placeholder="Feature description"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description (Arabic)</label>
                    <textarea
                      value={f.descriptionAr ?? ''}
                      onChange={(e) => handleChange(`feature.${i}.descriptionAr`, e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      placeholder="الوصف بالعربية"
                      dir="rtl"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save branding'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default Settings
