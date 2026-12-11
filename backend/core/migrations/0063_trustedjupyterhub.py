"""Retain the migration identifier without installing retired Hub tables."""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("core", "0062_release_is_tsm_available")]

    operations = []
