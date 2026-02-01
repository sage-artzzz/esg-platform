import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  Building2,
  Globe,
  Users,
  MapPin,
  Calendar,
  Loader2,
  Save,
  Edit3,
} from 'lucide-react'

interface CompanyFormData {
  name: string
  ticker_symbol: string
  sector: string
  industry: string
  size: 'small' | 'medium' | 'large' | 'enterprise'
  country: string
  website: string
  description: string
  founded_year: string
  employee_count: string
  revenue_range: string
}

const sectors = [
  'Technology',
  'Energy',
  'Financials',
  'Healthcare',
  'Consumer',
  'Industrials',
  'Materials',
  'Utilities',
  'Real Estate',
  'Communication',
]

const sizes = [
  { value: 'small', label: 'Small (< 50 employees)' },
  { value: 'medium', label: 'Medium (50-250 employees)' },
  { value: 'large', label: 'Large (250-1000 employees)' },
  { value: 'enterprise', label: 'Enterprise (> 1000 employees)' },
]

const revenueRanges = [
  '< $1M',
  '$1M - $10M',
  '$10M - $50M',
  '$50M - $100M',
  '$100M - $500M',
  '$500M - $1B',
  '> $1B',
]

export default function CompanyProfile() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  
  const [company, setCompany] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  
  const [formData, setFormData] = useState<CompanyFormData>({
    name: '',
    ticker_symbol: '',
    sector: '',
    industry: '',
    size: 'medium',
    country: '',
    website: '',
    description: '',
    founded_year: '',
    employee_count: '',
    revenue_range: '',
  })

  useEffect(() => {
    fetchCompany()
  }, [])

  const fetchCompany = async () => {
    try {
      const data = await api.getMyCompany()
      setCompany(data)
      setFormData({
        name: data.name || '',
        ticker_symbol: data.ticker_symbol || '',
        sector: data.sector || '',
        industry: data.industry || '',
        size: data.size || 'medium',
        country: data.country || '',
        website: data.website || '',
        description: data.description || '',
        founded_year: data.founded_year?.toString() || '',
        employee_count: data.employee_count?.toString() || '',
        revenue_range: data.revenue_range || '',
      })
    } catch (error) {
      // No company exists yet
      setIsEditing(true)
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const submitData = {
        ...formData,
        founded_year: formData.founded_year ? parseInt(formData.founded_year) : undefined,
        employee_count: formData.employee_count ? parseInt(formData.employee_count) : undefined,
      }

      if (company) {
        await api.updateCompany(company.id, submitData)
        showToast('Company profile updated successfully', 'success')
      } else {
        await api.createCompany(submitData)
        showToast('Company profile created successfully', 'success')
      }
      
      setIsEditing(false)
      fetchCompany()
    } catch (error: any) {
      showToast(error.response?.data?.detail || 'Failed to save company profile', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="heading-2 text-gray-900">Company Profile</h1>
              <p className="text-gray-600 mt-1">
                {company ? 'Manage your company information' : 'Set up your company profile'}
              </p>
            </div>
            {company && (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="btn-secondary flex items-center gap-2"
              >
                <Edit3 className="w-4 h-4" />
                {isEditing ? 'Cancel' : 'Edit'}
              </button>
            )}
          </div>

          {/* Form */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            {company && !isEditing ? (
              // View Mode
              <div className="space-y-8">
                <div className="flex items-start gap-6">
                  <div className="w-20 h-20 bg-primary-light rounded-2xl flex items-center justify-center">
                    <Building2 className="w-10 h-10 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{company.name}</h2>
                    {company.ticker_symbol && (
                      <p className="text-gray-500 font-medium">{company.ticker_symbol}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="badge badge-info">{company.sector}</span>
                      <span className="badge badge-success">{company.size}</span>
                      {company.esg_verified && (
                        <span className="badge badge-success">Verified</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">Website</div>
                      <a 
                        href={company.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {company.website || 'Not provided'}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">Country</div>
                      <div className="text-gray-900">{company.country || 'Not provided'}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">Founded</div>
                      <div className="text-gray-900">{company.founded_year || 'Not provided'}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">Employees</div>
                      <div className="text-gray-900">
                        {company.employee_count?.toLocaleString() || 'Not provided'}
                      </div>
                    </div>
                  </div>
                </div>

                {company.description && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">About</h3>
                    <p className="text-gray-600">{company.description}</p>
                  </div>
                )}

                {company.industry && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Industry</h3>
                    <p className="text-gray-600">{company.industry}</p>
                  </div>
                )}

                {company.revenue_range && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Revenue Range</h3>
                    <p className="text-gray-600">{company.revenue_range}</p>
                  </div>
                )}
              </div>
            ) : (
              // Edit Mode
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Company Name */}
                  <div className="md:col-span-2">
                    <label htmlFor="name" className="form-label">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Acme Corporation"
                      required
                    />
                  </div>

                  {/* Ticker Symbol */}
                  <div>
                    <label htmlFor="ticker_symbol" className="form-label">
                      Ticker Symbol
                    </label>
                    <input
                      type="text"
                      id="ticker_symbol"
                      name="ticker_symbol"
                      value={formData.ticker_symbol}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="ACME"
                    />
                  </div>

                  {/* Sector */}
                  <div>
                    <label htmlFor="sector" className="form-label">
                      Sector *
                    </label>
                    <select
                      id="sector"
                      name="sector"
                      value={formData.sector}
                      onChange={handleChange}
                      className="input-field"
                      required
                    >
                      <option value="">Select Sector</option>
                      {sectors.map((sector) => (
                        <option key={sector} value={sector}>
                          {sector}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Industry */}
                  <div>
                    <label htmlFor="industry" className="form-label">
                      Industry
                    </label>
                    <input
                      type="text"
                      id="industry"
                      name="industry"
                      value={formData.industry}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Software Development"
                    />
                  </div>

                  {/* Company Size */}
                  <div>
                    <label htmlFor="size" className="form-label">
                      Company Size *
                    </label>
                    <select
                      id="size"
                      name="size"
                      value={formData.size}
                      onChange={handleChange}
                      className="input-field"
                      required
                    >
                      {sizes.map((size) => (
                        <option key={size.value} value={size.value}>
                          {size.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Country */}
                  <div>
                    <label htmlFor="country" className="form-label">
                      Country *
                    </label>
                    <input
                      type="text"
                      id="country"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="United States"
                      required
                    />
                  </div>

                  {/* Website */}
                  <div>
                    <label htmlFor="website" className="form-label">
                      Website
                    </label>
                    <input
                      type="url"
                      id="website"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="https://example.com"
                    />
                  </div>

                  {/* Founded Year */}
                  <div>
                    <label htmlFor="founded_year" className="form-label">
                      Founded Year
                    </label>
                    <input
                      type="number"
                      id="founded_year"
                      name="founded_year"
                      value={formData.founded_year}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="2000"
                      min="1800"
                      max={new Date().getFullYear()}
                    />
                  </div>

                  {/* Employee Count */}
                  <div>
                    <label htmlFor="employee_count" className="form-label">
                      Employee Count
                    </label>
                    <input
                      type="number"
                      id="employee_count"
                      name="employee_count"
                      value={formData.employee_count}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="100"
                      min="1"
                    />
                  </div>

                  {/* Revenue Range */}
                  <div>
                    <label htmlFor="revenue_range" className="form-label">
                      Revenue Range
                    </label>
                    <select
                      id="revenue_range"
                      name="revenue_range"
                      value={formData.revenue_range}
                      onChange={handleChange}
                      className="input-field"
                    >
                      <option value="">Select Range</option>
                      {revenueRanges.map((range) => (
                        <option key={range} value={range}>
                          {range}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="form-label">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    className="input-field"
                    rows={4}
                    placeholder="Tell us about your company..."
                  />
                </div>

                {/* Submit */}
                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="btn-primary flex items-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        {company ? 'Save Changes' : 'Create Profile'}
                      </>
                    )}
                  </button>
                  
                  {company && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}