from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, desc
from typing import List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.models import (
    User, Company, ESGData, ESGScore, VerificationStatus,
    SectorMateriality, AuditLog, UserRole
)
from app.schemas import (
    VerificationRequest, ESGDataVerificationRequest,
    UserListResponse, DashboardStatsResponse,
    SectorMaterialityRequest, SectorMaterialityResponse
)
from app.auth import require_platform_admin

router = APIRouter()


@router.get("/dashboard", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get admin dashboard statistics"""
    
    # Total users
    result = await db.execute(select(func.count()).select_from(User))
    total_users = result.scalar()
    
    # Total companies
    result = await db.execute(select(func.count()).select_from(Company))
    total_companies = result.scalar()
    
    # Total ESG data points
    result = await db.execute(select(func.count()).select_from(ESGData))
    total_esg_data = result.scalar()
    
    # Pending verifications
    result = await db.execute(
        select(func.count())
        .select_from(Company)
        .where(Company.verification_status == VerificationStatus.PENDING)
    )
    pending_verifications = result.scalar()
    
    # Recent scores
    result = await db.execute(
        select(ESGScore, Company)
        .join(Company)
        .order_by(desc(ESGScore.calculated_at))
        .limit(5)
    )
    recent_scores = []
    for score, company in result.all():
        recent_scores.append({
            "company_id": company.id,
            "company_name": company.name,
            "score": score.overall_score,
            "calculated_at": score.calculated_at
        })
    
    # User growth (last 6 months)
    from datetime import datetime
    months = []
    for i in range(5, -1, -1):
        month_start = datetime.now().replace(day=1) - timedelta(days=i*30)
        month_end = month_start + timedelta(days=30)
        
        result = await db.execute(
            select(func.count())
            .select_from(User)
            .where(
                and_(
                    User.created_at >= month_start,
                    User.created_at < month_end
                )
            )
        )
        months.append({
            "month": month_start.strftime("%Y-%m"),
            "new_users": result.scalar()
        })
    
    return DashboardStatsResponse(
        total_users=total_users,
        total_companies=total_companies,
        total_esg_data_points=total_esg_data,
        pending_verifications=pending_verifications,
        recent_scores=recent_scores,
        user_growth=months
    )


# ============== USER MANAGEMENT ==============

@router.get("/users", response_model=UserListResponse)
async def list_users(
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """List all users with filters"""
    
    query = select(User)
    
    if role:
        query = query.where(User.role == role)
    if is_active is not None:
        query = query.where(User.is_active == is_active)
    
    # Get total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # Get paginated results
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    users = result.scalars().all()
    
    from app.schemas import UserResponse
    return UserListResponse(
        users=[UserResponse.model_validate(u) for u in users],
        total=total
    )


@router.post("/users/{user_id}/deactivate")
async def deactivate_user(
    user_id: int,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Deactivate a user account"""
    
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own account"
        )
    
    user.is_active = False
    await db.commit()
    
    return {"message": "User deactivated successfully"}


