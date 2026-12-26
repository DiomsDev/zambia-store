from django.contrib import admin

from .models import (
    BlogPost, Color, Option, Order, OrderItem, Product, SupportTicket,
)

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


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "price", "weight_gsm", "is_published")
    list_filter = ("is_published",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ("colors", "sizes", "materials", "styles")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "customer_name", "phone", "status", "motivation", "total", "created_at"
    )
    list_filter = ("status", "motivation")
    search_fields = ("customer_name", "phone", "email")
    inlines = [OrderItemInline]
    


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
        