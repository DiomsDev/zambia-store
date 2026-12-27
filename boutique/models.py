import uuid

from django.core.validators import MinValueValidator
from django.db import models


class Color(models.Model):
    base_name = models.CharField("couleur de base", max_length=30)
    commercial_name = models.CharField("nom commercial", max_length=60, unique=True)
    hex_code = models.CharField("code couleur", max_length=7, default="#000000")
    is_validated = models.BooleanField("validé pour publication", default=False)

    def __str__(self):
        return self.commercial_name


class Option(models.Model):
    class Kind(models.TextChoices):
        SIZE = "size", "Taille"
        MATERIAL = "material", "Matière"
        STYLE = "style", "Style"

    kind = models.CharField("type", max_length=10, choices=Kind.choices)
    name = models.CharField("nom", max_length=30)
    position = models.PositiveSmallIntegerField("ordre", default=0)

    class Meta:
        ordering = ["kind", "position", "name"]
        constraints = [
            models.UniqueConstraint(fields=["kind", "name"], name="unique_option")
        ]

    def __str__(self):
        return f"{self.get_kind_display()} : {self.name}"


class Product(models.Model):
    name = models.CharField("nom", max_length=100)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    price = models.PositiveIntegerField("prix (FCFA)")
    weight_gsm = models.PositiveSmallIntegerField("grammage (g/m²)", default=180)
    image_url = models.URLField("image", blank=True)
    colors = models.ManyToManyField(Color, verbose_name="couleurs")
    sizes = models.ManyToManyField(
        Option, related_name="+", verbose_name="tailles",
        limit_choices_to={"kind": Option.Kind.SIZE},
    )
    materials = models.ManyToManyField(
        Option, related_name="+", verbose_name="matières",
        limit_choices_to={"kind": Option.Kind.MATERIAL},
    )
    styles = models.ManyToManyField(
        Option, related_name="+", verbose_name="styles",
        limit_choices_to={"kind": Option.Kind.STYLE},
    )
    is_published = models.BooleanField("publié", default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name

    def published_colors(self):
        return self.colors.filter(is_validated=True)


class Order(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Non finalisée"
        PENDING = "pending", "En attente de paiement"
        PAID = "paid", "Payée"
        PREPARING = "preparing", "En préparation"
        SHIPPED = "shipped", "Expédiée"
        DELIVERED = "delivered", "Livrée"

    class Motivation(models.TextChoices):
        GIFT = "gift", "Offrir un cadeau"
        STYLE = "style", "Me faire plaisir"
        WORK = "work", "Travail"
        EVENT = "event", "Événement"
        SPORT = "sport", "Sport"
        OTHER = "other", "Autre"

    reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    customer_name = models.CharField("client", max_length=100)
    phone = models.CharField("téléphone", max_length=20)
    email = models.EmailField(blank=True)
    motivation = models.CharField(max_length=10, choices=Motivation.choices)
    expectations = models.TextField("attentes", blank=True)
    status = models.CharField(
        "statut", max_length=10, choices=Status.choices, default=Status.DRAFT
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.customer_name} ({str(self.reference)[:8]})"

    @property
    def total(self):
        return sum(item.subtotal for item in self.items.all())


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    color = models.ForeignKey(Color, on_delete=models.PROTECT)
    size = models.ForeignKey(Option, related_name="+", on_delete=models.PROTECT)
    material = models.ForeignKey(Option, related_name="+", on_delete=models.PROTECT)
    style = models.ForeignKey(Option, related_name="+", on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(
        "quantité", default=1, validators=[MinValueValidator(1)]
    )
    unit_price = models.PositiveIntegerField("prix unitaire (FCFA)")

    def __str__(self):
        return f"{self.quantity} x {self.product}"

    @property
    def subtotal(self):
        return self.quantity * self.unit_price
    


class SupportTicket(models.Model):
    class Subject(models.TextChoices):
        ORDER = "order", "Ma commande"
        SIZE = "size", "Taille ou échange"
        QUALITY = "quality", "Qualité ou défaut"
        OTHER = "other", "Autre"

    class Status(models.TextChoices):
        NEW = "new", "Nouveau"
        IN_PROGRESS = "progress", "En cours"
        CLOSED = "closed", "Résolu"

    name = models.CharField("nom", max_length=100)
    phone = models.CharField("téléphone", max_length=20)
    order_reference = models.CharField("référence de commande", max_length=36, blank=True)
    subject = models.CharField("sujet", max_length=10, choices=Subject.choices)
    message = models.TextField()
    status = models.CharField(
        "statut", max_length=10, choices=Status.choices, default=Status.NEW
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_subject_display()} - {self.name}"


class BlogPost(models.Model):
    class Cut(models.TextChoices):
        CLASSIC = "classic", "Classique"
        OVERSIZE = "oversize", "Oversize"

    title = models.CharField("titre", max_length=120)
    cut = models.CharField("coupe", max_length=10, choices=Cut.choices)
    color = models.ForeignKey(
        Color, verbose_name="couleur unie", on_delete=models.PROTECT
    )
    content = models.TextField("contenu")
    image_url = models.URLField("image", blank=True)
    is_published = models.BooleanField("publié", default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title    
    
    
    
class ProductPhoto(models.Model):
    class Angle(models.IntegerChoices):
        FRONT = 1, "Face"
        RIGHT = 2, "Profil droit"
        BACK = 3, "Dos"
        LEFT = 4, "Profil gauche"
        FABRIC = 5, "Détail du tissu"

    product = models.ForeignKey(Product, related_name="photos", on_delete=models.CASCADE)
    angle = models.PositiveSmallIntegerField("angle", choices=Angle.choices)
    image_url = models.URLField("image")

    class Meta:
        ordering = ["angle"]

    def __str__(self):
        return f"{self.product} - {self.get_angle_display()}"    
    