"""Generate src/all.ts from every public TypeScript export in src/."""

import os
import sys

search_for = ["export class ", "export abstract class ", "export type ", "export interface ",
              "export enum ", "export const ", "export function "]


def get_exported(line: str) -> str:
    """Return the exported symbol name from a TypeScript declaration line."""
    line = line.strip()
    for searching in search_for:
        if line.startswith(searching):
            start_at = -1
            for index in range(len(searching), len(line)):
                if start_at == -1:
                    if line[index] != ' ':
                        start_at = index
                else:
                    if line[index] in [' ', '<', '(', '{', '=']:
                        return line[start_at:index]
    return ""


def get_all(source: str) -> list[str]:
    """Return sorted barrel export lines discovered in one TypeScript source."""
    results: list[str] = []
    with open("src/" + source, "r") as file:
        for line in file.readlines():
            exported = get_exported(line)
            if exported:
                link = "./" + os.path.splitext(source)[0]
                results.append(
                    'export { ' + exported + ' } from "' + link + '";')
    return results


def mk_all():
    """Create src/all.ts when it exists, exporting all public symbols it finds."""
    if not os.path.exists('src/all.ts'):
        return
    founds: list[str] = []
    for source in os.listdir("src"):
        if source.endswith(".ts"):
            founds.extend(get_all(source))
    founds.sort()
    with open("src/all.ts", "w") as file:
        for found in founds:
            file.write(found)
            file.write("\n")


if __name__ == "__main__" or __name__ == "builder":
    mk_all()
