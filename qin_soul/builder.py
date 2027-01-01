"""Install dependencies, generate source barrels, and compile TypeScript."""

import os


def install():
    """Install npm dependencies only when node_modules is absent."""
    print("Installing...")
    if not os.path.isdir("node_modules"):
        os.system("npm install --silent")


def generate():
    """Execute each source generator whose name starts with mk_."""
    print("Generating...")
    for path in os.listdir("."):
        if path.startswith("mk_") and path.endswith(".py"):
            with open(path) as file:
                exec(file.read(), globals())


def build():
    """Compile the project with the local TypeScript compiler."""
    print("Building...")
    os.system("npx tsc --pretty")


def generate_and_build():
    """Run the complete dependency, generation, and compilation sequence."""
    install()
    generate()
    build()


if __name__ == "__main__":
    generate_and_build()
