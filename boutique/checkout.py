from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from .cart import Cart
from .forms import CheckoutForm
from .models import Order, OrderItem
from .relance import delete_drafts

CONGRATS = {
    Order.Motivation.GIFT: "Bravo ! Votre cadeau va faire plaisir.",
    Order.Motivation.STYLE: "Félicitations ! Vous méritez ce plaisir.",
    Order.Motivation.WORK: "Félicitations ! Vous serez élégant au travail.",
    Order.Motivation.EVENT: "Félicitations ! Vous êtes prêt pour votre événement.",
    Order.Motivation.SPORT: "Bravo ! Bel entraînement avec votre nouveau tee-shirt.",
    Order.Motivation.OTHER: "Félicitations pour votre achat !",
}


def checkout(request):
    cart = Cart(request)
    items = cart.items()
    if not items:
        return redirect("boutique:cart_detail")

    form = CheckoutForm(request.POST or None)
    if form.is_valid():
        with transaction.atomic():
            order = form.save(commit=False)
            order.status = Order.Status.PENDING
            order.save()
            delete_drafts(order.phone)
            for line in items:
                OrderItem.objects.create(
                    order=order,
                    product=line["product"],
                    color=line["color"],
                    size=line["size"],
                    material=line["material"],
                    style=line["style"],
                    quantity=line["quantity"],
                    unit_price=line["product"].price,
                )
        cart.clear()
        return redirect("boutique:order_detail", reference=order.reference)

    context = {"form": form, "items": items, "total": cart.total()}
    return render(request, "boutique/checkout.html", context)


def order_detail(request, reference):
    order = get_object_or_404(Order, reference=reference)
    context = {"order": order, "congrats": CONGRATS[order.motivation]}
    return render(request, "boutique/order_detail.html", context)


def order_receipt(request, reference):
    order = get_object_or_404(Order, reference=reference)
    short_ref = str(order.reference)[:8].upper()
    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="recu-{short_ref}.pdf"'

    pdf = canvas.Canvas(response, pagesize=A4)
    y = 800

    def line(text, size=11, step=20):
        nonlocal y
        if y < 60:
            pdf.showPage()
            y = 800
        pdf.setFont("Helvetica", size)
        pdf.drawString(50, y, text)
        y -= step

    line("ZAMBIA STORE - Reçu de commande", 16, 34)
    line(f"Commande : {short_ref}")
    line(f"Date : {order.created_at:%d/%m/%Y %H:%M}")
    line(f"Client : {order.customer_name} - {order.phone}")
    line(f"Statut : {order.get_status_display()}", step=30)
    for item in order.items.all():
        line(f"{item.quantity} x {item.product.name} : {item.subtotal} FCFA")
        line(
            f"{item.color} / {item.size.name} / {item.material.name} / {item.style.name}",
            9,
        )
    line(f"TOTAL : {order.total} FCFA", 14)
    pdf.save()
    return response