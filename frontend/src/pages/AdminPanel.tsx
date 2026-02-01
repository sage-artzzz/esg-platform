import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  Users,
  Building2,
  FileText,
  CheckCircle,
  XCircle,
  Loader2,
  TrendingUp,
  Shield,
  Search,
} from 'lucide-react'

export default function AdminPanel() {
  const { user } = useAuth()
  const { showToast } = useToast()
  
  const [stats, setStats] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [pendingCompanies, setPendingCompanies] = useState<any[]>([])
  const [pendingESGData, setPendingESGData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'verifications'>('overview')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsData, usersData, pendingCompaniesData, pendingESGDataList] = await Promise.all([
        api.getDashboardStats(),
        api.getUsers({ page_size: 50 }),
        api.getPendingVerifications(),
        api.getPendingESGVerifications(),
      ])
      
      setStats(statsData)
      setUsers(usersData.users || [])
      setPendingCompanies(pendingCompaniesData.pending || [])
      setPendingESGData(pendingESGDataList.pending || [])
    } catch (error) {
      console.error('Failed to fetch admin data:', error)
      showToast('Failed to load admin data', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyCompany = async (companyId: number, status: 'verified' | 'rejected') => {
    try {
      await api.verifyCompany(companyId, status)
      showToast(`Company ${status} successfully`, 'success')
      fetchData()
    } catch (error) {
      showToast('Verification failed', 'error')
    }
  }

  const handleVerifyESGData = async (esgDataId: number, verified: boolean) => {
    try {
      await api.verifyESGData(esgDataId, verified)
      showToast(`ESG data ${verified ? 'verified' : 'rejected'}`, 'success')
      fetchData()
    } catch (error) {
      showToast('Verification failed', 'error')
    }
  }

  const handleDeactivateUser = async (userId: number) => {
    try {
      await api.deactivateUser(userId)
      showToast('User deactivated', 'success')
      fetchData()
    } catch (error) {
      showToast('Failed to deactivate user', 'error')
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
    { id: 'overview', label: 'Overview', icon: TrendingUp },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'verifications', label: 'Verifications', icon: Shield },
  ]

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="heading-2 text-gray-900">Admin Panel</h1>
            <p className="text-gray-600 mt-1">
              Platform management and moderation
            </p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8">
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

          {/* Overview Tab */}
          {activeTab === 'overview' && stats && (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid md:grid-cols-4 gap-6">
                <div className="dashboard-card">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <Users className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <div className="metric-value">{stats.total_users}</div>
                      <div className="metric-label">Total Users</div>
                    </div>
                  </div>
                </div>

                <div className="dashboard-card">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary-light rounded-xl flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <div className="metric-value">{stats.total_companies}</div>
                      <div className="metric-label">Companies</div>
                    </div>
                  </div>
                </div>

                <div className="dashboard-card">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <div className="metric-value">{stats.total_esg_data_points}</div>
                      <div className="metric-label">ESG Data Points</div>
                    </div>
                  </div>
                </div>

                <div className="dashboard-card">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                      <Shield className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div>
                      <div className="metric-value">{stats.pending_verifications}</div>
                      <div className="metric-label">Pending Verifications</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Scores */}
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Scores</h3>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>Score</th>
                        <th>Calculated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_scores?.map((score: any, index: number) => (
                        <tr key={index}>
                          <td className="font-medium">{score.company_name}</td>
                          <td>
                            <span className={`font-bold ${
                              score.score >= 70 ? 'text-green-600' :
                              score.score >= 50 ? 'text-yellow-600' :
                              'text-red-500'
                            }`}>
                              {score.score}
                            </span>
                          </td>
                          <td className="text-gray-500">
                            {new Date(score.calculated_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* User Growth */}
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">User Growth</h3>
                <div className="flex items-end gap-4 h-32">
                  {stats.user_growth?.map((month: any, index: number) => (
                    <div key={index} className="flex-1 flex flex-col items-center gap-2">
                      <div 
                        className="w-full bg-primary rounded-t-lg transition-all duration-500"
                        style={{ 
                          height: `${Math.max((month.new_users / Math.max(...stats.user_growth.map((m: any) => m.new_users))) * 100, 10)}%`,
                          minHeight: '20px'
                        }}
                      />
                      <span className="text-xs text-gray-500">{month.month}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="dashboard-card">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">All Users</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search users..."
                    className="input-field pl-9 py-2 text-sm"
                  />
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="font-medium">{u.first_name} {u.last_name}</td>
                        <td className="text-gray-600">{u.email}</td>
                        <td>
                          <span className={`badge ${
                            u.role === 'platform_admin' ? 'badge-error' :
                            u.role === 'company_admin' ? 'badge-info' :
                            'badge-success'
                          }`}>
                            {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${u.is_active ? 'badge-success' : 'badge-error'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="text-gray-500">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td>
                          {u.id !== user?.id && u.is_active && (
                            <button
                              onClick={() => handleDeactivateUser(u.id)}
                              className="text-red-500 hover:text-red-700 text-sm"
                            >
                              Deactivate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Verifications Tab */}
          {activeTab === 'verifications' && (
            <div className="space-y-8">
              {/* Pending Company Verifications */}
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Pending Company Verifications
                  {pendingCompanies.length > 0 && (
                    <span className="ml-2 badge badge-warning">{pendingCompanies.length}</span>
                  )}
                </h3>
                
                {pendingCompanies.length > 0 ? (
                  <div className="space-y-4">
                    {pendingCompanies.map((company) => (
                      <div key={company.company_id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <div className="font-medium text-gray-900">{company.company_name}</div>
                          <div className="text-sm text-gray-500">
                            {company.sector} • {company.size} • Submitted {new Date(company.submitted_at).toLocaleDateString()}
                          </div>
                          <div className="text-sm text-gray-400">
                            Admin: {company.admin_email}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleVerifyCompany(company.company_id, 'verified')}
                            className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Approve
                          </button>
                          <button
                            onClick={() => handleVerifyCompany(company.company_id, 'rejected')}
                            className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No pending company verifications
                  </div>
                )}
              </div>

              {/* Pending ESG Data Verifications */}
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Pending ESG Data Verifications
                  {pendingESGData.length > 0 && (
                    <span className="ml-2 badge badge-warning">{pendingESGData.length}</span>
                  )}
                </h3>
                
                {pendingESGData.length > 0 ? (
                  <div className="space-y-4">
                    {pendingESGData.map((data) => (
                      <div key={data.esg_data_id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <div className="font-medium text-gray-900">{data.company_name}</div>
                          <div className="text-sm text-gray-500">
                            Year: {data.reporting_year} • Submitted {new Date(data.submitted_at).toLocaleDateString()}
                          </div>
                          <div className="flex gap-2 mt-1">
                            {data.gri_aligned && <span className="text-xs badge badge-success">GRI</span>}
                            {data.sasb_aligned && <span className="text-xs badge badge-success">SASB</span>}
                            {data.tcfd_aligned && <span className="text-xs badge badge-success">TCFD</span>}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleVerifyESGData(data.esg_data_id, true)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Verify
                          </button>
                          <button
                            onClick={() => handleVerifyESGData(data.esg_data_id, false)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No pending ESG data verifications
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}