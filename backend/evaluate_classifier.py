
"""
GOVI SAVIYA AI
AI Model Evaluation - Fixed Version

Features:
1. Evaluate all supported EfficientNet-B0 classes.
2. Display Leaf Smut folder and image count.
3. Test Leaf Smut images for exploratory predictions.
4. Exclude unsupported Leaf Smut from accuracy.
5. Show proposal-specific evaluation results.
6. Generate reports and confusion matrix.

Does not modify or retrain the original AI model.
"""

import csv
from pathlib import Path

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


# ==========================================
# 1. CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = (
    BASE_DIR / "ai-model" / "evaluation_dataset"
)

OUTPUT_DIR = (
    BASE_DIR / "ai-model" / "evaluation_results"
)

IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".bmp",
}

MODEL_LABELS = [str(label) for label in labels]

# Original project proposal classes
PROPOSAL_CLASSES = {
    "Leaf Blast": "Blast",
    "Brown Spot": "Brown Spot",
    "Leaf Smut": "Leaf Smut",
    "Tungro": "Rice Tungro",
    "Sheath Blight": "Sheath Blight",
    "Healthy": "Healthy",
}

# These cannot be correctly predicted
# by the current model.
UNSUPPORTED_CLASSES = {
    name
    for name in PROPOSAL_CLASSES
    if name not in MODEL_LABELS
}

ALLOWED_FOLDERS = (
    set(MODEL_LABELS) | set(PROPOSAL_CLASSES)
)


def get_images(folder):
    if not folder.is_dir():
        return []

    return sorted(
        file
        for file in folder.rglob("*")
        if file.is_file()
        and file.suffix.lower() in IMAGE_EXTENSIONS
    )


def save_csv(path, rows, fields):
    with path.open(
        "w",
        newline="",
        encoding="utf-8",
    ) as file:
        writer = csv.DictWriter(
            file,
            fieldnames=fields,
        )
        writer.writeheader()
        writer.writerows(rows)


# ==========================================
# 2. MAIN EVALUATION
# ==========================================

