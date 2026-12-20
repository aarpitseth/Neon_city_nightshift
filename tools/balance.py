"""Report arcade weapon balance using the values in the browser game."""
from math import ceil, floor
from pathlib import Path
import re

GAME = Path(__file__).resolve().parents[1] / "dist" / "city.js"
NUMBERS = ("cap", "hit", "wait", "load")
BLOCK = GAME.read_text(encoding="utf-8").split("const arsenal=[", 1)[1].split("];", 1)[0]
WEAPONS = re.findall(r'\{name:"([^"]+)",([^}]+)\}', BLOCK)
assert len(WEAPONS) == 3, "Expected three configurable weapons"

def report():
    print(f"{'Weapon':<19} {'Shots':>5} {'Time*':>7} {'Full KOs/mag':>13}")
    for name, line in WEAPONS:
        stats = {key: float(re.search(rf"\b{key}:([\d.]+)", line)[1]) for key in NUMBERS}
        assert stats["cap"] > 0 and stats["hit"] > 0 and stats["wait"] > 0
        shots = ceil(100 / stats["hit"])
        reloads = floor((shots - 1) / stats["cap"])
        time = (shots - 1) * stats["wait"] + reloads * stats["load"]
        print(f"{name:<19} {shots:>5} {time:>6.2f}s {floor(stats['cap'] / shots):>13}")
    print("* Ideal time after first shot, assuming every shot hits a full-health bot in range.")

if __name__ == "__main__":
    report()

