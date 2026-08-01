import modal

# Define the container image with system deps + Python packages
image = (
    modal.Image.debian_slim(python_version="3.10")
    .apt_install(
        "libgl1",
        "libglib2.0-0",
        "libsm6",
        "libxext6",
        "libxrender1",
    )
    .pip_install_from_requirements("requirements.txt")
    .add_local_dir(".", remote_path="/root/app")
)

app = modal.App("dentsam-ai")


@app.function(
    image=image,
    memory=8192,   # 8 GB RAM — free on Modal's $30/month free credit
    timeout=600,   # 10 min timeout per request (model loading takes time)
)
@modal.asgi_app()
def fastapi_app():
    import sys
    import os

    # Make sure object_detector.py can find model weights (.pt files)
    os.chdir("/root/app")
    sys.path.insert(0, "/root/app")

    from object_detector import app as main_app
    return main_app
