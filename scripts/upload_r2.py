import os
import sys
import mimetypes
from pathlib import Path
import boto3
from botocore.config import Config


def load_env(env_path: Path) -> None:
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


def get_content_type(file_path: Path) -> str:
    ext = file_path.suffix.lower()
    if ext == ".glb":
        return "model/gltf-binary"
    if ext == ".gltf":
        return "model/gltf+json"
    if ext == ".usdz":
        return "model/vnd.usdz+zip"
    guessed, _ = mimetypes.guess_type(str(file_path))
    return guessed or "application/octet-stream"


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python upload_r2.py <local_file_path> [remote_key]")
        sys.exit(1)

    load_env(Path(__file__).resolve().parent.parent / ".env")

    local_file = Path(sys.argv[1]).resolve()
    if not local_file.is_file():
        print(f"Error: File not found: {local_file}")
        sys.exit(1)

    remote_key = sys.argv[2] if len(sys.argv) >= 3 else local_file.name
    endpoint = os.environ["R2_ENDPOINT"]
    bucket = os.environ["R2_BUCKET"]
    access_key = os.environ["R2_ACCESS_KEY_ID"]
    secret_key = os.environ["R2_SECRET_ACCESS_KEY"]
    public_base = os.environ.get("R2_PUBLIC_URL", "").rstrip("/")

    s3 = boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )

    content_type = get_content_type(local_file)
    print(f"Uploading {local_file} ({local_file.stat().st_size} bytes) -> s3://{bucket}/{remote_key} [{content_type}]")

    s3.upload_file(
        str(local_file),
        bucket,
        remote_key,
        ExtraArgs={"ContentType": content_type},
    )

    head = s3.head_object(Bucket=bucket, Key=remote_key)
    print(f"Upload complete! Key={remote_key}, Size={head['ContentLength']}, ContentType={head['ContentType']}")
    if public_base:
        print(f"Public URL: {public_base}/{remote_key}")


if __name__ == "__main__":
    main()
