from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc, func
from typing import List, Optional

from app.database import get_db
from app.models import User, Company, CarbonData, UserRole
from app.schemas import (
    CarbonDataCreate, CarbonDataUpdate, CarbonDataResponse,
    CarbonTrendResponse, NetZeroProgressResponse
)
from app.auth import get_current_user, require_company_admin

router = APIRouter()


@router.post("/", response_model=CarbonDataResponse, status_code=status.HTTP_201_CREATED)
async def create_carbon_data(
    data: CarbonDataCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify company exists and user has permission
    result = await db.execute(select(Company).where(Company.id == data.company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Check permissions
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only add data for your own company"
        )
    
    # Calculate emissions intensity if revenue provided
    emissions_per_million = None
    if data.revenue_usd and data.revenue_usd > 0:
        total_emissions = (
            (data.scope1_emissions_tons or 0) +
            (data.scope2_location_based_tons or data.scope2_market_based_tons or 0) +
            (data.scope3_emissions_tons or 0)
        )
        emissions_per_million = (total_emissions / data.revenue_usd) * 1000000
    
    # Create carbon data
    carbon_data = CarbonData(
        **data.model_dump(),
        emissions_per_million_usd=emissions_per_million
    )
    
    db.add(carbon_data)
    await db.commit()
    await db.refresh(carbon_data)
    
    return carbon_data


@router.get("/company/{company_id}", response_model=List[CarbonDataResponse])
async def get_company_carbon_data(
    company_id: int,
    year: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(CarbonData).where(CarbonData.company_id == company_id)
    
    if year:
        query = query.where(CarbonData.reporting_year == year)
    
    query = query.order_by(desc(CarbonData.reporting_year))
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/company/{company_id}/trend", response_model=List[CarbonTrendResponse])
async def get_carbon_trend(
    company_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(CarbonData)
        .where(CarbonData.company_id == company_id)
        .order_by(CarbonData.reporting_year)
    )
    carbon_data = result.scalars().all()
    
    trends = []
    for data in carbon_data:
        scope1 = data.scope1_emissions_tons or 0
        scope2 = data.scope2_location_based_tons or data.scope2_market_based_tons or 0
        scope3 = data.scope3_emissions_tons or 0
        offsets = data.offsets_purchased_tons or 0
        total = scope1 + scope2 + scope3
        
        trends.append(CarbonTrendResponse(
            year=data.reporting_year,
            total_emissions=total,
            scope1=scope1,
            scope2=scope2,
            scope3=scope3,
            offsets=offsets,
            net_emissions=total - offsets
        ))
    
    return trends


@router.get("/company/{company_id}/net-zero-progress", response_model=NetZeroProgressResponse)
async def get_net_zero_progress(
    company_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Get latest carbon data
    result = await db.execute(
        select(CarbonData)
        .where(CarbonData.company_id == company_id)
        .order_by(desc(CarbonData.reporting_year))
    )
    latest = result.scalar_one_or_none()
    
    if not latest:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No carbon data found"
        )
    
    # Get earliest data for baseline
    result = await db.execute(
        select(CarbonData)
        .where(CarbonData.company_id == company_id)
        .order_by(CarbonData.reporting_year)
    )
    baseline = result.scalar_one_or_none()
    
    current_emissions = (
        (latest.scope1_emissions_tons or 0) +
        (latest.scope2_location_based_tons or latest.scope2_market_based_tons or 0) +
        (latest.scope3_emissions_tons or 0) -
        (latest.offsets_purchased_tons or 0)
    )
    
    baseline_emissions = None
    reduction_percent = None
    progress = None
    on_track = False
    
    if baseline and baseline.id != latest.id:
        baseline_emissions = (
            (baseline.scope1_emissions_tons or 0) +
            (baseline.scope2_location_based_tons or baseline.scope2_market_based_tons or 0) +
            (baseline.scope3_emissions_tons or 0) -
            (baseline.offsets_purchased_tons or 0)
        )
        
        if baseline_emissions > 0:
            reduction_percent = ((baseline_emissions - current_emissions) / baseline_emissions) * 100
        
        # Check if on track for net zero
        if latest.net_zero_target_year:
            from datetime import datetime
            current_year = datetime.now().year
            years_remaining = latest.net_zero_target_year - current_year
            years_total = latest.net_zero_target_year - baseline.reporting_year
            
            if years_total > 0 and reduction_percent is not None:
                expected_progress = ((years_total - years_remaining) / years_total) * 100
                progress = (reduction_percent / expected_progress) * 100 if expected_progress > 0 else 0
                on_track = reduction_percent >= expected_progress * 0.8  # 80% threshold
    
    return NetZeroProgressResponse(
        company_id=company_id,
        company_name=company.name,
        net_zero_target_year=latest.net_zero_target_year,
        current_year_emissions=current_emissions,
        baseline_year=baseline.reporting_year if baseline else None,
        baseline_emissions=baseline_emissions,
        reduction_percent=reduction_percent,
        progress_to_target=progress,
        on_track=on_track
    )


@router.put("/{carbon_data_id}", response_model=CarbonDataResponse)
async def update_carbon_data(
    carbon_data_id: int,
    data: CarbonDataUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(CarbonData).where(CarbonData.id == carbon_data_id))
    carbon_data = result.scalar_one_or_none()
    
    if not carbon_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Carbon data not found"
        )
    
    # Get company for permission check
    result = await db.execute(select(Company).where(Company.id == carbon_data.company_id))
    company = result.scalar_one_or_none()
    
    # Check permissions
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only update data for your own company"
        )
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(carbon_data, field, value)
    
    # Recalculate intensity if revenue changed
    if "revenue_usd" in update_data or any(k in update_data for k in ["scope1_emissions_tons", "scope2_location_based_tons", "scope3_emissions_tons"]):
        revenue = carbon_data.revenue_usd or 0
        if revenue > 0:
            total_emissions = (
                (carbon_data.scope1_emissions_tons or 0) +
                (carbon_data.scope2_location_based_tons or carbon_data.scope2_market_based_tons or 0) +
                (carbon_data.scope3_emissions_tons or 0)
            )
            carbon_data.emissions_per_million_usd = (total_emissions / revenue) * 1000000
    
    await db.commit()
    await db.refresh(carbon_data)
    
    return carbon_data


@router.delete("/{carbon_data_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_carbon_data(
    carbon_data_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(CarbonData).where(CarbonData.id == carbon_data_id))
    carbon_data = result.scalar_one_or_none()
    
    if not carbon_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Carbon data not found"
        )
    
    # Get company for permission check
    result = await db.execute(select(Company).where(Company.id == carbon_data.company_id))
    company = result.scalar_one_or_none()
    
    # Check permissions
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only delete data for your own company"
        )
    
    await db.delete(carbon_data)
    await db.commit()
    
    return None
