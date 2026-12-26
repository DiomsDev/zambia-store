from django.contrib import messages
from django.shortcuts import redirect, render

from .forms import SupportForm, TrackingForm
from .models import BlogPost, Order


def support(request):
    form = SupportForm(request.POST or None)
    if form.is_valid():
        ticket = form.save()
        messages.success(request, f"Demande n°{ticket.id} enregistrée.")
        return redirect("boutique:support")
    return render(request, "boutique/support.html", {"form": form})


def blog(request):
    posts = BlogPost.objects.filter(is_published=True).select_related("color")
    cut = request.GET.get("cut", "")
    if cut in BlogPost.Cut.values:
        posts = posts.filter(cut=cut)
    return render(request, "boutique/blog.html", {"posts": posts, "cut": cut})


def tracking(request):
    form = TrackingForm(request.POST or None)
    error = ""
    if form.is_valid():
        order = Order.objects.filter(
            reference__istartswith=form.cleaned_data["reference"],
            phone=form.cleaned_data["phone"],
        ).first()
        if order:
            return redirect("boutique:order_detail", reference=order.reference)
        error = "Aucune commande ne correspond."
    return render(request, "boutique/tracking.html", {"form": form, "error": error})