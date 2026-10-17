import { useState, useEffect, useRef } from "react"
import Modal from "react-modal"
import Sidebar from "../Sidebar/Sidebar"
import "../../App.css"
import { API_BASE_URL } from "../../../Config"
import {
  FaEye,
  FaEdit,
  FaTrash,
  FaSearch,
  FaDownload,
  FaUpload,
  FaCheckCircle,
  FaTimesCircle,
  FaSpinner,
  FaFileArchive,
  FaExclamationTriangle,
  FaTimes,
  FaFolderOpen,
  FaCloudUploadAlt,
  FaCheck,
  FaLayerGroup,
  FaSyncAlt
} from "react-icons/fa"
import Logout from "../Logout"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import JSZip from "jszip"
import { saveAs } from "file-saver"
import need from '../../default.jpg';

Modal.setAppElement("#root")

const PaginBtn = ({ label, onClick, disabled, active }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-4 py-2 rounded-lg border text-sm font-bold transition-all duration-150
      ${active    ? "bg-indigo-600 border-indigo-600 text-white"
      : disabled  ? "bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed"
                  : "bg-white border-slate-200 text-slate-800 hover:border-indigo-400 hover:text-indigo-600"}`}
  >
    {label}
  </button>
)

const inputCls = "w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 bg-slate-50 outline-none focus:border-indigo-400 transition-colors box-border"
const Field = ({ label, required, children, half }) => (
  <div className={half ? "" : ""}>
    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
      {label}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
  </div>
)

export default function List() {
  const [products, setProducts] = useState([])
  const [filteredProducts, setFilteredProducts] = useState([])
  const [filterType, setFilterType] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [productTypes, setProductTypes] = useState([])
  const [modalIsOpen, setModalIsOpen] = useState(false)
  const [editModalIsOpen, setEditModalIsOpen] = useState(false)
  const [addModalIsOpen, setAddModalIsOpen] = useState(false)
  const [deleteModalIsOpen, setDeleteModalIsOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [productToDelete, setProductToDelete] = useState(null)
  const [error, setError] = useState("")
  const [discountWarning, setDiscountWarning] = useState("")
  const [toggleStates, setToggleStates] = useState({})
  const [currentPage, setCurrentPage] = useState(1)
  const [formData, setFormData] = useState({
    productname: "", serial_number: "", price: "", discount: "", per: "", product_type: "",
    description: "", box_count: 1, images: [], existingImages: [], imagesToDelete: [],
  })

  // Bulk Upload & Enhanced Download states
  const [bulkModalIsOpen, setBulkModalIsOpen] = useState(false)
  const [bulkFiles, setBulkFiles] = useState([])
  const [bulkUploadMode, setBulkUploadMode] = useState("replace")
  const [isReadingFiles, setIsReadingFiles] = useState(false)
  const [isBulkUploading, setIsBulkUploading] = useState(false)
  const [bulkUploadProgress, setBulkUploadProgress] = useState({ current: 0, total: 0, percent: 0, currentName: "" })
  const [bulkSummary, setBulkSummary] = useState(null)
  const [downloadProgress, setDownloadProgress] = useState(null)
  const [bulkActiveTab, setBulkActiveTab] = useState("matched")
  const [downloadModalIsOpen, setDownloadModalIsOpen] = useState(false)
  const [isMigratingCloudinary, setIsMigratingCloudinary] = useState(false)
  const [cloudinaryMigrationResult, setCloudinaryMigrationResult] = useState(null)
  const fileInputRef = useRef(null)

  const productsPerPage = 10

  const fetchData = async (url, errorMsg, setter) => {
    try {
      const response = await fetch(url)
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || errorMsg)
      setter(data)
    } catch (err) { setError(err.message) }
  }

  const fetchProductTypes = () =>
    fetchData(`${API_BASE_URL}/api/product-types`, "Failed to fetch product types", (data) =>
      setProductTypes(data.filter((item) => item.product_type !== "gift_box_dealers").map((item) => item.product_type)))

  const fetchProducts = () =>
    fetchData(`${API_BASE_URL}/api/products`, "Failed to fetch products", (data) => {
      const normalizedData = data.data
        .filter((product) => product.product_type !== "gift_box_dealers")
        .map((product) => ({
          ...product,
          images: product.image ? (typeof product.image === "string" ? JSON.parse(product.image) : product.image) : [],
          box_count: product.box_count || 1,
          is_free: product.is_free === true,
        }))
        .sort((a, b) => a.serial_number.localeCompare(b.serial_number))
      setProducts(normalizedData)
      applyFilters(normalizedData, filterType, searchQuery)
      setToggleStates(normalizedData.reduce((acc, p) => ({
        ...acc,
        [`${p.product_type}-${p.id}`]: p.status === "on",
        [`fast-${p.product_type}-${p.id}`]: p.fast_running === true,
        [`free-${p.product_type}-${p.id}`]: p.is_free === true,
      }), {}))
    })

  const applyFilters = (productsData, type, query) => {
    let filtered = productsData
    if (type !== "all") filtered = filtered.filter((p) => p.product_type === type)
    if (query) {
      const lowerQuery = query.toLowerCase()
      filtered = filtered.filter((p) => p.productname.toLowerCase().includes(lowerQuery) || p.serial_number.toLowerCase().includes(lowerQuery))
    }
    setFilteredProducts(filtered)
  }

  const handleToggle = async (product, endpoint, keyPrefix) => {
    const productKey = `${keyPrefix}${product.product_type}-${product.id}`
    const tableName = product.product_type.toLowerCase().replace(/\s+/g, "_")
    try {
      setToggleStates((prev) => ({ ...prev, [productKey]: !prev[productKey] }))
      const response = await fetch(`${API_BASE_URL}/api/products/${tableName}/${product.id}/${endpoint}`, { method: "PATCH" })
      if (!response.ok) throw new Error(`Failed to toggle ${endpoint}`)
      fetchProducts()
    } catch (err) {
      setError(err.message)
      setToggleStates((prev) => ({ ...prev, [productKey]: prev[productKey] }))
    }
  }

  useEffect(() => {
    const savedPage = sessionStorage.getItem('listPage')
    if (savedPage) setCurrentPage(Number(savedPage))
  }, [])

  useEffect(() => { sessionStorage.setItem('listPage', currentPage.toString()) }, [currentPage])

  useEffect(() => {
    fetchProductTypes()
    fetchProducts()
    const intervalId = setInterval(() => { fetchProductTypes(); fetchProducts() }, 300000)
    return () => clearInterval(intervalId)
  }, [])

  useEffect(() => { applyFilters(products, filterType, searchQuery) }, [filterType, searchQuery, products])

  // Normalization & matching helpers
  const cleanAlpha = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "")
  const cleanWords = (s) => String(s || "").toLowerCase().replace(/[/\\?%*:|"<>_()\-–—.[\]]/g, " ").replace(/\s+/g, " ").trim()

  const matchFileToProduct = (filename, list) => {
    if (!filename || !list || list.length === 0) return null

    // 1. Strip file extension
    const noExt = filename.replace(/\.[^/.]+$/, "")

    // 2. Strip index/suffixes (_img1, _1, -1, (1), [1], etc.)
    const stripped = noExt
      .replace(/[-_]img\s*\d+$/i, "")
      .replace(/[-_]\d+$/, "")
      .replace(/\s*\(\d+\)$/, "")
      .replace(/\s*\[\d+\]$/, "")
      .trim()

    const strippedA = cleanAlpha(stripped)
    const noExtA = cleanAlpha(noExt)
    const strippedW = cleanWords(stripped)

    // Check 1: Strict alphanumeric match with productname
    let match = list.find((p) => cleanAlpha(p.productname) === strippedA)
    if (match) return match

    // Check 2: Match unstripped name with productname
    match = list.find((p) => cleanAlpha(p.productname) === noExtA)
    if (match) return match

    // Check 3: Serial number match
    match = list.find((p) => cleanAlpha(p.serial_number) === strippedA || cleanAlpha(p.serial_number) === noExtA)
    if (match) return match

    // Check 4: Combined serial number + product name (e.g. "GC01 Ground Chakkar")
    match = list.find((p) => {
      const combA = cleanAlpha(`${p.serial_number}${p.productname}`)
      const revCombA = cleanAlpha(`${p.productname}${p.serial_number}`)
      return strippedA === combA || strippedA === revCombA
    })
    if (match) return match

    // Check 5: Starts with serial number then product name
    match = list.find((p) => {
      const sA = cleanAlpha(p.serial_number)
      const nA = cleanAlpha(p.productname)
      if (sA && strippedA.startsWith(sA)) {
        return strippedA.slice(sA.length) === nA
      }
      return false
    })
    if (match) return match

    // Check 6: Exact word sequence match
    match = list.find((p) => {
      const pW = cleanWords(p.productname)
      return pW.length > 2 && strippedW === pW
    })
    if (match) return match

    return null
  }

  const processIncomingFiles = async (fileList) => {
    setIsReadingFiles(true)
    setError("")
    const items = []

    for (const rawFile of fileList) {
      if (rawFile.name.endsWith(".zip")) {
        try {
          const zip = new JSZip()
          const unzipped = await zip.loadAsync(rawFile)
          const fileNames = Object.keys(unzipped.files)

          for (const fn of fileNames) {
            const entry = unzipped.files[fn]
            if (entry.dir || fn.includes("__MACOSX") || fn.startsWith(".") || fn.includes("/.")) continue
            const extMatch = fn.match(/\.(jpe?g|png|gif|webp|bmp)$/i)
            if (!extMatch) continue

            const blob = await entry.async("blob")
            const baseName = fn.split("/").pop()
            const mimeType = extMatch[1].toLowerCase() === "png" ? "image/png" : "image/jpeg"
            const f = new File([blob], baseName, { type: mimeType })
            const previewUrl = URL.createObjectURL(blob)
            const matched = matchFileToProduct(baseName, products)

            items.push({
              id: `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
              file: f,
              fileName: baseName,
              previewUrl,
              matchedKey: matched ? `${matched.product_type}-${matched.id}` : "",
              status: "ready",
            })
          }
        } catch (err) {
          setError(`Failed to read ZIP file: ${err.message}`)
        }
      } else {
        const extMatch = rawFile.name.match(/\.(jpe?g|png|gif|webp|bmp)$/i)
        if (extMatch) {
          const previewUrl = URL.createObjectURL(rawFile)
          const matched = matchFileToProduct(rawFile.name, products)
          items.push({
            id: `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
            file: rawFile,
            fileName: rawFile.name,
            previewUrl,
            matchedKey: matched ? `${matched.product_type}-${matched.id}` : "",
            status: "ready",
          })
        }
      }
    }

    setBulkFiles((prev) => [...prev, ...items])
    setIsReadingFiles(false)
  }

  const handleBulkFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processIncomingFiles(Array.from(e.target.files))
      e.target.value = ""
    }
  }

  const handleDropFiles = (e) => {
    e.preventDefault()
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processIncomingFiles(Array.from(e.dataTransfer.files))
    }
  }

  const handleAssignProduct = (itemId, newKey) => {
    setBulkFiles((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, matchedKey: newKey } : it))
    )
  }

  const handleRemoveBulkFile = (itemId) => {
    setBulkFiles((prev) => prev.filter((it) => it.id !== itemId))
  }

  const handleClearBulkFiles = () => {
    setBulkFiles([])
    setBulkSummary(null)
  }

  const handleDownloadImages = async (filteredOnly = false) => {
    setDownloadModalIsOpen(false)
    const targetProducts = filteredOnly ? filteredProducts : products
    const productsWithImages = targetProducts.filter((p) => p.images && p.images.length > 0)

    if (productsWithImages.length === 0) {
      setError("No products with images found to download.")
      return
    }

    setError("")
    setDownloadProgress({ current: 0, total: 0, percent: 0, text: "Preparing images for download..." })

    try {
      const zip = new JSZip()
      const folder = zip.folder("Product_Images")

      let totalImgCount = 0
      productsWithImages.forEach((p) => {
        const valid = (p.images || []).filter((url) => url && !url.includes("/video/"))
        totalImgCount += valid.length
      })

      if (totalImgCount === 0) {
        setError("No downloadable image files found.")
        setDownloadProgress(null)
        return
      }

      let downloadedSoFar = 0
      const indexList = []

      const fetchBlob = async (url) => {
        try {
          const res = await fetch(url, { mode: "cors" })
          if (res.ok) return await res.blob()
        } catch { /* fallback to canvas below */ }

        return new Promise((resolve) => {
          const img = new Image()
          img.crossOrigin = "anonymous"
          img.onload = () => {
            try {
              const canvas = document.createElement("canvas")
              canvas.width = img.naturalWidth
              canvas.height = img.naturalHeight
              const ctx = canvas.getContext("2d")
              ctx.drawImage(img, 0, 0)
              canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
            } catch { resolve(null) }
          }
          img.onerror = () => resolve(null)
          img.src = url
        })
      }

      const batchSize = 3
      for (let i = 0; i < productsWithImages.length; i += batchSize) {
        const batch = productsWithImages.slice(i, i + batchSize)
        await Promise.all(
          batch.map(async (prod) => {
            const validImgs = (prod.images || []).filter((url) => url && !url.includes("/video/"))
            const safeName = (prod.productname || "Product").trim().replace(/[/\\?%*:|"<>]/g, "_")

            for (let idx = 0; idx < validImgs.length; idx++) {
              const imgUrl = validImgs[idx]
              const blob = await fetchBlob(imgUrl)
              downloadedSoFar++
              setDownloadProgress({
                current: downloadedSoFar,
                total: totalImgCount,
                percent: Math.round((downloadedSoFar / totalImgCount) * 100),
                text: `Downloading ${downloadedSoFar}/${totalImgCount}: ${safeName}...`,
              })

              if (blob) {
                const ext = imgUrl.split(".").pop().split(/[?#]/)[0] || "jpg"
                const cleanExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext.toLowerCase()) ? ext : "jpg"
                const fileName = validImgs.length === 1 ? `${safeName}.${cleanExt}` : `${safeName}_${idx + 1}.${cleanExt}`
                folder.file(fileName, blob)
                indexList.push({
                  serial: prod.serial_number,
                  name: prod.productname,
                  type: prod.product_type,
                  file: fileName,
                })
              }
            }
          })
        )
      }

      if (indexList.length > 0) {
        const csv = "Serial Number,Product Name,Category,Image File\n" +
          indexList.map((item) => `"${item.serial}","${item.name.replace(/"/g, '""')}","${item.type}","${item.file}"`).join("\n")
        folder.file("product_images_index.csv", csv)
      }

      setDownloadProgress({ current: totalImgCount, total: totalImgCount, percent: 100, text: "Creating ZIP file..." })
      const zipContent = await zip.generateAsync({ type: "blob" })
      const dateStr = new Date().toISOString().slice(0, 10)
      saveAs(zipContent, `MNC_Product_Images_${dateStr}.zip`)
    } catch (err) {
      console.error("ZIP download failed:", err)
      setError(`Failed to download images ZIP: ${err.message}`)
    } finally {
      setDownloadProgress(null)
    }
  }

  const handleBulkUploadSubmit = async () => {
    const groupMap = new Map()
    bulkFiles.forEach((item) => {
      if (!item.matchedKey) return
      if (!groupMap.has(item.matchedKey)) {
        const prod = products.find((p) => `${p.product_type}-${p.id}` === item.matchedKey)
        if (prod) groupMap.set(item.matchedKey, { product: prod, items: [] })
      }
      if (groupMap.has(item.matchedKey)) {
        groupMap.get(item.matchedKey).items.push(item)
      }
    })

    const groups = Array.from(groupMap.values())
    if (groups.length === 0) {
      setError("No files have been matched to products. Please match at least one file.")
      return
    }

    setIsBulkUploading(true)
    setError("")
    let successCount = 0
    let errorCount = 0
    const errors = []

    setBulkUploadProgress({
      current: 0,
      total: groups.length,
      percent: 0,
      currentName: groups[0].product.productname,
    })

    for (let i = 0; i < groups.length; i++) {
      const { product, items } = groups[i]
      const tableName = product.product_type.toLowerCase().replace(/\s+/g, "_")

      setBulkUploadProgress({
        current: i + 1,
        total: groups.length,
        percent: Math.round((i / groups.length) * 100),
        currentName: product.productname,
      })

      setBulkFiles((prev) =>
        prev.map((it) => (items.some((gIt) => gIt.id === it.id) ? { ...it, status: "uploading" } : it))
      )

      try {
        const formData = new FormData()
        formData.append("mode", bulkUploadMode)
        items.forEach((it) => formData.append("images", it.file))

        let response = await fetch(`${API_BASE_URL}/api/products/${tableName}/${product.id}/images`, {
          method: "PATCH",
          body: formData,
        })

        if (response.status === 404) {
          const putData = new FormData()
          putData.append("productname", product.productname)
          putData.append("serial_number", product.serial_number)
          putData.append("price", product.price)
          putData.append("per", product.per)
          putData.append("discount", product.discount)
          putData.append("description", product.description || "")
          putData.append("product_type", product.product_type)
          putData.append("box_count", product.box_count || 1)
          if (bulkUploadMode === "append" && product.images?.length > 0) {
            putData.append("existingImages", JSON.stringify(product.images))
          }
          items.forEach((it) => putData.append("images", it.file))

          response = await fetch(`${API_BASE_URL}/api/products/${tableName}/${product.id}`, {
            method: "PUT",
            body: putData,
          })
        }

        const data = await response.json()
        if (!response.ok) throw new Error(data.message || "Failed to update images")

        successCount++
        setBulkFiles((prev) =>
          prev.map((it) => (items.some((gIt) => gIt.id === it.id) ? { ...it, status: "success" } : it))
        )
      } catch (err) {
        errorCount++
        errors.push({ productName: product.productname, error: err.message })
        setBulkFiles((prev) =>
          prev.map((it) => (items.some((gIt) => gIt.id === it.id) ? { ...it, status: "error", error: err.message } : it))
        )
      }
    }

    setBulkUploadProgress({
      current: groups.length,
      total: groups.length,
      percent: 100,
      currentName: "Completed!",
    })
    setIsBulkUploading(false)
    setBulkSummary({ successCount, errorCount, errors })
    fetchProducts()
  }

  const handleMigrateCloudinary = async () => {
    setIsMigratingCloudinary(true)
    setCloudinaryMigrationResult(null)
    setError("")
    try {
      const response = await fetch(`${API_BASE_URL}/api/products/migrate-cloudinary-images`, {
        method: "POST",
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || "Cloudinary migration failed")
      setCloudinaryMigrationResult(data)
      fetchProducts()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsMigratingCloudinary(false)
    }
  }


  const handleImageChange = (event) => {
    const files = Array.from(event.target.files)
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "video/mp4", "video/webm", "video/ogg"]
    const validFiles = []
    for (const file of files) {
      if (!allowedTypes.includes(file.type.toLowerCase())) { setError("Only JPG, PNG, GIF images and MP4, WebM, Ogg videos are allowed"); return }
      if (file.size > 5 * 1024 * 1024) { setError("Each file must be less than 5MB"); return }
      validFiles.push(file)
    }
    setError("")
    setFormData((prev) => ({ ...prev, images: validFiles }))
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    if (name === "discount") {
      const numValue = parseFloat(value)
      if (value === "") { setDiscountWarning(""); setFormData((prev) => ({ ...prev, [name]: value })) }
      else if (isNaN(numValue) || numValue < 0 || numValue > 100) { setDiscountWarning("Discount must be between 0 and 100%"); setFormData((prev) => ({ ...prev, [name]: numValue < 0 ? "0" : "100" })) }
      else { setDiscountWarning(""); setFormData((prev) => ({ ...prev, [name]: value })) }
    } else { setFormData((prev) => ({ ...prev, [name]: value })) }
  }

  const handleSubmit = async (e, isEdit) => {
    e.preventDefault()
    setDiscountWarning(""); setError("")
    if (!formData.productname.trim() || !formData.serial_number.trim() || !formData.price || !formData.per || formData.discount === "" || !formData.product_type) { setError("Please fill in all required fields"); return }
    const price = parseFloat(formData.price)
    const discount = parseFloat(formData.discount)
    if (isNaN(price) || price < 0) { setError("Price must be a valid positive number"); return }
    if (isNaN(discount) || discount < 0 || discount > 100) { setError("Discount must be between 0 and 100%"); return }
    if (formData.product_type === "gift_box_dealers") { setError('Product type "gift_box_dealers" is not allowed'); return }
    const formDataToSend = new FormData()
    formDataToSend.append("productname", formData.productname)
    formDataToSend.append("serial_number", formData.serial_number)
    formDataToSend.append("price", formData.price)
    formDataToSend.append("per", formData.per)
    formDataToSend.append("discount", formData.discount)
    formDataToSend.append("description", formData.description || "")
    formDataToSend.append("product_type", formData.product_type)
    formDataToSend.append("box_count", Math.max(1, parseInt(formData.box_count) || 1))
    if (isEdit) {
      const remaining = formData.existingImages || []
      if (remaining.length > 0) formDataToSend.append("existingImages", JSON.stringify(remaining))
    }
    formData.images.forEach((file) => formDataToSend.append("images", file))
    const url = isEdit
      ? `${API_BASE_URL}/api/products/${selectedProduct.product_type.toLowerCase().replace(/\s+/g, "_")}/${selectedProduct.id}`
      : `${API_BASE_URL}/api/products`
    try {
      const response = await fetch(url, { method: isEdit ? "PUT" : "POST", body: formDataToSend })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || `Failed to ${isEdit ? "update" : "add"} product`)
      fetchProducts(); closeModal(); e.target.reset()
      setFormData({ productname: "", serial_number: "", price: "", discount: "", per: "", product_type: "", description: "", box_count: 1, images: [], existingImages: [], imagesToDelete: [] })
    } catch (err) { setError(err.message) }
  }

  const handleDelete = async (product) => {
    try {
      await fetch(`${API_BASE_URL}/api/products/${product.product_type.toLowerCase().replace(/\s+/g, "_")}/${product.id}`, { method: "DELETE" })
      fetchProducts(); setDeleteModalIsOpen(false); setProductToDelete(null)
    } catch (err) { setError("Failed to delete product") }
  }

  const openDeleteModal = (product) => { setProductToDelete(product); setDeleteModalIsOpen(true) }

  const closeModal = () => {
    setModalIsOpen(false); setEditModalIsOpen(false); setAddModalIsOpen(false); setDeleteModalIsOpen(false)
    setSelectedProduct(null); setProductToDelete(null); setError(""); setDiscountWarning("")
    setFormData({ productname: "", serial_number: "", price: "", discount: "", per: "", product_type: "", description: "", box_count: 1, images: [], existingImages: [], imagesToDelete: [] })
  }

  const capitalize = (str) => str ? str.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ") : ""

  const serialSort = (a, b) => {
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    return collator.compare(a.serial_number, b.serial_number);
  };

  const formatPrice = (price) => {
    const num = Number.parseFloat(price);
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
  };

  const downloadPDF = async () => {
    if (!products.length) return;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yOffset = 20;

    // Dynamic year — always reflects the current calendar year, in both the
    // printed pricelist title and the downloaded file name below.
    const year = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' });

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('MADHU NISHA CRACKERS', pageWidth / 2, yOffset, { align: 'center' });
    yOffset += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('www.madhunishacrackers.com   |   +91 94875 94689', pageWidth / 2, yOffset, { align: 'center' });
    yOffset += 10;
    doc.text(`PRICELIST - ${year}`, pageWidth / 2, yOffset, { align: 'center' });
    yOffset += 10;

    const orderedTypes = [
      "One sound crackers", "Ground Chakkar", "Flower Pots", "Twinkling Star",
      "Rockets", "Bombs", "Repeating Shots", "Comets Sky Shots",
      "Fancy pencil varieties", "Fountain and Fancy Novelties", "Matches",
      "Guns and Caps", "Sparklers", "Premium Sparklers", "Gift Boxes", "Kids Special "
    ];

    // Helper: fetch image as base64 data URL
    const fetchImageAsBase64 = (url) => {
      return new Promise((resolve) => {
        if (!url) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const MAX = 80;
            let w = img.naturalWidth, h = img.naturalHeight;
            if (w > h) { if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; } }
            else { if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; } }
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.75));
          } catch { resolve(null); }
        };
        img.onerror = () => resolve(null);
        // Use a CORS proxy if needed, or try direct
        img.src = url;
      });
    };

    // Pre-fetch all images
    const imageCache = {};
    const allProducts = orderedTypes.flatMap(type => {
      const typeKey = type.replace(/ /g, "_").toLowerCase();
      return products.filter(p => p.product_type.toLowerCase() === typeKey);
    });

    await Promise.all(
      allProducts.map(async (product) => {
        const images = Array.isArray(product.images) ? product.images : [];
        const imgUrl = images.find(img => img && !img.includes('/video/') && !img.toLowerCase().endsWith('.gif'));
        if (imgUrl) {
          imageCache[product.serial_number] = await fetchImageAsBase64(imgUrl);
        }
      })
    );

    const ROW_HEIGHT = 18; // mm per row
    const IMG_SIZE = 14;   // mm image box

    for (const type of orderedTypes) {
      const typeKey = type.replace(/ /g, "_").toLowerCase();
      const typeProducts = products.filter(p => p.product_type.toLowerCase() === typeKey).sort(serialSort);
      if (!typeProducts.length) continue;

      // Section header row
      const sectionHeaderHeight = 10;
      if (yOffset + sectionHeaderHeight > doc.internal.pageSize.getHeight() - 20) {
        doc.addPage();
        yOffset = 20;
      }

      // Draw section header
      doc.setFillColor(200, 200, 200);
      doc.rect(10, yOffset, pageWidth - 20, sectionHeaderHeight, 'F');
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(40, 40, 40);
      doc.text(capitalize(type), 14, yOffset + 7);
      yOffset += sectionHeaderHeight + 1;

      // Column header row
      const colHeaderHeight = 8;
      doc.setFillColor(234, 88, 12);
      doc.rect(10, yOffset, pageWidth - 20, colHeaderHeight, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);

      // Col positions: Sl(10), Code(22), Image(38), Product Name(60), Rate(130), Disc Rate(150), Per(175)
      const cols = { sl: 12, code: 23, img: 39, name: 61, rate: 131, disc: 152, per: 176 };
      doc.text('Sl', cols.sl, yOffset + 5.5);
      doc.text('Code', cols.code, yOffset + 5.5);
      doc.text('Image', cols.img, yOffset + 5.5);
      doc.text('Product Name', cols.name, yOffset + 5.5);
      doc.text('Rate', cols.rate, yOffset + 5.5);
      doc.text('Disc. Rate', cols.disc, yOffset + 5.5);
      doc.text('Per', cols.per, yOffset + 5.5);
      yOffset += colHeaderHeight + 1;

      let slNo = 1;
      for (const product of typeProducts) {
        if (yOffset + ROW_HEIGHT > doc.internal.pageSize.getHeight() - 15) {
          doc.addPage();
          yOffset = 20;
        }

        const discount = product.price * (product.discount / 100);
        const discountedRate = product.price - discount;

        // Alternating row background
        if (slNo % 2 === 0) {
          doc.setFillColor(255, 247, 237); // light orange tint
          doc.rect(10, yOffset, pageWidth - 20, ROW_HEIGHT, 'F');
        }

        // Draw grid borders
        doc.setDrawColor(220, 220, 220);
        doc.rect(10, yOffset, pageWidth - 20, ROW_HEIGHT);

        // Cell dividers
        [21, 37, 59, 129, 150, 173].forEach(x => {
          doc.line(x, yOffset, x, yOffset + ROW_HEIGHT);
        });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(50, 50, 50);

        const textY = yOffset + ROW_HEIGHT / 2 + 1.5;

        doc.text(String(slNo++), cols.sl, textY);
        doc.text(product.serial_number || '', cols.code, textY);

        // Product name — wrap if needed
        const nameLines = doc.splitTextToSize(product.productname, 66);
        const nameY = nameLines.length > 1 ? yOffset + 5 : textY;
        doc.text(nameLines.slice(0, 2), cols.name, nameY);

        doc.text(`Rs.${formatPrice(product.price)}`, cols.rate, textY);
        doc.text(`Rs.${formatPrice(discountedRate)}`, cols.disc, textY);
        doc.text(product.per || '', cols.per, textY);

        // Embed image if available
        const imgData = imageCache[product.serial_number];
        const imgX = cols.img - 1;
        const imgY = yOffset + (ROW_HEIGHT - IMG_SIZE) / 2;
        if (imgData) {
          try {
            doc.addImage(imgData, 'JPEG', imgX, imgY, IMG_SIZE, IMG_SIZE);
          } catch { /* skip if image fails */ }
        } else {
          try {
            doc.addImage(need, 'JPEG', imgX, imgY, IMG_SIZE, IMG_SIZE);
          } catch { /* skip if default image fails */ }
        }

        yOffset += ROW_HEIGHT;
      }

      yOffset += 6; // gap between sections
    }

    // Filename now reflects the current year dynamically instead of a
    // hardcoded year.
    doc.save(`MNC_Pricelist_${year}.pdf`);
  };

  const renderMedia = (media, idx, sizeClass) => {
    let src, isVideo = false
    if (media instanceof File) { src = URL.createObjectURL(media); isVideo = media.type.startsWith("video/") }
    else if (typeof media === "string") { src = media; isVideo = media.includes("/video/") }
    else return <span key={idx} className="text-slate-400 text-xs">Invalid media</span>
    return isVideo
      ? <video key={idx} src={src} controls className={`${sizeClass} object-cover rounded-lg inline-block`} />
      : <img key={idx} src={src || "/placeholder.svg"} alt={`media-${idx}`} className={`${sizeClass} object-cover rounded-lg inline-block`} />
  }

  const handleDeleteExistingImage = (indexToDelete) => {
    setFormData((prev) => ({ ...prev, existingImages: prev.existingImages.filter((_, index) => index !== indexToDelete), imagesToDelete: [...prev.imagesToDelete, indexToDelete] }))
  }

  const Toggle = ({ checked, onChange, color }) => (
    <label className="inline-flex items-center cursor-pointer">
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      <div className={`relative w-8 h-4 rounded-full transition-colors duration-200 ${checked ? (color === "blue" ? "bg-indigo-500" : "bg-emerald-500") : "bg-slate-300"}`}>
        <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform duration-200 ${checked ? "translate-x-4" : "translate-x-0.5"}`} />
      </div>
    </label>
  )

  const renderModalForm = (isEdit) => (
    <div className="bg-white rounded-2xl p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
      <h2 className="text-xl font-extrabold text-slate-800 mb-6 text-center">
        {isEdit ? "✏️ Edit Product" : "➕ Add Product"}
      </h2>
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-xs">⚠️ {error}</div>}
      <form onSubmit={(e) => handleSubmit(e, isEdit)}>
        <div className="space-y-4">
          {!isEdit && (
            <Field label="Product Type" required>
              <select name="product_type" value={formData.product_type} onChange={handleInputChange} className={inputCls} required>
                <option value="">Select product type...</option>
                {productTypes.map((type) => <option key={type} value={type}>{capitalize(type)}</option>)}
              </select>
            </Field>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Product Name" required>
              <input type="text" name="productname" value={formData.productname} onChange={handleInputChange} placeholder="e.g. Ground Chakkar" className={inputCls} required />
            </Field>
            <Field label="Serial Number" required>
              <input type="text" name="serial_number" value={formData.serial_number} onChange={handleInputChange} placeholder="e.g. SN-001 or AB102" className={inputCls} required />
            </Field>
            <Field label="Price (₹)" required>
              <input type="number" name="price" value={formData.price} onChange={handleInputChange} step="0.01" placeholder="0.00" className={inputCls} required />
            </Field>
            <Field label="Discount (%)" required>
              <div>
                <input type="number" name="discount" value={formData.discount} onChange={handleInputChange} step="0.01" min="0" max="100" placeholder="0" className={`${inputCls} ${discountWarning ? "border-red-400" : ""}`} required />
                {discountWarning && <p className="mt-1 text-xs text-red-500 font-medium">{discountWarning}</p>}
              </div>
            </Field>
            <Field label="Per" required>
              <select name="per" value={formData.per} onChange={handleInputChange} className={inputCls} required>
                <option value="">Select unit...</option>
                {["pieces", "box", "pkt"].map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </Field>
            <Field label="Box Count" required>
              <input type="number" name="box_count" value={formData.box_count} onChange={handleInputChange} min="1" className={inputCls} required />
            </Field>
          </div>
          <Field label="Description">
            <textarea name="description" value={formData.description} onChange={handleInputChange} rows="2" placeholder="Enter product description..." className={`${inputCls} resize-none`} />
          </Field>
          <Field label={isEdit ? "Manage Images" : "Images"}>
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 hover:border-indigo-300 transition-colors">
              <input type="file" name="images" multiple onChange={handleImageChange} accept="image/jpeg,image/jpg,image/png,image/gif,video/mp4,video/webm,video/ogg"
                className="block w-full text-sm text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 transition-colors" />
              <p className="text-xs text-slate-400 mt-2">JPG, PNG, GIF, MP4, WebM, Ogg — max 5MB each</p>
            </div>
            {isEdit && formData.existingImages.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Current Images</p>
                <div className="flex flex-wrap gap-2">
                  {formData.existingImages.map((file, idx) => (
                    <div key={idx} className="relative">
                      {renderMedia(file, idx, "h-20 w-20")}
                      <button type="button" onClick={() => handleDeleteExistingImage(idx)} className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shadow-lg">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {formData.images.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">New Uploads</p>
                <div className="flex flex-wrap gap-2">
                  {formData.images.map((file, idx) => (
                    <div key={idx} className="relative">
                      {renderMedia(file, idx, "h-20 w-20")}
                      <button type="button" onClick={() => setFormData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }))} className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shadow-lg">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Field>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={closeModal} className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 font-semibold text-sm hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-br from-indigo-500 to-indigo-400 shadow-lg shadow-indigo-200 hover:from-indigo-600 hover:to-indigo-500 transition-all duration-200">
              {isEdit ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )

  const indexOfFirstProduct = (currentPage - 1) * productsPerPage
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfFirstProduct + productsPerPage)
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage)

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <Logout />
      <div className="hundred:ml-64 mobile:ml-0 mobile:px-3 w-auto">
        <div className="mx-auto px-6 py-8 w-full">

          <div className="mb-8 text-center">
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Product List</h1>
            <p className="text-slate-400 mt-1.5 text-sm">Manage and browse all inventory products</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-500 text-red-700 px-4 py-3.5 rounded-xl mb-5 text-sm font-medium">⚠️ {error}</div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-5 mb-6">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div className="flex flex-wrap gap-3 items-end">
                <div className="min-w-44">
                  <label className="block text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-1.5">Product Type</label>
                  <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={inputCls}>
                    <option value="all">All Types</option>
                    {productTypes.map((type) => <option key={type} value={type}>{capitalize(type)}</option>)}
                  </select>
                </div>
                <div className="min-w-56">
                  <label className="block text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-1.5">Search</label>
                  <div className="relative">
                    <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                    <input type="text" placeholder="Name or serial number..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 outline-none focus:border-indigo-400 transition-colors box-border" />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setAddModalIsOpen(true)} className="h-10 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-br from-indigo-500 to-indigo-400 shadow-lg shadow-indigo-200 hover:from-indigo-600 hover:to-indigo-500 transition-all duration-200">
                  + Add Product
                </button>
                <button onClick={downloadPDF} className="h-10 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-br from-slate-600 to-slate-500 shadow-lg shadow-slate-200 hover:from-slate-700 hover:to-slate-600 transition-all duration-200 flex items-center gap-1.5">
                  <FaDownload className="text-xs" /> Pricelist
                </button>
                <button
                  onClick={() => {
                    if (filterType !== "all" || searchQuery) {
                      setDownloadModalIsOpen(true)
                    } else {
                      handleDownloadImages(false)
                    }
                  }}
                  disabled={!!downloadProgress}
                  className="h-10 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-br from-emerald-500 to-emerald-400 shadow-lg shadow-emerald-200 hover:from-emerald-600 hover:to-emerald-500 transition-all duration-200 flex items-center gap-1.5 disabled:opacity-75 disabled:cursor-wait"
                >
                  {downloadProgress ? (
                    <>
                      <FaSpinner className="animate-spin text-xs" />
                      <span>{downloadProgress.percent}%</span>
                    </>
                  ) : (
                    <>
                      <FaDownload className="text-xs" /> Images
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setBulkModalIsOpen(true)
                    setBulkSummary(null)
                  }}
                  className="h-10 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg shadow-indigo-200 hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 flex items-center gap-1.5"
                >
                  <FaUpload className="text-xs" /> Bulk Images
                </button>
              </div>
            </div>
          </div>

          {currentProducts.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
              <div className="text-4xl mb-3">📦</div>
              <p className="text-slate-400 font-medium text-sm">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 mb-6">
              {currentProducts.map((product) => {
                const productKey = `${product.product_type}-${product.id}`
                return (
                  <div key={productKey} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-indigo-500 tracking-wide">{product.serial_number}</div>
                        <div className="text-sm font-bold text-slate-800 mt-0.5 truncate">{product.productname}</div>
                        <div className="text-xs text-slate-400">{capitalize(product.product_type)}</div>
                      </div>
                      {toggleStates[`free-${productKey}`] && (
                        <span className="ml-2 flex-shrink-0 bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded-full border border-purple-200">🎁 Free</span>
                      )}
                    </div>

                    {product.images.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {product.images.slice(0, 3).map((media, idx) => renderMedia(media, idx, "h-14 w-14"))}
                        {product.images.length > 3 && <div className="h-14 w-14 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-400">+{product.images.length - 3}</div>}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5 mb-3">
                      {[
                        ["💰 Price", `₹${parseFloat(product.price).toFixed(2)}`],
                        ["📦 Per", product.per],
                        ["🏷️ Discount", `${parseFloat(product.discount).toFixed(2)}%`],
                        ["📫 Box Count", product.box_count],
                      ].map(([label, value]) => (
                        <div key={label} className="bg-slate-50 rounded-lg px-2 py-1.5">
                          <div className="text-xs font-bold text-slate-400">{label}</div>
                          <div className="text-xs font-semibold text-slate-700">{value}</div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between mb-3 px-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500">Status</span>
                        <Toggle checked={toggleStates[productKey]} onChange={() => handleToggle(product, "toggle-status", "")} color="green" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500">Fast</span>
                        <Toggle checked={toggleStates[`fast-${productKey}`]} onChange={() => handleToggle(product, "toggle-fast-running", "fast-")} color="blue" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500">Free 🎁</span>
                        <label className="inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only" checked={!!toggleStates[`free-${productKey}`]} onChange={() => handleToggle(product, "toggle-free-gift", "free-")} />
                          <div className={`relative w-8 h-4 rounded-full transition-colors duration-200 ${toggleStates[`free-${productKey}`] ? "bg-purple-500" : "bg-slate-300"}`}>
                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform duration-200 ${toggleStates[`free-${productKey}`] ? "translate-x-4" : "translate-x-0.5"}`} />
                          </div>
                        </label>
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      <button onClick={() => { setSelectedProduct(product); setModalIsOpen(true) }}
                        className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-600 border border-indigo-200 hover:bg-indigo-500 hover:text-white hover:border-indigo-500 transition-all duration-200">
                        <FaEye className="text-xs" /> View
                      </button>
                      <button onClick={() => { setSelectedProduct(product); setFormData({ productname: product.productname, serial_number: product.serial_number, price: product.price, discount: product.discount, per: product.per, product_type: product.product_type, description: product.description || "", box_count: product.box_count, images: [], existingImages: product.images || [], imagesToDelete: [] }); setEditModalIsOpen(true) }}
                        className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-500 hover:text-white hover:border-amber-500 transition-all duration-200">
                        <FaEdit className="text-xs" /> Edit
                      </button>
                      <button onClick={() => openDeleteModal(product)}
                        className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold bg-red-50 text-red-500 border border-red-200 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all duration-200">
                        <FaTrash className="text-xs" /> Delete
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center gap-1.5 flex-wrap">
              <PaginBtn label="← Prev" onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo(0, 0) }} disabled={currentPage === 1} />
              {Array.from({ length: totalPages }, (_, i) => i + 1).slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2)).map((page) => (
                <PaginBtn key={page} label={page} onClick={() => { setCurrentPage(page); window.scrollTo(0, 0) }} active={currentPage === page} />
              ))}
              <PaginBtn label="Next →" onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); window.scrollTo(0, 0) }} disabled={currentPage === totalPages} />
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={modalIsOpen} onRequestClose={closeModal} className="fixed inset-0 flex items-center justify-center p-4" overlayClassName="fixed inset-0 bg-black/50">
        {selectedProduct && (
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-extrabold text-slate-800 mb-6 text-center">📦 Product Details</h2>
            {selectedProduct.images.length > 0 && (
              <div className="flex flex-wrap gap-2 justify-center mb-5">
                {selectedProduct.images.map((media, idx) => renderMedia(media, idx, "h-24 w-24"))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {[["Type", capitalize(selectedProduct.product_type)], ["Serial No.", selectedProduct.serial_number], ["Product Name", selectedProduct.productname], ["Price", `₹${parseFloat(selectedProduct.price).toFixed(2)}`], ["Per", selectedProduct.per], ["Discount", `${parseFloat(selectedProduct.discount).toFixed(2)}%`], ["Box Count", selectedProduct.box_count], ["Status", capitalize(selectedProduct.status)]].map(([label, value]) => (
                <div key={label} className="bg-slate-50 rounded-xl px-3 py-2.5">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</div>
                  <div className="text-sm font-semibold text-slate-700 mt-0.5">{value}</div>
                </div>
              ))}
              {selectedProduct.description && (
                <div className="col-span-2 bg-slate-50 rounded-xl px-3 py-2.5">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">Description</div>
                  <div className="text-sm font-semibold text-slate-700 mt-0.5">{selectedProduct.description}</div>
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <button onClick={closeModal} className="px-6 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 font-semibold text-sm hover:bg-slate-50 transition-colors">Close</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={editModalIsOpen} onRequestClose={closeModal} className="fixed inset-0 flex items-center justify-center p-4" overlayClassName="fixed inset-0 bg-black/50">
        {renderModalForm(true)}
      </Modal>

      <Modal isOpen={addModalIsOpen} onRequestClose={closeModal} className="fixed inset-0 flex items-center justify-center p-4" overlayClassName="fixed inset-0 bg-black/50">
        {renderModalForm(false)}
      </Modal>

      <Modal isOpen={deleteModalIsOpen} onRequestClose={closeModal} className="fixed inset-0 flex items-center justify-center p-4" overlayClassName="fixed inset-0 bg-black/50">
        <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-lg font-extrabold text-slate-800 mb-2.5">Delete Product?</h2>
          <p className="text-slate-500 text-sm mb-6">Are you sure you want to delete <strong className="text-slate-800">{productToDelete?.productname}</strong>? This cannot be undone.</p>
          <div className="flex gap-2.5 justify-center">
            <button onClick={closeModal} className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 font-semibold text-sm hover:bg-slate-50 transition-colors">Keep It</button>
            <button onClick={() => handleDelete(productToDelete)} className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-br from-red-500 to-red-400 shadow-lg shadow-red-200 hover:from-red-600 hover:to-red-500 transition-all duration-200">Yes, Delete</button>
          </div>
        </div>
      </Modal>

      {/* Download Options Modal (Shown if filters or search are active) */}
      <Modal
        isOpen={downloadModalIsOpen}
        onRequestClose={() => setDownloadModalIsOpen(false)}
        className="fixed inset-0 flex items-center justify-center p-4 z-50"
        overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"
      >
        <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
          <div className="text-3xl text-emerald-500 mb-3 text-center">📥</div>
          <h2 className="text-xl font-extrabold text-slate-800 text-center mb-2">Download Product Images</h2>
          <p className="text-slate-500 text-sm text-center mb-6">
            You currently have filters or search active. Choose which images you want to download as a ZIP file.
          </p>

          <div className="space-y-3 mb-6">
            <button
              onClick={() => handleDownloadImages(true)}
              className="w-full p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 transition-colors text-left flex items-center justify-between group"
            >
              <div>
                <div className="font-bold text-sm text-emerald-900">Current Filtered Products Only</div>
                <div className="text-xs text-emerald-700 mt-0.5">
                  {filteredProducts.filter((p) => p.images?.length > 0).length} products with images
                </div>
              </div>
              <span className="text-emerald-600 font-extrabold group-hover:translate-x-1 transition-transform">→</span>
            </button>

            <button
              onClick={() => handleDownloadImages(false)}
              className="w-full p-4 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-slate-50 transition-colors text-left flex items-center justify-between group"
            >
              <div>
                <div className="font-bold text-sm text-slate-800">All Inventory Products</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {products.filter((p) => p.images?.length > 0).length} products with images
                </div>
              </div>
              <span className="text-slate-400 group-hover:translate-x-1 transition-transform">→</span>
            </button>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setDownloadModalIsOpen(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 font-semibold text-sm hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      {/* Bulk Upload Modal */}
      <Modal
        isOpen={bulkModalIsOpen}
        onRequestClose={() => {
          if (!isBulkUploading) {
            setBulkModalIsOpen(false)
            setBulkSummary(null)
          }
        }}
        className="fixed inset-0 flex items-center justify-center p-3 sm:p-6 z-50"
        overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center overflow-y-auto"
      >
        <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
          {/* Modal Header */}
          <div className="flex items-start justify-between pb-4 border-b border-slate-100 flex-shrink-0">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
                  <FaCloudUploadAlt className="text-lg" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">Bulk Upload Images</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Upload multiple images or a ZIP. Files automatically match products by name or code.
                  </p>
                </div>
              </div>
            </div>
            <button
              disabled={isBulkUploading}
              onClick={() => {
                setBulkModalIsOpen(false)
                setBulkSummary(null)
              }}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-30"
            >
              <FaTimes className="text-base" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
            {/* Upload Mode Selector */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FaLayerGroup className="text-indigo-500 text-sm" />
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Upload Mode:</span>
              </div>
              <div className="flex gap-2">
                <label
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                    bulkUploadMode === "replace"
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="bulkMode"
                    value="replace"
                    checked={bulkUploadMode === "replace"}
                    onChange={(e) => setBulkUploadMode(e.target.value)}
                    className="sr-only"
                  />
                  <span>Replace Existing Images</span>
                </label>

                <label
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                    bulkUploadMode === "append"
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="bulkMode"
                    value="append"
                    checked={bulkUploadMode === "append"}
                    onChange={(e) => setBulkUploadMode(e.target.value)}
                    className="sr-only"
                  />
                  <span>Append to Existing</span>
                </label>
              </div>
            </div>

            {/* Direct Cloudinary Credentials Sync / Migration */}
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-4 rounded-xl border border-indigo-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-sm shadow-sm flex-shrink-0">
                  <FaSyncAlt className={isMigratingCloudinary ? "animate-spin" : ""} />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Sync All Database Images to New Cloudinary</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Re-uploads any existing images from previous credentials directly into your current Cloudinary account.
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={isMigratingCloudinary || isBulkUploading}
                onClick={handleMigrateCloudinary}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {isMigratingCloudinary ? (
                  <>
                    <FaSpinner className="animate-spin text-xs" />
                    <span>Migrating...</span>
                  </>
                ) : (
                  <>
                    <FaSyncAlt className="text-xs" />
                    <span>Migrate Database Images</span>
                  </>
                )}
              </button>
            </div>

            {/* Cloudinary Migration Result Alert */}
            {cloudinaryMigrationResult && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
                <div className="font-bold flex items-center gap-1.5 mb-1 text-sm">
                  <FaCheckCircle className="text-emerald-500" />
                  <span>Cloudinary Migration Result</span>
                </div>
                <div>
                  Migrated to new Cloudinary: <strong>{cloudinaryMigrationResult.migratedCount}</strong> images.
                  Already up-to-date: <strong>{cloudinaryMigrationResult.skippedCount}</strong>.
                  {cloudinaryMigrationResult.failedCount > 0 && (
                    <span className="text-red-700"> Failed: <strong>{cloudinaryMigrationResult.failedCount}</strong>.</span>
                  )}
                </div>
              </div>
            )}

            {/* Dropzone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDropFiles}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/30 hover:bg-indigo-50/60 rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center group"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,.zip"
                onChange={handleBulkFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform mb-2.5">
                <FaFolderOpen className="text-2xl" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                Click to browse or drag & drop files here
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                Select multiple JPG, PNG, WEBP images or drop an <strong>all_product_images.zip</strong> archive.
              </p>
              <div className="mt-3 text-[11px] text-indigo-600 font-semibold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                💡 Matches automatically by product name (e.g. <span className="font-mono">Ground Chakkar.jpg</span>, <span className="font-mono">Flower Pots_1.png</span>)
              </div>
            </div>

            {/* Reading indicator */}
            {isReadingFiles && (
              <div className="flex items-center justify-center gap-2 p-3 text-indigo-600 bg-indigo-50 rounded-xl text-xs font-bold animate-pulse">
                <FaSpinner className="animate-spin text-sm" />
                Reading and analyzing image files...
              </div>
            )}

            {/* Upload Progress Bar */}
            {isBulkUploading && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-indigo-600 flex items-center gap-1.5">
                    <FaSpinner className="animate-spin" /> Uploading product {bulkUploadProgress.current} of {bulkUploadProgress.total}:{" "}
                    <span className="text-slate-800">{bulkUploadProgress.currentName}</span>
                  </span>
                  <span className="text-slate-500 font-mono">{bulkUploadProgress.percent}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-indigo-500 to-blue-500 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${bulkUploadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Summary Banner after completion */}
            {bulkSummary && (
              <div
                className={`p-4 rounded-xl border text-xs font-medium ${
                  bulkSummary.errorCount === 0
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  {bulkSummary.errorCount === 0 ? (
                    <>
                      <FaCheckCircle className="text-emerald-500 text-base" />
                      <span>Bulk upload completed successfully!</span>
                    </>
                  ) : (
                    <>
                      <FaExclamationTriangle className="text-amber-500 text-base" />
                      <span>Bulk upload completed with some errors</span>
                    </>
                  )}
                </div>
                <p>
                  Updated images for <strong>{bulkSummary.successCount}</strong> product(s).
                  {bulkSummary.errorCount > 0 && (
                    <span> <strong>{bulkSummary.errorCount}</strong> product(s) failed.</span>
                  )}
                </p>
                {bulkSummary.errors.length > 0 && (
                  <ul className="mt-2 list-disc list-inside space-y-0.5 text-red-600">
                    {bulkSummary.errors.map((err, i) => (
                      <li key={i}>{err.productName}: {err.error}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* File List Section */}
            {bulkFiles.length > 0 && (
              <div className="space-y-3">
                {/* Stats & Tabs Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBulkActiveTab("matched")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        bulkActiveTab === "matched"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      🟢 Matched ({bulkFiles.filter((it) => !!it.matchedKey).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkActiveTab("unmatched")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        bulkActiveTab === "unmatched"
                          ? "bg-amber-100 text-amber-800 border border-amber-300"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      🟡 Unmatched ({bulkFiles.filter((it) => !it.matchedKey).length})
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isBulkUploading}
                    onClick={handleClearBulkFiles}
                    className="text-xs text-red-500 hover:text-red-700 font-bold hover:underline disabled:opacity-30"
                  >
                    Clear All Files
                  </button>
                </div>

                {/* Items Container */}
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {bulkActiveTab === "matched" ? (
                    bulkFiles.filter((it) => !!it.matchedKey).length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        No files matched yet.
                      </div>
                    ) : (
                      bulkFiles
                        .filter((it) => !!it.matchedKey)
                        .map((item) => {
                          const matchedProduct = products.find(
                            (p) => `${p.product_type}-${p.id}` === item.matchedKey
                          )
                          return (
                            <div
                              key={item.id}
                              className="p-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={item.previewUrl}
                                  alt={item.fileName}
                                  className="w-11 h-11 object-cover rounded-lg border border-slate-200 flex-shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-700 truncate" title={item.fileName}>
                                    {item.fileName}
                                  </div>
                                  <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5 truncate">
                                    <FaCheck className="text-[9px]" /> Matched to:{" "}
                                    <span className="font-bold text-slate-800">
                                      {matchedProduct
                                        ? `${matchedProduct.serial_number} - ${matchedProduct.productname}`
                                        : item.matchedKey}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 flex-shrink-0">
                                <select
                                  disabled={isBulkUploading}
                                  value={item.matchedKey}
                                  onChange={(e) => handleAssignProduct(item.id, e.target.value)}
                                  className="text-xs px-2 py-1 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 outline-none max-w-44 truncate"
                                >
                                  {products.map((p) => (
                                    <option key={`${p.product_type}-${p.id}`} value={`${p.product_type}-${p.id}`}>
                                      {p.serial_number} - {p.productname}
                                    </option>
                                  ))}
                                </select>

                                {item.status === "uploading" && (
                                  <FaSpinner className="animate-spin text-indigo-500 text-xs" />
                                )}
                                {item.status === "success" && (
                                  <FaCheckCircle className="text-emerald-500 text-sm" />
                                )}
                                {item.status === "error" && (
                                  <span title={item.error}>
                                    <FaTimesCircle className="text-red-500 text-sm" />
                                  </span>
                                )}

                                <button
                                  type="button"
                                  disabled={isBulkUploading}
                                  onClick={() => handleRemoveBulkFile(item.id)}
                                  className="text-slate-400 hover:text-red-500 p-1 text-xs transition-colors disabled:opacity-30"
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            </div>
                          )
                        })
                    )
                  ) : (
                    bulkFiles.filter((it) => !it.matchedKey).length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        All files have been matched to products! 🎉
                      </div>
                    ) : (
                      bulkFiles
                        .filter((it) => !it.matchedKey)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="p-2.5 flex items-center justify-between gap-3 bg-amber-50/40 hover:bg-amber-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={item.previewUrl}
                                alt={item.fileName}
                                className="w-11 h-11 object-cover rounded-lg border border-slate-200 flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-700 truncate" title={item.fileName}>
                                  {item.fileName}
                                </div>
                                <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                                  ⚠️ Could not automatically match. Pick product:
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0">
                              <select
                                disabled={isBulkUploading}
                                value={item.matchedKey}
                                onChange={(e) => handleAssignProduct(item.id, e.target.value)}
                                className="text-xs px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-bold text-slate-800 outline-none max-w-52 truncate shadow-sm"
                              >
                                <option value="">Select product to assign...</option>
                                {products.map((p) => (
                                  <option key={`${p.product_type}-${p.id}`} value={`${p.product_type}-${p.id}`}>
                                    {p.serial_number} - {p.productname}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                disabled={isBulkUploading}
                                onClick={() => handleRemoveBulkFile(item.id)}
                                className="text-slate-400 hover:text-red-500 p-1 text-xs transition-colors disabled:opacity-30"
                              >
                                <FaTimes />
                              </button>
                            </div>
                          </div>
                        ))
                    )
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
            <div className="text-xs text-slate-500">
              {bulkFiles.length > 0 ? (
                <span>
                  Ready to upload:{" "}
                  <strong className="text-slate-800">
                    {new Set(bulkFiles.filter((it) => !!it.matchedKey).map((it) => it.matchedKey)).size}
                  </strong>{" "}
                  product(s) (
                  <strong>{bulkFiles.filter((it) => !!it.matchedKey).length}</strong> images)
                </span>
              ) : (
                <span>No files selected</span>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={isBulkUploading}
                onClick={() => {
                  setBulkModalIsOpen(false)
                  setBulkSummary(null)
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors disabled:opacity-30"
              >
                Close
              </button>

              <button
                type="button"
                disabled={
                  isBulkUploading ||
                  bulkFiles.filter((it) => !!it.matchedKey).length === 0
                }
                onClick={handleBulkUploadSubmit}
                className="px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-gradient-to-br from-indigo-600 to-blue-600 shadow-lg shadow-indigo-200 hover:from-indigo-700 hover:to-blue-700 transition-all duration-200 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isBulkUploading ? (
                  <>
                    <FaSpinner className="animate-spin text-xs" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <FaCloudUploadAlt className="text-sm" />
                    <span>
                      Upload Images for{" "}
                      {new Set(bulkFiles.filter((it) => !!it.matchedKey).map((it) => it.matchedKey)).size}{" "}
                      Products
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>

  )
}