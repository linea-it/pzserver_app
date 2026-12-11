"""Retain the migration identifier without installing retired Hub tables."""

from django.conf import settings
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0063_trustedjupyterhub'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = []
