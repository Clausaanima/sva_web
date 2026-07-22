"""Backward-compatible aliases; prefer app.services.admin_cms.*."""

from app.services.admin_cms.errors import AdminCmsError
from app.services.admin_cms.shell_service import AdminCmsShellService

AdminContentError = AdminCmsError
AdminContentService = AdminCmsShellService
