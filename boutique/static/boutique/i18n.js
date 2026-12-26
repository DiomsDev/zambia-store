// Traduction de l'interface : le français est la langue source.
(function () {
  const WORDS = {
    "Nos tee-shirts": ["Our T-shirts", "Nuestras camisetas"],
    "Favoris": ["Favorites", "Favoritos"],
    "Suivi": ["Tracking", "Seguimiento"],
    "SAV": ["Support", "Atención al cliente"],
    "Panier": ["Cart", "Carrito"],
    "Couleur": ["Color", "Color"],
    "Taille": ["Size", "Talla"],
    "Matière": ["Material", "Material"],
    "Style": ["Style", "Estilo"],
    "Filtrer": ["Filter", "Filtrar"],
    "Voir": ["View", "Ver"],
    "Aucun article ne correspond à votre recherche.": ["No item matches your search.", "Ningún artículo coincide con su búsqueda."],
    "Grammage :": ["Fabric weight:", "Gramaje:"],
    "Quantité": ["Quantity", "Cantidad"],
    "Ajouter au panier": ["Add to cart", "Añadir al carrito"],
    "♥ Ajouter / retirer des favoris": ["♥ Add / remove favorite", "♥ Añadir / quitar favorito"],
    "Mon panier": ["My cart", "Mi carrito"],
    "Article ajouté au panier.": ["Item added to cart.", "Artículo añadido al carrito."],
    "Mettre à jour": ["Update", "Actualizar"],
    "Retirer": ["Remove", "Quitar"],
    "Votre panier est vide.": ["Your cart is empty.", "Su carrito está vacío."],
    "Total :": ["Total:", "Total:"],
    "Commander": ["Checkout", "Pedir"],
    "Continuer mes achats": ["Continue shopping", "Seguir comprando"],
    "Finaliser ma commande": ["Complete my order", "Finalizar mi pedido"],
    "Total à payer :": ["Total to pay:", "Total a pagar:"],
    "Nom complet": ["Full name", "Nombre completo"],
    "Téléphone": ["Phone", "Teléfono"],
    "E-mail (facultatif)": ["Email (optional)", "Correo (opcional)"],
    "Pourquoi cet achat ?": ["Why this purchase?", "¿Por qué esta compra?"],
    "Qu'attendez-vous de cet article ?": ["What do you expect from this item?", "¿Qué espera de este artículo?"],
    "Offrir un cadeau": ["A gift", "Un regalo"],
    "Me faire plaisir": ["Treat myself", "Darme un gusto"],
    "Travail": ["Work", "Trabajo"],
    "Événement": ["Event", "Evento"],
    "Sport": ["Sport", "Deporte"],
    "Autre": ["Other", "Otro"],
    "Confirmer la commande": ["Confirm order", "Confirmar pedido"],
    "Statut :": ["Status:", "Estado:"],
    "En attente de paiement": ["Awaiting payment", "Pendiente de pago"],
    "Instructions de paiement": ["Payment instructions", "Instrucciones de pago"],
    "Télécharger le reçu (PDF)": ["Download receipt (PDF)", "Descargar recibo (PDF)"],
    "Service après-vente": ["After-sales service", "Servicio posventa"],
    "Envoyer ma demande": ["Send my request", "Enviar mi solicitud"],
    "Nom :": ["Name:", "Nombre:"],
    "Téléphone :": ["Phone:", "Teléfono:"],
    "Sujet :": ["Subject:", "Asunto:"],
    "Référence de commande :": ["Order reference:", "Referencia del pedido:"],
    "Ma commande": ["My order", "Mi pedido"],
    "Taille ou échange": ["Size or exchange", "Talla o cambio"],
    "Qualité ou défaut": ["Quality or defect", "Calidad o defecto"],
    "Message :": ["Message:", "Mensaje:"],
    "Suivre ma commande": ["Track my order", "Seguir mi pedido"],
    "Référence (8 caractères) :": ["Reference (8 characters):", "Referencia (8 caracteres):"],
    "Téléphone utilisé à la commande :": ["Phone used for the order:", "Teléfono usado en el pedido:"],
    "Rechercher": ["Search", "Buscar"],
    "Mes favoris": ["My favorites", "Mis favoritos"],
    "Aucun favori pour le moment.": ["No favorites yet.", "Aún no hay favoritos."],
    "Le blog des tee-shirts unis": ["The plain T-shirt blog", "El blog de camisetas lisas"],
    "Tous": ["All", "Todos"],
    "Classique": ["Classic", "Clásico"],
    "Aucun article pour le moment.": ["No posts yet.", "Aún no hay artículos."],
    "▶ Musique": ["▶ Music", "▶ Música"],
    "⏸ Pause": ["⏸ Pause", "⏸ Pausa"],
        "Aperçu 3D": ["3D preview", "Vista 3D"],
    "Essayer sur ma photo": ["Try it on my photo", "Probar en mi foto"],
    "Faites glisser pour tourner le tee-shirt. Modèle indicatif.": ["Drag to rotate the T-shirt. Illustrative model.", "Arrastre para girar la camiseta. Modelo orientativo."],
    "Votre photo reste sur votre appareil. Faites glisser le tee-shirt pour le placer.": ["Your photo stays on your device. Drag the T-shirt into place.", "Su foto permanece en su dispositivo. Arrastre la camiseta para colocarla."],
  };
  const COLUMNS = { en: 0, es: 1 };
  const originals = new WeakMap();

  function currentLanguage() {
    try { return localStorage.getItem("lang") || "fr"; } catch (error) { return "fr"; }
  }

  function translate() {
    const lang = currentLanguage();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const source = originals.get(node) ?? node.nodeValue;
      const key = source.trim();
      if (!Object.hasOwn(WORDS, key)) continue;
      originals.set(node, source);
      const word = lang in COLUMNS ? WORDS[key][COLUMNS[lang]] : key;
      const value = source.replace(key, word);
      if (node.nodeValue !== value) node.nodeValue = value;
    }
    document.documentElement.lang = lang;
    const select = document.getElementById("language");
    if (select && select.value !== lang) select.value = lang;
  }

  document.addEventListener("change", (event) => {
    if (event.target.id !== "language") return;
    try { localStorage.setItem("lang", event.target.value); } catch (error) {}
    translate();
  });

  // Traduit aussi les pages chargées par Turbo et le bouton musique.
  new MutationObserver(translate).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  translate();
})();