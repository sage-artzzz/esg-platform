"""
ESG Scoring Engine

This module implements the ESG scoring methodology with:
- Weighted E/S/G scoring
- Materiality adjustment by sector
- Dual scores: financial materiality vs impact
- Peer benchmarking logic
"""

from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
import numpy as np

from app.models import ESGData, Company, ESGScore, SectorMateriality


# Default sector weights (customize based on SASB materiality)
DEFAULT_SECTOR_WEIGHTS = {
    "Technology": {
        "environmental": 0.25,
        "social": 0.35,
        "governance": 0.40,
        "key_issues": ["Data Privacy", "Employee Diversity", "Product Security"]
    },
    "Energy": {
        "environmental": 0.50,
        "social": 0.25,
        "governance": 0.25,
        "key_issues": ["Carbon Emissions", "Water Management", "Safety"]
    },
    "Financials": {
        "environmental": 0.20,
        "social": 0.30,
        "governance": 0.50,
        "key_issues": ["Data Security", "Financial Inclusion", "Board Independence"]
    },
    "Healthcare": {
        "environmental": 0.20,
        "social": 0.45,
        "governance": 0.35,
        "key_issues": ["Access to Healthcare", "Product Safety", "Clinical Trials"]
    },
    "Consumer": {
        "environmental": 0.35,
        "social": 0.35,
        "governance": 0.30,
        "key_issues": ["Supply Chain", "Product Safety", "Marketing Practices"]
    },
    "Industrials": {
        "environmental": 0.40,
        "social": 0.30,
        "governance": 0.30,
        "key_issues": ["Emissions", "Labor Practices", "Safety"]
    },
    "Materials": {
        "environmental": 0.50,
        "social": 0.25,
        "governance": 0.25,
        "key_issues": ["Waste Management", "Water Use", "Community Relations"]
    },
    "Utilities": {
        "environmental": 0.55,
        "social": 0.25,
        "governance": 0.20,
        "key_issues": ["Carbon Transition", "Grid Reliability", "Affordability"]
    },
    "Real Estate": {
        "environmental": 0.45,
        "social": 0.30,
        "governance": 0.25,
        "key_issues": ["Energy Efficiency", "Affordable Housing", "Tenant Safety"]
    },
    "Communication": {
        "environmental": 0.25,
        "social": 0.35,
        "governance": 0.40,
        "key_issues": ["Network Security", "Digital Divide", "Content Moderation"]
    },
    "default": {
        "environmental": 0.33,
        "social": 0.33,
        "governance": 0.34,
        "key_issues": []
    }
}


@dataclass
class CategoryScores:
    environmental: float
    social: float
    governance: float


@dataclass
class ScoringResult:
    overall_score: float
    environmental_score: float
    social_score: float
    governance_score: float
    materiality_adjusted_score: float
    financial_materiality_score: float
    impact_materiality_score: float
    sector_weights: Dict[str, float]


