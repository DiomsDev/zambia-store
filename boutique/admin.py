from django.contrib import admin, messages
from django.utils.html import format_html

from .models import (
    BlogPost, Color, Option, Order, OrderItem, Product, ProductPhoto, SupportTicket,
)
from .relance import reminder_link
from .social import publish_to_telegram, share_links


@admin.register(Color)
class ColorAdmin(admin.ModelAdmin):
    list_display = ("commercial_name", "base_name", "hex_code", "is_validated")
    list_filter = ("is_validated", "base_name")
    search_fields = ("commercial_name", "base_name")
    actions = ["validate_colors", "unvalidate_colors"]

    @admin.action(description="Valider les noms sélectionnés")
    def validate_colors(self, request, queryset):
        queryset.update(is_validated=True)

    @admin.action(description="Retirer la validation")
    def unvalidate_colors(self, request, queryset):
        queryset.update(is_validated=False)


@admin.register(Option)
class OptionAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "position")
    list_filter = ("kind",)
    list_editable = ("position",)


class ProductPhotoInline(admin.TabularInline):
    model = ProductPhoto
    extra = 4


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "price", "weight_gsm", "is_published", "partager")
    list_filter = ("is_published",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ("colors", "sizes", "materials", "styles")
    inlines = [ProductPhotoInline]
    actions = ["publish_selected"]

    @admin.display(description="Partager")
    def partager(self, product):
        if not product.is_published:
            return "-"
        whatsapp, facebook = share_links(product)
        return format_html(
            '<a href="{}" target="_blank" rel="noopener">WhatsApp</a> · '
            '<a href="{}" target="_blank" rel="noopener">Facebook</a>', whatsapp, facebook)

    def _publish(self, request, product):
        ok, text = publish_to_telegram(product)
        messages.add_message(
            request, messages.SUCCESS if ok else messages.WARNING, f"{product.name} : {text}")

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        # Publication automatique dès qu'un article est mis en ligne.
        if obj.is_published and (not change or "is_published" in form.changed_data):
            self._publish(request, obj)

    @admin.action(description="Publier sur Telegram")
    def publish_selected(self, request, queryset):
        for product in queryset.filter(is_published=True):
            self._publish(request, product)



class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "customer_name", "phone", "status", "motivation", "total", "created_at", "relancer"
    )
    list_filter = ("status", "motivation")
    search_fields = ("customer_name", "phone", "email")
    inlines = [OrderItemInline]

    @admin.display(description="Relance")
    def relancer(self, order):
        if order.status != Order.Status.DRAFT:
            return "-"
        return format_html(
            '<a href="{}" target="_blank" rel="noopener">WhatsApp</a>', reminder_link(order))


@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = ("name", "phone", "subject", "status", "created_at")
    list_filter = ("status", "subject")
    list_editable = ("status",)
    search_fields = ("name", "phone", "order_reference")


@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    list_display = ("title", "cut", "color", "is_published")
    list_filter = ("cut", "is_published")