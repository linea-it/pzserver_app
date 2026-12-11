"""Drop legacy Hub tables in environments that applied the retired migrations."""

from django.db import migrations


def remove_legacy_tables(apps, schema_editor):
    existing = set(schema_editor.connection.introspection.table_names())
    for table in (
        "core_jupyterhubconsent",
        "core_trustedjupyterhub",
        "jupyterhub_validation_cache",
    ):
        if table in existing:
            schema_editor.execute(
                "DROP TABLE " + schema_editor.quote_name(table)
            )


class Migration(migrations.Migration):
    dependencies = [("core", "0069_merge_portalnotice_device_flow")]
    operations = [migrations.RunPython(remove_legacy_tables, migrations.RunPython.noop)]
