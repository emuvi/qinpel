"""Create the browser bundle with the project's Webpack configuration."""

import os


def pack_browser(mode: str):
    """Bundle the browser entry point for development or production mode."""
    print("Packing...")
    if not os.path.exists('webpack.config.js'):
        print("There is nothing to be packed.")
        return
    os.system(f"npx webpack build --no-stats --mode {mode}")


if __name__ == "__main__":
    pack_browser("development")
