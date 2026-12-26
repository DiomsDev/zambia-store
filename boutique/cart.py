from .models import Color, Option, Product

SESSION_KEY = "cart"
MAX_QUANTITY = 99


def _clamp(quantity):
    return max(1, min(quantity, MAX_QUANTITY))


class Cart:
    """Panier conservé dans la session : {clé_de_variante: quantité}."""

    def __init__(self, request):
        self.session = request.session
        self.data = self.session.get(SESSION_KEY, {})

    def _save(self):
        self.session[SESSION_KEY] = self.data
        self.session.modified = True

    def add(self, product, color, size, material, style, quantity=1):
        key = f"{product.id}-{color.id}-{size.id}-{material.id}-{style.id}"
        self.data[key] = _clamp(self.data.get(key, 0) + quantity)
        self._save()

    def update(self, key, quantity):
        if key in self.data:
            self.data[key] = _clamp(quantity)
            self._save()

    def remove(self, key):
        if self.data.pop(key, None) is not None:
            self._save()

    def clear(self):
        self.data = {}
        self._save()

    def items(self):
        lines = []
        for key, quantity in self.data.items():
            product_id, color_id, size_id, material_id, style_id = key.split("-")
            product = Product.objects.filter(id=product_id, is_published=True).first()
            color = Color.objects.filter(id=color_id, is_validated=True).first()
            options = Option.objects.in_bulk([size_id, material_id, style_id])
            if not product or not color or len(options) < 3:
                continue  # article retiré de la vente entre-temps
            lines.append({
                "key": key,
                "product": product,
                "color": color,
                "size": options[int(size_id)],
                "material": options[int(material_id)],
                "style": options[int(style_id)],
                "quantity": quantity,
                "subtotal": product.price * quantity,
            })
        return lines

    def total(self):
        return sum(line["subtotal"] for line in self.items())

    def __len__(self):
        return sum(self.data.values())