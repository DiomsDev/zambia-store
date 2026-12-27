import random

from django.shortcuts import redirect, render
from django.utils.safestring import mark_safe
from django.views.decorators.http import require_POST

# Centres d'intérêt : nom affiché et messages possibles.
THEMES = {
    "sport": ("Sport", ["JAMAIS FINI", "EN AVANT", "TOUT DONNER"]),
    "nature": ("Nature", ["TERRE MÈRE", "RACINES", "GRAND AIR"]),
    "musique": ("Musique", ["MONTE LE SON", "EN LIVE", "GROOVE"]),
    "tech": ("Tech", ["CODE & CAFÉ", "DEBUG MODE", "HELLO WORLD"]),
    "afrique": ("Afrique", ["BABI", "AKWABA", "FIERTÉ"]),
}
# (tee-shirt, motif, texte)
PALETTES = [
    ("#111111", "#ff6b00", "#ffffff"),
    ("#ffffff", "#0b7a4b", "#111111"),
    ("#1f4e5a", "#f2c14e", "#ffffff"),
    ("#f4ead5", "#b23a48", "#222222"),
    ("#2b2d6e", "#4cc9f0", "#ffffff"),
    ("#9caf88", "#3d2b1f", "#111111"),
]
SHIRT = ("M60 20L20 40 5 80 35 92 45 75V185H155V75L165 92 195 80 180 40 140 20"
         "Q100 45 60 20Z")


def motif(rng, color):
    kind = rng.choice(["cercles", "rayons", "triangles", "bandes"])
    count = rng.randint(3, 6)
    if kind == "cercles":
        return "".join(
            f'<circle cx="100" cy="95" r="{34 - i * 30 // count}" fill="none" '
            f'stroke="{color}" stroke-width="3"/>' for i in range(count))
    if kind == "rayons":
        return "".join(
            f'<rect x="98" y="60" width="4" height="22" fill="{color}" '
            f'transform="rotate({i * 360 // (count * 3)} 100 95)"/>' for i in range(count * 3)
        ) + f'<circle cx="100" cy="95" r="10" fill="{color}"/>'
    if kind == "triangles":
        return "".join(
            f'<path d="M100 {60 + i * 8}L{130 - i * 4} {120 - i * 3}H{70 + i * 4}Z" '
            f'fill="none" stroke="{color}" stroke-width="2.5"/>' for i in range(count))
    return "".join(
        f'<rect x="{rng.randint(62, 90)}" y="{62 + i * 11}" '
        f'width="{rng.randint(30, 50)}" height="6" rx="3" fill="{color}"/>'
        for i in range(count))


def build(key):
    """Reconstruit toujours le même dessin à partir de sa clé « thème-numéro »."""
    theme, _, number = key.partition("-")
    if theme not in THEMES or not number.isdecimal():
        return None
    rng = random.Random(key)
    name, words = THEMES[theme]
    shirt, accent, ink = rng.choice(PALETTES)
    word = rng.choice(words)
    svg = (
        f'<svg viewBox="0 0 200 200" class="w-100" role="img" aria-label="Design {name}">'
        f'<path d="{SHIRT}" fill="{shirt}" stroke="#999"/>{motif(rng, accent)}'
        f'<text x="100" y="148" text-anchor="middle" font-size="13" font-weight="bold" '
        f'font-family="Arial" fill="{ink}">{word.replace("&", "&amp;")}</text></svg>'
    )
    return {"key": key, "theme": name, "word": word, "svg": mark_safe(svg)}


def designs(request):
    if "gouts" in request.GET:
        request.session["themes"] = [t for t in request.GET.getlist("theme") if t in THEMES]
    chosen = request.session.get("themes", [])
    saved = [d for d in map(build, request.session.get("design_favs", [])) if d]
    pool = list(chosen or THEMES)
    # Les thèmes des favoris reviennent plus souvent.
    pool += [d["key"].split("-")[0] for d in saved if d["key"].split("-")[0] in pool]
    new = [build(f"{random.choice(pool)}-{random.randrange(10**6)}") for _ in range(6)]
    return render(request, "boutique/designs.html", {
        "themes": THEMES.items(), "chosen": chosen, "designs": new, "saved": saved,
    })


@require_POST
def toggle_design(request):
    key = request.POST.get("key", "")
    keys = request.session.get("design_favs", [])
    if key in keys:
        keys.remove(key)
    elif build(key):
        keys = (keys + [key])[-30:]
    request.session["design_favs"] = keys
    return redirect("boutique:designs")