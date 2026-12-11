from django.test import SimpleTestCase
from rest_framework.test import APIClient


class RetiredJupyterHubAuthTests(SimpleTestCase):
    def test_hub_header_no_longer_authenticates(self):
        client = APIClient()
        response = client.get(
            "/api/users/",
            HTTP_AUTHORIZATION="JupyterHub https://hub.example old-token",
        )
        self.assertIn(response.status_code, (401, 403))

    def test_hub_consent_routes_are_removed(self):
        client = APIClient()
        self.assertEqual(client.get("/api/hub-access/").status_code, 404)
