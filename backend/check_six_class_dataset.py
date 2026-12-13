
from pathlib import Path
from collections import defaultdict
import hashlib

BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = (
    BASE_DIR / "ai-model" / "six_class_dataset"
)

EVALUATION_DIR = (
    BASE_DIR / "ai-model" / "evaluation_dataset"
)

CLASSES = [
    "Leaf Blast",
    "Brown Spot",
    "False Smut",
    "Tungro",
    "Sheath Blight",
    "Healthy",
]

EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp", ".bmp"
}


def get_images(folder):
    if not folder.is_dir():
        return []

    return sorted(
        path
        for path in folder.rglob("*")
        if path.is_file()
        and path.suffix.lower() in EXTENSIONS
    )


def file_hash(path):
    digest = hashlib.sha256()

    with path.open("rb") as file:
        for chunk in iter(
            lambda: file.read(1024 * 1024),
            b""
        ):
            digest.update(chunk)

    return digest.hexdigest()


def main():
    print("\n" + "=" * 60)
    print("GOVI SAVIYA AI - SIX CLASS DATASET CHECK")
    print("=" * 60)

    if not DATASET_DIR.is_dir():
        print("Dataset folder not found:")
        print(DATASET_DIR)
        return

    training_images = []

    for disease in CLASSES:
        images = get_images(DATASET_DIR / disease)
        training_images.extend(images)

        print(
            f"{disease:<20}: {len(images)} images"
        )

    print("-" * 60)
    print("Total training images:", len(training_images))

    if not training_images:
        print("\nAdd training images before proceeding.")
        return

    # Check exact duplicate files inside training data.
    hashes = defaultdict(list)

    for path in training_images:
        hashes[file_hash(path)].append(path)

    duplicates = [
        paths
        for paths in hashes.values()
        if len(paths) > 1
    ]

    print("\nDuplicate image groups:", len(duplicates))

    for group in duplicates:
        print("\nDuplicate group:")
        for path in group:
            print(" -", path)

    # Check exact overlap with evaluation images.
    evaluation_images = []

    for folder in EVALUATION_DIR.iterdir() \
            if EVALUATION_DIR.is_dir() else []:
        if folder.is_dir():
            evaluation_images.extend(
                get_images(folder)
            )

    evaluation_hashes = {
        file_hash(path)
        for path in evaluation_images
    }

    overlaps = [
        path
        for path in training_images
        if file_hash(path) in evaluation_hashes
    ]

    print("\nExact training/evaluation overlaps:",
          len(overlaps))

    for path in overlaps:
        print(" -", path)

    print("\nIMPORTANT:")
    print(
        "Exact hashes do not detect resized, cropped "
        "or visually similar duplicate photos."
    )
    print(
        "Verify disease labels and image sources "
        "before training."
    )

    if overlaps:
        print(
            "\nWARNING: Remove overlap before "
            "using the evaluation set as independent."
        )

    print("=" * 60)


if __name__ == "__main__":
    main()
