from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc, func
from typing import List, Optional

from app.database import get_db
from app.models import User, Company, ESGData, ESGScore, UserRole
from app.schemas import (
    ESGScoreResponse, ScorecardResponse, ComparisonRequest,
    ComparisonResponse, PeerBenchmarkResponse
)
from app.scoring_engine import ESGScoringEngine
from app.auth import get_current_user

router = APIRouter()


@router.post("/calculate/{esg_data_id}", response_model=ESGScoreResponse)
async def calculate_score(
    esg_data_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Calculate ESG score for a company's ESG data"""
    
    # Get ESG data
    result = await db.execute(select(ESGData).where(ESGData.id == esg_data_id))
    esg_data = result.scalar_one_or_none()
    
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    
    # Check permissions
    result = await db.execute(select(Company).where(Company.id == esg_data.company_id))
    company = result.scalar_one()
    
    if (current_user.role == UserRole.COMPANY_ADMIN and 
        company.admin_id != current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only calculate scores for your own company"
        )
    
    # Calculate score
    engine = ESGScoringEngine(db)
    scoring_result = await engine.calculate_score(esg_data)
    
    # Save score
    score = await engine.save_score(esg_data_id, scoring_result)
    
    return score


@router.get("/company/{company_id}/latest", response_model=ESGScoreResponse)
async def get_latest_score(
    company_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get the latest ESG score for a company"""
    
    result = await db.execute(
        select(ESGScore)
        .where(ESGScore.company_id == company_id)
        .order_by(desc(ESGScore.calculated_at))
        .limit(1)
    )
    score = result.scalar_one_or_none()
    
    if not score:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No scores found for this company"
        )
    
    return score


@router.get("/company/{company_id}/history", response_model=List[ESGScoreResponse])
async def get_score_history(
    company_id: int,
    years: Optional[int] = Query(None, ge=1, le=10),
    db: AsyncSession = Depends(get_db)
):
    """Get historical ESG scores for a company"""
    
    query = select(ESGScore).where(ESGScore.company_id == company_id)
    
    if years:
        from datetime import datetime
        cutoff_year = datetime.now().year - years
        query = query.where(ESGScore.reporting_year >= cutoff_year)
    
    query = query.order_by(desc(ESGScore.reporting_year))
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/company/{company_id}/scorecard", response_model=ScorecardResponse)
async def get_scorecard(
    company_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get complete scorecard with peer rankings and category breakdown"""
    
    # Get company
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Get latest score
    result = await db.execute(
        select(ESGScore)
        .where(ESGScore.company_id == company_id)
        .order_by(desc(ESGScore.calculated_at))
        .limit(1)
    )
    latest_score = result.scalar_one_or_none()
    
    if not latest_score:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No scores found for this company"
        )
    
    # Get historical scores
    result = await db.execute(
        select(ESGScore)
        .where(ESGScore.company_id == company_id)
        .order_by(desc(ESGScore.reporting_year))
        .limit(5)
    )
    historical_scores = result.scalars().all()
    
    # Calculate peer ranking
    engine = ESGScoringEngine(db)
    peer_ranking = await engine.calculate_peer_percentiles(
        company_id, company.sector, latest_score.overall_score
    )
    
    # Category breakdown
    category_breakdown = {
        "environmental": {
            "score": latest_score.environmental_score,
            "percentile": latest_score.environmental_percentile,
            "weight": latest_score.sector_weights.get("environmental", 0.33),
            "key_issues": latest_score.sector_weights.get("key_issues", [])[:2]
        },
        "social": {
            "score": latest_score.social_score,
            "percentile": latest_score.social_percentile,
            "weight": latest_score.sector_weights.get("social", 0.33),
            "key_issues": latest_score.sector_weights.get("key_issues", [])[2:4] if len(latest_score.sector_weights.get("key_issues", [])) > 2 else []
        },
        "governance": {
            "score": latest_score.governance_score,
            "percentile": latest_score.governance_percentile,
            "weight": latest_score.sector_weights.get("governance", 0.34),
            "key_issues": latest_score.sector_weights.get("key_issues", [])[4:] if len(latest_score.sector_weights.get("key_issues", [])) > 4 else []
        }
    }
    
    from app.schemas import CompanyResponse
    
    return ScorecardResponse(
        company=CompanyResponse.model_validate(company),
        latest_score=ESGScoreResponse.model_validate(latest_score),
        historical_scores=[ESGScoreResponse.model_validate(s) for s in historical_scores],
        peer_ranking=peer_ranking,
        category_breakdown=category_breakdown
    )


@router.post("/compare", response_model=ComparisonResponse)
async def compare_companies(
    request: ComparisonRequest,
    db: AsyncSession = Depends(get_db)
):
    """Compare ESG scores across multiple companies"""
    
    year = request.year or select(func.max(ESGScore.reporting_year)).scalar_subquery()
    
    companies_data = []
    for company_id in request.company_ids:
        # Get company
        result = await db.execute(select(Company).where(Company.id == company_id))
        company = result.scalar_one_or_none()
        
        if not company:
            continue
        
        # Get score
        result = await db.execute(
            select(ESGScore)
            .where(
                and_(
                    ESGScore.company_id == company_id,
                    ESGScore.reporting_year == year
                )
            )
            .order_by(desc(ESGScore.calculated_at))
            .limit(1)
        )
        score = result.scalar_one_or_none()
        
        if score:
            companies_data.append({
                "company_id": company_id,
                "company_name": company.name,
                "sector": company.sector,
                "ticker": company.ticker_symbol,
                "overall_score": score.overall_score,
                "environmental_score": score.environmental_score,
                "social_score": score.social_score,
                "governance_score": score.governance_score,
                "percentile": score.overall_percentile
            })
    
    # Calculate sector averages if companies are in same sector
    sectors = set(c["sector"] for c in companies_data)
    sector_average = {}
    
    if len(sectors) == 1:
        sector = list(sectors)[0]
        result = await db.execute(
            select(ESGScore).join(Company).where(
                and_(
                    Company.sector == sector,
                    ESGScore.reporting_year == year
                )
            )
        )
        sector_scores = result.scalars().all()
        
        if sector_scores:
            import numpy as np
            sector_average = {
                "overall": round(np.mean([s.overall_score for s in sector_scores]), 2),
                "environmental": round(np.mean([s.environmental_score for s in sector_scores]), 2),
                "social": round(np.mean([s.social_score for s in sector_scores]), 2),
                "governance": round(np.mean([s.governance_score for s in sector_scores]), 2)
            }
    
    # Rankings
    rankings = {
        "overall": sorted(companies_data, key=lambda x: x["overall_score"], reverse=True),
        "environmental": sorted(companies_data, key=lambda x: x["environmental_score"], reverse=True),
        "social": sorted(companies_data, key=lambda x: x["social_score"], reverse=True),
        "governance": sorted(companies_data, key=lambda x: x["governance_score"], reverse=True)
    }
    
    return ComparisonResponse(
        companies=companies_data,
        sector_average=sector_average,
        rankings=rankings
    )


@router.get("/company/{company_id}/benchmark", response_model=PeerBenchmarkResponse)
async def get_peer_benchmark(
    company_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get peer benchmark data for a company"""
    
    # Get company
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Get latest score
    result = await db.execute(
        select(ESGScore)
        .where(ESGScore.company_id == company_id)
        .order_by(desc(ESGScore.calculated_at))
        .limit(1)
    )
    score = result.scalar_one_or_none()
    
    if not score:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No scores found for this company"
        )
    
    # Calculate peer metrics
    engine = ESGScoringEngine(db)
    peer_data = await engine.calculate_peer_percentiles(
        company_id, company.sector, score.overall_score
    )
    
    # Get top performers in sector
    result = await db.execute(
        select(ESGScore, Company)
        .join(Company)
        .where(
            and_(
                Company.sector == company.sector,
                ESGScore.reporting_year == score.reporting_year
            )
        )
        .order_by(desc(ESGScore.overall_score))
        .limit(5)
    )
    top_performers = []
    for s, c in result.all():
        top_performers.append({
            "company_id": c.id,
            "company_name": c.name,
            "score": s.overall_score
        })
    
    return PeerBenchmarkResponse(
        company_id=company_id,
        company_name=company.name,
        sector=company.sector,
        overall_score=score.overall_score,
        percentile=peer_data["percentile"],
        peer_count=peer_data["peer_count"],
        peers_above=peer_data["peers_above"],
        peers_below=peer_data["peers_below"],
        top_performers=top_performers
    )


@router.get("/leaderboard")
async def get_leaderboard(
    sector: Optional[str] = None,
    year: Optional[int] = None,
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Get ESG leaderboard"""
    
    if not year:
        result = await db.execute(select(func.max(ESGScore.reporting_year)))
        year = result.scalar() or 2024
    
    query = select(ESGScore, Company).join(Company).where(ESGScore.reporting_year == year)
    
    if sector:
        query = query.where(Company.sector == sector)
    
    query = query.order_by(desc(ESGScore.overall_score)).limit(limit)
    result = await db.execute(query)
    
    leaderboard = []
    for score, company in result.all():
        leaderboard.append({
            "rank": len(leaderboard) + 1,
            "company_id": company.id,
            "company_name": company.name,
            "ticker": company.ticker_symbol,
            "sector": company.sector,
            "overall_score": score.overall_score,
            "environmental_score": score.environmental_score,
            "social_score": score.social_score,
            "governance_score": score.governance_score,
            "percentile": score.overall_percentile
        })
    
    return {"leaderboard": leaderboard, "year": year, "sector": sector}
