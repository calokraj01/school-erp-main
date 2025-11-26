from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, extract, select
from typing import List, Optional
from pydantic import BaseModel

from db.database import get_db
from models.models import Expenditure
from schemas.expenditure import (
    ExpenditureSchema,
    ExpenditureSchemaCreate,
    ExpenditureSchemaUpdate,
    ExpenditureSummarySchema,
)
from datetime import date, datetime

router = APIRouter()

# Simple request model that includes createdby
class ExpenditureRequest(BaseModel):
    reason: str
    amount: float
    date: date
    createdby: Optional[str] = "M00001DefaultUser"

@router.post("/", response_model=ExpenditureSchema, status_code=status.HTTP_201_CREATED)
async def create_expenditure(
    expenditure: ExpenditureRequest, db: AsyncSession = Depends(get_db)
):
    try:
        print(f"=== BACKEND RECEIVED ===")
        print(f"Reason: {expenditure.reason}")
        print(f"Amount: {expenditure.amount}")
        print(f"Date: {expenditure.date}")
        print(f"CreatedBy: '{expenditure.createdby}'")
        
        # Create new expenditure
        db_expenditure = Expenditure(
            reason=expenditure.reason,
            amount=float(expenditure.amount),
            date=expenditure.date,
            created_timestamp=datetime.utcnow(),
            createdby=expenditure.createdby or "M00001DefaultUser"
        )
        
        print(f"DB object createdby: '{db_expenditure.createdby}'")
        
        db.add(db_expenditure)
        await db.commit()
        await db.refresh(db_expenditure)
        
        print(f"Saved with ID: {db_expenditure.id}, createdby: '{db_expenditure.createdby}'")
        
        return db_expenditure
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create expenditure: {str(e)}"
        )

@router.get("/", response_model=List[ExpenditureSchema])
async def read_expenditures(
    skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)
):
    stmt = select(Expenditure).offset(skip).limit(limit).order_by(Expenditure.created_timestamp.desc())
    result = await db.execute(stmt)
    expenditures = result.scalars().all()
    
    # Debug: print createdby values
    for exp in expenditures:
        if hasattr(exp, 'createdby'):
            print(f"Expenditure {exp.id}: createdby = '{exp.createdby}'")
        else:
            print(f"Expenditure {exp.id}: NO createdby attribute")
    
    return expenditures

@router.get("/{expenditure_id}", response_model=ExpenditureSchema)
async def read_expenditure_by_id(expenditure_id: int, db: AsyncSession = Depends(get_db)):
    stmt = select(Expenditure).where(Expenditure.id == expenditure_id)
    result = await db.execute(stmt)
    db_expenditure = result.scalar_one_or_none()
    if db_expenditure is None:
        raise HTTPException(status_code=404, detail="Expenditure not found")
    return db_expenditure

@router.put("/{expenditure_id}", response_model=ExpenditureSchema)
async def update_expenditure(
    expenditure_id: int,
    expenditure_update: ExpenditureSchemaUpdate,
    db: AsyncSession = Depends(get_db),
):
    stmt_select = select(Expenditure).where(Expenditure.id == expenditure_id)
    result = await db.execute(stmt_select)
    db_expenditure = result.scalar_one_or_none()

    if db_expenditure is None:
        raise HTTPException(status_code=404, detail="Expenditure not found")

    update_data = expenditure_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if hasattr(db_expenditure, key):
            setattr(db_expenditure, key, value)

    await db.commit()
    await db.refresh(db_expenditure)
    return db_expenditure

@router.delete("/{expenditure_id}", response_model=ExpenditureSchema)
async def delete_expenditure(expenditure_id: int, db: AsyncSession = Depends(get_db)):
    stmt_select = select(Expenditure).where(Expenditure.id == expenditure_id)
    result = await db.execute(stmt_select)
    db_expenditure = result.scalar_one_or_none()

    if db_expenditure is None:
        raise HTTPException(status_code=404, detail="Expenditure not found")
    
    await db.delete(db_expenditure)
    await db.commit()
    return db_expenditure

@router.get("/summary/monthly/", response_model=List[ExpenditureSummarySchema])
async def get_expenditure_summary_monthly(db: AsyncSession = Depends(get_db)):
    stmt = (
        select(
            extract('year', Expenditure.date).label('year'),
            extract('month', Expenditure.date).label('month'),
            func.sum(Expenditure.amount).label('total_amount')
        )
        .group_by(extract('year', Expenditure.date), extract('month', Expenditure.date))
        .order_by(extract('year', Expenditure.date).desc(), extract('month', Expenditure.date).desc())
    )
    
    result = await db.execute(stmt)
    rows = result.all()

    summary_list = []
    for row in rows:
        summary_list.append(
            ExpenditureSummarySchema(
                month=f"{int(row.year)}-{int(row.month):02d}",
                total_amount=float(row.total_amount) if row.total_amount is not None else 0.0
            )
        )
    return summary_list
