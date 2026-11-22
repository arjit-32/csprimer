"""
Convert PNG/JPG screenshot images to WebP with clean RGB colorspace and high-fidelity compression.
Preserves backwards compatibility with the original script from commit cd509ea while offering CLI options.
"""
import os
import sys
import argparse
from PIL import Image

DEFAULT_INPUT = r"C:\Users\SharmaArj\OneDrive - Informa plc\Pictures\Screenshots"
DEFAULT_OUTPUT = os.path.join(r"C:\arjit-32\Computer-Science-Primer", "converted_images")

def convert_images(input_folder=DEFAULT_INPUT, output_folder=DEFAULT_OUTPUT, quality=85, method=6):
    if not os.path.exists(input_folder):
        print(f"❌ Input folder does not exist: {input_folder}")
        return

    os.makedirs(output_folder, exist_ok=True)
    print(f"📂 Scanning: {input_folder}")
    print(f"🎯 Output:   {output_folder}")
    print(f"⚙️  Settings: WebP quality={quality}, method={method}, mode=RGB (clean, no alpha noise)")
    print("-" * 65)

    converted_count = 0
    total_orig_bytes = 0
    total_webp_bytes = 0

    valid_extensions = (".png", ".jpg", ".jpeg", ".bmp", ".tiff")

    for filename in os.listdir(input_folder):
        if filename.lower().endswith(valid_extensions):
            file_path = os.path.join(input_folder, filename)
            try:
                orig_size = os.path.getsize(file_path)
                total_orig_bytes += orig_size

                # Open image and convert to RGB (removes unnecessary alpha channel,
                # ensuring standard sRGB without dark borders or bloating)
                img = Image.open(file_path).convert("RGB")

                # Build new filename with .webp extension
                new_filename = os.path.splitext(filename)[0] + ".webp"
                new_file_path = os.path.join(output_folder, new_filename)

                # Save as WebP with high-quality compression
                img.save(new_file_path, "WEBP", quality=quality, method=method)

                webp_size = os.path.getsize(new_file_path)
                total_webp_bytes += webp_size
                savings = round(((orig_size - webp_size) / orig_size) * 100) if orig_size > 0 else 0

                print(f"✅ {filename} → {new_filename} "
                      f"({orig_size / 1024:.1f} KB → {webp_size / 1024:.1f} KB, -{savings}%)")
                converted_count += 1
            except Exception as e:
                print(f"❌ Failed to convert {filename}: {e}")

    print("-" * 65)
    total_savings = round(((total_orig_bytes - total_webp_bytes) / total_orig_bytes) * 100) if total_orig_bytes > 0 else 0
    print(f"🎉 Successfully converted {converted_count} images to WebP!")
    if total_orig_bytes > 0:
        print(f"📊 Total: {total_orig_bytes / 1024:.1f} KB → {total_webp_bytes / 1024:.1f} KB ({total_savings}% total reduction)")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Convert screenshots to optimized WebP images.")
    parser.add_argument("--input", "-i", default=DEFAULT_INPUT, help="Source screenshots folder")
    parser.add_argument("--output", "-o", default=DEFAULT_OUTPUT, help="Destination folder for WebP files")
    parser.add_argument("--quality", "-q", type=int, default=85, help="WebP quality (default: 85)")
    parser.add_argument("--method", "-m", type=int, default=6, help="WebP compression method 0-6 (default: 6)")

    args = parser.parse_args()
    convert_images(
        input_folder=args.input,
        output_folder=args.output,
        quality=args.quality,
        method=args.method
    )
