"""Retain the migration name used by main before the histories converged.

The PortalNotice schema is supplied by 0063_portalnotice. Existing databases
which applied this migration already have the table.
"""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("core", "0065_jupyterhub_validation_cache")]

    operations = []
