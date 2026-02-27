import { useState, useEffect, useRef } from 'react'
import * as XLSX from 'xlsx'
import { catalogueService } from '../services/api'
import toast from 'react-hot-toast'
import { Plus, Upload, X } from 'lucide-react'

// Column mapping: spreadsheet columns A–H (0–7)
// A=Title, B=Title Ar, C=Description, D=Description Ar, E=Cover Image, F=Media Type, G=Display Order, H=Active
const COL = {
  TITLE: 0,
  TITLE_AR: 1,
  DESCRIPTION: 2,
  DESCRIPTION_AR: 3,
  COVER_IMAGE: 4,
  MEDIA_TYPE: 5,
  DISPLAY_ORDER: 6,
  ACTIVE: 7,
}

const hasValue = (v) => v != null && String(v).trim() !== ''

/** Returns true if the row has at least one non-empty value (skip fully empty rows) */
const rowHasData = (row) =>
  hasValue(row.title) ||
  hasValue(row.titleAr) ||
  hasValue(row.description) ||
  hasValue(row.descriptionAr) ||
  hasValue(row.coverImage) ||
  hasValue(row.displayOrder) ||
  row.mediaType != null ||
  row.isActive != null

const parseExcelFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 })
        resolve(rows)
      } catch (err) {
        reject(err)
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}

const PAGE_SIZE = 10

const Catalogue = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [previewRows, setPreviewRows] = useState([])
  const [uploadFile, setUploadFile] = useState(null)
  const [importing, setImporting] = useState(false)
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ total: 0, limit: PAGE_SIZE, offset: 0, totalPages: 1 })
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadCatalogue()
  }, [page])

  const loadCatalogue = async () => {
    setLoading(true)
    try {
      const offset = (page - 1) * PAGE_SIZE
      const res = await catalogueService.getPublic({ limit: PAGE_SIZE, offset })
      setItems(res?.data ?? [])
      setMeta(res?.meta ?? { total: 0, limit: PAGE_SIZE, offset, totalPages: 1 })
    } catch (error) {
      toast.error('Failed to load catalogue')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadFile(file)
    try {
      const rows = await parseExcelFile(file)
      if (!rows?.length) {
        setPreviewRows([])
        return
      }

      const dataRows = rows.slice(1)

      const parsed = dataRows
        .map((row, idx) => {
          const rowIndex = idx + 2
          const title = row[COL.TITLE] != null ? String(row[COL.TITLE]).trim() : ''
          const titleAr = row[COL.TITLE_AR] != null ? String(row[COL.TITLE_AR]).trim() : ''
          const description = row[COL.DESCRIPTION] != null ? String(row[COL.DESCRIPTION]).trim() : ''
          const descriptionAr = row[COL.DESCRIPTION_AR] != null ? String(row[COL.DESCRIPTION_AR]).trim() : ''
          const coverImage = row[COL.COVER_IMAGE] != null ? String(row[COL.COVER_IMAGE]).trim() : ''
          const mediaType = row[COL.MEDIA_TYPE] != null ? String(row[COL.MEDIA_TYPE]).trim().toLowerCase() : 'image'
          const displayOrder = row[COL.DISPLAY_ORDER] != null ? parseInt(row[COL.DISPLAY_ORDER], 10) : 0
          const activeVal = row[COL.ACTIVE]
          const isActive = activeVal === undefined || activeVal === '' || String(activeVal).toLowerCase() === 'true' || activeVal === 1 || activeVal === '1'

          return {
            rowIndex,
            title,
            titleAr: titleAr || undefined,
            description: description || undefined,
            descriptionAr: descriptionAr || undefined,
            coverImage,
            mediaType: mediaType === 'video' ? 'video' : 'image',
            displayOrder: isNaN(displayOrder) ? 0 : displayOrder,
            isActive,
          }
        })
        .filter((r) => rowHasData(r))

      setPreviewRows(parsed)
    } catch (err) {
      toast.error('Failed to parse Excel file')
      setPreviewRows([])
    }
    e.target.value = ''
  }

  const getValidation = (row) => {
    const missing = []
    if (!hasValue(row.title)) missing.push('Title')
    if (!hasValue(row.coverImage)) missing.push('Cover Image URL')
    if (missing.length) return { valid: false, message: `Missing: ${missing.join(', ')}` }
    return { valid: true, message: 'OK' }
  }

  const validRows = previewRows.filter((r) => getValidation(r).valid)

  const handleImport = async () => {
    if (validRows.length === 0) {
      toast.error('No valid rows to import')
      return
    }
    setImporting(true)
    try {
      const payload = validRows.map(({ rowIndex, ...r }) => r)
      const result = await catalogueService.bulkImport(payload)
      const { created, failed } = result
      if (created > 0) toast.success(`Imported ${created} catalogue item(s)`)
      if (failed > 0) toast.error(`${failed} item(s) failed to import`)
      setModalOpen(false)
      setPreviewRows([])
      setUploadFile(null)
      setPage(1)
      loadCatalogue()
    } catch (error) {
      toast.error(error?.message || 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  const closeModal = () => {
    setModalOpen(false)
    setPreviewRows([])
    setUploadFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Catalogue</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            <Upload className="h-4 w-4 mr-2" />
            Bulk upload (Excel)
          </button>
          <button className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Item
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-900 dark:text-white">Title</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-900 dark:text-white">Order</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-900 dark:text-white">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 text-gray-900 dark:text-white">{item.title}</td>
                  <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{item.displayOrder}</td>
                  <td className="px-4 py-2">{item.isActive ? 'Yes' : 'No'}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                    No catalogue items yet. Use Bulk upload or Add Item.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t dark:border-gray-700">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {meta.offset + 1}–{Math.min(meta.offset + meta.limit, meta.total)} of {meta.total}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1 text-sm border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page >= meta.totalPages}
                  className="px-3 py-1 text-sm border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full mx-4 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Bulk upload catalogue (Excel)</h2>
              <button onClick={closeModal} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 border-b dark:border-gray-700">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700"
              />
              {uploadFile && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  File: {uploadFile.name}
                </p>
              )}
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Rows with Title and Cover Image URL will be imported. Others are skipped. Only rows with data are processed; empty rows are ignored.
              </p>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {previewRows.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Select an Excel file to preview.</p>
              ) : (
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Valid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row) => {
                      const { valid, message } = getValidation(row)
                      return (
                        <tr key={row.rowIndex} className="divide-y divide-gray-200 dark:divide-gray-700">
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">{row.rowIndex}</td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">{row.title || '-'}</td>
                          <td className="px-3 py-2 text-sm">{valid ? <span className="text-green-600">OK</span> : <span className="text-red-600">{message}</span>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex justify-end gap-2 p-4 border-t dark:border-gray-700">
              <button onClick={closeModal} className="px-4 py-2 border rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={validRows.length === 0 || importing}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? 'Importing...' : `Import ${validRows.length} row(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Catalogue
