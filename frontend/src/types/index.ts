export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'company_admin' | 'investor' | 'platform_admin'
  is_active: boolean
  is_verified: boolean
  created_at: string
  last_login?: string
}

export interface Company {
  id: number
  name: string
  ticker_symbol?: string
  sector: string
  industry?: string
  size: 'small' | 'medium' | 'large' | 'enterprise'
  country: string
  website?: string
  description?: string
  founded_year?: number
  employee_count?: number
  revenue_range?: string
  esg_verified: boolean
  verification_status: 'pending' | 'verified' | 'rejected'
  admin_id: number
  created_at: string
  updated_at?: string
  latest_score?: ESGScore
  latest_carbon_data?: CarbonData
}

export interface ESGData {
  id: number
  company_id: number
  reporting_year: number
  reporting_period: string
  
  // Environmental
  energy_consumption_mwh?: number
  renewable_energy_percent?: number
  water_usage_m3?: number
  waste_generated_tons?: number
  waste_recycled_percent?: number
  
  // Social
  total_employees?: number
  employee_turnover_percent?: number
  gender_diversity_percent?: number
  minority_representation_percent?: number
  training_hours_per_employee?: number
  safety_incidents?: number
  community_investment_usd?: number
  
  // Governance
  board_size?: number
  independent_directors_percent?: number
  women_on_board_percent?: number
  ethics_violations?: number
  audit_committee_independent?: boolean
  
  // Framework alignment
  gri_aligned: boolean
  sasb_aligned: boolean
  tcfd_aligned: boolean
  
  data_verified: boolean
  created_at: string
  updated_at?: string
}

export interface CarbonData {
  id: number
  company_id: number
  reporting_year: number
  
  scope1_emissions_tons?: number
  scope1_breakdown?: Record<string, any>
  
  scope2_location_based_tons?: number
  scope2_market_based_tons?: number
  
  scope3_emissions_tons?: number
  scope3_breakdown?: Record<string, any>
  
  net_zero_target_year?: number
  carbon_neutral_target_year?: number
  science_based_target: boolean
  
  offsets_purchased_tons: number
  offset_cost_usd?: number
  offset_provider?: string
  
  revenue_usd?: number
  emissions_per_million_usd?: number
  
  created_at: string
  updated_at?: string
}

export interface ESGScore {
  id: number
  company_id: number
  reporting_year: number
  
  overall_score: number
  overall_percentile?: number
  
  environmental_score: number
  environmental_percentile?: number
  social_score: number
  social_percentile?: number
  governance_score: number
  governance_percentile?: number
  
  materiality_adjusted_score?: number
  financial_materiality_score?: number
  impact_materiality_score?: number
  
  sector_weights?: Record<string, any>
  sector_average?: number
  sector_best?: number
  sector_median?: number
  
  calculated_at: string
}

export interface Scorecard {
  company: Company
  latest_score: ESGScore
  historical_scores: ESGScore[]
  peer_ranking: {
    percentile: number
    peer_count: number
    peers_above: number
    peers_below: number
    sector_average: number
    sector_best: number
    sector_median: number
  }
  category_breakdown: {
    environmental: {
      score: number
      percentile?: number
      weight: number
      key_issues: string[]
    }
    social: {
      score: number
      percentile?: number
      weight: number
      key_issues: string[]
    }
    governance: {
      score: number
      percentile?: number
      weight: number
      key_issues: string[]
    }
  }
}

export interface CarbonTrend {
  year: number
  total_emissions: number
  scope1: number
  scope2: number
  scope3: number
  offsets: number
  net_emissions: number
}

export interface NetZeroProgress {
  company_id: number
  company_name: string
  net_zero_target_year?: number
  current_year_emissions: number
  baseline_year?: number
  baseline_emissions?: number
  reduction_percent?: number
  progress_to_target?: number
  on_track: boolean
}

export interface WatchlistItem {
  id: number
  investor_id: number
  company_id: number
  company_name: string
  sector: string
  latest_score?: number
  added_at: string
  notes?: string
}

export interface ComparisonResult {
  companies: Array<{
    company_id: number
    company_name: string
    sector: string
    ticker?: string
    overall_score: number
    environmental_score: number
    social_score: number
    governance_score: number
    percentile?: number
  }>
  sector_average: Record<string, number>
  rankings: Record<string, Array<any>>
}

export interface DashboardStats {
  total_users: number
  total_companies: number
  total_esg_data_points: number
  pending_verifications: number
  recent_scores: Array<{
    company_id: number
    company_name: string
    score: number
    calculated_at: string
  }>
  user_growth: Array<{
    month: string
    new_users: number
  }>
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  first_name: string
  last_name: string
  role: 'company_admin' | 'investor' | 'platform_admin'
}

export interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info' | 'warning'
}