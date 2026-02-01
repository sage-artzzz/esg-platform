import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts'
import {
  Leaf,
  TrendingUp,
  Target,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle,
  ArrowRight,
} from 'lucide-react'

interface CarbonFormData {
  reporting_year: string
  scope1_emissions_tons: string
  scope2_location_based_tons: string
  scope2_market_based_tons: string
  scope3_emissions_tons: string
  net_zero_target_year: string
  carbon_neutral_target_year: string
  science_based_target: boolean
  offsets_purchased_tons: string
  offset_cost_usd: string
  revenue_usd: string
}

export default function CarbonTracking() {
  const { user } = useAuth()
  const { showToast } = useToast()
  
  const [company, setCompany] = useState<any>(null)
  const [carbonData, setCarbonData] = useState<any[]>([])
  const [carbonTrend, setCarbonTrend] = useState<any[]>([])
  const [netZeroProgress, setNetZeroProgress] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  
  const [formData, setFormData] = useState<CarbonFormData>({
    reporting_year: new Date().getFullYear().toString(),
    scope1_emissions_tons: '',
    scope2_location_based_tons: '',
    scope2_market_based_tons: '',
    scope3_emissions_tons: '',
    net_zero_target_year: '',
    carbon_neutral_target_year: '',
    science_based_target: false,
    offsets_purchased_tons: '',
    offset_cost_usd: '',
    revenue_usd: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const companyData = await api.getMyCompany()
      setCompany(companyData)
      
      if (companyData) {
        const [data, trend, progress] = await Promise.all([
          api.getCarbonData(companyData.id),
          api.getCarbonTrend(companyData.id).catch(() => []),
          api.getNetZeroProgress(companyData.id).catch(() => null),
        ])
        
        setCarbonData(data)
        setCarbonTrend(trend)
        setNetZeroProgress(progress)
        
        // Populate form if data exists for current year
        const currentYearData = data.find((d: any) => d.reporting_year === parseInt(formData.reporting_year))
        if (currentYearData) {
          populateForm(currentYearData)
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const populateForm = (data: any) => {
    setFormData({
      reporting_year: data.reporting_year.toString(),
      scope1_emissions_tons: data.scope1_emissions_tons?.toString() || '',
      scope2_location_based_tons: data.scope2_location_based_tons?.toString() || '',
      scope2_market_based_tons: data.scope2_market_based_tons?.toString() || '',
      scope3_emissions_tons: data.scope3_emissions_tons?.toString() || '',
      net_zero_target_year: data.net_zero_target_year?.toString() || '',
      carbon_neutral_target_year: data.carbon_neutral_target_year?.toString() || '',
      science_based_target: data.science_based_target || false,
      offsets_purchased_tons: data.offsets_purchased_tons?.toString() || '',
      offset_cost_usd: data.offset_cost_usd?.toString() || '',
      revenue_usd: data.revenue_usd?.toString() || '',
    })
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!company) {
      showToast('Please create a company profile first', 'error')
      return
    }
    
    setIsSaving(true)

    try {
      const submitData = {
        company_id: company.id,
        reporting_year: parseInt(formData.reporting_year),
        scope1_emissions_tons: formData.scope1_emissions_tons ? parseFloat(formData.scope1_emissions_tons) : undefined,
        scope2_location_based_tons: formData.scope2_location_based_tons ? parseFloat(formData.scope2_location_based_tons) : undefined,
        scope2_market_based_tons: formData.scope2_market_based_tons ? parseFloat(formData.scope2_market_based_tons) : undefined,
        scope3_emissions_tons: formData.scope3_emissions_tons ? parseFloat(formData.scope3_emissions_tons) : undefined,
        net_zero_target_year: formData.net_zero_target_year ? parseInt(formData.net_zero_target_year) : undefined,
        carbon_neutral_target_year: formData.carbon_neutral_target_year ? parseInt(formData.carbon_neutral_target_year) : undefined,
        science_based_target: formData.science_based_target,
        offsets_purchased_tons: formData.offsets_purchased_tons ? parseFloat(formData.offsets_purchased_tons) : 0,
        offset_cost_usd: formData.offset_cost_usd ? parseFloat(formData.offset_cost_usd) : undefined,
        revenue_usd: formData.revenue_usd ? parseFloat(formData.revenue_usd) : undefined,
      }

      const existingYearData = carbonData.find((d: any) => d.reporting_year === parseInt(formData.reporting_year))
      
      if (existingYearData) {
        await api.updateCarbonData(existingYearData.id, submitData)
      } else {
        await api.createCarbonData(submitData)
      }
      
      showToast('Carbon data saved successfully', 'success')
      fetchData()
    } catch (error: any) {
      showToast(error.response?.data?.detail || 'Failed to save carbon data', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const year = e.target.value
    setFormData({ ...formData, reporting_year: year })
    
    const yearData = carbonData.find((d: any) => d.reporting_year === parseInt(year))
    if (yearData) {
      populateForm(yearData)
    } else {
      setFormData({
        reporting_year: year,
        scope1_emissions_tons: '',
        scope2_location_based_tons: '',
        scope2_market_based_tons: '',
        scope3_emissions_tons: '',
        net_zero_target_year: formData.net_zero_target_year,
        carbon_neutral_target_year: formData.carbon_neutral_target_year,
        science_based_target: formData.science_based_target,
        offsets_purchased_tons: '',
        offset_cost_usd: '',
        revenue_usd: '',
      })
    }
  }

  const getTotalEmissions = () => {
    const scope1 = parseFloat(formData.scope1_emissions_tons) || 0
    const scope2 = parseFloat(formData.scope2_location_based_tons) || parseFloat(formData.scope2_market_based_tons) || 0
    const scope3 = parseFloat(formData.scope3_emissions_tons) || 0
    return scope1 + scope2 + scope3
  }

  const getNetEmissions = () => {
    return getTotalEmissions() - (parseFloat(formData.offsets_purchased_tons) || 0)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i)

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="heading-2 text-gray-900">Carbon Tracking</h1>
              <p className="text-gray-600 mt-1">
                Monitor emissions and track progress toward net zero
              </p>
            </div>
          </div>

          {/* Net Zero Progress Card */}
          {netZeroProgress && (
            <div className="dashboard-card mb-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Net Zero Progress</h3>
                  <p className="text-sm text-gray-500">Track your journey to carbon neutrality</p>
                </div>
              </div>

              <div className="grid md:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Current Emissions</div>
                  <div className="text-2xl font-bold text-gray-900">
                    {netZeroProgress.current_year_emissions.toLocaleString()} tons
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Net Zero Target</div>
                  <div className="text-2xl font-bold text-gray-900">
                    {netZeroProgress.net_zero_target_year || 'Not set'}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Reduction Achieved</div>
                  <div className={`text-2xl font-bold ${
                    (netZeroProgress.reduction_percent || 0) > 0 ? 'text-green-600' : 'text-red-500'
                  }`}>
                    {netZeroProgress.reduction_percent?.toFixed(1) || 0}%
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Status</div>
                  <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                    netZeroProgress.on_track 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {netZeroProgress.on_track ? (
                      <><CheckCircle className="w-4 h-4" /> On Track</>
                    ) : (
                      <><AlertCircle className="w-4 h-4" /> Needs Attention</>
                    )}
                  </div>
                </div>
              </div>

              {netZeroProgress.progress_to_target !== undefined && (
                <div className="mt-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">Progress to Target</span>
                    <span className="font-medium">{netZeroProgress.progress_to_target.toFixed(1)}%</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className={`progress-fill ${netZeroProgress.on_track ? 'bg-green-500' : 'bg-yellow-500'}`}
                      style={{ width: `${Math.min(netZeroProgress.progress_to_target, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Emissions Trend Chart */}
          {carbonTrend.length > 0 && (
            <div className="dashboard-card mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Emissions Trend</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={carbonTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="scope1" name="Scope 1" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="scope2" name="Scope 2" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="scope3" name="Scope 3" stroke="#8b5cf6" strokeWidth={2} />
                    <Line type="monotone" dataKey="net_emissions" name="Net Emissions" stroke="#ef4444" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Data Input Form */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-light rounded-lg flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Carbon Data Input</h3>
                  <p className="text-sm text-gray-500">Enter emissions data by scope</p>
                </div>
              </div>
              
              <select
                value={formData.reporting_year}
                onChange={handleYearChange}
                className="input-field w-auto"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Scope 1 */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center text-xs text-green-600 font-bold">1</span>
                  Scope 1 - Direct Emissions
                </h4>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Direct Emissions (tons CO2e)</label>
                    <input
                      type="number"
                      name="scope1_emissions_tons"
                      value={formData.scope1_emissions_tons}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="1000"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              {/* Scope 2 */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs text-blue-600 font-bold">2</span>
                  Scope 2 - Indirect Emissions (Energy)
                </h4>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Location-based (tons CO2e)</label>
                    <input
                      type="number"
                      name="scope2_location_based_tons"
                      value={formData.scope2_location_based_tons}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="2000"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="form-label">Market-based (tons CO2e)</label>
                    <input
                      type="number"
                      name="scope2_market_based_tons"
                      value={formData.scope2_market_based_tons}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="1800"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              {/* Scope 3 */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-xs text-purple-600 font-bold">3</span>
                  Scope 3 - Value Chain Emissions
                </h4>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Value Chain Emissions (tons CO2e)</label>
                    <input
                      type="number"
                      name="scope3_emissions_tons"
                      value={formData.scope3_emissions_tons}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="5000"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              {/* Offsets */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4">Carbon Offsets</h4>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Offsets Purchased (tons)</label>
                    <input
                      type="number"
                      name="offsets_purchased_tons"
                      value={formData.offsets_purchased_tons}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="500"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="form-label">Offset Cost (USD)</label>
                    <input
                      type="number"
                      name="offset_cost_usd"
                      value={formData.offset_cost_usd}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="25000"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              {/* Targets */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4">Targets</h4>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Net Zero Target Year</label>
                    <input
                      type="number"
                      name="net_zero_target_year"
                      value={formData.net_zero_target_year}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="2050"
                      min={new Date().getFullYear()}
                    />
                  </div>
                  <div>
                    <label className="form-label">Carbon Neutral Target Year</label>
                    <input
                      type="number"
                      name="carbon_neutral_target_year"
                      value={formData.carbon_neutral_target_year}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="2030"
                      min={new Date().getFullYear()}
                    />
                  </div>
                </div>
                
                <label className="flex items-center gap-3 mt-4">
                  <input
                    type="checkbox"
                    name="science_based_target"
                    checked={formData.science_based_target}
                    onChange={handleChange}
                    className="w-4 h-4 text-primary rounded border-gray-300"
                  />
                  <span className="text-gray-700">Science-Based Target (SBTi)</span>
                </label>
              </div>

              {/* Revenue */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4">Intensity Metrics</h4>
                <div>
                  <label className="form-label">Annual Revenue (USD)</label>
                  <input
                    type="number"
                    name="revenue_usd"
                    value={formData.revenue_usd}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="10000000"
                    step="0.01"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Used to calculate emissions intensity (tons CO2e per $M revenue)
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h4 className="font-medium text-gray-900 mb-4">Summary</h4>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-sm text-gray-500">Total Emissions</div>
                    <div className="text-xl font-bold text-gray-900">
                      {getTotalEmissions().toLocaleString()} tons
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Offsets</div>
                    <div className="text-xl font-bold text-green-600">
                      {parseFloat(formData.offsets_purchased_tons || '0').toLocaleString()} tons
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Net Emissions</div>
                    <div className="text-xl font-bold text-primary">
                      {getNetEmissions().toLocaleString()} tons
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-6 border-t border-gray-100">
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
                      Save Carbon Data
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}