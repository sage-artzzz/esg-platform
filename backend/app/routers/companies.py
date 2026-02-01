from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import List, Optional

from app.database import get_db
from app.models import User, Company, CompanySize, VerificationStatus, UserRole
from app.schemas import (
    CompanyCreate, CompanyUpdate, CompanyResponse, CompanyDetailResponse,
    CompanyListResponse
)
from app.auth import get_current_user, require_company_admin

router = APIRouter()


@router.post("/", response_model=CompanyResponse, status_code=status.HTTP_201_CREATED)
async def create_company(
    company_data: CompanyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Only company admins can create companies (and only one per admin)
    if current_user.role != UserRole.COMPANY_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only company admins can create companies"
        )
    
    # Check if user already has a company
    result = await db.execute(select(Company).where(Company.admin_id == current_user.id))
    existing_company = result.scalar_one_or_none()
    
    if existing_company:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already has a company"
        )
    
    # Create company
    new_company = Company(
        **company_data.model_dump(),
        admin_id=current_user.id,
        verification_status=VerificationStatus.PENDING
    )
    
    db.add(new_company)
    await db.commit()
    await db.refresh(new_company)
    
    return new_company


@router.get("/", response_model=CompanyListResponse)
async def list_companies(
    sector: Optional[str] = None,
    size: Optional[CompanySize] = None,
    esg_verified: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    # Build query
    query = select(Company)
    
    if sector:
        query = query.where(Company.sector == sector)
    if size:
        query = query.where(Company.size == size)
    if esg_verified is not None:
        query = query.where(Company.esg_verified == esg_verified)
    if search:
        query = query.where(
            Company.name.ilike(f"%{search}%") |
            Company.ticker_symbol.ilike(f"%{search}%")
        )
    
    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # Get paginated results
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    companies = result.scalars().all()
    
    return {
        "companies": companies,
        "total": total,
        "page": page,
        "page_size": page_size
    }


@router.get("/sectors")
async def get_sectors(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Company.sector).distinct())
    sectors = [s[0] for s in result.all() if s[0]]
    return {"sectors": sectors}


@router.get("/{company_id}", response_model=CompanyDetailResponse)
async def get_company(company_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    # Get latest score
    latest_score = None
    if company.scores:
        score = company.scores[0]
        latest_score = {
            "overall_score": score.overall_score,
            "environmental_score": score.environmental_score,
            "social_score": score.social_score,
            "governance_score": score.governance_score,
            "calculated_at": score.calculated_at
        }
    
    # Get latest carbon data
    latest_carbon = None
    if company.carbon_data:
        carbon = company.carbon_data[0]
        latest_carbon = {
            "reporting_year": carbon.reporting_year,
            "total_emissions": (
                (carbon.scope1_emissions_tons or 0) +
                (carbon.scope2_location_based_tons or 0) +
                (carbon.scope3_emissions_tons or 0)
            ),
            "net_zero_target_year": carbon.net_zero_target_year
        }
    
    response = CompanyResponse.model_validate(company)
    return {
        **response.model_dump(),
        "latest_score": latest_score,
        "latest_carbon_data": latest_carbon
    }


@router.put("/{company_id}", response_model=CompanyResponse)
async def update_company(
    company_id: int,
    company_data: CompanyUpdate,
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
    
    # Check permissions
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only update your own company"
        )
    
    # Update fields
    update_data = company_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(company, field, value)
    
    await db.commit()
    await db.refresh(company)
    
    return company


@router.delete("/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_company(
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
    
    # Only platform admin or company admin can delete
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only delete your own company"
        )
    
    await db.delete(company)
    await db.commit()
    
    return None


@router.get("/my/company", response_model=CompanyResponse)
async def get_my_company(
    current_user: User = Depends(require_company_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Company).where(Company.admin_id == current_user.id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No company found for this user"
        )
    
    return company
