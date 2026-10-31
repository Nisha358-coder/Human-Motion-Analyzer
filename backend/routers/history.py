from typing import List
from fastapi import APIRouter, HTTPException, status
from backend.database import list_all_analyses, delete_analysis_by_id
from backend.schemas.motion import AnalysisHistoryItem

router = APIRouter(prefix="/api", tags=["History"])


@router.get("/history", response_model=List[AnalysisHistoryItem])
def get_history():
    """Retrieve list of saved previous motion analyses."""
    items = list_all_analyses()
    return items


@router.delete("/history/{analysis_id}")
def delete_history_item(analysis_id: str):
    """Safely delete an analysis and associated video files from disk."""
    success = delete_analysis_by_id(analysis_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis '{analysis_id}' not found."
        )
    return {"message": f"Analysis '{analysis_id}' deleted successfully.", "id": analysis_id}

