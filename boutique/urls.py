from django.urls import path

from . import checkout, designs, favorites, pages , relance, views

app_name = "boutique"

urlpatterns = [
    path("", views.product_list, name="product_list"),
    path("produit/<slug:slug>/", views.product_detail, name="product_detail"),
    path("panier/", views.cart_detail, name="cart_detail"),
    path("panier/ajouter/<slug:slug>/", views.cart_add, name="cart_add"),
    path("panier/modifier/", views.cart_update, name="cart_update"),
    path("commande/", checkout.checkout, name="checkout"),
    path("commande/<uuid:reference>/", checkout.order_detail, name="order_detail"),
    path("commande/<uuid:reference>/recu/", checkout.order_receipt, name="order_receipt"),
    path("sav/", pages.support, name="support"),
    path("blog/", pages.blog, name="blog"),
    path("suivi/", pages.tracking, name="tracking"),
    path("favoris/", favorites.favorite_list, name="favorite_list"),
    path("favoris/<slug:slug>/", favorites.toggle_favorite, name="toggle_favorite"),
    path("designs/", designs.designs, name="designs"),
    path("designs/favori/", designs.toggle_design, name="toggle_design"),
    path("panier/rappel/", relance.save_reminder, name="save_reminder"),
]