class ESGScoringEngine:
    """Main ESG scoring engine"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def calculate_score(self, esg_data: ESGData) -> ScoringResult:
        """Calculate ESG scores for a company's ESG data"""
        
        # Get company for sector info
        result = await self.db.execute(
            select(Company).where(Company.id == esg_data.company_id)
        )
        company = result.scalar_one()
        
        # Get sector weights
        sector_weights = await self._get_sector_weights(company.sector)
        
        # Calculate category scores
        env_score = self._calculate_environmental_score(esg_data)
        social_score = self._calculate_social_score(esg_data)
        gov_score = self._calculate_governance_score(esg_data)
        
        # Calculate weighted overall score
        overall_score = (
            env_score * sector_weights["environmental"] +
            social_score * sector_weights["social"] +
            gov_score * sector_weights["governance"]
        )
        
        # Calculate materiality-adjusted scores
        materiality_score = self._apply_materiality_adjustment(
            env_score, social_score, gov_score,
            sector_weights, company.sector
        )
        
        # Calculate dual materiality scores
        fin_materiality, impact_materiality = self._calculate_dual_materiality(
            env_score, social_score, gov_score,
            sector_weights, company.sector
        )
        
        return ScoringResult(
            overall_score=round(overall_score, 2),
            environmental_score=round(env_score, 2),
            social_score=round(social_score, 2),
            governance_score=round(gov_score, 2),
            materiality_adjusted_score=round(materiality_score, 2),
            financial_materiality_score=round(fin_materiality, 2),
            impact_materiality_score=round(impact_materiality, 2),
            sector_weights=sector_weights
        )
    
    def _calculate_environmental_score(self, data: ESGData) -> float:
        """Calculate environmental score (0-100)"""
        scores = []
        
        # Energy efficiency (renewable energy %)
        if data.renewable_energy_percent is not None:
            scores.append(min(data.renewable_energy_percent, 100))
        
        # Waste recycling rate
        if data.waste_recycled_percent is not None:
            scores.append(data.waste_recycled_percent)
        
        # Water efficiency (lower is better, compare to industry avg)
        # Simplified: assume score based on having data
        if data.water_usage_m3 is not None:
            scores.append(50)  # Baseline for reporting
        
        # Energy consumption reporting
        if data.energy_consumption_mwh is not None:
            scores.append(50)  # Baseline for reporting
        
        return np.mean(scores) if scores else 50.0
    
    def _calculate_social_score(self, data: ESGData) -> float:
        """Calculate social score (0-100)"""
        scores = []
        
        # Gender diversity
        if data.gender_diversity_percent is not None:
            scores.append(min(data.gender_diversity_percent * 2, 100))  # 50% = 100 score
        
        # Minority representation
        if data.minority_representation_percent is not None:
            scores.append(min(data.minority_representation_percent * 3, 100))
        
        # Employee turnover (lower is better)
        if data.employee_turnover_percent is not None:
            turnover_score = max(0, 100 - data.employee_turnover_percent * 2)
            scores.append(turnover_score)
        
        # Training investment
        if data.training_hours_per_employee is not None:
            scores.append(min(data.training_hours_per_employee * 5, 100))
        
        # Safety (lower incidents is better)
        if data.safety_incidents is not None:
            safety_score = 100 if data.safety_incidents == 0 else max(0, 100 - data.safety_incidents * 5)
            scores.append(safety_score)
        
        # Community investment
        if data.community_investment_usd is not None and data.total_employees:
            per_employee = data.community_investment_usd / data.total_employees
            scores.append(min(per_employee / 10, 100))
        
        return np.mean(scores) if scores else 50.0
    
    def _calculate_governance_score(self, data: ESGData) -> float:
        """Calculate governance score (0-100)"""
        scores = []
        
        # Board independence
        if data.independent_directors_percent is not None:
            scores.append(data.independent_directors_percent)
        
        # Women on board
        if data.women_on_board_percent is not None:
            scores.append(min(data.women_on_board_percent * 2, 100))
        
        # Board size (optimal around 8-12)
        if data.board_size is not None:
            if 8 <= data.board_size <= 12:
                scores.append(100)
            elif 5 <= data.board_size <= 15:
                scores.append(70)
            else:
                scores.append(40)
        
        # Ethics violations (lower is better)
        if data.ethics_violations is not None:
            ethics_score = 100 if data.ethics_violations == 0 else max(0, 100 - data.ethics_violations * 20)
            scores.append(ethics_score)
        
        # Audit committee independence
        if data.audit_committee_independent is not None:
            scores.append(100 if data.audit_committee_independent else 30)
        
        # Framework alignment bonus
        framework_score = 0
        if data.gri_aligned:
            framework_score += 25
        if data.sasb_aligned:
            framework_score += 25
        if data.tcfd_aligned:
            framework_score += 25
        scores.append(min(framework_score, 75))
        
        return np.mean(scores) if scores else 50.0
    
    async def _get_sector_weights(self, sector: str) -> Dict[str, float]:
        """Get materiality weights for a sector"""
        # Try to get from database first
        result = await self.db.execute(
            select(SectorMateriality).where(SectorMateriality.sector == sector)
        )
        db_weights = result.scalar_one_or_none()
        
        if db_weights:
            return {
                "environmental": db_weights.environmental_weight,
                "social": db_weights.social_weight,
                "governance": db_weights.governance_weight,
                "key_issues": db_weights.key_issues or []
            }
        
        # Fall back to defaults
        weights = DEFAULT_SECTOR_WEIGHTS.get(sector, DEFAULT_SECTOR_WEIGHTS["default"])
        return {
            "environmental": weights["environmental"],
            "social": weights["social"],
            "governance": weights["governance"],
            "key_issues": weights.get("key_issues", [])
        }
    
    def _apply_materiality_adjustment(
        self,
        env_score: float,
        social_score: float,
        gov_score: float,
        weights: Dict[str, float],
        sector: str
    ) -> float:
        """Apply materiality adjustment to scores"""
        # Materiality-adjusted score emphasizes sector-specific issues
        materiality_multiplier = 1.1  # Boost for material issues
        
        adjusted = (
            env_score * weights["environmental"] * (materiality_multiplier if weights["environmental"] > 0.4 else 1.0) +
            social_score * weights["social"] * (materiality_multiplier if weights["social"] > 0.4 else 1.0) +
            gov_score * weights["governance"] * (materiality_multiplier if weights["governance"] > 0.4 else 1.0)
        )
        
        return min(adjusted, 100)
    
    def _calculate_dual_materiality(
        self,
        env_score: float,
        social_score: float,
        gov_score: float,
        weights: Dict[str, float],
        sector: str
    ) -> Tuple[float, float]:
        """Calculate dual materiality scores"""
        
        # Financial materiality: issues that affect company value
        # Higher weight on governance and sector-specific environmental/social
        fin_weights = {
            "environmental": 0.3,
            "social": 0.25,
            "governance": 0.45
        }
        
        financial_materiality = (
            env_score * fin_weights["environmental"] +
            social_score * fin_weights["social"] +
            gov_score * fin_weights["governance"]
        )
        
        # Impact materiality: company's impact on stakeholders/environment
        # Higher weight on environmental and social
        impact_weights = {
            "environmental": 0.45,
            "social": 0.40,
            "governance": 0.15
        }
        
        impact_materiality = (
            env_score * impact_weights["environmental"] +
            social_score * impact_weights["social"] +
            gov_score * impact_weights["governance"]
        )
        
        return financial_materiality, impact_materiality
    
    async def calculate_peer_percentiles(
        self,
        company_id: int,
        sector: str,
        score: float,
        category: str = "overall"
    ) -> Dict[str, any]:
        """Calculate percentile rankings against sector peers"""
        
        # Get all scores for the sector
        result = await self.db.execute(
            select(ESGScore).join(Company).where(
                and_(
                    Company.sector == sector,
                    ESGScore.reporting_year == select(func.max(ESGScore.reporting_year))
                )
            )
        )
        sector_scores = result.scalars().all()
        
        if not sector_scores:
            return {
                "percentile": 50.0,
                "peer_count": 0,
                "peers_above": 0,
                "peers_below": 0
            }
        
        # Get the relevant scores
        if category == "overall":
            peer_scores = [s.overall_score for s in sector_scores]
        elif category == "environmental":
            peer_scores = [s.environmental_score for s in sector_scores]
        elif category == "social":
            peer_scores = [s.social_score for s in sector_scores]
        elif category == "governance":
            peer_scores = [s.governance_score for s in sector_scores]
        else:
            peer_scores = [s.overall_score for s in sector_scores]
        
        # Calculate percentile
        peer_scores_sorted = sorted(peer_scores)
        position = sum(1 for s in peer_scores_sorted if s < score)
        percentile = (position / len(peer_scores_sorted)) * 100
        
        peers_above = sum(1 for s in peer_scores if s > score)
        peers_below = sum(1 for s in peer_scores if s < score)
        
        return {
            "percentile": round(percentile, 2),
            "peer_count": len(peer_scores),
            "peers_above": peers_above,
            "peers_below": peers_below,
            "sector_average": round(np.mean(peer_scores), 2),
            "sector_best": max(peer_scores),
            "sector_median": round(np.median(peer_scores), 2)
        }
    
    async def save_score(self, esg_data_id: int, result: ScoringResult) -> ESGScore:
        """Save calculated score to database"""
        
        # Get ESG data
        result_query = await self.db.execute(
            select(ESGData).where(ESGData.id == esg_data_id)
        )
        esg_data = result_query.scalar_one()
        
        # Get peer percentiles
        company_result = await self.db.execute(
            select(Company).where(Company.id == esg_data.company_id)
        )
        company = company_result.scalar_one()
        
        overall_percentile = await self.calculate_peer_percentiles(
            company.id, company.sector, result.overall_score, "overall"
        )
        env_percentile = await self.calculate_peer_percentiles(
            company.id, company.sector, result.environmental_score, "environmental"
        )
        social_percentile = await self.calculate_peer_percentiles(
            company.id, company.sector, result.social_score, "social"
        )
        gov_percentile = await self.calculate_peer_percentiles(
            company.id, company.sector, result.governance_score, "governance"
        )
        
        # Create score record
        score = ESGScore(
            company_id=esg_data.company_id,
            esg_data_id=esg_data_id,
            reporting_year=esg_data.reporting_year,
            overall_score=result.overall_score,
            overall_percentile=overall_percentile["percentile"],
            environmental_score=result.environmental_score,
            environmental_percentile=env_percentile["percentile"],
            social_score=result.social_score,
            social_percentile=social_percentile["percentile"],
            governance_score=result.governance_score,
            governance_percentile=gov_percentile["percentile"],
            materiality_adjusted_score=result.materiality_adjusted_score,
            financial_materiality_score=result.financial_materiality_score,
            impact_materiality_score=result.impact_materiality_score,
            sector_weights=result.sector_weights,
            sector_average=overall_percentile["sector_average"],
            sector_best=overall_percentile["sector_best"],
            sector_median=overall_percentile["sector_median"]
        )
        
        self.db.add(score)
        await self.db.commit()
        await self.db.refresh(score)
        
        return score
