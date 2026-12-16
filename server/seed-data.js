/*
 * LeRoyale Needle – STARTING catalog.
 *
 * This file is only used ONCE: the first time the server starts with an empty database it copies
 * these categories, products and customization fields into the database. After that the
 * owner edits everything from the admin dashboard (/admin) and this file is no longer read.
 * (To start over, delete data/leroyale.db before starting the server.)
 *
 * Languages: ar (name/desc), en (en/descEn), fr (fr/descFr). Prices are CAD "starting from".
 * Photos for these starting products live in images/<id>.jpg.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.LR_CATALOG = factory();
})(this, function () {
    const LANGS = ['ar', 'en', 'fr'];

    const CATEGORIES = [
        { id: 'grad',    ar: 'أوشحة التخرج',  en: 'Graduation stoles',     fr: 'Étoles de diplômé' },
        { id: 'newborn', ar: 'طقم المواليد',   en: 'Newborn sets',          fr: 'Ensembles naissance' },
        { id: 'blanket', ar: 'بطانيات',        en: 'Blankets',              fr: 'Couvertures' },
        { id: 'towel',   ar: 'مناشف وأرواب',   en: 'Towels & robes',        fr: 'Serviettes et peignoirs' },
        { id: 'wear',    ar: 'ملابس وقبعات',   en: 'Clothing & hats',       fr: 'Vêtements et bonnets' },
        { id: 'gift',    ar: 'مصاحف وهدايا',   en: 'Quran covers & gifts',  fr: 'Corans et cadeaux' }
    ];

    // Prices are "starting from" in CAD. Edit names / descriptions / prices here.
    const PRODUCTS = [
        // أوشحة التخرج
        { id: 'grad-1', cat: 'grad', price: 35, tags: 'graduation stole sash doctor medicine طب دكتور diplôme',
          name: 'وشاح تخرج أسود بتطريز ذهبي', desc: 'ساتان أسود بحافة ذهبية وشرّابة، مع الاسم والسنة والتخصص.',
          en: 'Black graduation stole, gold embroidery', descEn: 'Black satin with gold piping and a tassel, embroidered with name, year and major.',
          fr: 'Étole de diplômé noire, broderie dorée', descFr: 'Satin noir avec liseré doré et pompon, brodé du nom, de l’année et de la spécialité.' },
        { id: 'grad-2', cat: 'grad', price: 38, tags: 'graduation stole university college logo جامعة شعار université',
          name: 'وشاح تخرج بشعار الجامعة', desc: 'الاسم والسنة وشعار الجامعة بخيط ذهبي أو فضي.',
          en: 'Graduation stole with university logo', descEn: 'Name, year and university logo in gold or silver thread.',
          fr: 'Étole de diplômé avec logo de l’université', descFr: 'Nom, année et logo de l’université en fil doré ou argenté.' },
        { id: 'grad-3', cat: 'grad', price: 42, tags: 'graduation stole flag علم drapeau',
          name: 'وشاح تخرج بتطريز العلم', desc: 'علم بلدك على جانب الوشاح مع الاسم والتخصص.',
          en: 'Graduation stole with flag embroidery', descEn: 'Your country’s flag on the side of the stole, with name and major.',
          fr: 'Étole de diplômé avec drapeau brodé', descFr: 'Le drapeau de votre pays sur le côté de l’étole, avec le nom et la spécialité.' },
        { id: 'grad-4', cat: 'grad', price: 48, tags: 'graduation stole velvet فاخر velours',
          name: 'وشاح تخرج مخمل فاخر', desc: 'مخمل أسود بحافة ذهبية وشرّابات، تطريز بالاسم والتخصص.',
          en: 'Luxury velvet graduation stole', descEn: 'Black velvet with gold piping and tassels, embroidered with name and major.',
          fr: 'Étole de diplômé luxueuse en velours', descFr: 'Velours noir avec liseré doré et pompons, brodé du nom et de la spécialité.' },
        { id: 'grad-5', cat: 'grad', price: 42, tags: 'graduation stole white satin flag map أبيض أعلام خريطة blanc',
          name: 'وشاح تخرج أبيض ساتان بالأعلام', desc: 'ساتان أبيض مع خريطة وعلم بلدك وشرّابات فضية.',
          en: 'White satin stole with flags', descEn: 'White satin with a map and flag of your country and silver tassels.',
          fr: 'Étole en satin blanc avec drapeaux', descFr: 'Satin blanc avec carte et drapeau de votre pays et pompons argentés.' },
        { id: 'grad-6', cat: 'grad', price: 52, tags: 'graduation stole cap hat set قبعة طقم toque',
          name: 'وشاح + قبعة تخرج مطرزة', desc: 'طقم وشاح وقبعة تخرج بنفس الاسم والسنة.',
          en: 'Embroidered stole + graduation cap set', descEn: 'A stole and graduation cap with the same name and year.',
          fr: 'Ensemble étole + toque de diplômé brodés', descFr: 'Une étole et une toque de diplômé avec le même nom et la même année.' },
        { id: 'grad-7', cat: 'grad', price: 42, tags: 'graduation stole palestine map فلسطين خريطة علم carte',
          name: 'وشاح تخرج بخريطة فلسطين', desc: 'خريطة فلسطين مع العلم وتطريز الاسم بالخط العربي.',
          en: 'Graduation stole with Palestine map', descEn: 'Map of Palestine with the flag and your name in Arabic calligraphy.',
          fr: 'Étole de diplômé avec carte de la Palestine', descFr: 'Carte de la Palestine avec le drapeau et votre nom en calligraphie arabe.' },
        { id: 'grad-8', cat: 'grad', price: 45, tags: 'graduation stole flag colors ألوان علم couleurs drapeau',
          name: 'وشاح تخرج بألوان العلم', desc: 'وشاح بألوان علم بلدك مع الاسم والسنة بالذهبي.',
          en: 'Graduation stole in flag colours', descEn: 'A stole in your country’s flag colours with name and year in gold.',
          fr: 'Étole de diplômé aux couleurs du drapeau', descFr: 'Une étole aux couleurs du drapeau de votre pays, nom et année en doré.' },
        { id: 'grad-9', cat: 'grad', price: 55, tags: 'graduation teddy bear stole دب دبدوب هدية ours peluche',
          name: 'دبدوب التخرج مع وشاح', desc: 'دبدوب بقبعة تخرج مطرزة ومعه وشاح بنفس الاسم، هدية مميزة.',
          en: 'Graduation teddy bear with stole', descEn: 'A teddy bear with an embroidered graduation cap plus a stole with the same name — a special gift.',
          fr: 'Ours en peluche diplômé avec étole', descFr: 'Un ours en peluche avec toque brodée et une étole au même nom, un cadeau original.' },
        { id: 'grad-10', cat: 'grad', price: 38, tags: 'graduation stole burgundy dua دعاء آية بوردي bordeaux invocation',
          name: 'وشاح تخرج بوردي بدعاء', desc: 'ساتان بوردي مع آية أو دعاء واسمك بالخط العربي.',
          en: 'Burgundy stole with a dua', descEn: 'Burgundy satin with a Quran verse or dua and your name in Arabic calligraphy.',
          fr: 'Étole bordeaux avec invocation', descFr: 'Satin bordeaux avec un verset ou une invocation et votre nom en calligraphie arabe.' },
        { id: 'grad-11', cat: 'grad', price: 48, tags: 'graduation stole velvet gold piping velours',
          name: 'وشاح تخرج مخمل بحافة ذهبية', desc: 'مخمل أسود بتطريز عربي أو إنجليزي وشعار الجامعة.',
          en: 'Velvet stole with gold piping', descEn: 'Black velvet with Arabic or English embroidery and the university logo.',
          fr: 'Étole en velours avec liseré doré', descFr: 'Velours noir brodé en arabe ou en anglais avec le logo de l’université.' },
        { id: 'grad-12', cat: 'grad', price: 38, tags: 'graduation stole pharmacy nursing صيدلة تمريض pharmacie infirmier santé',
          name: 'وشاح تخرج للتخصصات الصحية', desc: 'تطريز رمز التخصص (صيدلة، تمريض، طب…) مع الاسم والسنة.',
          en: 'Health-sciences graduation stole', descEn: 'Embroidered specialty symbol (pharmacy, nursing, medicine…) with name and year.',
          fr: 'Étole de diplômé en sciences de la santé', descFr: 'Symbole de la spécialité brodé (pharmacie, soins infirmiers, médecine…) avec nom et année.' },

        // طقم المواليد
        { id: 'newborn-1', cat: 'newborn', price: 95, tags: 'baby newborn set blanket bib laurel مولود طقم بيبي bébé naissance couronne',
          name: 'طقم مواليد بإكليل الزيتون', desc: 'بطانية ومريول وبدلة وقبعة مطرزة بإكليل زيتون واسم المولود.',
          en: 'Newborn set with olive wreath', descEn: 'Blanket, bib, bodysuit and hat embroidered with an olive wreath and the baby’s name.',
          fr: 'Ensemble naissance avec couronne d’olivier', descFr: 'Couverture, bavoir, body et bonnet brodés d’une couronne d’olivier et du prénom du bébé.' },
        { id: 'newborn-2', cat: 'newborn', price: 99, tags: 'baby newborn set blue floral مولود زهور أزرق bébé fleurs bleu',
          name: 'طقم مواليد بزهور زرقاء', desc: 'بطانية وقبعة ومريول وبدلة وقفازات بتطريز زهور أنيق.',
          en: 'Newborn set with blue flowers', descEn: 'Blanket, hat, bib, bodysuit and mittens with elegant floral embroidery.',
          fr: 'Ensemble naissance aux fleurs bleues', descFr: 'Couverture, bonnet, bavoir, body et moufles avec une élégante broderie florale.' },
        { id: 'newborn-3', cat: 'newborn', price: 89, tags: 'baby newborn set gold laurel مولود ذهبي bébé doré',
          name: 'طقم مولود بإكليل ذهبي', desc: 'بدلة وقبعة وبطانية بإكليل ذهبي واسم بالخط العربي.',
          en: 'Newborn set with golden wreath', descEn: 'Bodysuit, hat and blanket with a golden wreath and a name in Arabic calligraphy.',
          fr: 'Ensemble naissance avec couronne dorée', descFr: 'Body, bonnet et couverture avec une couronne dorée et un prénom en calligraphie arabe.' },
        { id: 'newborn-4', cat: 'newborn', price: 49, tags: 'baby first ramadan bib bodysuit رمضان فانوس premier ramadan lanterne',
          name: 'طقم «رمضاني الأول»', desc: 'بدلة ومريول مطرزان بعبارة رمضاني الأول وفانوس ومسجد.',
          en: '"My first Ramadan" set', descEn: 'Bodysuit and bib embroidered with “My first Ramadan”, a lantern and a mosque.',
          fr: 'Ensemble « Mon premier Ramadan »', descFr: 'Body et bavoir brodés de « Mon premier Ramadan », d’une lanterne et d’une mosquée.' },
        { id: 'newborn-5', cat: 'newborn', price: 79, tags: 'baby girl set butterfly flowers hat mittens فراشات ورد بنت bébé fille papillons',
          name: 'طقم مولودة بالفراشات والورود', desc: 'قبعة وقفازات وبدلة باسم المولودة وفراشات وورود.',
          en: 'Newborn girl set with butterflies & roses', descEn: 'Hat, mittens and bodysuit with the baby’s name, butterflies and roses.',
          fr: 'Ensemble bébé fille papillons et roses', descFr: 'Bonnet, moufles et body avec le prénom de la petite, des papillons et des roses.' },

        // بطانيات
        { id: 'blanket-1', cat: 'blanket', price: 55, tags: 'baby blanket pink fleece name وردي بنت couverture rose',
          name: 'بطانية ناعمة وردية بالاسم', desc: 'بطانية فليس ناعمة مطرزة باسم طفلك بالخط العربي أو الإنجليزي.',
          en: 'Soft pink blanket with name', descEn: 'Soft fleece blanket embroidered with your child’s name in Arabic or English.',
          fr: 'Couverture rose douce avec prénom', descFr: 'Couverture douce en polaire brodée du prénom de votre enfant en arabe ou en anglais.' },
        { id: 'blanket-2', cat: 'blanket', price: 55, tags: 'baby blanket blue boy name أزرق ولد couverture bleu',
          name: 'بطانية زرقاء للمولود', desc: 'بطانية ناعمة بنقش بارز واسم بالخط العربي.',
          en: 'Blue newborn blanket', descEn: 'Soft blanket with embossed pattern and a name in Arabic calligraphy.',
          fr: 'Couverture bleue pour nouveau-né', descFr: 'Couverture douce à motif en relief et prénom en calligraphie arabe.' },
        { id: 'blanket-3', cat: 'blanket', price: 55, tags: 'blanket navy gray name كحلي رمادي couverture gris marine',
          name: 'بطانية بالاسم بألوان متعددة', desc: 'كحلي أو رمادي أو غيرهما، والاسم بخيط بلون تختاره.',
          en: 'Name blanket, choice of colours', descEn: 'Navy, grey or other colours, with the name in the thread colour you choose.',
          fr: 'Couverture personnalisée, plusieurs couleurs', descFr: 'Bleu marine, gris ou autres, avec le prénom dans la couleur de fil de votre choix.' },
        { id: 'blanket-4', cat: 'blanket', price: 59, tags: 'blanket pink butterfly فراشات couverture papillons',
          name: 'بطانية وردية بالفراشات', desc: 'بطانية وردية باسم الطفلة وفراشات مطرزة.',
          en: 'Pink blanket with butterflies', descEn: 'Pink blanket with your little girl’s name and embroidered butterflies.',
          fr: 'Couverture rose aux papillons', descFr: 'Couverture rose avec le prénom de votre petite fille et des papillons brodés.' },
        { id: 'blanket-5', cat: 'blanket', price: 65, tags: 'baby blanket patchwork minky blue crown تاج مينكي couronne',
          name: 'بطانية باتشورك للمولود', desc: 'قطع مينكي أزرق وأبيض باسم بالعربي والإنجليزي مع تاج.',
          en: 'Patchwork baby blanket', descEn: 'Blue and white minky patches with a name in Arabic and English and a crown.',
          fr: 'Couverture patchwork pour bébé', descFr: 'Carrés de minky bleus et blancs avec un prénom en arabe et en anglais et une couronne.' },
        { id: 'blanket-6', cat: 'blanket', price: 65, tags: 'baby blanket patchwork crown name couronne',
          name: 'بطانية باتشورك بالتاج', desc: 'بطانية مينكي مع اسم بالعربي والإنجليزي وتاج صغير.',
          en: 'Patchwork blanket with crown', descEn: 'Minky blanket with a name in Arabic and English and a small crown.',
          fr: 'Couverture patchwork avec couronne', descFr: 'Couverture en minky avec un prénom en arabe et en anglais et une petite couronne.' },
        { id: 'blanket-7', cat: 'blanket', price: 65, tags: 'baby blanket white minky butterfly roses فراشة ورد أبيض blanc papillon',
          name: 'بطانية مينكي بيضاء بالفراشة', desc: 'مينكي أبيض باسم بالخط العربي وفراشة وورود.',
          en: 'White minky blanket with butterfly', descEn: 'White minky with a name in Arabic calligraphy, a butterfly and roses.',
          fr: 'Couverture minky blanche au papillon', descFr: 'Minky blanc avec un prénom en calligraphie arabe, un papillon et des roses.' },
        { id: 'blanket-8', cat: 'blanket', price: 69, tags: 'baby blanket hat set white name قبعة bonnet ensemble',
          name: 'بطانية وقبعة بالاسم', desc: 'بطانية بيضاء وقبعة مطرزتان باسم المولود.',
          en: 'Blanket & hat set with name', descEn: 'A white blanket and hat embroidered with the baby’s name.',
          fr: 'Ensemble couverture et bonnet personnalisés', descFr: 'Une couverture blanche et un bonnet brodés du prénom du bébé.' },

        // مناشف وأرواب
        { id: 'towel-1', cat: 'towel', price: 22, tags: 'towel names cotton منشفة مناشف serviette',
          name: 'مناشف بالاسم', desc: 'مناشف قطنية بيضاء مطرزة بالاسم، بألوان خيط متعددة.',
          en: 'Towels with names', descEn: 'White cotton towels embroidered with names, in many thread colours.',
          fr: 'Serviettes personnalisées', descFr: 'Serviettes en coton blanc brodées de prénoms, en plusieurs couleurs de fil.' },
        { id: 'towel-2', cat: 'towel', price: 69, tags: 'bathrobe robe crown name روب بشكير peignoir couronne',
          name: 'روب حمّام بالاسم والتاج', desc: 'روب قطن أبيض مطرز على الظهر بالاسم وتاج.',
          en: 'Bathrobe with name & crown', descEn: 'White cotton robe embroidered on the back with a name and a crown.',
          fr: 'Peignoir avec prénom et couronne', descFr: 'Peignoir en coton blanc brodé dans le dos d’un prénom et d’une couronne.' },
        { id: 'towel-3', cat: 'towel', price: 24, tags: 'hand towel gold name arabic منشفة يد serviette de toilette',
          name: 'منشفة يد بالاسم', desc: 'منشفة يد قطنية بتطريز ذهبي باسمك بالخط العربي.',
          en: 'Hand towel with name', descEn: 'Cotton hand towel with gold embroidery of your name in Arabic calligraphy.',
          fr: 'Serviette de toilette avec prénom', descFr: 'Serviette de toilette en coton avec votre prénom brodé en doré, en calligraphie arabe.' },
        { id: 'towel-4', cat: 'towel', price: 85, tags: 'robe towel set crown gold name طقم روب peignoir ensemble',
          name: 'روب ومنشفة بالاسم والتاج', desc: 'طقم روب ومنشفة مطرزين باسم واحد وتاج ذهبي.',
          en: 'Robe & towel set with crown', descEn: 'A robe and towel set embroidered with one name and a golden crown.',
          fr: 'Ensemble peignoir et serviette avec couronne', descFr: 'Un ensemble peignoir et serviette brodés d’un même prénom et d’une couronne dorée.' },

        // ملابس وقبعات
        { id: 'wear-1', cat: 'wear', price: 35, tags: 'scarf winter name flower سكارف شال écharpe hiver',
          name: 'وشاح شتوي بالاسم', desc: 'وشاح أبيض ناعم بأطراف مهدّبة وتطريز الاسم مع وردة.',
          en: 'Winter scarf with name', descEn: 'Soft white scarf with fringes, embroidered with a name and a flower.',
          fr: 'Écharpe d’hiver avec prénom', descFr: 'Écharpe blanche douce à franges, brodée d’un prénom et d’une fleur.' },
        { id: 'wear-2', cat: 'wear', price: 29, tags: 'winter hat beanie palestine flag name قبعة طاقية شتاء bonnet tuque',
          name: 'قبعة شتوية بالاسم', desc: 'قبعة صوف بالاسم، ويمكن إضافة علم فلسطين.',
          en: 'Winter hat with name', descEn: 'Knitted hat with your name; a Palestine flag can be added.',
          fr: 'Bonnet d’hiver avec prénom', descFr: 'Bonnet en tricot avec votre prénom ; un drapeau palestinien peut être ajouté.' },
        { id: 'wear-3', cat: 'wear', price: 49, tags: 'tshirt photo embroidery family dad baba تيشيرت صورة بابا t-shirt papa',
          name: 'تيشيرت بتطريز صورة العائلة', desc: 'حوّل صورتك المفضلة إلى تطريز على تيشيرت أبيض.',
          en: 'T-shirt with family photo embroidery', descEn: 'Turn your favourite photo into embroidery on a white T-shirt.',
          fr: 'T-shirt avec photo de famille brodée', descFr: 'Transformez votre photo préférée en broderie sur un T-shirt blanc.' },
        { id: 'wear-4', cat: 'wear', price: 65, tags: 'hoodie arabic calligraphy city name flowers هودي دمشق sweat capuche',
          name: 'هودي باسم المدينة أو الاسم', desc: 'هودي بتطريز كلمة بالخط العربي مع زهور صغيرة.',
          en: 'Hoodie with a name or city in calligraphy', descEn: 'A hoodie with a word embroidered in Arabic calligraphy and small flowers.',
          fr: 'Sweat à capuche avec nom ou ville en calligraphie', descFr: 'Un sweat à capuche avec un mot brodé en calligraphie arabe et de petites fleurs.' },
        { id: 'wear-5', cat: 'wear', price: 59, tags: 'sweatshirt watermelon palestine keffiyeh map بطيخ فلسطين كوفية pastèque keffieh',
          name: 'سويت شيرت بتطريز البطيخ', desc: 'تطريز خريطة وبطيخة وكوفية بألوان العلم الفلسطيني.',
          en: 'Watermelon embroidery sweatshirt', descEn: 'Embroidered map, watermelon and keffiyeh in the colours of the Palestinian flag.',
          fr: 'Sweat brodé pastèque', descFr: 'Carte, pastèque et keffieh brodés aux couleurs du drapeau palestinien.' },
        { id: 'wear-6', cat: 'wear', price: 65, tags: 'hoodie map country arabic name خريطة هودي carte pays sweat',
          name: 'هودي بخريطة واسم البلد', desc: 'تطريز الخريطة واسم البلد بالخط العربي، مع اسمك إن أردت.',
          en: 'Hoodie with country map & name', descEn: 'Map and country name embroidered in Arabic calligraphy, plus your name if you like.',
          fr: 'Sweat à capuche avec carte et nom du pays', descFr: 'Carte et nom du pays brodés en calligraphie arabe, avec votre prénom si vous le souhaitez.' },
        { id: 'wear-7', cat: 'wear', price: 42, tags: 'hoodie baby bear mama kids mommy ماما دب هودي أطفال ourson maman enfants',
          name: 'هودي «بيبي بير» بالاسم', desc: 'هودي للصغار وللأم بتطريز دب وعبارة وسنة.',
          en: '"Baby bear" hoodie with name', descEn: 'Hoodies for kids and mums with a bear, a phrase and a year embroidered.',
          fr: 'Sweat « Baby Bear » personnalisé', descFr: 'Sweats pour enfants et mamans avec un ourson, une phrase et une année brodés.' },
        { id: 'wear-8', cat: 'wear', price: 110, tags: 'couple hoodies heart matching كابل هودي قلب duo coeur',
          name: 'هودي الكابل (حبيبين)', desc: 'هودي أسود وآخر أبيض بتطريز قلب، السعر للاثنين.',
          en: 'Couple hoodies (pair)', descEn: 'One black and one white hoodie with an embroidered heart; the price is for both.',
          fr: 'Sweats à capuche en duo', descFr: 'Un sweat noir et un blanc avec un cœur brodé ; le prix est pour les deux.' },
        { id: 'wear-9', cat: 'wear', price: 79, tags: 'kids dress ribbon bow embroidered فستان شريطة طفلة robe enfant ruban',
          name: 'فستان أطفال بشريطة مطرزة', desc: 'فستان تول أبيض بشريطة كبيرة مطرزة بالاسم أو الدعاء.',
          en: 'Kids dress with embroidered ribbon', descEn: 'White tulle dress with a large ribbon embroidered with a name or a dua.',
          fr: 'Robe d’enfant avec ruban brodé', descFr: 'Robe en tulle blanc avec un grand ruban brodé d’un prénom ou d’une invocation.' },

        // مصاحف وهدايا
        { id: 'gift-1', cat: 'gift', price: 39, tags: 'quran cover velvet black crown gold مصحف غلاف قرآن coran étui velours noir',
          name: 'غلاف مصحف مخمل أسود بالتاج', desc: 'مخمل أسود بتطريز ذهبي للاسم مع تاج وشريطة ساتان.',
          en: 'Black velvet Quran cover with crown', descEn: 'Black velvet with gold embroidery of the name, a crown and a satin ribbon.',
          fr: 'Étui de Coran en velours noir avec couronne', descFr: 'Velours noir avec prénom brodé en doré, couronne et ruban de satin.' },
        { id: 'gift-2', cat: 'gift', price: 39, tags: 'quran cover velvet red gold مصحف غلاف قرآن أحمر coran étui velours rouge',
          name: 'غلاف مصحف مخمل أحمر', desc: 'مخمل أحمر بزوايا ذهبية واسم بخط الثلث الذهبي.',
          en: 'Red velvet Quran cover', descEn: 'Red velvet with gold corners and a name in golden thuluth calligraphy.',
          fr: 'Étui de Coran en velours rouge', descFr: 'Velours rouge avec coins dorés et prénom en calligraphie thuluth dorée.' },
        { id: 'gift-3', cat: 'gift', price: 59, tags: 'quran cover green ramadan crescent decoration مصحف هلال رمضان زينة coran vert croissant',
          name: 'مصحف مخمل أخضر وهلال رمضان', desc: 'غلاف مخمل أخضر باسمك مع هلال «رمضان كريم» للزينة.',
          en: 'Green velvet Quran cover & Ramadan crescent', descEn: 'Green velvet cover with your name, plus a “Ramadan Kareem” crescent decoration.',
          fr: 'Étui de Coran vert et croissant de Ramadan', descFr: 'Étui en velours vert avec votre prénom et un croissant décoratif « Ramadan Kareem ».' },
        { id: 'gift-4', cat: 'gift', price: 18, tags: 'seatbelt cover car name gift سيارة حزام ceinture voiture',
          name: 'غطاء حزام أمان بالاسم', desc: 'غطاء جلد مبطّن لحزام السيارة بالاسم بخيط ذهبي.',
          en: 'Seatbelt cover with name', descEn: 'Padded leather car seatbelt cover with your name in gold thread.',
          fr: 'Protège-ceinture avec prénom', descFr: 'Protège-ceinture de voiture en cuir matelassé avec votre prénom en fil doré.' },
        { id: 'gift-5', cat: 'gift', price: 34, tags: 'graduation teddy bear pharmacist gift دب هدية تخرج ours diplôme cadeau',
          name: 'دبدوب تخرج مطرز', desc: 'دبدوب ببلوزة وقبعة تخرج مطرزة بالاسم والتخصص.',
          en: 'Embroidered graduation teddy bear', descEn: 'A teddy bear in a graduation cap and top embroidered with name and major.',
          fr: 'Ours en peluche de remise de diplôme brodé', descFr: 'Un ours en peluche avec toque et haut brodés du nom et de la spécialité.' },
        { id: 'gift-6', cat: 'gift', price: 30, tags: 'name wreath floral pink embroidery إكليل زهور اسم couronne fleurs prénom',
          name: 'قطعة مطرزة بالاسم وإكليل الزهور', desc: 'اسم بخط إنجليزي وردي داخل إكليل زهور وفيونكة.',
          en: 'Name in a floral wreath', descEn: 'A name in pink English script inside a floral wreath with a bow.',
          fr: 'Prénom dans une couronne de fleurs', descFr: 'Un prénom en écriture anglaise rose dans une couronne de fleurs avec un nœud.' }
    ];

    // A "custom design" request has no catalog price: the owner quotes it on approval.
    const CUSTOM_PRODUCT = {
        id: 'custom', cat: 'custom', price: 0, tags: 'custom',
        name: 'طلب تصميم خاص', desc: 'أخبرنا بفكرتك ونصمّمها لك.',
        en: 'Custom design request', descEn: 'Tell us your idea and we will design it for you.',
        fr: 'Demande de création personnalisée', descFr: 'Racontez-nous votre idée et nous la créerons pour vous.'
    };

    // ---- Customization fields -------------------------------------------------
    const opt = (v, ar, en, fr) => ({ v, ar, en, fr });
    const years = ['2025', '2026', '2027', '2028', '2029'].map(y => opt(y, y, y, y));
    const sizes = ['S', 'M', 'L', 'XL', 'XXL'].map(s => opt(s, s, s, s));

    const F_TEXT = { key: 'text', type: 'text', required: true, maxLength: 60,
        label: { ar: 'الاسم / النص المطلوب تطريزه', en: 'Name / text to embroider', fr: 'Prénom / texte à broder' } };
    const F_FONT = { key: 'font', type: 'select', required: true,
        label: { ar: 'نوع الخط', en: 'Lettering', fr: 'Écriture' },
        options: [opt('arabic', 'عربي', 'Arabic', 'Arabe'), opt('english', 'إنجليزي', 'English', 'Anglais'), opt('both', 'عربي وإنجليزي', 'Arabic & English', 'Arabe et anglais')] };
    const F_THREAD = { key: 'thread', type: 'select', required: true,
        label: { ar: 'لون الخيط', en: 'Thread colour', fr: 'Couleur du fil' },
        options: [
            opt('gold', 'ذهبي', 'Gold', 'Or'), opt('silver', 'فضي', 'Silver', 'Argent'), opt('white', 'أبيض', 'White', 'Blanc'),
            opt('black', 'أسود', 'Black', 'Noir'), opt('navy', 'كحلي', 'Navy', 'Bleu marine'), opt('blue', 'أزرق', 'Blue', 'Bleu'),
            opt('pink', 'وردي', 'Pink', 'Rose'), opt('red', 'أحمر', 'Red', 'Rouge'), opt('green', 'أخضر', 'Green', 'Vert'),
            opt('other', 'لون آخر (اكتبه في الملاحظات)', 'Other (write it in the notes)', 'Autre (précisez dans les notes)')
        ] };

    const FIELDS = {
        grad: [
            F_TEXT, F_FONT,
            { key: 'year', type: 'select', required: true, label: { ar: 'سنة التخرج', en: 'Graduation year', fr: 'Année de remise du diplôme' }, options: years },
            { key: 'major', type: 'text', maxLength: 80, label: { ar: 'التخصص / الدرجة (اختياري)', en: 'Major / degree (optional)', fr: 'Spécialité / diplôme (facultatif)' } },
            { key: 'university', type: 'text', maxLength: 80, label: { ar: 'الجامعة (اختياري)', en: 'University (optional)', fr: 'Université (facultatif)' } },
            F_THREAD
        ],
        newborn: [
            F_TEXT, F_FONT,
            { key: 'theme', type: 'select', required: true, label: { ar: 'ألوان التصميم', en: 'Design colours', fr: 'Couleurs du modèle' },
              options: [opt('blue', 'أزرق', 'Blue', 'Bleu'), opt('pink', 'وردي', 'Pink', 'Rose'), opt('neutral', 'محايد (بيج/أبيض)', 'Neutral (beige/white)', 'Neutre (beige/blanc)'), opt('other', 'آخر (اكتبه في الملاحظات)', 'Other (write it in the notes)', 'Autre (précisez dans les notes)')] },
            F_THREAD
        ],
        blanket: [
            F_TEXT, F_FONT,
            { key: 'blanketColor', type: 'select', required: true, label: { ar: 'لون البطانية', en: 'Blanket colour', fr: 'Couleur de la couverture' },
              options: [opt('pink', 'وردي', 'Pink', 'Rose'), opt('blue', 'أزرق', 'Blue', 'Bleu'), opt('white', 'أبيض', 'White', 'Blanc'), opt('gray', 'رمادي', 'Grey', 'Gris'), opt('navy', 'كحلي', 'Navy', 'Bleu marine'), opt('other', 'آخر', 'Other', 'Autre')] },
            F_THREAD
        ],
        towel: [
            F_TEXT, F_FONT,
            { key: 'item', type: 'select', required: true, label: { ar: 'القطعة', en: 'Item', fr: 'Article' },
              options: [opt('hand', 'منشفة يد', 'Hand towel', 'Serviette de toilette'), opt('bath', 'منشفة حمّام', 'Bath towel', 'Serviette de bain'), opt('robe', 'روب', 'Bathrobe', 'Peignoir'), opt('robe_set', 'روب + منشفة', 'Robe + towel set', 'Ensemble peignoir + serviette')] },
            { key: 'size', type: 'select', label: { ar: 'مقاس الروب (إن وُجد)', en: 'Robe size (if any)', fr: 'Taille du peignoir (le cas échéant)' }, options: sizes },
            { key: 'crown', type: 'select', label: { ar: 'تاج فوق الاسم', en: 'Crown above the name', fr: 'Couronne au-dessus du prénom' },
              options: [opt('yes', 'نعم', 'Yes', 'Oui'), opt('no', 'لا', 'No', 'Non')] },
            F_THREAD
        ],
        wear: [
            F_TEXT, F_FONT,
            { key: 'size', type: 'text', required: true, maxLength: 20, label: { ar: 'المقاس (مثال: M أو 4 سنوات)', en: 'Size (e.g. M or 4 years)', fr: 'Taille (ex. : M ou 4 ans)' } },
            { key: 'garmentColor', type: 'text', maxLength: 30, label: { ar: 'لون القطعة', en: 'Garment colour', fr: 'Couleur du vêtement' } },
            F_THREAD
        ],
        gift: [
            F_TEXT, F_FONT,
            { key: 'giftColor', type: 'text', maxLength: 30, label: { ar: 'لون القطعة (إن أمكن الاختيار)', en: 'Item colour (if selectable)', fr: 'Couleur de l’article (si au choix)' } },
            F_THREAD
        ],
        custom: [
            { key: 'text', type: 'text', maxLength: 60, label: { ar: 'الاسم / النص (إن وُجد)', en: 'Name / text (if any)', fr: 'Prénom / texte (le cas échéant)' } },
            { key: 'description', type: 'textarea', required: true, maxLength: 800, label: { ar: 'صف فكرتك', en: 'Describe your idea', fr: 'Décrivez votre idée' } }
        ]
    };

    // ---- Order statuses -------------------------------------------------------
    const STATUSES = [
        'pending_approval', 'changes_requested', 'approved', 'awaiting_payment', 'paid',
        'in_production', 'ready', 'shipped', 'delivered', 'rejected'
    ];

    function findProduct(id) {
        return id === CUSTOM_PRODUCT.id ? CUSTOM_PRODUCT : PRODUCTS.find(p => p.id === id) || null;
    }

    const normLang = lang => (LANGS.includes(lang) ? lang : 'ar');

    /** { name, desc } of a product in the given language (falls back to Arabic). */
    function productText(product, lang) {
        const l = normLang(lang);
        if (l === 'en') return { name: product.en || product.name, desc: product.descEn || product.desc };
        if (l === 'fr') return { name: product.fr || product.en || product.name, desc: product.descFr || product.descEn || product.desc };
        return { name: product.name, desc: product.desc };
    }

    function categoryName(id, lang) {
        const c = CATEGORIES.find(x => x.id === id);
        const l = normLang(lang);
        if (c) return c[l];
        return { ar: 'تصميم خاص', en: 'Custom design', fr: 'Création personnalisée' }[l];
    }

    return { LANGS, CATEGORIES, PRODUCTS, CUSTOM_PRODUCT, FIELDS, STATUSES, findProduct, productText, categoryName, normLang };
});
