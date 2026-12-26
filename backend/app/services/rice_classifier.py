
"""
Govi Saviya AI
EfficientNet-B0 Paddy Disease Classifier
"""

from io import BytesIO

import torch
import timm
from PIL import Image


MODEL_ID = "hf-hub:Huyt/rice-leaf-disease-efficientnet-b0"

print("Loading Govi Saviya AI disease model...")

model = timm.create_model(
    MODEL_ID,
    pretrained=True
)

model.eval()

config = timm.data.resolve_data_config(
    {},
    model=model
)

transform = timm.data.create_transform(**config)

labels = model.pretrained_cfg["label_names"]

print("Model loaded successfully!")
print("Disease classes:", len(labels))


def analyze_paddy_image(image_bytes: bytes) -> dict:
    """Classify an uploaded paddy leaf photograph."""

    with Image.open(BytesIO(image_bytes)) as source:
        image = source.convert("RGB")

    tensor = transform(image).unsqueeze(0)

    with torch.inference_mode():
        outputs = model(tensor)
        probabilities = torch.softmax(outputs, dim=1)[0]

    scores, indices = torch.topk(
        probabilities,
        k=min(3, len(labels))
    )

    predictions = []

    for score, index in zip(scores, indices):
        predictions.append({
            "disease": labels[index.item()],
            "score": round(score.item() * 100, 2)
        })

    best = predictions[0]

    return {
        "possible_disease": best["disease"],
        "model_score": best["score"],
        "top_predictions": predictions,
        "symptoms": [],
        "severity": "Cannot determine",
        "explanation": (
            "The AI model classified the uploaded paddy "
            "leaf image. Visual disease severity has "
            "not been measured."
        ),
        "needs_human_review": True,
        "follow_up_question": (
            "Are other leaves showing similar symptoms?"
        ),
        "assessment_type": "Leaf-level classification",
        "model_name": "EfficientNet-B0"
    }
