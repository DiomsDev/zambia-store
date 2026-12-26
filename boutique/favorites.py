from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .models import Product

SESSION_KEY = "favorites"


def favorite_list(request):
    ids = request.session.get(SESSION_KEY, [])
    products = Product.objects.filter(id__in=ids, is_published=True)
    return render(request, "boutique/favorites.html", {"products": products})


@require_POST
def toggle_favorite(request, slug):
    product = get_object_or_404(Product, slug=slug, is_published=True)
    ids = request.session.get(SESSION_KEY, [])
    if product.id in ids:
        ids.remove(product.id)
    else:
        ids.append(product.id)
    request.session[SESSION_KEY] = ids
    return redirect("boutique:favorite_list")