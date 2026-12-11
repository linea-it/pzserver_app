"""Join the production notice, main notice, and device authorization histories."""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0063_portalnotice"),
        ("core", "0066_portalnotice"),
        ("core", "0068_device_authorization_limits"),
    ]

    operations = []
