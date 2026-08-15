import os
import uuid
import aiofiles
from pathlib import Path
from typing import Optional, Tuple
from fastapi import UploadFile, HTTPException
from app.core.config import settings
import structlog

logger = structlog.get_logger()


class FileService:
    def __init__(self):
        self.upload_dir = Path(settings.UPLOAD_DIR)
        self._ensure_dirs()

    def _ensure_dirs(self):
        dirs = [
            self.upload_dir / "evidence",
            self.upload_dir / "reports",
            self.upload_dir / "temp",
            self.upload_dir / "autopsy",
        ]
        for d in dirs:
            d.mkdir(parents=True, exist_ok=True)

    def _get_extension(self, filename: str) -> str:
        return Path(filename).suffix.lower().lstrip(".")

    def _is_allowed(self, extension: str) -> bool:
        return extension in settings.allowed_extensions_list

    async def save_file(
        self,
        file: UploadFile,
        subfolder: str = "evidence",
        custom_filename: Optional[str] = None
    ) -> Tuple[str, str, int, str]:
        """Returns (file_path, file_name, file_size, mime_type)"""

        ext = self._get_extension(file.filename or "")
        if not self._is_allowed(ext):
            raise HTTPException(
                status_code=400,
                detail=f"File type '.{ext}' not allowed. Allowed: {settings.ALLOWED_EXTENSIONS}"
            )

        # Read content and check size
        content = await file.read()
        file_size = len(content)

        if file_size > settings.max_file_size_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Max size: {settings.MAX_FILE_SIZE_MB}MB"
            )

        if file_size == 0:
            raise HTTPException(status_code=400, detail="File is empty")

        # Generate unique filename
        unique_name = custom_filename or f"{uuid.uuid4().hex}.{ext}"
        save_dir = self.upload_dir / subfolder
        save_dir.mkdir(parents=True, exist_ok=True)
        file_path = save_dir / unique_name

        async with aiofiles.open(file_path, "wb") as f:
            await f.write(content)

        mime_type = file.content_type or f"application/{ext}"
        relative_path = str(Path(subfolder) / unique_name)

        logger.info("File saved", path=relative_path, size=file_size)
        return relative_path, unique_name, file_size, mime_type

    def get_full_path(self, relative_path: str) -> Path:
        return self.upload_dir / relative_path

    async def delete_file(self, relative_path: str) -> bool:
        full_path = self.get_full_path(relative_path)
        if full_path.exists():
            full_path.unlink()
            return True
        return False

    def file_exists(self, relative_path: str) -> bool:
        return self.get_full_path(relative_path).exists()


file_service = FileService()
