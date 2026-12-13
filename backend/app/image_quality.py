
from PIL import Image, ImageEnhance, ImageOps, ImageStat
import numpy as np


def check_image_quality(image: Image.Image) -> dict:
    """Check brightness, contrast and image sharpness."""

    image = ImageOps.exif_transpose(image).convert("RGB")

    # Use a consistent size for quality measurements.
    gray = image.convert("L")
    gray.thumbnail((512, 512))

    stats = ImageStat.Stat(gray)
    brightness = float(stats.mean[0])
    contrast = float(stats.stddev[0])

    # Approximate sharpness using Laplacian variance.
    arr = np.asarray(gray, dtype=np.float32)

    if min(arr.shape) >= 3:
        center = arr[1:-1, 1:-1]
        laplacian = (
            arr[:-2, 1:-1]
            + arr[2:, 1:-1]
            + arr[1:-1, :-2]
            + arr[1:-1, 2:]
            - 4 * center
        )
        sharpness = float(np.var(laplacian))
    else:
        sharpness = 0.0

    warnings = []

    if brightness < 75:
        warnings.append("Image appears too dark.")

    if brightness > 210:
        warnings.append("Image appears too bright.")

    if contrast < 30:
        warnings.append("Image has low contrast.")

    if sharpness < 40:
        warnings.append("Image may be blurry.")

    return {
        "brightness": round(brightness, 2),
        "contrast": round(contrast, 2),
        "sharpness": round(sharpness, 2),
        "quality_ok": len(warnings) == 0,
        "warnings": warnings,
    }


def enhance_image(image: Image.Image):
    """Apply only mild brightness and contrast corrections."""

    image = ImageOps.exif_transpose(image).convert("RGB")
    quality = check_image_quality(image)

    enhanced = image.copy()
    changes = []

    if quality["brightness"] < 75:
        enhanced = ImageEnhance.Brightness(
            enhanced
        ).enhance(1.15)
        changes.append("Brightness adjusted")

    elif quality["brightness"] > 210:
        enhanced = ImageEnhance.Brightness(
            enhanced
        ).enhance(0.90)
        changes.append("Brightness reduced")

    if quality["contrast"] < 30:
        enhanced = ImageEnhance.Contrast(
            enhanced
        ).enhance(1.10)
        changes.append("Contrast adjusted")

    return enhanced, changes
