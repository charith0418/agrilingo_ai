
from pathlib import Path
import csv

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay,
)

from app.services.rice_classifier import (
    analyze_paddy_image,
    labels,
)

# Project root folder
ROOT = Path(__file__).resolve().parent.parent

# Dataset location
DATASET = ROOT / "ai-model" / "six_class_dataset"

# Evaluation output
OUTPUT = (
    ROOT / "ai-model" /
    "evaluation_results" /
    "six_class"
)

CLASSES = [
    "Leaf Blast",
    "Brown Spot",
    "False Smut",
    "Tungro",
    "Sheath Blight",
    "Healthy",
]

EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def get_images(folder):
    if not folder.exists():
        return []

    return sorted(
        image for image in folder.rglob("*")
        if image.is_file()
        and image.suffix.lower() in EXTENSIONS
    )


def evaluate():
    print("=" * 60)
    print("GOVI SAVIYA AI - SIX CLASS EVALUATION")
    print("=" * 60)

    OUTPUT.mkdir(parents=True, exist_ok=True)

    y_true = []
    y_pred = []
    records = []
    errors = []

    model_labels = [str(label) for label in labels]

    for disease in CLASSES:
        if disease not in model_labels:
            print(f"WARNING: {disease} not in model labels")

        images = get_images(DATASET / disease)

        print(f"\n{disease}: {len(images)} images")

        for image in images:
            try:
                result = analyze_paddy_image(
                    image.read_bytes()
                )

                prediction = result["possible_disease"]
                confidence = result.get("model_score", None)
                correct = prediction == disease

                y_true.append(disease)
                y_pred.append(prediction)

                records.append({
                    "image": str(image.relative_to(DATASET)),
                    "actual": disease,
                    "predicted": prediction,
                    "confidence": confidence,
                    "correct": correct,
                })

                status = "CORRECT" if correct else "WRONG"

                print(
                    f"{image.name} -> "
                    f"{prediction} [{status}]"
                )

            except Exception as error:
                errors.append({
                    "image": str(image),
                    "error": str(error),
                })
                print(f"ERROR: {image.name}: {error}")

    if not y_true:
        print("No images evaluated successfully.")
        return

    accuracy = accuracy_score(y_true, y_pred)

    print("\n" + "=" * 60)
    print(f"Images evaluated: {len(y_true)}")
    print(f"Accuracy: {accuracy * 100:.2f}%")
    print("=" * 60)

    # Include predicted classes outside the six target classes.
    all_labels = list(dict.fromkeys(CLASSES + y_pred))

    report = classification_report(
        y_true,
        y_pred,
        labels=all_labels,
        zero_division=0,
    )

    print(report)

    with (OUTPUT / "predictions.csv").open(
        "w", newline="", encoding="utf-8"
    ) as file:
        writer = csv.DictWriter(
            file,
            fieldnames=[
                "image", "actual", "predicted",
                "confidence", "correct"
            ],
        )
        writer.writeheader()
        writer.writerows(records)

    with (OUTPUT / "errors.csv").open(
        "w", newline="", encoding="utf-8"
    ) as file:
        writer = csv.DictWriter(
            file,
            fieldnames=["image", "error"],
        )
        writer.writeheader()
        writer.writerows(errors)

    (OUTPUT / "classification_report.txt").write_text(
        (
            "GOVI SAVIYA AI - SIX CLASS EVALUATION\n"
            f"Images evaluated: {len(y_true)}\n"
            f"Accuracy: {accuracy * 100:.2f}%\n\n"
            f"{report}"
        ),
        encoding="utf-8",
    )

    matrix = confusion_matrix(
        y_true,
        y_pred,
        labels=all_labels,
    )

    fig, ax = plt.subplots(figsize=(13, 11))

    display = ConfusionMatrixDisplay(
        confusion_matrix=matrix,
        display_labels=all_labels,
    )

    display.plot(
        ax=ax,
        cmap="Blues",
        xticks_rotation=90,
        values_format="d",
    )

    ax.set_title(
        "Govi Saviya AI - Six Class Evaluation"
    )

    fig.tight_layout()

    fig.savefig(
        OUTPUT / "confusion_matrix.png",
        dpi=200,
        bbox_inches="tight",
    )

    plt.close(fig)

    print("\nEvaluation completed!")
    print("Results saved to:", OUTPUT)
    print(
        "Note: These are exploratory results, "
        "not independent test accuracy."
    )


if __name__ == "__main__":
    evaluate()
