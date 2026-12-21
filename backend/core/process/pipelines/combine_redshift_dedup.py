import logging
import pathlib
from copy import deepcopy

from core.process.pipelines.base import BasePipelineHandler
from django.conf import settings

LOGGER = logging.getLogger("django")

LEGACY_PARAM_PATHS = {
    ("run",): ("combine_type", "tie_treatment_option", "flags_translation_file"),
    ("filters",): ("z_flag_homogenized_value_to_cut",),
    ("filters", "object_type_homogenized"): (
        "include_unclassified",
        "include_galaxy",
        "include_star",
        "include_agn",
        "include_qso",
        "include_galactic",
    ),
    ("output",): (
        "extra_columns",
        "insert_DP1_footprint_flag",
        "insert_rubin_footprint_flag",
    ),
}


def _normalize_param(config):
    param = deepcopy(config.get("param") or {})
    for path, keys in LEGACY_PARAM_PATHS.items():
        values = {key: param.pop(key) for key in keys if key in param}
        if values:
            section = param
            for name in path:
                section = section.setdefault(name, {})
            # Older clients can add flat overrides to nested defaults from the API.
            section.update(values)
    return param


def _merge_param(defaults, overrides):
    for key, value in overrides.items():
        if (
            key != "extra_columns"
            and isinstance(defaults.get(key), dict)
            and isinstance(value, dict)
        ):
            _merge_param(defaults[key], value)
        else:
            defaults[key] = value
    return defaults


class CombineRedshiftHandler(BasePipelineHandler):
    pipeline_name = "combine_redshift_dedup"

    def build_config(self):
        defaults = self.process.pipeline.system_config or {}
        overrides = self.process.used_config or {}
        used_config = deepcopy({**defaults, **overrides})
        used_config["param"] = _merge_param(
            _normalize_param(defaults), _normalize_param(overrides)
        )

        uploaded_flags = self.request.FILES.get("flags_translation_file")

        if uploaded_flags:
            LOGGER.debug("Received uploaded flags_translation_file: %s", uploaded_flags.name)
            upload_base = pathlib.Path(
                settings.UPLOAD_DIR,
                self.process.upload.path,
            )

            upload_base.mkdir(parents=True, exist_ok=True)

            filepath = upload_base / uploaded_flags.name

            with open(filepath, "wb+") as f:
                for chunk in uploaded_flags.chunks():
                    f.write(chunk)

            run = used_config["param"].setdefault("run", {})
            run["flags_translation_file"] = str(filepath)
        else:
            LOGGER.debug("No flags_translation_file uploaded")

        return used_config
