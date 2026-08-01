from ultralytics import YOLO, SAM
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, HTMLResponse
from PIL import Image, ImageOps
import numpy as np
import cv2
import os
import io
from pathlib import Path
from skimage.feature import graycomatrix, graycoprops
import uvicorn

app = FastAPI(title="Dental AI Object Detector", version="1.0.0")
BASE_DIR = Path(__file__).resolve().parent

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:4000,http://localhost:4001,http://localhost:3000")
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,  # AI service does not use cookies
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------
# 1. Configuration
# ---------------------------------------
YAML_CLASSES = {
    0: "BDC-BDR",
    1: "Caries",
    2: "Fractured Teeth",
    3: "Healthy Teeth",
    4: "Impacted teeth",
    5: "Infection"
}

print("⏳ Loading models...")
yolo_model = YOLO(str(BASE_DIR / "best5.pt"))
sam_model = SAM(str(BASE_DIR / "mobile_sam.pt"))
print("✅ YOLO + MobileSAM loaded successfully!")

# ---------------------------------------
# 2. Feature Extraction Function
# ---------------------------------------
def extract_features(img, polygon):

    if len(polygon) < 3:
        return None

    # Convert image to grayscale
    gray = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2GRAY)

    # Create binary mask
    mask = np.zeros(gray.shape, dtype=np.uint8)
    pts = np.array(polygon, dtype=np.int32)
    cv2.fillPoly(mask, [pts], 255)

    # Extract masked region pixels
    masked_pixels = gray[mask == 255]

    if len(masked_pixels) == 0:
        return None

    # -----------------------------
    # Shape Features
    # -----------------------------
    area = float(len(masked_pixels))

    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    perimeter = float(cv2.arcLength(contours[0], True)) if contours else 0.0

    x, y, w, h = cv2.boundingRect(pts)
    aspect_ratio = float(w / h) if h != 0 else 0.0

    compactness = float((perimeter ** 2) / (4 * np.pi * area)) if area != 0 else 0.0

    # -----------------------------
    # Intensity Features
    # -----------------------------
    mean_intensity = float(np.mean(masked_pixels))
    std_intensity = float(np.std(masked_pixels))
    min_intensity = float(np.min(masked_pixels))
    max_intensity = float(np.max(masked_pixels))

    # -----------------------------
    # Texture Features (GLCM on ROI)
    # -----------------------------
    roi = gray[y:y+h, x:x+w]

    if roi.size > 0:
        glcm = graycomatrix(
            roi,
            distances=[1],
            angles=[0],
            levels=256,
            symmetric=True,
            normed=True
        )

        contrast = float(graycoprops(glcm, 'contrast')[0, 0])
        homogeneity = float(graycoprops(glcm, 'homogeneity')[0, 0])
        energy = float(graycoprops(glcm, 'energy')[0, 0])
        correlation = float(graycoprops(glcm, 'correlation')[0, 0])
    else:
        contrast = homogeneity = energy = correlation = 0.0

    return {
        "area": round(area, 2),
        "perimeter": round(perimeter, 2),
        "aspect_ratio": round(aspect_ratio, 3),
        "compactness": round(compactness, 3),
        "mean_intensity": round(mean_intensity, 2),
        "std_intensity": round(std_intensity, 2),
        "min_intensity": round(min_intensity, 2),
        "max_intensity": round(max_intensity, 2),
        "contrast": round(contrast, 4),
        "homogeneity": round(homogeneity, 4),
        "energy": round(energy, 4),
        "correlation": round(correlation, 4)
    }

# ---------------------------------------
# 3. Routes
# ---------------------------------------
@app.get("/", response_class=HTMLResponse)
async def root():
    template_path = BASE_DIR / "templates" / "index.html"

    if template_path.exists():
        return HTMLResponse(content=template_path.read_text(encoding="utf-8"))

    return HTMLResponse(
        content="<html><body><h1>Dental AI Object Detector</h1><p>The API is running.</p></body></html>",
        status_code=200,
    )


@app.get("/health")
async def health():
    return {"status": "OK", "service": "dentsam-ai"}


@app.get("/detect")
async def detect_get():
    return {"status": "OK", "message": "Dental AI Detection Endpoint. Send a POST request with an image_file form parameter to perform X-ray analysis."}


@app.post("/detect")
async def detect(image_file: UploadFile = File(...)):
    if not image_file:
        raise HTTPException(status_code=400, detail="No image_file provided")

    contents = await image_file.read()

    # Run pipeline and propagate errors as proper HTTP 500 responses
    # instead of silently returning an empty list with status 200.
    detections = run_ai_pipeline(io.BytesIO(contents))
    return JSONResponse(content=detections)

# ---------------------------------------
# 4. AI Pipeline
# ---------------------------------------
def run_ai_pipeline(buf):
    """
    Runs the YOLO + SAM pipeline on the provided image buffer.

    Raises:
        HTTPException(500): on any processing error so callers receive a
        meaningful HTTP error rather than an empty-list 200 response that
        is indistinguishable from "no detections found".
    """
    try:
        img = Image.open(buf).convert("RGB")
        img = ImageOps.exif_transpose(img)
        width, height = img.size

        # YOLO Detection
        yolo_results = yolo_model.predict(img, conf=0.35)[0]

        if len(yolo_results.boxes) == 0:
            return []

        # SAM Segmentation
        yolo_boxes = yolo_results.boxes.xyxy
        sam_results = sam_model(img, bboxes=yolo_boxes, verbose=False)[0]

        output = []
        masks_normalized = sam_results.masks.xyn if sam_results.masks is not None else []

        for i, box in enumerate(yolo_results.boxes):

            class_id = int(box.cls[0])
            conf = float(box.conf[0])
            class_name = YAML_CLASSES.get(class_id, yolo_results.names[class_id])

            final_box = []
            polygon = []

            if i < len(masks_normalized) and len(masks_normalized[i]) > 0:

                segment = masks_normalized[i]
                polygon = [[float(pt[0] * width), float(pt[1] * height)] for pt in segment]

                xs = [p[0] for p in polygon]
                ys = [p[1] for p in polygon]
                final_box = [min(xs), min(ys), max(xs), max(ys)]

                # Extract Features
                features = extract_features(img, polygon)

            else:
                x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                final_box = [x1, y1, x2, y2]
                features = None

            output.append({
                "box": final_box,
                "label": class_name,
                "conf": round(conf, 2),
                "mask": polygon,
                "features": features
            })

        print(f"✅ Processed {len(output)} objects with features.")
        return output

    except Exception as e:
        # Raise a proper HTTP 500 so the backend can distinguish a
        # pipeline failure from a legitimate "no detections" result.
        import traceback
        tb = traceback.format_exc()
        print(f"❌ Pipeline Error: {e}\n{tb}")
        raise HTTPException(
            status_code=500,
            detail=f"AI pipeline error: {str(e)}"
        )

# ---------------------------------------
# 5. Start Server
# ---------------------------------------
if __name__ == "__main__":
    ai_port = int(os.getenv("AI_PORT", "4002"))
    print(f"🚀 Dental AI Server (FastAPI) starting on http://localhost:{ai_port}")
    uvicorn.run(app, host="0.0.0.0", port=ai_port)
