"""Image-embedding microservice.

POST /embed  (multipart field "file")  ->  {"embedding": [...512 floats...], "dim": 512}

A pretrained ResNet-18 (ImageNet) with its classifier removed turns each photo into a
512-d feature vector. Vectors are L2-normalised so cosine similarity == dot product.
"""
import cv2
import numpy as np
import torch
import torch.nn as nn
from fastapi import FastAPI, File, HTTPException, UploadFile
from torchvision import models

app = FastAPI(title="Lost & Found embedding service")

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

weights = models.ResNet18_Weights.IMAGENET1K_V1  # downloaded once, then cached
backbone = models.resnet18(weights=weights)
backbone.fc = nn.Identity()  # drop the 1000-class head -> 512-d features
backbone.eval().to(device)

MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
SIZE = 224


def preprocess(raw: bytes) -> torch.Tensor:
    """Decode with OpenCV, resize the short side to 256, centre-crop 224, normalise."""
    img = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image")
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    h, w = img.shape[:2]
    scale = 256 / min(h, w)
    img = cv2.resize(img, (max(SIZE, round(w * scale)), max(SIZE, round(h * scale))), interpolation=cv2.INTER_AREA)
    h, w = img.shape[:2]
    top, left = (h - SIZE) // 2, (w - SIZE) // 2
    img = img[top : top + SIZE, left : left + SIZE].astype(np.float32) / 255.0
    img = (img - MEAN) / STD
    return torch.from_numpy(img.transpose(2, 0, 1)).unsqueeze(0)


@app.get("/health")
def health():
    return {"ok": True, "device": str(device)}


@app.post("/embed")
async def embed(file: UploadFile = File(...)):
    raw = await file.read()
    try:
        tensor = preprocess(raw).to(device)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    with torch.no_grad():
        vec = backbone(tensor).squeeze(0).cpu().numpy()
    vec = vec / (np.linalg.norm(vec) + 1e-12)
    return {"embedding": vec.astype(float).tolist(), "dim": int(vec.shape[0])}
