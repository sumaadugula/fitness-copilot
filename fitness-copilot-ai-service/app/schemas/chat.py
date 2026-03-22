from pydantic import BaseModel
from typing import Optional, Dict, Any, List


class ChatRequest(BaseModel):
    message: str
    profile_id: Optional[str] = None
    pending_profile: Optional[Dict[str, Any]] = None


class ChatResponse(BaseModel):
    answer: str
    created_profile_id: Optional[str] = None
    pending_profile: Optional[Dict[str, Any]] = None
    missing_fields: Optional[List[str]] = None