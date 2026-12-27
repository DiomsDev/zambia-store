"""Publication des produits dans les groupes de vente."""
import json
import os
from urllib.parse import quote, urlencode
from urllib.request import urlopen

SITE = "https://zambia-store-sandy.vercel.app"


def message(product):
    return (f"Nouveau chez ZAMBIA STORE : {product.name} à {product.price} FCFA.\n"
            f"{SITE}/produit/{product.slug}/")


def share_links(product):
    """Liens de partage manuel : on choisit ensuite le groupe."""
    url = f"{SITE}/produit/{product.slug}/"
    return (f"https://wa.me/?text={quote(message(product))}",
            f"https://www.facebook.com/sharer/sharer.php?u={quote(url, safe='')}")


def publish_to_telegram(product):
    """Publie dans le groupe Telegram. Renvoie (réussi, explication)."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat = os.environ.get("TELEGRAM_CHAT_ID")
    if not token or not chat:
        return False, "Telegram n'est pas configuré."

    image = product.image_url
    if image.lower().split("?")[0].endswith((".jpg", ".jpeg", ".png")):
        method, data = "sendPhoto", {"chat_id": chat, "photo": image, "caption": message(product)}
    else:
        method, data = "sendMessage", {"chat_id": chat, "text": message(product)}
    try:
        with urlopen(f"https://api.telegram.org/bot{token}/{method}",
                     urlencode(data).encode(), timeout=8) as response:
            ok = json.load(response).get("ok", False)
    except (OSError, ValueError):
        # Le détail n'est pas affiché : il pourrait contenir le jeton.
        return False, "Telegram a refusé ou n'a pas répondu."
    return ok, "Publié sur Telegram." if ok else "Telegram a refusé."