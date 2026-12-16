/*
 * Storefront strings (index.html). The Arabic text lives in the HTML itself; this file adds
 * English and French for every data-i18n element, plus all three languages for texts that
 * the page script renders (keys starting with "js.").
 */
(function () {
    const { addStrings } = window.LR;

    addStrings('en', {
        'site.title': 'LeRoyale Needle – Custom embroidery with your name',
        'nav.home': 'Home', 'nav.products': 'Products', 'nav.heritage': 'Our heritage', 'nav.how': 'How to order', 'nav.contact': 'Contact us',
        'nav.order': 'Order now',

        'hero.welcome': 'Welcome',
        'hero.title': 'Luxury embroidery that carries your name',
        'hero.subtitle': 'We turn threads into unforgettable gifts',
        'hero.tagline': 'Inspired by Palestinian tatreez · Made with love for the whole family',
        'hero.lead': 'Graduation stoles, newborn sets, blankets, towels and robes, hoodies and gifts embroidered with your name — in Arabic or English lettering and in the design you love.',
        'hero.search.placeholder': 'Search for a product… e.g. graduation stole, blanket, robe',
        'hero.search.aria': 'Search for a product',
        'hero.search.btn': 'Search',
        'hero.browse': 'Browse products',
        'hero.instagram': 'Order via Instagram',

        'shop.title': 'Our products',
        'shop.subtitle': 'Every piece is embroidered with your name or the text of your choice · Prices in Canadian dollars (CAD), starting from the amount shown',
        'shop.search.placeholder': 'Search products… (stole, blanket, hoodie, Quran, towel…)',
        'shop.search.aria': 'Search products',
        'shop.clear.aria': 'Clear search',
        'shop.sort.aria': 'Sort products',
        'shop.sort.default': 'Sort: default',
        'shop.sort.asc': 'Price: low to high',
        'shop.sort.desc': 'Price: high to low',
        'shop.chips.aria': 'Product categories',
        'viewer.order': 'Order this product',

        'heritage.title': 'Our Palestinian roots',
        'heritage.text': 'Palestinian embroidery (tatreez) is an art centuries old, in which threads tell stories passed from mothers to daughters and from grandmothers to grandchildren. It was inscribed in 2021 on UNESCO’s Representative List of the Intangible Cultural Heritage of Humanity. We bring this heritage, together with a garden of roses, to pieces that tell your family’s story.',
        'heritage.1.title': 'Tatreez', 'heritage.1.text': 'Cross-stitch motifs and the eight-pointed star, carefully stitched.',
        'heritage.2.title': 'Olive branch', 'heritage.2.text': 'A symbol of peace, roots and the generations before us.',
        'heritage.3.title': 'Roses & jasmine', 'heritage.3.text': 'Love, family and the garden every home dreams of.',

        'how.title': 'How to order',
        'how.subtitle': 'Four simple steps and your gift is on its way',
        'how.1.title': 'Choose your product', 'how.1.text': 'Browse the categories or use the search, then press “Order”.',
        'how.2.title': 'Customize and send your request', 'how.2.text': 'Name or text, lettering, thread colour and your details. This is a request for review, not a payment.',
        'how.3.title': 'We review and approve', 'how.3.text': 'We review your order and set the final price; once approved, the payment link reaches you on WhatsApp.',
        'how.4.title': 'You pay, we embroider, we deliver', 'how.4.text': 'After the payment is confirmed we start embroidering and you follow your order step by step.',

        'about.title': 'About LeRoyale Needle',
        'about.h3': 'Made with love… embroidered with your name',
        'about.p1': 'We believe the most beautiful gift is the one that carries the name of someone you love. That is why we embroider every piece with care, with the name or phrase you choose, in Arabic or English lettering.',
        'about.p2': 'From graduation stoles and newborn sets to blankets, towels, robes and hoodies, we pay attention to the smallest details so you receive a piece that stays a keepsake for years.',

        'contact.title': 'Contact us',
        'contact.subtitle': 'Order on the website, or message us on Instagram',
        'contact.info': 'Contact information',
        'contact.ig': '📷 Instagram',
        'contact.web': '🌐 Website',
        'contact.order': '💬 To order',
        'contact.order.text': 'Send us a direct message (DM) on Instagram and we will reply.',
        'contact.ig.btn': 'Message us on Instagram',
        'custom.title': 'Custom request',
        'custom.text': 'Have a different design idea? Describe it and we will review it and reply with the price and details before any payment.',
        'custom.btn': 'Send a custom design request',
        'custom.hint': 'We review every order first; the payment link only reaches you after approval.',

        'footer.tagline': 'Made with love… for the whole family',
        'footer.about': 'Custom embroidery with your name for life’s most beautiful occasions. We turn threads into unforgettable gifts.',
        'footer.links': 'Quick links',
        'footer.cats': 'Categories',
        'footer.copy': '© 2026 LeRoyale Needle. All rights reserved.',

        'js.order': 'Order',
        'js.all': 'All',
        'js.no_results_title': 'No results found 🌸',
        'js.no_results_text': 'Try another word, or tell us what you are looking for and we will design it just for you.',
        'js.show_all': 'Show all products',
        'js.custom_design': 'Request a custom design',
        'js.no_results_info': 'No results',
        'js.matching': '{n} matching products',
        'js.total': '{n} products in {c} categories'
    });

    addStrings('fr', {
        'site.title': 'LeRoyale Needle – Broderie personnalisée à votre nom',
        'nav.home': 'Accueil', 'nav.products': 'Produits', 'nav.heritage': 'Notre héritage', 'nav.how': 'Comment commander', 'nav.contact': 'Nous joindre',
        'nav.order': 'Commander',

        'hero.welcome': 'Bienvenue',
        'hero.title': 'Une broderie raffinée qui porte votre nom',
        'hero.subtitle': 'Nous transformons des fils en cadeaux inoubliables',
        'hero.tagline': 'Inspiré du tatreez palestinien · Fait avec amour pour toute la famille',
        'hero.lead': 'Étoles de diplômé, ensembles naissance, couvertures, serviettes et peignoirs, sweats et cadeaux brodés à votre nom, en écriture arabe ou anglaise et selon le modèle de votre choix.',
        'hero.search.placeholder': 'Rechercher un produit… ex. : étole de diplômé, couverture, peignoir',
        'hero.search.aria': 'Rechercher un produit',
        'hero.search.btn': 'Rechercher',
        'hero.browse': 'Parcourir les produits',
        'hero.instagram': 'Commander via Instagram',

        'shop.title': 'Nos produits',
        'shop.subtitle': 'Chaque pièce est brodée à votre nom ou au texte de votre choix · Prix en dollars canadiens (CAD), à partir du montant indiqué',
        'shop.search.placeholder': 'Rechercher un produit… (étole, couverture, sweat, Coran, serviette…)',
        'shop.search.aria': 'Rechercher dans les produits',
        'shop.clear.aria': 'Effacer la recherche',
        'shop.sort.aria': 'Trier les produits',
        'shop.sort.default': 'Tri : par défaut',
        'shop.sort.asc': 'Prix : du plus bas au plus élevé',
        'shop.sort.desc': 'Prix : du plus élevé au plus bas',
        'shop.chips.aria': 'Catégories de produits',
        'viewer.order': 'Commander ce produit',

        'heritage.title': 'Nos racines palestiniennes',
        'heritage.text': 'La broderie palestinienne (tatreez) est un art vieux de plusieurs siècles : les fils y racontent des histoires transmises des mères aux filles et des grands-mères aux petits-enfants. Elle a été inscrite en 2021 sur la Liste représentative du patrimoine culturel immatériel de l’humanité de l’UNESCO. Nous apportons cet héritage, avec un jardin de roses, à des pièces qui racontent l’histoire de votre famille.',
        'heritage.1.title': 'Le tatreez', 'heritage.1.text': 'Motifs au point de croix et étoile à huit branches, brodés avec soin.',
        'heritage.2.title': 'Branche d’olivier', 'heritage.2.text': 'Symbole de paix, d’enracinement et des générations qui nous ont précédés.',
        'heritage.3.title': 'Roses et jasmin', 'heritage.3.text': 'L’amour, la famille et le jardin dont rêve chaque foyer.',

        'how.title': 'Comment commander ?',
        'how.subtitle': 'Quatre étapes simples et votre cadeau est en route',
        'how.1.title': 'Choisissez votre produit', 'how.1.text': 'Parcourez les catégories ou utilisez la recherche, puis appuyez sur « Commander ».',
        'how.2.title': 'Personnalisez et envoyez votre demande', 'how.2.text': 'Prénom ou texte, écriture, couleur du fil et vos coordonnées. Il s’agit d’une demande d’examen, pas d’un paiement.',
        'how.3.title': 'Nous examinons et approuvons', 'how.3.text': 'Nous examinons votre commande et fixons le prix final ; une fois approuvée, le lien de paiement vous parvient sur WhatsApp.',
        'how.4.title': 'Vous payez, nous brodons, nous livrons', 'how.4.text': 'Une fois le paiement confirmé, nous commençons la broderie et vous suivez votre commande étape par étape.',

        'about.title': 'À propos de LeRoyale Needle',
        'about.h3': 'Faite avec amour… brodée à votre nom',
        'about.p1': 'Nous croyons que le plus beau cadeau est celui qui porte le nom de quelqu’un que l’on aime. C’est pourquoi nous brodons chaque pièce avec soin, avec le prénom ou la phrase de votre choix, en écriture arabe ou anglaise.',
        'about.p2': 'Des étoles de diplômé et ensembles naissance aux couvertures, serviettes, peignoirs et sweats, nous soignons les moindres détails pour que vous receviez une pièce qui restera un souvenir pendant des années.',

        'contact.title': 'Nous joindre',
        'contact.subtitle': 'Commandez sur le site ou écrivez-nous sur Instagram',
        'contact.info': 'Coordonnées',
        'contact.ig': '📷 Instagram',
        'contact.web': '🌐 Site web',
        'contact.order': '💬 Pour commander',
        'contact.order.text': 'Envoyez-nous un message privé (DM) sur Instagram et nous vous répondrons.',
        'contact.ig.btn': 'Écrivez-nous sur Instagram',
        'custom.title': 'Demande personnalisée',
        'custom.text': 'Une autre idée de création ? Décrivez-la et nous l’examinerons, puis nous vous répondrons avec le prix et les détails avant tout paiement.',
        'custom.btn': 'Envoyer une demande de création',
        'custom.hint': 'Nous examinons chaque commande d’abord ; le lien de paiement ne vous parvient qu’après approbation.',

        'footer.tagline': 'Fait avec amour… pour toute la famille',
        'footer.about': 'Broderie personnalisée à votre nom pour les plus beaux moments de la vie. Nous transformons des fils en cadeaux inoubliables.',
        'footer.links': 'Liens rapides',
        'footer.cats': 'Catégories',
        'footer.copy': '© 2026 LeRoyale Needle. Tous droits réservés.',

        'js.order': 'Commander',
        'js.all': 'Tous',
        'js.no_results_title': 'Aucun résultat 🌸',
        'js.no_results_text': 'Essayez un autre mot, ou dites-nous ce que vous cherchez et nous le créerons rien que pour vous.',
        'js.show_all': 'Afficher tous les produits',
        'js.custom_design': 'Demander une création personnalisée',
        'js.no_results_info': 'Aucun résultat',
        'js.matching': '{n} produits correspondants',
        'js.total': '{n} produits dans {c} catégories'
    });

    // Texts rendered by the page script exist in Arabic here (the HTML cannot hold them).
    addStrings('ar', {
        'site.title': 'لوروايال نيدل – تطريز مخصص بالاسم | LeRoyale Needle',
        'js.order': 'اطلب',
        'js.all': 'الكل',
        'js.no_results_title': 'ما لقينا نتيجة 🌸',
        'js.no_results_text': 'جرّب كلمة ثانية، أو أخبرنا بما تبحث عنه ونصمّمه لك خصيصاً.',
        'js.show_all': 'عرض كل المنتجات',
        'js.custom_design': 'اطلب تصميماً خاصاً',
        'js.no_results_info': 'لا توجد نتائج',
        'js.matching': '{n} منتج مطابق',
        'js.total': '{n} منتج في {c} فئات'
    });
})();