def evaluate_model():

    print("\n" + "=" * 65)
    print("GOVI SAVIYA AI - MODEL EVALUATION")
    print("=" * 65)

    if not DATASET_DIR.is_dir():
        print("ERROR: Dataset folder not found.")
        print(DATASET_DIR)
        return

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    unknown_folders = [
        folder.name
        for folder in DATASET_DIR.iterdir()
        if folder.is_dir()
        and folder.name not in ALLOWED_FOLDERS
    ]

    if unknown_folders:
        print("\nERROR: Unknown class folders:")
        for name in unknown_folders:
            print(" -", name)
        return

    print(f"\nModel Classes: {len(MODEL_LABELS)}")
    print(f"Dataset: {DATASET_DIR}")

    print("\n" + "=" * 65)
    print("DATASET INVENTORY")
    print("=" * 65)

    all_folders = MODEL_LABELS + sorted(
        UNSUPPORTED_CLASSES
    )

    for disease in all_folders:

        count = len(
            get_images(DATASET_DIR / disease)
        )

        if disease in UNSUPPORTED_CLASSES:
            status = "NOT SUPPORTED BY MODEL"
        else:
            status = "SUPPORTED"

        print(
            f"{disease:<24} "
            f"{count:>3} images  [{status}]"
        )

    true_labels = []
    predicted_labels = []
    records = []
    failures = []

    # ======================================
    # 3. SUPPORTED MODEL CLASS EVALUATION
    # ======================================

    print("\n" + "=" * 65)
    print("SUPPORTED CLASS EVALUATION")
    print("=" * 65)

    for disease in MODEL_LABELS:

        image_files = get_images(
            DATASET_DIR / disease
        )

        if not image_files:
            print(f"\nSKIP: {disease} - no images")
            continue

        print(
            f"\nEvaluating: {disease} "
            f"({len(image_files)} images)"
        )

        for index, image_path in enumerate(
            image_files, start=1
        ):

            try:
                result = analyze_paddy_image(
                    image_path.read_bytes()
                )

                predicted = str(
                    result["possible_disease"]
                )

                if predicted not in MODEL_LABELS:
                    raise ValueError(
                        f"Unknown prediction: {predicted}"
                    )

                confidence = result.get(
                    "model_score", 0
                )

                correct = predicted == disease

                true_labels.append(disease)
                predicted_labels.append(predicted)

                records.append({
                    "image": str(
                        image_path.relative_to(
                            DATASET_DIR
                        )
                    ),
                    "actual": disease,
                    "predicted": predicted,
                    "model_score_percent": confidence,
                    "correct": correct,
                })

                status = (
                    "CORRECT" if correct else "WRONG"
                )

                print(
                    f"[{index}/{len(image_files)}] "
                    f"{image_path.name} -> "
                    f"{predicted} ({confidence}%) "
                    f"[{status}]"
                )

            except Exception as error:
                failures.append({
                    "image": str(image_path),
                    "error": str(error),
                })

                print(
                    f"ERROR: {image_path.name}: {error}"
                )

    # ======================================
    # 4. UNSUPPORTED CLASS EXPLORATION
    # ======================================

    unsupported_records = []

    print("\n" + "=" * 65)
    print("PROPOSAL CLASSES NOT SUPPORTED BY MODEL")
    print("=" * 65)

    for disease in sorted(UNSUPPORTED_CLASSES):

        image_files = get_images(
            DATASET_DIR / disease
        )

        print(
            f"\n{disease}: {len(image_files)} images"
        )

        print(
            "STATUS: NOT SUPPORTED - "
            "model training required."
        )

        for index, image_path in enumerate(
            image_files, start=1
        ):

            try:
                result = analyze_paddy_image(
                    image_path.read_bytes()
                )

                predicted = str(
                    result["possible_disease"]
                )

                confidence = result.get(
                    "model_score", 0
                )

                unsupported_records.append({
                    "image": str(
                        image_path.relative_to(
                            DATASET_DIR
                        )
                    ),
                    "actual": disease,
                    "model_prediction": predicted,
                    "model_score_percent": confidence,
                    "status": "UNSUPPORTED",
                })

                print(
                    f"[{index}/{len(image_files)}] "
                    f"{image_path.name} -> "
                    f"{predicted} ({confidence}%) "
                    "[UNSUPPORTED CLASS]"
                )

            except Exception as error:
                failures.append({
                    "image": str(image_path),
                    "error": str(error),
                })

                print(
                    f"ERROR: {image_path.name}: {error}"
                )

    save_csv(
        OUTPUT_DIR / "unsupported_predictions.csv",
        unsupported_records,
        [
            "image",
            "actual",
            "model_prediction",
            "model_score_percent",
            "status",
        ],
    )

    save_csv(
        OUTPUT_DIR / "predictions.csv",
        records,
        [
            "image",
            "actual",
            "predicted",
            "model_score_percent",
            "correct",
        ],
    )

    save_csv(
        OUTPUT_DIR / "errors.csv",
        failures,
        ["image", "error"],
    )

    if not records:
        print("\nNo supported images evaluated.")
        return

    # ======================================
    # 5. FULL MODEL EVALUATION RESULTS
    # ======================================

    accuracy = accuracy_score(
        true_labels,
        predicted_labels
    )

    report = classification_report(
        true_labels,
        predicted_labels,
        labels=MODEL_LABELS,
        zero_division=0,
    )

    report_content = (
        "GOVI SAVIYA AI - FULL MODEL EVALUATION\n"
        + "=" * 65
        + "\n\n"
        + f"Model Classes: {len(MODEL_LABELS)}\n"
        + f"Evaluated Images: {len(records)}\n"
        + f"Pilot Accuracy: {accuracy * 100:.2f}%\n\n"
        + report
        + "\n\nIMPORTANT:\n"
        + "Results are preliminary.\n"
        + "Unsupported Leaf Smut is excluded.\n"
        + "Image labels and test-set independence "
        + "must be verified.\n"
    )

    (
        OUTPUT_DIR / "classification_report.txt"
    ).write_text(
        report_content,
        encoding="utf-8"
    )

    matrix = confusion_matrix(
        true_labels,
        predicted_labels,
        labels=MODEL_LABELS,
    )

    fig, ax = plt.subplots(
        figsize=(16, 14)
    )

    display = ConfusionMatrixDisplay(
        confusion_matrix=matrix,
        display_labels=MODEL_LABELS,
    )

    display.plot(
        ax=ax,
        cmap="Blues",
        xticks_rotation=90,
        colorbar=True,
        values_format="d",
    )

    ax.set_title(
        "Govi Saviya AI - Full Model Confusion Matrix"
    )

    fig.tight_layout()

    fig.savefig(
        OUTPUT_DIR / "confusion_matrix.png",
        dpi=200,
        bbox_inches="tight",
    )

    plt.close(fig)

    # ======================================
    # 6. PROPOSAL-SPECIFIC RESULTS
    # ======================================

    print("\n" + "=" * 65)
    print("PROJECT PROPOSAL - SIX CLASS SUMMARY")
    print("=" * 65)

    proposal_records = [
        record
        for record in records
        if record["actual"] in PROPOSAL_CLASSES
    ]

    proposal_true = [
        record["actual"]
        for record in proposal_records
    ]

    proposal_pred = [
        record["predicted"]
        for record in proposal_records
    ]

    summary_lines = [
        "GOVI SAVIYA AI - PROPOSAL CLASS EVALUATION",
        "=" * 65,
        "",
    ]

    for disease, display_name in (
        PROPOSAL_CLASSES.items()
    ):

        if disease in UNSUPPORTED_CLASSES:

            count = len(
                get_images(DATASET_DIR / disease)
            )

            line = (
                f"{display_name}: {count} images | "
                "NOT SUPPORTED BY CURRENT MODEL"
            )

        else:

            disease_records = [
                record
                for record in proposal_records
                if record["actual"] == disease
            ]

            count = len(disease_records)

            correct = sum(
                record["correct"]
                for record in disease_records
            )

            if count:
                rate = 100 * correct / count
                line = (
                    f"{display_name}: "
                    f"{correct}/{count} correct "
                    f"({rate:.2f}%)"
                )
            else:
                line = (
                    f"{display_name}: "
                    "NO TEST IMAGES"
                )

        print(line)
        summary_lines.append(line)

    if proposal_records:

        proposal_accuracy = accuracy_score(
            proposal_true,
            proposal_pred,
        )

        proposal_correct = sum(
            record["correct"]
            for record in proposal_records
        )

        summary = (
            f"\nSupported Proposal Classes:\n"
            f"{proposal_correct}/"
            f"{len(proposal_records)} correct\n"
            f"Pilot Accuracy: "
            f"{proposal_accuracy * 100:.2f}%"
        )

        print(summary)
        summary_lines.append(summary)

        summary_lines.append(
            "\nThis accuracy uses only supported "
            "proposal ground-truth classes."
        )

        summary_lines.append(
            "Predictions outside proposal classes "
            "are counted as incorrect."
        )

        # Includes all observed wrong predictions
        # without incorrectly mapping them into
        # proposal-only disease classes.
        proposal_matrix_labels = list(
            dict.fromkeys(
                list(PROPOSAL_CLASSES.keys())
                + proposal_pred
            )
        )

        proposal_matrix_labels = [
            name for name in proposal_matrix_labels
            if name not in UNSUPPORTED_CLASSES
        ]

        proposal_matrix = confusion_matrix(
            proposal_true,
            proposal_pred,
            labels=proposal_matrix_labels,
        )

        fig, ax = plt.subplots(
            figsize=(13, 11)
        )

        display = ConfusionMatrixDisplay(
            confusion_matrix=proposal_matrix,
            display_labels=proposal_matrix_labels,
        )

        display.plot(
            ax=ax,
            cmap="Blues",
            xticks_rotation=90,
            values_format="d",
        )

        ax.set_title(
            "Govi Saviya AI - Proposal Class Evaluation"
        )

        fig.tight_layout()

        fig.savefig(
            OUTPUT_DIR
            / "proposal_confusion_matrix.png",
            dpi=200,
            bbox_inches="tight",
        )

        plt.close(fig)

    summary_lines.extend([
        "",
        "IMPORTANT:",
        "Leaf Smut and False Smut are different.",
        "Leaf Smut predictions are exploratory only.",
        "No Leaf Smut accuracy is reported.",
        "This is a preliminary pilot evaluation.",
        "Validate labels and image provenance.",
    ])

    (
        OUTPUT_DIR / "proposal_evaluation.txt"
    ).write_text(
        "\n".join(summary_lines),
        encoding="utf-8",
    )

    # ======================================
    # 7. FINAL SUMMARY
    # ======================================

    print("\n" + "=" * 65)
    print("EVALUATION COMPLETED")
    print("=" * 65)

    print(f"Full model images: {len(records)}")
    print(f"Full model accuracy: {accuracy * 100:.2f}%")

    print(
        "Unsupported images explored:",
        len(unsupported_records)
    )

    print("Failed images:", len(failures))

    print("\nGenerated files:")

    for filename in [
        "predictions.csv",
        "classification_report.txt",
        "confusion_matrix.png",
        "unsupported_predictions.csv",
        "proposal_evaluation.txt",
        "proposal_confusion_matrix.png",
        "errors.csv",
    ]:
        path = OUTPUT_DIR / filename
        if path.exists():
            print(" -", filename)

    print("\nOutput directory:")
    print(OUTPUT_DIR)

    print("\nNOTE:")
    print(
        "Leaf Smut requires a trained class "
        "before its detection can be evaluated."
    )

    print(
        "Pilot accuracy is not confirmed "
        "real-world model performance."
    )

    print("=" * 65)


if __name__ == "__main__":
    evaluate_model()
