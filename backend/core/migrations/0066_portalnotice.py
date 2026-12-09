from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("core", "0065_jupyterhub_validation_cache")]

    operations = [
        migrations.CreateModel(
            name="PortalNotice",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=200)),
                ("message", models.TextField()),
                ("severity", models.CharField(choices=[("info", "Information"), ("warning", "Warning"), ("error", "Urgent")], default="info", max_length=7)),
                ("is_active", models.BooleanField(default=False)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ["-updated_at", "-id"]},
        ),
    ]
