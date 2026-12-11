"""Retain the migration identifier without installing the retired Hub cache."""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("core", "0064_jupyterhubconsent")]
    operations = []