@router.post("/users/{user_id}/activate")
async def activate_user(
    user_id: int,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Activate a user account"""
    
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user.is_active = True
    await db.commit()
    
    return {"message": "User activated successfully"}


# ============== COMPANY VERIFICATION ==============

@router.get("/pending-verifications")
async def get_pending_verifications(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get companies pending verification"""
    
    result = await db.execute(
        select(Company)
        .where(Company.verification_status == VerificationStatus.PENDING)
        .order_by(Company.created_at)
    )
    
    pending = []
    for company in result.scalars().all():
        pending.append({
            "company_id": company.id,
            "company_name": company.name,
            "sector": company.sector,
            "size": company.size.value,
            "submitted_at": company.created_at,
            "admin_email": company.admin.email
        })
    
    return {"pending": pending}


@router.post("/companies/{company_id}/verify")
async def verify_company(
    company_id: int,
    request: VerificationRequest,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Verify or reject a company"""
    
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    company.verification_status = request.status
    company.esg_verified = (request.status == VerificationStatus.VERIFIED)
    
    if request.status == VerificationStatus.VERIFIED:
        company.verified_by = current_user.id
        company.verified_at = datetime.utcnow()
    
    await db.commit()
    
    return {
        "message": f"Company {request.status.value}",
        "company_id": company_id,
        "status": request.status.value
    }


@router.get("/pending-esg-verifications")
async def get_pending_esg_verifications(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get ESG data pending verification"""
    
    result = await db.execute(
        select(ESGData, Company)
        .join(Company)
        .where(ESGData.data_verified == False)
        .order_by(desc(ESGData.created_at))
    )
    
    pending = []
    for esg_data, company in result.all():
        pending.append({
            "esg_data_id": esg_data.id,
            "company_id": company.id,
            "company_name": company.name,
            "reporting_year": esg_data.reporting_year,
            "submitted_at": esg_data.created_at,
            "gri_aligned": esg_data.gri_aligned,
            "sasb_aligned": esg_data.sasb_aligned,
            "tcfd_aligned": esg_data.tcfd_aligned
        })
    
    return {"pending": pending}


@router.post("/esg-data/verify")
async def verify_esg_data(
    request: ESGDataVerificationRequest,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Verify ESG data"""
    
    result = await db.execute(select(ESGData).where(ESGData.id == request.esg_data_id))
    esg_data = result.scalar_one_or_none()
    
    if not esg_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ESG data not found"
        )
    
    esg_data.data_verified = request.verified
    esg_data.verified_by = current_user.id
    esg_data.verified_at = datetime.utcnow()
    
    await db.commit()
    
    return {
        "message": "ESG data verification updated",
        "esg_data_id": request.esg_data_id,
        "verified": request.verified
    }


# ============== SECTOR MATERIALITY ==============

@router.get("/sector-materiality", response_model=List[SectorMaterialityResponse])
async def get_sector_materiality(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get all sector materiality configurations"""
    
    result = await db.execute(select(SectorMateriality))
    return result.scalars().all()


@router.post("/sector-materiality", response_model=SectorMaterialityResponse)
async def create_or_update_sector_materiality(
    request: SectorMaterialityRequest,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create or update sector materiality weights"""
    
    # Validate weights sum to 1
    total_weight = request.environmental_weight + request.social_weight + request.governance_weight
    if abs(total_weight - 1.0) > 0.01:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Weights must sum to 1.0, got {total_weight}"
        )
    
    # Check if exists
    result = await db.execute(
        select(SectorMateriality).where(SectorMateriality.sector == request.sector)
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        existing.environmental_weight = request.environmental_weight
        existing.social_weight = request.social_weight
        existing.governance_weight = request.governance_weight
        existing.key_issues = request.key_issues
        existing.updated_by = current_user.id
    else:
        existing = SectorMateriality(
            sector=request.sector,
            environmental_weight=request.environmental_weight,
            social_weight=request.social_weight,
            governance_weight=request.governance_weight,
            key_issues=request.key_issues,
            updated_by=current_user.id
        )
        db.add(existing)
    
    await db.commit()
    await db.refresh(existing)
    
    return existing


# ============== AUDIT LOGS ==============

@router.get("/audit-logs")
async def get_audit_logs(
    user_id: Optional[int] = None,
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get audit logs"""
    
    query = select(AuditLog).order_by(desc(AuditLog.created_at))
    
    if user_id:
        query = query.where(AuditLog.user_id == user_id)
    if entity_type:
        query = query.where(AuditLog.entity_type == entity_type)
    if action:
        query = query.where(AuditLog.action == action)
    
    query = query.limit(limit)
    result = await db.execute(query)
    
    logs = []
    for log in result.scalars().all():
        logs.append({
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "created_at": log.created_at,
            "ip_address": log.ip_address
        })
    
    return {"logs": logs}
