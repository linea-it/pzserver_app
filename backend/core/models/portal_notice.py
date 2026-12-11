from django.db import models


class PortalNotice(models.Model):
    class Severity(models.TextChoices):
        INFO = "info", "Information"
        WARNING = "warning", "Warning"
        ERROR = "error", "Urgent"

    title = models.CharField(max_length=200)
    message = models.TextField()
    severity = models.CharField(
        max_length=7, choices=Severity.choices, default=Severity.INFO
    )
    is_active = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-id"]

    def __str__(self):
        return self.title
