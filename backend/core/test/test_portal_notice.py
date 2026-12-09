from core.models import PortalNotice
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase


class PortalNoticeTests(APITestCase):
    def setUp(self):
        self.url = reverse("portal_notices")
        self.user = get_user_model().objects.create_user(username="reader")

    def test_only_active_notices_are_returned(self):
        active = PortalNotice.objects.create(
            title="Maintenance", message="Service resumes tomorrow.",
            severity="warning", is_active=True,
        )
        PortalNotice.objects.create(
            title="Draft", message="Not yet published.", is_active=False,
        )
        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], active.pk)
        self.assertEqual(response.data[0]["title"], "Maintenance")
        self.assertEqual(response.data[0]["severity"], "warning")
        self.assertIn("updated_at", response.data[0])

    def test_anonymous_user_cannot_read_notices(self):
        response = self.client.get(self.url)
        self.assertIn(response.status_code, (401, 403))

    def test_notices_cannot_be_modified_through_api(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(self.url, {"title": "Unauthorized"})
        self.assertEqual(response.status_code, 405)
