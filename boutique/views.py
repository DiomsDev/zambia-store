from django.contrib import messages
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .cart import Cart
from .models import Color, Option, Product


def product_list(request):
    products = Product.objects.filter(is_published=True)

    color = request.GET.get("color", "")
    if color.isdecimal():
        products = products.filter(colors__id=color, colors__is_validated=True)

    for param, field in (
        ("size", "sizes"),
        ("material", "materials"),
        ("style", "styles"),
    ):
        value = request.GET.get(param, "")
        if value.isdecimal():
            products = products.filter(**{f"{field}__id": value})

    context = {
        "products": products.distinct(),
        "colors": Color.objects.filter(is_validated=True),
        "sizes": Option.objects.filter(kind=Option.Kind.SIZE),
        "materials": Option.objects.filter(kind=Option.Kind.MATERIAL),
        "styles": Option.objects.filter(kind=Option.Kind.STYLE),
        "selected": request.GET,
    }
    return render(request, "boutique/product_list.html", context)


def product_detail(request, slug):
    product = get_object_or_404(Product, slug=slug, is_published=True)
    return render(request, "boutique/product_detail.html", {"product": product})


def _to_int(value, default=0):
    return int(value) if value and value.isdecimal() else default


def cart_detail(request):
    cart = Cart(request)
    context = {"items": cart.items(), "total": cart.total()}
    return render(request, "boutique/cart.html", context)


@require_POST
def cart_add(request, slug):
    product = get_object_or_404(Product, slug=slug, is_published=True)
    data = request.POST
    # Chaque choix doit appartenir au produit.
    color = get_object_or_404(product.published_colors(), id=_to_int(data.get("color")))
    size = get_object_or_404(product.sizes, id=_to_int(data.get("size")))
    material = get_object_or_404(product.materials, id=_to_int(data.get("material")))
    style = get_object_or_404(product.styles, id=_to_int(data.get("style")))

    Cart(request).add(
        product, color, size, material, style, _to_int(data.get("quantity"), 1)
    )
    messages.success(request, "Article ajouté au panier.")
    return redirect("boutique:cart_detail")


@require_POST
def cart_update(request):
    cart = Cart(request)
    key = request.POST.get("key", "")
    if "remove" in request.POST:
        cart.remove(key)
    else:
        cart.update(key, _to_int(request.POST.get("quantity"), 1))
    return redirect("boutique:cart_detail")