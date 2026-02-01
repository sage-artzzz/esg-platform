from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

from app.models import UserRole, CompanySize, VerificationStatus


# ============== USER SCHEMAS ==============

class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole = UserRole.INVESTOR


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_verified: bool
    created_at: datetime
    last_login: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class TokenRefreshRequest(BaseModel):
    refresh_token: str


class TokenPayload(BaseModel):
    sub: Optional[int] = None
    exp: Optional[datetime] = None
    type: Optional[str] = None


# ============== COMPANY SCHEMAS ==============

class CompanyBase(BaseModel):
    name: str
    ticker_symbol: Optional[str] = None
    sector: str
    industry: Optional[str] = None
    size: CompanySize
    country: str
    website: Optional[str] = None
    description: Optional[str] = None
    founded_year: Optional[int] = None
    employee_count: Optional[int] = None
    revenue_range: Optional[str] = None


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    ticker_symbol: Optional[str] = None
    sector: Optional[str] = None
    industry: Optional[str] = None
    size: Optional[CompanySize] = None
    country: Optional[str] = None
    website: Optional[str] = None
    description: Optional[str] = None
    founded_year: Optional[int] = None
    employee_count: Optional[int] = None
    revenue_range: Optional[str] = None


class CompanyResponse(CompanyBase):
    id: int
    admin_id: int
    esg_verified: bool
    verification_status: VerificationStatus
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class CompanyDetailResponse(CompanyResponse):
    latest_score: Optional[Dict[str, Any]] = None
    latest_carbon_data: Optional[Dict[str, Any]] = None


class CompanyListResponse(BaseModel):
    companies: List[CompanyResponse]
    total: int
    page: int
    page_size: int


# ============== ESG DATA SCHEMAS ==============

class ESGDataBase(BaseModel):
    reporting_year: int
    reporting_period: str = "annual"
    
    # Environmental
    energy_consumption_mwh: Optional[float] = None
    renewable_energy_percent: Optional[float] = None
    water_usage_m3: Optional[float] = None
    waste_generated_tons: Optional[float] = None
    waste_recycled_percent: Optional[float] = None
    
    # Social
    total_employees: Optional[int] = None
    employee_turnover_percent: Optional[float] = None
    gender_diversity_percent: Optional[float] = None
    minority_representation_percent: Optional[float] = None
    training_hours_per_employee: Optional[float] = None
    safety_incidents: Optional[int] = None
    community_investment_usd: Optional[float] = None
    
    # Governance
    board_size: Optional[int] = None
    independent_directors_percent: Optional[float] = None
    women_on_board_percent: Optional[float] = None
    ethics_violations: Optional[int] = None
    audit_committee_independent: Optional[bool] = None
    
    # Framework alignment
    gri_aligned: bool = False
    sasb_aligned: bool = False
    tcfd_aligned: bool = False


class ESGDataCreate(ESGDataBase):
    company_id: int


class ESGDataUpdate(BaseModel):
    energy_consumption_mwh: Optional[float] = None
    renewable_energy_percent: Optional[float] = None
    water_usage_m3: Optional[float] = None
    waste_generated_tons: Optional[float] = None
    waste_recycled_percent: Optional[float] = None
    total_employees: Optional[int] = None
    employee_turnover_percent: Optional[float] = None
    gender_diversity_percent: Optional[float] = None
    minority_representation_percent: Optional[float] = None
    training_hours_per_employee: Optional[float] = None
    safety_incidents: Optional[int] = None
    community_investment_usd: Optional[float] = None
    board_size: Optional[int] = None
    independent_directors_percent: Optional[float] = None
    women_on_board_percent: Optional[float] = None
    ethics_violations: Optional[int] = None
    audit_committee_independent: Optional[bool] = None
    gri_aligned: Optional[bool] = None
    sasb_aligned: Optional[bool] = None
    tcfd_aligned: Optional[bool] = None


class ESGDataResponse(ESGDataBase):
    id: int
    company_id: int
    data_verified: bool
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


# ============== CARBON DATA SCHEMAS ==============

class CarbonDataBase(BaseModel):
    reporting_year: int
    
    # Scope 1
    scope1_emissions_tons: Optional[float] = None
    scope1_breakdown: Optional[Dict[str, Any]] = None
    
    # Scope 2
    scope2_location_based_tons: Optional[float] = None
    scope2_market_based_tons: Optional[float] = None
    
    # Scope 3
    scope3_emissions_tons: Optional[float] = None
    scope3_breakdown: Optional[Dict[str, Any]] = None
    
    # Targets
    net_zero_target_year: Optional[int] = None
    carbon_neutral_target_year: Optional[int] = None
    science_based_target: bool = False
    
    # Offsets
    offsets_purchased_tons: float = 0
    offset_cost_usd: Optional[float] = None
    offset_provider: Optional[str] = None
    
    # Intensity
    revenue_usd: Optional[float] = None


