
from pathlib import Path
from app.services.rice_classifier import labels

# Dataset location
BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = (
    BASE_DIR / "ai-model" / "evaluation_dataset"
)

IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".bmp",
}

def check_dataset():

    print("\n" + "=" * 60)
    print("GOVI SAVIYA AI - DATASET VERIFICATION")
    print("=" * 60)

    if not DATASET_DIR.exists():
        print("\nERROR: Dataset folder not found.")
        print("Expected location:")
        print(DATASET_DIR)
        return

    model_labels = [str(label) for label in labels]

    total_images = 0
    available_classes = 0
    missing_classes = []

    print(f"\nModel classes: {len(model_labels)}")
    print(f"Dataset path: {DATASET_DIR}\n")

    print("-" * 60)
    print(f"{'Disease Class':<30} {'Images':>10}")
    print("-" * 60)

    for label in model_labels:

        folder = DATASET_DIR / label

        if folder.is_dir():

            images = [
                file
                for file in folder.rglob("*")
                if file.is_file()
                and file.suffix.lower()
                in IMAGE_EXTENSIONS
            ]

            count = len(images)

        else:
            count = 0

        total_images += count

        if count > 0:
            available_classes += 1
        else:
            missing_classes.append(label)

        print(f"{label:<30} {count:>10}")

    print("-" * 60)

    print(f"\nTotal Images: {total_images}")
    print(f"Available Classes: {available_classes}")
    print(f"Missing Classes: {len(missing_classes)}")

    if missing_classes:
        print("\nClasses without images:")

        for label in missing_classes:
            print(f" - {label}")

    unexpected_folders = [
        folder.name
        for folder in DATASET_DIR.iterdir()
        if folder.is_dir()
        and folder.name not in model_labels
    ]

    if unexpected_folders:
        print("\nWARNING: Unknown class folders:")
        for name in unexpected_folders:
            print(f" - {name}")

    print("\n" + "=" * 60)

    if total_images == 0:
        print("STATUS: No evaluation images found.")

    elif available_classes < len(model_labels):
        print("STATUS: Partial dataset is available.")

    else:
        print("STATUS: All model classes have images.")

    print(
        "NOTE: Image counts do not verify label "
        "correctness or test-set independence."
    )

    print("=" * 60)


if __name__ == "__main__":
    check_dataset()
