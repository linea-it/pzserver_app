from core.models import PortalNotice
from rest_framework.response import Response
from rest_framework.views import APIView


class PortalNoticeView(APIView):
    def get(self, request):
        notices = PortalNotice.objects.filter(is_active=True).values(
            "id", "title", "message", "severity", "updated_at"
        )
        return Response(list(notices))
