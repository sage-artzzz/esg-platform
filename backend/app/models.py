from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Text, Enum, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class UserRole(str, enum.Enum):
    COMPANY_ADMIN = "company_admin"
    INVESTOR = "investor"
    PLATFORM_ADMIN = "platform_admin"


class CompanySize(str, enum.Enum):
    SMALL = "small"  # < 50 employees
    MEDIUM = "medium"  # 50-250 employees
    LARGE = "large"  # 250-1000 employees
    ENTERPRISE = "enterprise"  # > 1000 employees


class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.INVESTOR)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    google_id = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_login = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    company = relationship(
        "Company",
        back_populates="admin",
        uselist=False,
        foreign_keys="Company.admin_id",
    )
    investor_profile = relationship("InvestorProfile", back_populates="user", uselist=False)


class Company(Base):
    __tablename__ = "companies"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    ticker_symbol = Column(String(20), nullable=True, index=True)
    sector = Column(String(100), nullable=False, index=True)
    industry = Column(String(100), nullable=True)
    size = Column(Enum(CompanySize), nullable=False)
    country = Column(String(100), nullable=False)
    website = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    founded_year = Column(Integer, nullable=True)
    employee_count = Column(Integer, nullable=True)
    revenue_range = Column(String(50), nullable=True)
    
    # ESG-specific
    esg_verified = Column(Boolean, default=False)
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.PENDING)
    verified_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    
    # Foreign Keys
    admin_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    admin = relationship("User", back_populates="company", foreign_keys=[admin_id])
    esg_data = relationship("ESGData", back_populates="company", order_by="ESGData.reporting_year.desc()")
    carbon_data = relationship("CarbonData", back_populates="company", order_by="CarbonData.reporting_year.desc()")
    scores = relationship("ESGScore", back_populates="company", order_by="ESGScore.calculated_at.desc()")


class InvestorProfile(Base):
    __tablename__ = "investor_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    organization = Column(String(255), nullable=True)
    investment_focus = Column(JSON, default=list)  # List of sectors
    esg_preferences = Column(JSON, default=dict)  # ESG criteria preferences
    portfolio_size = Column(String(50), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="investor_profile")
    watchlist = relationship("Watchlist", back_populates="investor")


