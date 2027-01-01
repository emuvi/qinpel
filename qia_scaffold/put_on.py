"""Shared build and publication helper for Qinpel subprojects."""

import os
import shutil
from enum import Enum

import builder
import packer


class Mode(Enum):
    """Target environment used for builds and publications."""
    TEST = 0
    PROD = 1


class Kind(Enum):
    """Destination category inside the distribution folder."""
    APP = 0
    PUB = 1


def install(name: str, mode: Mode, kind: Kind):
    """Build and publish public/giz artifacts for a named Qinpel subproject."""
    qin_root = "../dist"
    destiny_root = f"{qin_root}/{'prod' if mode == Mode.PROD else 'test'}"
    builder.generate_and_build()
    packer.pack_browser("production" if mode == Mode.PROD else "development")
    print("Publishing...")
    if os.path.isdir("public"):
        destiny = f"{destiny_root}/{'pub' if kind == Kind.PUB else 'app'}/{name}"
        if os.path.isdir(destiny):
            shutil.rmtree(destiny)
        os.makedirs(os.path.dirname(destiny), exist_ok=True)
        shutil.copytree("./public", destiny)
        print(f"Published public folder to {destiny}")
    else:
        print("No public folder found to be published.")
    if os.path.isdir("giz"):
        destiny = f"{destiny_root}/giz/{name}"
        if os.path.isdir(destiny):
            shutil.rmtree(destiny)
        os.makedirs(os.path.dirname(destiny), exist_ok=True)
        shutil.copytree("./giz", destiny)
        print(f"Published giz folder to {destiny}")
    else:
        print("No giz folder found to be published.")
