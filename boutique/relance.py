"""Relance des paniers non finalisés (avec l'accord du client)."""
import re
from urllib.parse import quote

from django.contrib import messages
from django.db import transaction
from django.shortcuts import redirect
from django.views.decorators.http import require_POST

from .cart import Cart
from .models import Order, OrderItem

SITE = "https://zambia-store-sandy.vercel.app"


def wa_number(phone):
    """Numéro au format WhatsApp ; 225 est ajouté aux numéros ivoiriens."""
    digits = re.sub(r"\D", "", phone).removeprefix("00")
    return "225" + digits if len(digits) == 10 else digits


def delete_drafts(phone):
    """Supprime les paniers en attente de relance liés à ce numéro."""
    for draft in Order.objects.filter(status=Order.Status.DRAFT):
        if wa_number(draft.phone) == wa_number(phone):
            draft.delete()


def reminder_link(order):
    lines = ", ".join(f"{i.quantity} x {i.product.name}" for i in order.items.all())
    text = (f"Bonjour {order.customer_name}, votre panier ZAMBIA STORE vous attend : "
            f"{lines} ({order.total} FCFA). Finalisez ici : {SITE}/panier/")
    return f"https://wa.me/{wa_number(order.phone)}?text={quote(text)}"


@require_POST
def save_reminder(request):
    items = Cart(request).items()
    name = request.POST.get("name", "").strip()[:100]
    phone = request.POST.get("phone", "").strip()[:20]
    if not items:
        return redirect("boutique:cart_detail")
    if not name or not 8 <= len(wa_number(phone)) <= 15 or not request.POST.get("consent"):
        messages.error(request, "Indiquez votre nom, un numéro valide et cochez la case.")
        return redirect("boutique:cart_detail")

    with transaction.atomic():
        delete_drafts(phone)
        order = Order.objects.create(
            customer_name=name, phone=phone,
            motivation=Order.Motivation.OTHER, status=Order.Status.DRAFT,
        )
        for line in items:
            OrderItem.objects.create(
                order=order, product=line["product"], color=line["color"],
                size=line["size"], material=line["material"], style=line["style"],
                quantity=line["quantity"], unit_price=line["product"].price,
            )
    messages.success(request, "C'est noté : nous pourrons vous rappeler sur WhatsApp.")
    return redirect("boutique:cart_detail")