class Watchlist(Base):
    __tablename__ = "watchlists"
    
    id = Column(Integer, primary_key=True, index=True)
    investor_id = Column(Integer, ForeignKey("investor_profiles.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    added_at = Column(DateTime(timezone=True), server_default=func.now())
    notes = Column(Text, nullable=True)
    
    # Relationships
    investor = relationship("InvestorProfile", back_populates="watchlist")
    company = relationship("Company")


class ESGData(Base):
    __tablename__ = "esg_data"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    reporting_year = Column(Integer, nullable=False)
    reporting_period = Column(String(20), default="annual")  # annual, quarterly
    
    # Environmental Metrics
    energy_consumption_mwh = Column(Float, nullable=True)
    renewable_energy_percent = Column(Float, nullable=True)
    water_usage_m3 = Column(Float, nullable=True)
    waste_generated_tons = Column(Float, nullable=True)
    waste_recycled_percent = Column(Float, nullable=True)
    
    # Social Metrics
    total_employees = Column(Integer, nullable=True)
    employee_turnover_percent = Column(Float, nullable=True)
    gender_diversity_percent = Column(Float, nullable=True)  # Female representation
    minority_representation_percent = Column(Float, nullable=True)
    training_hours_per_employee = Column(Float, nullable=True)
    safety_incidents = Column(Integer, nullable=True)
    community_investment_usd = Column(Float, nullable=True)
    
    # Governance Metrics
    board_size = Column(Integer, nullable=True)
    independent_directors_percent = Column(Float, nullable=True)
    women_on_board_percent = Column(Float, nullable=True)
    ethics_violations = Column(Integer, nullable=True)
    audit_committee_independent = Column(Boolean, nullable=True)
    
    # Framework Alignment
    gri_aligned = Column(Boolean, default=False)
    sasb_aligned = Column(Boolean, default=False)
    tcfd_aligned = Column(Boolean, default=False)
    
    # Verification
    data_verified = Column(Boolean, default=False)
    verified_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    
    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    submitted_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Relationships
    company = relationship("Company", back_populates="esg_data")


class CarbonData(Base):
    __tablename__ = "carbon_data"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    reporting_year = Column(Integer, nullable=False)
    
    # Scope 1 - Direct emissions
    scope1_emissions_tons = Column(Float, nullable=True)
    scope1_breakdown = Column(JSON, default=dict)  # Detailed breakdown
    
    # Scope 2 - Indirect emissions (energy)
    scope2_location_based_tons = Column(Float, nullable=True)
    scope2_market_based_tons = Column(Float, nullable=True)
    
    # Scope 3 - Value chain emissions
    scope3_emissions_tons = Column(Float, nullable=True)
    scope3_breakdown = Column(JSON, default=dict)  # By category
    
    # Targets
    net_zero_target_year = Column(Integer, nullable=True)
    carbon_neutral_target_year = Column(Integer, nullable=True)
    science_based_target = Column(Boolean, default=False)
    
    # Offsets
    offsets_purchased_tons = Column(Float, default=0)
    offset_cost_usd = Column(Float, nullable=True)
    offset_provider = Column(String(255), nullable=True)
    
    # Intensity metrics
    revenue_usd = Column(Float, nullable=True)  # For intensity calculation
    emissions_per_million_usd = Column(Float, nullable=True)  # Computed
    
    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    company = relationship("Company", back_populates="carbon_data")


class ESGScore(Base):
    __tablename__ = "esg_scores"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    esg_data_id = Column(Integer, ForeignKey("esg_data.id"), nullable=True)
    reporting_year = Column(Integer, nullable=False)
    
    # Overall Score (0-100)
    overall_score = Column(Float, nullable=False)
    overall_percentile = Column(Float, nullable=True)  # vs peers
    
    # Category Scores
    environmental_score = Column(Float, nullable=False)
    environmental_percentile = Column(Float, nullable=True)
    social_score = Column(Float, nullable=False)
    social_percentile = Column(Float, nullable=True)
    governance_score = Column(Float, nullable=False)
    governance_percentile = Column(Float, nullable=True)
    
    # Materiality-adjusted scores
    materiality_adjusted_score = Column(Float, nullable=True)
    financial_materiality_score = Column(Float, nullable=True)  # Impact on financial performance
    impact_materiality_score = Column(Float, nullable=True)  # Impact on stakeholders/environment
    
    # Scoring methodology
    sector_weights = Column(JSON, default=dict)  # Weights used for this sector
    calculation_version = Column(String(20), default="1.0")
    
    # Peer comparison
    sector_average = Column(Float, nullable=True)
    sector_best = Column(Float, nullable=True)
    sector_median = Column(Float, nullable=True)
    
    # Metadata
    calculated_at = Column(DateTime(timezone=True), server_default=func.now())
    calculated_by = Column(String(50), default="system")  # system, admin, etc.
    
    # Relationships
    company = relationship("Company", back_populates="scores")


class SectorMateriality(Base):
    __tablename__ = "sector_materiality"
    
    id = Column(Integer, primary_key=True, index=True)
    sector = Column(String(100), nullable=False, unique=True, index=True)
    
    # Materiality weights (0-1, sum should be 1)
    environmental_weight = Column(Float, default=0.33)
    social_weight = Column(Float, default=0.33)
    governance_weight = Column(Float, default=0.34)
    
    # Sub-category weights (JSON for flexibility)
    environmental_sub_weights = Column(JSON, default=dict)
    social_sub_weights = Column(JSON, default=dict)
    governance_sub_weights = Column(JSON, default=dict)
    
    # Key material issues for this sector
    key_issues = Column(JSON, default=list)
    
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False)  # company, esg_data, user, etc.
    entity_id = Column(Integer, nullable=True)
    old_values = Column(JSON, nullable=True)
    new_values = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
