import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  Leaf,
  Users,
  Shield,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  FileText,
} from 'lucide-react'

interface ESGFormData {
  reporting_year: string
  
  // Environmental
  energy_consumption_mwh: string
  renewable_energy_percent: string
  water_usage_m3: string
  waste_generated_tons: string
  waste_recycled_percent: string
  
  // Social
  total_employees: string
  employee_turnover_percent: string
  gender_diversity_percent: string
  minority_representation_percent: string
  training_hours_per_employee: string
  safety_incidents: string
  community_investment_usd: string
  
  // Governance
  board_size: string
  independent_directors_percent: string
  women_on_board_percent: string
  ethics_violations: string
  audit_committee_independent: boolean
  
  // Framework alignment
  gri_aligned: boolean
  sasb_aligned: boolean
  tcfd_aligned: boolean
}

export default function ESGDataInput() {
  const { user } = useAuth()
  const { showToast } = useToast()
  
  const [company, setCompany] = useState<any>(null)
  const [existingData, setExistingData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'environmental' | 'social' | 'governance'>('environmental')
  
  const [formData, setFormData] = useState<ESGFormData>({
    reporting_year: new Date().getFullYear().toString(),
    energy_consumption_mwh: '',
    renewable_energy_percent: '',
    water_usage_m3: '',
    waste_generated_tons: '',
    waste_recycled_percent: '',
    total_employees: '',
    employee_turnover_percent: '',
    gender_diversity_percent: '',
    minority_representation_percent: '',
    training_hours_per_employee: '',
    safety_incidents: '',
    community_investment_usd: '',
    board_size: '',
    independent_directors_percent: '',
    women_on_board_percent: '',
    ethics_violations: '',
    audit_committee_independent: false,
    gri_aligned: false,
    sasb_aligned: false,
    tcfd_aligned: false,
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const companyData = await api.getMyCompany()
      setCompany(companyData)
      
      const esgData = await api.getESGData(companyData.id)
      setExistingData(esgData)
      
      // If data exists for current year, populate form
      const currentYearData = esgData.find((d: any) => d.reporting_year === parseInt(formData.reporting_year))
      if (currentYearData) {
        populateForm(currentYearData)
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
      energy_consumption_mwh: data.energy_consumption_mwh?.toString() || '',
      renewable_energy_percent: data.renewable_energy_percent?.toString() || '',
      water_usage_m3: data.water_usage_m3?.toString() || '',
      waste_generated_tons: data.waste_generated_tons?.toString() || '',
      waste_recycled_percent: data.waste_recycled_percent?.toString() || '',
      total_employees: data.total_employees?.toString() || '',
      employee_turnover_percent: data.employee_turnover_percent?.toString() || '',
      gender_diversity_percent: data.gender_diversity_percent?.toString() || '',
      minority_representation_percent: data.minority_representation_percent?.toString() || '',
      training_hours_per_employee: data.training_hours_per_employee?.toString() || '',
      safety_incidents: data.safety_incidents?.toString() || '',
      community_investment_usd: data.community_investment_usd?.toString() || '',
      board_size: data.board_size?.toString() || '',
      independent_directors_percent: data.independent_directors_percent?.toString() || '',
      women_on_board_percent: data.women_on_board_percent?.toString() || '',
      ethics_violations: data.ethics_violations?.toString() || '',
      audit_committee_independent: data.audit_committee_independent || false,
      gri_aligned: data.gri_aligned || false,
      sasb_aligned: data.sasb_aligned || false,
      tcfd_aligned: data.tcfd_aligned || false,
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
        energy_consumption_mwh: formData.energy_consumption_mwh ? parseFloat(formData.energy_consumption_mwh) : undefined,
        renewable_energy_percent: formData.renewable_energy_percent ? parseFloat(formData.renewable_energy_percent) : undefined,
        water_usage_m3: formData.water_usage_m3 ? parseFloat(formData.water_usage_m3) : undefined,
        waste_generated_tons: formData.waste_generated_tons ? parseFloat(formData.waste_generated_tons) : undefined,
        waste_recycled_percent: formData.waste_recycled_percent ? parseFloat(formData.waste_recycled_percent) : undefined,
        total_employees: formData.total_employees ? parseInt(formData.total_employees) : undefined,
        employee_turnover_percent: formData.employee_turnover_percent ? parseFloat(formData.employee_turnover_percent) : undefined,
        gender_diversity_percent: formData.gender_diversity_percent ? parseFloat(formData.gender_diversity_percent) : undefined,
        minority_representation_percent: formData.minority_representation_percent ? parseFloat(formData.minority_representation_percent) : undefined,
        training_hours_per_employee: formData.training_hours_per_employee ? parseFloat(formData.training_hours_per_employee) : undefined,
        safety_incidents: formData.safety_incidents ? parseInt(formData.safety_incidents) : undefined,
        community_investment_usd: formData.community_investment_usd ? parseFloat(formData.community_investment_usd) : undefined,
        board_size: formData.board_size ? parseInt(formData.board_size) : undefined,
        independent_directors_percent: formData.independent_directors_percent ? parseFloat(formData.independent_directors_percent) : undefined,
        women_on_board_percent: formData.women_on_board_percent ? parseFloat(formData.women_on_board_percent) : undefined,
        ethics_violations: formData.ethics_violations ? parseInt(formData.ethics_violations) : undefined,
        audit_committee_independent: formData.audit_committee_independent,
        gri_aligned: formData.gri_aligned,
        sasb_aligned: formData.sasb_aligned,
        tcfd_aligned: formData.tcfd_aligned,
      }

      // Check if data exists for this year
      const existingYearData = existingData.find((d: any) => d.reporting_year === parseInt(formData.reporting_year))
      
      if (existingYearData) {
        await api.updateESGData(existingYearData.id, submitData)
      } else {
        await api.createESGData(submitData)
      }
      
      showToast('ESG data saved successfully', 'success')
      fetchData()
    } catch (error: any) {
      showToast(error.response?.data?.detail || 'Failed to save ESG data', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const year = e.target.value
    setFormData({ ...formData, reporting_year: year })
    
    const yearData = existingData.find((d: any) => d.reporting_year === parseInt(year))
    if (yearData) {
      populateForm(yearData)
    } else {
      // Reset form for new year
      setFormData({
        reporting_year: year,
        energy_consumption_mwh: '',
        renewable_energy_percent: '',
        water_usage_m3: '',
        waste_generated_tons: '',
        waste_recycled_percent: '',
        total_employees: '',
        employee_turnover_percent: '',
        gender_diversity_percent: '',
        minority_representation_percent: '',
        training_hours_per_employee: '',
        safety_incidents: '',
        community_investment_usd: '',
        board_size: '',
        independent_directors_percent: '',
        women_on_board_percent: '',
        ethics_violations: '',
        audit_committee_independent: false,
        gri_aligned: false,
        sasb_aligned: false,
        tcfd_aligned: false,
      })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const tabs = [
    { id: 'environmental', label: 'Environmental', icon: Leaf },
    { id: 'social', label: 'Social', icon: Users },
    { id: 'governance', label: 'Governance', icon: Shield },
  ]

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i)

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="heading-2 text-gray-900">ESG Data Input</h1>
              <p className="text-gray-600 mt-1">
                Submit your environmental, social, and governance metrics
              </p>
            </div>
            
            <div className="flex items-center gap-4">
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
              
              {existingData.find((d: any) => d.reporting_year === parseInt(formData.reporting_year))?.data_verified ? (
                <span className="badge badge-success flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Verified
                </span>
              ) : (
                <span className="badge badge-warning flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Pending
                </span>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="bg-white rounded-2xl shadow-lg p-8">
              {/* Environmental Tab */}
              {activeTab === 'environmental' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Leaf className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Environmental Metrics</h3>
                      <p className="text-sm text-gray-500">Energy, water, and waste data</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="form-label">Energy Consumption (MWh)</label>
                      <input
                        type="number"
                        name="energy_consumption_mwh"
                        value={formData.energy_consumption_mwh}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="1000"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Renewable Energy (%)</label>
                      <input
                        type="number"
                        name="renewable_energy_percent"
                        value={formData.renewable_energy_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="25"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Water Usage (m³)</label>
                      <input
                        type="number"
                        name="water_usage_m3"
                        value={formData.water_usage_m3}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="50000"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Waste Generated (tons)</label>
                      <input
                        type="number"
                        name="waste_generated_tons"
                        value={formData.waste_generated_tons}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Waste Recycled (%)</label>
                      <input
                        type="number"
                        name="waste_recycled_percent"
                        value={formData.waste_recycled_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="60"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Social Tab */}
              {activeTab === 'social' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Social Metrics</h3>
                      <p className="text-sm text-gray-500">Employee and community data</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="form-label">Total Employees</label>
                      <input
                        type="number"
                        name="total_employees"
                        value={formData.total_employees}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="500"
                      />
                    </div>

                    <div>
                      <label className="form-label">Employee Turnover (%)</label>
                      <input
                        type="number"
                        name="employee_turnover_percent"
                        value={formData.employee_turnover_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="15"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Gender Diversity (% female)</label>
                      <input
                        type="number"
                        name="gender_diversity_percent"
                        value={formData.gender_diversity_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="45"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Minority Representation (%)</label>
                      <input
                        type="number"
                        name="minority_representation_percent"
                        value={formData.minority_representation_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="30"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Training Hours per Employee</label>
                      <input
                        type="number"
                        name="training_hours_per_employee"
                        value={formData.training_hours_per_employee}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="20"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Safety Incidents</label>
                      <input
                        type="number"
                        name="safety_incidents"
                        value={formData.safety_incidents}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="0"
                        min="0"
                      />
                    </div>

                    <div>
                      <label className="form-label">Community Investment (USD)</label>
                      <input
                        type="number"
                        name="community_investment_usd"
                        value={formData.community_investment_usd}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="100000"
                        step="0.01"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Governance Tab */}
              {activeTab === 'governance' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Governance Metrics</h3>
                      <p className="text-sm text-gray-500">Board and ethics data</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="form-label">Board Size</label>
                      <input
                        type="number"
                        name="board_size"
                        value={formData.board_size}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="9"
                        min="1"
                      />
                    </div>

                    <div>
                      <label className="form-label">Independent Directors (%)</label>
                      <input
                        type="number"
                        name="independent_directors_percent"
                        value={formData.independent_directors_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="66"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Women on Board (%)</label>
                      <input
                        type="number"
                        name="women_on_board_percent"
                        value={formData.women_on_board_percent}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="40"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <label className="form-label">Ethics Violations</label>
                      <input
                        type="number"
                        name="ethics_violations"
                        value={formData.ethics_violations}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="0"
                        min="0"
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-gray-100">
                    <h4 className="font-medium text-gray-900 mb-4">Framework Alignment</h4>
                    <div className="space-y-3">
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          name="audit_committee_independent"
                          checked={formData.audit_committee_independent}
                          onChange={handleChange}
                          className="w-4 h-4 text-primary rounded border-gray-300"
                        />
                        <span className="text-gray-700">Audit Committee is Independent</span>
                      </label>

                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          name="gri_aligned"
                          checked={formData.gri_aligned}
                          onChange={handleChange}
                          className="w-4 h-4 text-primary rounded border-gray-300"
                        />
                        <span className="text-gray-700">GRI Aligned</span>
                      </label>

                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          name="sasb_aligned"
                          checked={formData.sasb_aligned}
                          onChange={handleChange}
                          className="w-4 h-4 text-primary rounded border-gray-300"
                        />
                        <span className="text-gray-700">SASB Aligned</span>
                      </label>

                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          name="tcfd_aligned"
                          checked={formData.tcfd_aligned}
                          onChange={handleChange}
                          className="w-4 h-4 text-primary rounded border-gray-300"
                        />
                        <span className="text-gray-700">TCFD Aligned</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit */}
              <div className="pt-6 border-t border-gray-100 mt-6">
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
                      Save ESG Data
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Historical Data */}
          {existingData.length > 0 && (
            <div className="mt-8 dashboard-card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Historical Submissions</h3>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Status</th>
                      <th>GRI</th>
                      <th>SASB</th>
                      <th>TCFD</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {existingData.map((data) => (
                      <tr key={data.id}>
                        <td className="font-medium">{data.reporting_year}</td>
                        <td>
                          {data.data_verified ? (
                            <span className="badge badge-success">Verified</span>
                          ) : (
                            <span className="badge badge-warning">Pending</span>
                          )}
                        </td>
                        <td>{data.gri_aligned ? 'Yes' : 'No'}</td>
                        <td>{data.sasb_aligned ? 'Yes' : 'No'}</td>
                        <td>{data.tcfd_aligned ? 'Yes' : 'No'}</td>
                        <td className="text-gray-500">
                          {new Date(data.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}