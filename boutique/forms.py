from django import forms

from .models import Order, SupportTicket


class CheckoutForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = ["customer_name", "phone", "email", "motivation", "expectations"]
        labels = {
            "customer_name": "Nom complet",
            "phone": "Téléphone",
            "email": "E-mail (facultatif)",
            "motivation": "Pourquoi cet achat ?",
            "expectations": "Qu'attendez-vous de cet article ?",
        }
        widgets = {"expectations": forms.Textarea(attrs={"rows": 3})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for name, field in self.fields.items():
            css = "form-select" if name == "motivation" else "form-control"
            field.widget.attrs["class"] = css
            


class SupportForm(forms.ModelForm):
    class Meta:
        model = SupportTicket
        fields = ["name", "phone", "order_reference", "subject", "message"]
        widgets = {"message": forms.Textarea(attrs={"rows": 4})}


class TrackingForm(forms.Form):
    reference = forms.CharField(label="Référence (8 caractères)", min_length=8, max_length=8)
    phone = forms.CharField(label="Téléphone utilisé à la commande", max_length=20)            