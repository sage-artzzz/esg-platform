from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from typing import List, Optional

from app.database import get_db
from app.models import User, Company, InvestorProfile, Watchlist, ESGScore, UserRole
from app.schemas import (
    InvestorProfileCreate, InvestorProfileResponse,
    WatchlistAddRequest, WatchlistItemResponse,
    CompanySearchRequest, CompanyResponse
)
from app.auth import get_current_user, require_investor

router = APIRouter()


@router.post("/profile", response_model=InvestorProfileResponse)
async def create_investor_profile(
    profile_data: InvestorProfileCreate,
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Create investor profile"""
    
    # Check if profile already exists
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Investor profile already exists"
        )
    
    profile = InvestorProfile(
        user_id=current_user.id,
        **profile_data.model_dump()
    )
    
    db.add(profile)
    await db.commit()
    await db.refresh(profile)
    
    return profile


@router.get("/profile", response_model=InvestorProfileResponse)
async def get_investor_profile(
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Get investor profile"""
    
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investor profile not found"
        )
    
    return profile


@router.put("/profile", response_model=InvestorProfileResponse)
async def update_investor_profile(
    profile_data: InvestorProfileCreate,
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Update investor profile"""
    
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investor profile not found"
        )
    
    for field, value in profile_data.model_dump().items():
        setattr(profile, field, value)
    
    await db.commit()
    await db.refresh(profile)
    
    return profile


# ============== WATCHLIST ==============

@router.post("/watchlist", response_model=WatchlistItemResponse)
async def add_to_watchlist(
    request: WatchlistAddRequest,
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Add company to watchlist"""
    
    # Get investor profile
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investor profile not found"
        )
    
    # Check if company exists
    result = await db.execute(select(Company).where(Company.id == request.company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Check if already in watchlist
    result = await db.execute(
        select(Watchlist).where(
            and_(
                Watchlist.investor_id == profile.id,
                Watchlist.company_id == request.company_id
            )
        )
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Company already in watchlist"
        )
    
    watchlist_item = Watchlist(
        investor_id=profile.id,
        company_id=request.company_id,
        notes=request.notes
    )
    
    db.add(watchlist_item)
    await db.commit()
    await db.refresh(watchlist_item)
    
    # Get latest score
    result = await db.execute(
        select(ESGScore)
        .where(ESGScore.company_id == request.company_id)
        .order_by(desc(ESGScore.calculated_at))
        .limit(1)
    )
    score = result.scalar_one_or_none()
    
    return WatchlistItemResponse(
        id=watchlist_item.id,
        investor_id=profile.id,
        company_id=company.id,
        company_name=company.name,
        sector=company.sector,
        latest_score=score.overall_score if score else None,
        added_at=watchlist_item.added_at,
        notes=watchlist_item.notes
    )


@router.get("/watchlist", response_model=List[WatchlistItemResponse])
async def get_watchlist(
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Get investor's watchlist"""
    
    # Get investor profile
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investor profile not found"
        )
    
    result = await db.execute(
        select(Watchlist).where(Watchlist.investor_id == profile.id)
    )
    watchlist_items = result.scalars().all()
    
    response = []
    for item in watchlist_items:
        # Get latest score
        result = await db.execute(
            select(ESGScore)
            .where(ESGScore.company_id == item.company_id)
            .order_by(desc(ESGScore.calculated_at))
            .limit(1)
        )
        score = result.scalar_one_or_none()
        
        response.append(WatchlistItemResponse(
            id=item.id,
            investor_id=profile.id,
            company_id=item.company.id,
            company_name=item.company.name,
            sector=item.company.sector,
            latest_score=score.overall_score if score else None,
            added_at=item.added_at,
            notes=item.notes
        ))
    
    return response


@router.delete("/watchlist/{watchlist_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_from_watchlist(
    watchlist_id: int,
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Remove company from watchlist"""
    
    # Get investor profile
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investor profile not found"
        )
    
    result = await db.execute(
        select(Watchlist).where(
            and_(
                Watchlist.id == watchlist_id,
                Watchlist.investor_id == profile.id
            )
        )
    )
    item = result.scalar_one_or_none()
    
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Watchlist item not found"
        )
    
    await db.delete(item)
    await db.commit()
    
    return None


# ============== COMPANY SEARCH ==============

@router.post("/search", response_model=List[CompanyResponse])
async def search_companies(
    search_request: CompanySearchRequest,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Search companies with filters"""
    
    query = select(Company)
    
    if search_request.query:
        search_filter = (
            Company.name.ilike(f"%{search_request.query}%") |
            Company.ticker_symbol.ilike(f"%{search_request.query}%")
        )
        query = query.where(search_filter)
    
    if search_request.sector:
        query = query.where(Company.sector == search_request.sector)
    
    if search_request.size:
        query = query.where(Company.size == search_request.size)
    
    if search_request.esg_verified is not None:
        query = query.where(Company.esg_verified == search_request.esg_verified)
    
    # ESG score filter (requires join)
    if search_request.min_score is not None or search_request.max_score is not None:
        query = query.join(ESGScore)
        if search_request.min_score:
            query = query.where(ESGScore.overall_score >= search_request.min_score)
        if search_request.max_score:
            query = query.where(ESGScore.overall_score <= search_request.max_score)
    
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    
    return result.scalars().all()


@router.get("/recommendations")
async def get_recommendations(
    limit: int = Query(5, ge=1, le=20),
    current_user: User = Depends(require_investor),
    db: AsyncSession = Depends(get_db)
):
    """Get company recommendations based on investor profile"""
    
    # Get investor profile
    result = await db.execute(
        select(InvestorProfile).where(InvestorProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investor profile not found"
        )
    
    # Simple recommendation: companies in preferred sectors with good scores
    preferred_sectors = profile.investment_focus or []
    
    query = select(Company, ESGScore).join(ESGScore)
    
    if preferred_sectors:
        query = query.where(Company.sector.in_(preferred_sectors))
    
    query = query.order_by(desc(ESGScore.overall_score)).limit(limit)
    result = await db.execute(query)
    
    recommendations = []
    for company, score in result.all():
        recommendations.append({
            "company_id": company.id,
            "company_name": company.name,
            "ticker": company.ticker_symbol,
            "sector": company.sector,
            "esg_score": score.overall_score,
            "percentile": score.overall_percentile,
            "match_reason": f"Top performer in {company.sector}"
        })
    
    return {"recommendations": recommendations}
