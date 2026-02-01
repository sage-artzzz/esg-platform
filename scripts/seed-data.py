#!/usr/bin/env python3
"""
Seed script for ESG ScoreHub
Creates sample data for testing and development
"""

import asyncio
import os
from datetime import datetime

# Add backend to path
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from app.database import AsyncSessionLocal, engine, Base
from app.models import (
    User, Company, ESGData, CarbonData, ESGScore, 
    UserRole, CompanySize, VerificationStatus
)
from app.auth import get_password_hash


async def seed_database():
    """Seed database with sample data"""
    
    print("Creating database tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    async with AsyncSessionLocal() as db:
        print("Seeding users...")
        
        # Create admin user
        admin = User(
            email="admin@esgscorehub.com",
            hashed_password=get_password_hash("admin123"),
            first_name="Platform",
            last_name="Admin",
            role=UserRole.PLATFORM_ADMIN,
            is_active=True,
            is_verified=True
        )
        db.add(admin)
        
        # Create company admin
        company_admin = User(
            email="company@example.com",
            hashed_password=get_password_hash("company123"),
            first_name="John",
            last_name="Doe",
            role=UserRole.COMPANY_ADMIN,
            is_active=True,
            is_verified=True
        )
        db.add(company_admin)
        
        # Create investor
        investor = User(
            email="investor@example.com",
            hashed_password=get_password_hash("investor123"),
            first_name="Jane",
            last_name="Smith",
            role=UserRole.INVESTOR,
            is_active=True,
            is_verified=True
        )
        db.add(investor)
        
        await db.commit()
        print("Users created!")
        
        # Create sample companies
        print("Creating companies...")
        
        companies_data = [
            {
                "name": "GreenTech Solutions",
                "ticker_symbol": "GTS",
                "sector": "Technology",
                "size": CompanySize.MEDIUM,
                "country": "United States",
                "website": "https://greentech.example.com",
                "description": "Sustainable technology solutions provider",
                "admin_id": company_admin.id
            },
            {
                "name": "EcoEnergy Corp",
                "ticker_symbol": "EEC",
                "sector": "Energy",
                "size": CompanySize.LARGE,
                "country": "Germany",
                "website": "https://ecoenergy.example.com",
                "description": "Renewable energy company",
                "admin_id": admin.id
            },
            {
                "name": "HealthFirst Medical",
                "ticker_symbol": "HFM",
                "sector": "Healthcare",
                "size": CompanySize.ENTERPRISE,
                "country": "United Kingdom",
                "website": "https://healthfirst.example.com",
                "description": "Healthcare services provider",
                "admin_id": admin.id
            }
        ]
        
        created_companies = []
        for comp_data in companies_data:
            company = Company(**comp_data, verification_status=VerificationStatus.VERIFIED, esg_verified=True)
            db.add(company)
            created_companies.append(company)
        
        await db.commit()
        print(f"Created {len(created_companies)} companies!")
        
        # Create ESG data for companies
        print("Creating ESG data...")
        
        for company in created_companies:
            esg_data = ESGData(
                company_id=company.id,
                reporting_year=2024,
                energy_consumption_mwh=1000.0,
                renewable_energy_percent=45.0,
                water_usage_m3=50000.0,
                waste_generated_tons=100.0,
                waste_recycled_percent=75.0,
                total_employees=500,
                employee_turnover_percent=12.0,
                gender_diversity_percent=42.0,
                minority_representation_percent=35.0,
                training_hours_per_employee=24.0,
                safety_incidents=2,
                community_investment_usd=50000.0,
                board_size=9,
                independent_directors_percent=67.0,
                women_on_board_percent=44.0,
                ethics_violations=0,
                audit_committee_independent=True,
                gri_aligned=True,
                sasb_aligned=True,
                tcfd_aligned=False,
                data_verified=True,
                submitted_by=company_admin.id
            )
            db.add(esg_data)
        
        await db.commit()
        print("ESG data created!")
        
        # Create carbon data
        print("Creating carbon data...")
        
        for company in created_companies:
            carbon_data = CarbonData(
                company_id=company.id,
                reporting_year=2024,
                scope1_emissions_tons=500.0,
                scope2_location_based_tons=800.0,
                scope3_emissions_tons=2000.0,
                net_zero_target_year=2050,
                science_based_target=True,
                offsets_purchased_tons=200.0,
                offset_cost_usd=10000.0,
                revenue_usd=50000000.0
            )
            db.add(carbon_data)
        
        await db.commit()
        print("Carbon data created!")
        
        print("\n" + "="*50)
        print("Database seeding complete!")
        print("="*50)
        print("\nTest accounts:")
        print("  Admin: admin@esgscorehub.com / admin123")
        print("  Company: company@example.com / company123")
        print("  Investor: investor@example.com / investor123")


if __name__ == "__main__":
    asyncio.run(seed_database())