class CarbonDataCreate(CarbonDataBase):
    company_id: int


class CarbonDataUpdate(BaseModel):
    scope1_emissions_tons: Optional[float] = None
    scope2_location_based_tons: Optional[float] = None
    scope2_market_based_tons: Optional[float] = None
    scope3_emissions_tons: Optional[float] = None
    net_zero_target_year: Optional[int] = None
    carbon_neutral_target_year: Optional[int] = None
    science_based_target: Optional[bool] = None
    offsets_purchased_tons: Optional[float] = None
    offset_cost_usd: Optional[float] = None
    revenue_usd: Optional[float] = None


class CarbonDataResponse(CarbonDataBase):
    id: int
    company_id: int
    emissions_per_million_usd: Optional[float] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class CarbonTrendResponse(BaseModel):
    year: int
    total_emissions: float
    scope1: float
    scope2: float
    scope3: float
    offsets: float
    net_emissions: float


class NetZeroProgressResponse(BaseModel):
    company_id: int
    company_name: str
    net_zero_target_year: Optional[int]
    current_year_emissions: float
    baseline_year: Optional[int]
    baseline_emissions: Optional[float]
    reduction_percent: Optional[float]
    progress_to_target: Optional[float]  # 0-100%
    on_track: bool


# ============== SCORING SCHEMAS ==============

class ESGScoreResponse(BaseModel):
    id: int
    company_id: int
    reporting_year: int
    
    overall_score: float
    overall_percentile: Optional[float]
    
    environmental_score: float
    environmental_percentile: Optional[float]
    social_score: float
    social_percentile: Optional[float]
    governance_score: float
    governance_percentile: Optional[float]
    
    materiality_adjusted_score: Optional[float]
    financial_materiality_score: Optional[float]
    impact_materiality_score: Optional[float]
    
    sector_average: Optional[float]
    sector_best: Optional[float]
    sector_median: Optional[float]
    
    calculated_at: datetime
    
    class Config:
        from_attributes = True


class ScorecardResponse(BaseModel):
    company: CompanyResponse
    latest_score: ESGScoreResponse
    historical_scores: List[ESGScoreResponse]
    peer_ranking: Dict[str, Any]
    category_breakdown: Dict[str, Any]


class ComparisonRequest(BaseModel):
    company_ids: List[int]
    year: Optional[int] = None


class ComparisonResponse(BaseModel):
    companies: List[Dict[str, Any]]
    sector_average: Dict[str, float]
    rankings: Dict[str, List[Dict[str, Any]]]


class PeerBenchmarkResponse(BaseModel):
    company_id: int
    company_name: str
    sector: str
    overall_score: float
    percentile: float
    peer_count: int
    peers_above: int
    peers_below: int
    top_performers: List[Dict[str, Any]]


# ============== INVESTOR SCHEMAS ==============

class InvestorProfileBase(BaseModel):
    organization: Optional[str] = None
    investment_focus: List[str] = []
    esg_preferences: Dict[str, Any] = {}
    portfolio_size: Optional[str] = None


class InvestorProfileCreate(InvestorProfileBase):
    pass


class InvestorProfileResponse(InvestorProfileBase):
    id: int
    user_id: int
    
    class Config:
        from_attributes = True


class WatchlistAddRequest(BaseModel):
    company_id: int
    notes: Optional[str] = None


class WatchlistItemResponse(BaseModel):
    id: int
    investor_id: int
    company_id: int
    company_name: str
    sector: str
    latest_score: Optional[float]
    added_at: datetime
    notes: Optional[str]
    
    class Config:
        from_attributes = True


class CompanySearchRequest(BaseModel):
    query: Optional[str] = None
    sector: Optional[str] = None
    min_score: Optional[float] = None
    max_score: Optional[float] = None
    size: Optional[CompanySize] = None
    esg_verified: Optional[bool] = None


# ============== ADMIN SCHEMAS ==============

class VerificationRequest(BaseModel):
    status: VerificationStatus
    notes: Optional[str] = None


class ESGDataVerificationRequest(BaseModel):
    esg_data_id: int
    verified: bool
    notes: Optional[str] = None


class UserListResponse(BaseModel):
    users: List[UserResponse]
    total: int


class DashboardStatsResponse(BaseModel):
    total_users: int
    total_companies: int
    total_esg_data_points: int
    pending_verifications: int
    recent_scores: List[Dict[str, Any]]
    user_growth: List[Dict[str, Any]]


class SectorMaterialityRequest(BaseModel):
    sector: str
    environmental_weight: float = Field(..., ge=0, le=1)
    social_weight: float = Field(..., ge=0, le=1)
    governance_weight: float = Field(..., ge=0, le=1)
    key_issues: List[str] = []


class SectorMaterialityResponse(BaseModel):
    id: int
    sector: str
    environmental_weight: float
    social_weight: float
    governance_weight: float
    key_issues: List[str]
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True
