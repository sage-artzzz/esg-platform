from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import User, Company, ESGData, UserRole, VerificationStatus
from app.schemas import ESGDataCreate, ESGDataUpdate, ESGDataResponse
from app.auth import get_current_user, require_company_admin, require_platform_admin

router = APIRouter()


@router.post("/", response_model=ESGDataResponse, status_code=status.HTTP_201_CREATED)
async def create_esg_data(
    data: ESGDataCreate,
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
    
    # Check if data already exists for this year
    result = await db.execute(
        select(ESGData).where(
            and_(
                ESGData.company_id == data.company_id,
                ESGData.reporting_year == data.reporting_year
            )
        )
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"ESG data for year {data.reporting_year} already exists"
        )
    
    # Create ESG data
    esg_data = ESGData(
        **data.model_dump(),
        submitted_by=current_user.id,
        data_verified=False
    )
    
    db.add(esg_data)
    await db.commit()
    await db.refresh(esg_data)
    
    return esg_data


@router.get("/company/{company_id}", response_model=List[ESGDataResponse])
async def get_company_esg_data(
    company_id: int,
    year: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(ESGData).where(ESGData.company_id == company_id)
    
    if year:
        query = query.where(ESGData.reporting_year == year)
    
    query = query.order_by(desc(ESGData.reporting_year))
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{esg_data_id}", response_model=ESGDataResponse)
async def get_esg_data(
    esg_data_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(ESGData).where(ESGData.id == esg_data_id))
    esg_data = result.scalar_one_or_none()
    
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    
    return esg_data


@router.put("/{esg_data_id}", response_model=ESGDataResponse)
async def update_esg_data(
    esg_data_id: int,
    data: ESGDataUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(ESGData).where(ESGData.id == esg_data_id))
    esg_data = result.scalar_one_or_none()
    
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    
    # Get company for permission check
    result = await db.execute(select(Company).where(Company.id == esg_data.company_id))
    company = result.scalar_one_or_none()
    
    # Check permissions
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only update data for your own company"
        )
    
    # Can't update verified data without admin permission
    if esg_data.data_verified and current_user.role != UserRole.PLATFORM_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot update verified data"
        )
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(esg_data, field, value)
    
    # Reset verification if data changed
    if update_data and current_user.role != UserRole.PLATFORM_ADMIN:
        esg_data.data_verified = False
    
    await db.commit()
    await db.refresh(esg_data)
    
    return esg_data


@router.delete("/{esg_data_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_esg_data(
    esg_data_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(ESGData).where(ESGData.id == esg_data_id))
    esg_data = result.scalar_one_or_none()
    
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    
    # Get company for permission check
    result = await db.execute(select(Company).where(Company.id == esg_data.company_id))
    company = result.scalar_one_or_none()
    
    # Check permissions
    if current_user.role == UserRole.COMPANY_ADMIN and company.admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only delete data for your own company"
        )
    
    await db.delete(esg_data)
    await db.commit()
    
    return None


@router.post("/{esg_data_id}/verify", response_model=ESGDataResponse)
async def verify_esg_data(
    esg_data_id: int,
    verified: bool,
    notes: Optional[str] = None,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(ESGData).where(ESGData.id == esg_data_id))
    esg_data = result.scalar_one_or_none()
    
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    
    esg_data.data_verified = verified
    esg_data.verified_by = current_user.id
    esg_data.verified_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(esg_data)
    
    return esg_data
