import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

source = Path("extension")
manifest = json.loads((source / "manifest.json").read_bytes())
dist = Path("dist")
dist.mkdir(exist_ok=True)


def package(suffix):
    path = dist / f"turing-eyes-{manifest['version']}{suffix}.zip"
    with ZipFile(path, "w", ZIP_DEFLATED) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2))
        archive.write("LICENSE")
        archive.write("ATTRIBUTION.md", "attribution.md")
        for pattern in ("licenses/*.txt", "*.js", "*.mjs", "*.html", "*.txt", "icons/*.png", "fonts/*.woff2"):
            for file in sorted(source.glob(pattern)):
                archive.write(file, file.relative_to(source))
    print(path)


package("")
manifest["permissions"].remove("offscreen")
manifest["background"] = {"scripts": ["engine.js", "background.js"]}
manifest["browser_specific_settings"] = {
    "gecko": {
        "id": "turing-eyes@micr.dev",
        "strict_min_version": "140.0",
        "data_collection_permissions": {
            "required": ["none"],
            "optional": ["websiteContent"],
        },
    },
}
package("-firefox")
