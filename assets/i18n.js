/*
 * Shared UI helpers for the order form, order-status page, payment page and admin dashboard:
 * Arabic / English strings, a safe DOM builder and a small API client.
 * Everything user-supplied is inserted with textContent (never innerHTML).
 */
(function () {
    const STR = {
        ar: {
            'lang.toggle': 'English',
            'brand': 'لوروايال نيدل',
            'close': 'إغلاق',
            'loading': 'جارٍ التحميل…',
            'back_to_store': 'العودة إلى المتجر',
            'currency_from': 'ابتداءً من',
            'qty': 'الكمية',

            'status.pending_approval': 'بانتظار الموافقة',
            'status.changes_requested': 'مطلوب تعديلات',
            'status.approved': 'تمت الموافقة',
            'status.awaiting_payment': 'بانتظار الدفع',
            'status.paid': 'تم الدفع',
            'status.in_production': 'قيد التنفيذ',
            'status.ready': 'جاهز',
            'status.shipped': 'تم الشحن',
            'status.delivered': 'تم التسليم',
            'status.rejected': 'مرفوض',

            // order form (storefront)
            'form.title': 'أرسل طلبك',
            'form.intro': 'هذا طلب للمراجعة وليس عملية شراء. سيراجع المتجر طلبك أولاً، وبعد الموافقة يصلك رابط الدفع. لن يُطلب منك أي دفع الآن.',
            'form.customize': 'تخصيص المنتج',
            'form.details': 'بياناتك',
            'form.name': 'الاسم الكامل',
            'form.phone': 'رقم الجوال (واتساب)',
            'form.phone_hint': 'مع رمز الدولة إن كان خارج كندا، مثال: +14165551234',
            'form.email': 'البريد الإلكتروني (اختياري)',
            'form.contact': 'طريقة التواصل المفضلة',
            'form.contact.whatsapp': 'واتساب',
            'form.contact.phone': 'اتصال هاتفي',
            'form.contact.email': 'بريد إلكتروني',
            'form.notes': 'ملاحظات إضافية (اختياري)',
            'form.select': 'اختر…',
            'form.submit': 'إرسال طلب للمراجعة',
            'form.submitting': 'جارٍ الإرسال…',
            'form.fix': 'يرجى تصحيح الحقول المحددة.',
            'form.offline': 'تعذّر الاتصال بخادم الطلبات. إن كنت تفتح الموقع كملف على جهازك فشغّل الخادم (npm start)، أو أرسل طلبك عبر إنستغرام.',
            'form.via_instagram': 'أرسل الطلب عبر إنستغرام',
            'form.copied': 'تم نسخ الطلب، الصقه في محادثة إنستغرام.',
            'form.estimate': 'السعر التقديري',
            'form.estimate_note': 'السعر النهائي يحدده المتجر عند الموافقة.',
            'form.custom_title': 'طلب تصميم خاص',

            'err.required': 'هذا الحقل مطلوب',
            'err.invalid': 'قيمة غير صحيحة',
            'err.too_long': 'النص طويل جداً',
            'err.rate_limited': 'محاولات كثيرة، حاول لاحقاً.',
            'err.not_found': 'غير موجود',
            'err.unauthorized': 'انتهت الجلسة، سجّل الدخول من جديد.',
            'err.csrf': 'تعذّر التحقق من الطلب، حدّث الصفحة وحاول مجدداً.',
            'err.invalid_credentials': 'بيانات الدخول غير صحيحة.',
            'err.too_many_attempts': 'محاولات كثيرة. انتظر ١٥ دقيقة ثم حاول مجدداً.',
            'err.invalid_transition': 'لا يمكن تنفيذ هذا الإجراء على حالة الطلب الحالية.',
            'err.price_required': 'حدّد السعر النهائي قبل الموافقة.',
            'err.price_invalid': 'السعر غير صحيح.',
            'err.message_required': 'اكتب رسالة للعميل.',
            'err.message_too_long': 'الرسالة طويلة جداً.',
            'err.payment_not_allowed': 'الدفع غير متاح لهذا الطلب حالياً.',
            'err.amount_mismatch': 'المبلغ لا يطابق إجمالي الطلب.',
            'err.password_weak': 'كلمة المرور يجب ألا تقل عن ١٠ أحرف.',
            'err.generic': 'حدث خطأ غير متوقع، حاول مجدداً.',
            'err.network': 'تعذّر الاتصال بالخادم.',

            // order status page
            'track.title': 'متابعة الطلب',
            'track.order': 'طلب رقم',
            'track.received_title': 'تم استلام طلبك 🌹',
            'track.received_body': 'طلبك الآن بانتظار مراجعة المتجر. لن يُطلب منك الدفع قبل الموافقة، وسنرسل لك رسالة عبر واتساب عند اتخاذ القرار. احتفظ بهذه الصفحة أو بالرابط لمتابعة طلبك.',
            'track.save_link': 'احفظ رابط هذه الصفحة',
            'track.copy_link': 'نسخ الرابط',
            'track.copied': 'تم النسخ ✓',
            'track.explain.pending_approval': 'طلبك قيد المراجعة. سنخبرك بالقرار قريباً، ولا حاجة للدفع الآن.',
            'track.explain.changes_requested': 'نحتاج بعض التعديلات أو التوضيحات على طلبك. تواصل معنا عبر واتساب للاتفاق على التفاصيل.',
            'track.explain.approved': 'تمت الموافقة على طلبك. يمكنك الآن إتمام الدفع.',
            'track.explain.awaiting_payment': 'بانتظار إتمام الدفع وتأكيده من المتجر.',
            'track.explain.paid': 'استلمنا دفعتك. سنبدأ بتجهيز طلبك.',
            'track.explain.in_production': 'طلبك الآن قيد التطريز.',
            'track.explain.ready': 'طلبك جاهز!',
            'track.explain.shipped': 'تم شحن طلبك.',
            'track.explain.delivered': 'تم تسليم طلبك. نتمنى أن ينال إعجابك 🌹',
            'track.explain.rejected': 'نعتذر، لم نتمكن من تنفيذ هذا الطلب.',
            'track.message_from_store': 'رسالة من المتجر',
            'track.details': 'تفاصيل الطلب',
            'track.product': 'المنتج',
            'track.notes': 'ملاحظاتك',
            'track.total': 'السعر النهائي',
            'track.estimate': 'السعر التقديري',
            'track.pay_now': 'ادفع الآن',
            'track.contact_whatsapp': 'تواصل مع المتجر عبر واتساب',
            'track.timeline': 'سجل الطلب',
            'track.not_found': 'لم نجد هذا الطلب. تأكد من الرابط.',
            'ev.created': 'تم إرسال الطلب',
            'ev.approved': 'تمت الموافقة على الطلب',
            'ev.changes_requested': 'طُلبت تعديلات',
            'ev.rejected': 'تم رفض الطلب',
            'ev.reopen': 'أُعيد الطلب للمراجعة',
            'ev.payment_started': 'بدأت عملية الدفع',
            'ev.paid': 'تم تأكيد الدفع',
            'ev.status': 'تحديث الحالة',

            // payment page
            'pay.title': 'إتمام الدفع',
            'pay.amount': 'المبلغ المطلوب',
            'pay.reference': 'رقم المرجع (اكتبه في الرسالة)',
            'pay.etransfer': 'أرسل حوالة (Interac e-Transfer) إلى',
            'pay.manual_note': 'بعد إرسال الدفعة سيؤكد المتجر استلامها يدوياً، وستتغير حالة طلبك إلى «تم الدفع» وتصلك رسالة تأكيد. لا يتم اعتبار الطلب مدفوعاً قبل هذا التأكيد.',
            'pay.no_instructions': 'سيتواصل معك المتجر بتفاصيل الدفع عبر واتساب.',
            'pay.not_allowed': 'الدفع غير متاح لهذا الطلب. إما أنه لم تتم الموافقة عليه بعد أو أنه مدفوع بالفعل.',
            'pay.back': 'العودة إلى حالة الطلب',
            'pay.redirecting': 'جارٍ تحويلك إلى صفحة الدفع…',

            // admin
            'admin.title': 'لوحة إدارة الطلبات',
            'admin.login': 'تسجيل الدخول',
            'admin.username': 'اسم المستخدم',
            'admin.password': 'كلمة المرور',
            'admin.signin': 'دخول',
            'admin.logout': 'خروج',
            'admin.search': 'ابحث برقم الطلب أو الاسم أو الجوال…',
            'admin.tab.open': 'قيد المعالجة',
            'admin.tab.all': 'الكل',
            'admin.no_orders': 'لا توجد طلبات هنا.',
            'admin.new_badge': 'جديد',
            'admin.customer': 'العميل',
            'admin.phone': 'الجوال',
            'admin.email': 'البريد',
            'admin.preferred': 'يفضّل التواصل عبر',
            'admin.open_whatsapp': 'فتح واتساب',
            'admin.call': 'اتصال',
            'admin.customization': 'تفاصيل التخصيص',
            'admin.customer_notes': 'ملاحظات العميل',
            'admin.price': 'السعر',
            'admin.estimated': 'التقديري',
            'admin.final_price': 'السعر النهائي ($ CAD)',
            'admin.final_price_hint': 'يمكنك تعديله قبل الموافقة. الطلب الخاص يحتاج سعراً.',
            'admin.message': 'رسالة للعميل (تظهر له وتُرسل عبر واتساب)',
            'admin.message_optional': 'اختياري',
            'admin.message_required': 'مطلوبة',
            'admin.approve': 'موافقة',
            'admin.approve_update': 'تحديث السعر وإعادة إرسال رابط الدفع',
            'admin.request_changes': 'طلب تعديلات',
            'admin.reject': 'رفض',
            'admin.reopen': 'إعادة للمراجعة',
            'admin.confirm_payment': 'تأكيد استلام الدفعة',
            'admin.confirm_payment_hint': 'اضغط فقط بعد أن تتأكد أن المبلغ وصلك فعلاً. هذا ما يغيّر الحالة إلى «تم الدفع».',
            'admin.payment_ref': 'مرجع الحوالة (اختياري)',
            'admin.confirm_ask': 'هل استلمت المبلغ كاملاً؟',
            'admin.confirm_reject': 'هل أنت متأكد من رفض الطلب؟',
            'admin.advance': 'الانتقال إلى',
            'admin.private_notes': 'ملاحظات خاصة (لا يراها العميل)',
            'admin.save_notes': 'حفظ الملاحظات',
            'admin.saved': 'تم الحفظ ✓',
            'admin.notifications': 'رسائل واتساب',
            'admin.notif.sent': 'أُرسلت',
            'admin.notif.failed': 'فشل الإرسال',
            'admin.notif.not_configured': 'لم تُرسل تلقائياً',
            'admin.notif.owner': 'إلى المتجر',
            'admin.notif.customer': 'إلى العميل',
            'admin.send_manually': 'إرسال يدوياً عبر واتساب',
            'admin.retry': 'إعادة المحاولة',
            'admin.wa_warning': 'إرسال واتساب التلقائي غير مفعّل. الرسائل تُحفظ هنا ويمكنك إرسالها بضغطة واحدة.',
            'admin.owner_wa_warning': 'رقم واتساب المتجر غير مضبوط في ملف .env (OWNER_WHATSAPP).',
            'admin.timeline': 'سجل الطلب',
            'admin.payments': 'المدفوعات',
            'admin.customer_link': 'رابط متابعة العميل',
            'admin.copy': 'نسخ',
            'admin.password_change': 'تغيير كلمة المرور',
            'admin.current_password': 'كلمة المرور الحالية',
            'admin.new_password': 'كلمة المرور الجديدة (١٠ أحرف على الأقل)',
            'admin.password_changed': 'تم تغيير كلمة المرور. سجّل الدخول من جديد.',
            'admin.refresh': 'تحديث',
            'admin.pending_count': 'بانتظار موافقتك',
            'admin.actor.customer': 'العميل',
            'admin.quantity': 'الكمية',
            'admin.created': 'وصل الطلب',
            'admin.step_label': 'حدّث مرحلة التنفيذ'
        },
        en: {
            'lang.toggle': 'العربية',
            'brand': 'LeRoyale Needle',
            'close': 'Close',
            'loading': 'Loading…',
            'back_to_store': 'Back to the store',
            'currency_from': 'From',
            'qty': 'Quantity',

            'status.pending_approval': 'Pending approval',
            'status.changes_requested': 'Changes requested',
            'status.approved': 'Approved',
            'status.awaiting_payment': 'Awaiting payment',
            'status.paid': 'Paid',
            'status.in_production': 'In production',
            'status.ready': 'Ready',
            'status.shipped': 'Shipped',
            'status.delivered': 'Delivered',
            'status.rejected': 'Rejected',

            'form.title': 'Submit your order request',
            'form.intro': 'This is a request for review, not a purchase. The store will review your order first, and once it is approved you will receive a payment link. You will not be asked to pay now.',
            'form.customize': 'Customize your item',
            'form.details': 'Your details',
            'form.name': 'Full name',
            'form.phone': 'Mobile number (WhatsApp)',
            'form.phone_hint': 'Include the country code if outside Canada, e.g. +14165551234',
            'form.email': 'Email (optional)',
            'form.contact': 'Preferred way to contact you',
            'form.contact.whatsapp': 'WhatsApp',
            'form.contact.phone': 'Phone call',
            'form.contact.email': 'Email',
            'form.notes': 'Additional notes (optional)',
            'form.select': 'Choose…',
            'form.submit': 'Submit order request',
            'form.submitting': 'Sending…',
            'form.fix': 'Please correct the highlighted fields.',
            'form.offline': 'Could not reach the order server. If you opened the site as a file on your computer, start the server (npm start), or send your order through Instagram.',
            'form.via_instagram': 'Send via Instagram',
            'form.copied': 'Order copied — paste it into the Instagram chat.',
            'form.estimate': 'Estimated price',
            'form.estimate_note': 'The final price is set by the store when it approves your order.',
            'form.custom_title': 'Custom design request',

            'err.required': 'This field is required',
            'err.invalid': 'Invalid value',
            'err.too_long': 'Text is too long',
            'err.rate_limited': 'Too many attempts, please try again later.',
            'err.not_found': 'Not found',
            'err.unauthorized': 'Your session expired. Please sign in again.',
            'err.csrf': 'Could not verify the request. Refresh the page and try again.',
            'err.invalid_credentials': 'Incorrect login details.',
            'err.too_many_attempts': 'Too many attempts. Wait 15 minutes and try again.',
            'err.invalid_transition': 'This action is not possible for the order’s current status.',
            'err.price_required': 'Set a final price before approving.',
            'err.price_invalid': 'The price is not valid.',
            'err.message_required': 'Write a message to the customer.',
            'err.message_too_long': 'The message is too long.',
            'err.payment_not_allowed': 'Payment is not available for this order right now.',
            'err.amount_mismatch': 'The amount does not match the order total.',
            'err.password_weak': 'The password must be at least 10 characters.',
            'err.generic': 'Something went wrong, please try again.',
            'err.network': 'Could not reach the server.',

            'track.title': 'Order tracking',
            'track.order': 'Order',
            'track.received_title': 'We received your order 🌹',
            'track.received_body': 'Your order is now waiting for the store owner’s review. You will not be asked to pay until it is approved, and we will message you on WhatsApp when a decision is made. Keep this page or link to follow your order.',
            'track.save_link': 'Save this page’s link',
            'track.copy_link': 'Copy link',
            'track.copied': 'Copied ✓',
            'track.explain.pending_approval': 'Your order is under review. We will let you know soon; no payment is needed yet.',
            'track.explain.changes_requested': 'We need a few changes or clarifications. Contact us on WhatsApp to agree on the details.',
            'track.explain.approved': 'Your order was approved. You can now complete the payment.',
            'track.explain.awaiting_payment': 'Waiting for your payment to be completed and confirmed by the store.',
            'track.explain.paid': 'We received your payment. We will start working on your order.',
            'track.explain.in_production': 'Your order is being embroidered.',
            'track.explain.ready': 'Your order is ready!',
            'track.explain.shipped': 'Your order has been shipped.',
            'track.explain.delivered': 'Your order was delivered. We hope you love it 🌹',
            'track.explain.rejected': 'Sorry, we were unable to fulfil this order.',
            'track.message_from_store': 'Message from the store',
            'track.details': 'Order details',
            'track.product': 'Product',
            'track.notes': 'Your notes',
            'track.total': 'Final price',
            'track.estimate': 'Estimated price',
            'track.pay_now': 'Pay now',
            'track.contact_whatsapp': 'Contact the store on WhatsApp',
            'track.timeline': 'Order history',
            'track.not_found': 'We could not find this order. Please check the link.',
            'ev.created': 'Order submitted',
            'ev.approved': 'Order approved',
            'ev.changes_requested': 'Changes requested',
            'ev.rejected': 'Order rejected',
            'ev.reopen': 'Order sent back for review',
            'ev.payment_started': 'Payment started',
            'ev.paid': 'Payment confirmed',
            'ev.status': 'Status updated',

            'pay.title': 'Complete your payment',
            'pay.amount': 'Amount due',
            'pay.reference': 'Reference (include it in your message)',
            'pay.etransfer': 'Send an Interac e-Transfer to',
            'pay.manual_note': 'After you send the payment the store will confirm it manually; your order will then change to “Paid” and you will get a confirmation message. The order is not considered paid before this confirmation.',
            'pay.no_instructions': 'The store will send you the payment details on WhatsApp.',
            'pay.not_allowed': 'Payment is not available for this order. It has either not been approved yet or is already paid.',
            'pay.back': 'Back to order status',
            'pay.redirecting': 'Redirecting you to the payment page…',

            'admin.title': 'Order management',
            'admin.login': 'Sign in',
            'admin.username': 'Username',
            'admin.password': 'Password',
            'admin.signin': 'Sign in',
            'admin.logout': 'Sign out',
            'admin.search': 'Search by order number, name or phone…',
            'admin.tab.open': 'In progress',
            'admin.tab.all': 'All',
            'admin.no_orders': 'No orders here.',
            'admin.new_badge': 'New',
            'admin.customer': 'Customer',
            'admin.phone': 'Phone',
            'admin.email': 'Email',
            'admin.preferred': 'Prefers contact by',
            'admin.open_whatsapp': 'Open WhatsApp',
            'admin.call': 'Call',
            'admin.customization': 'Customization details',
            'admin.customer_notes': 'Customer notes',
            'admin.price': 'Price',
            'admin.estimated': 'Estimated',
            'admin.final_price': 'Final price ($ CAD)',
            'admin.final_price_hint': 'You can edit it before approving. Custom requests need a price.',
            'admin.message': 'Message to the customer (shown to them and sent via WhatsApp)',
            'admin.message_optional': 'optional',
            'admin.message_required': 'required',
            'admin.approve': 'Approve',
            'admin.approve_update': 'Update price and resend payment link',
            'admin.request_changes': 'Request changes',
            'admin.reject': 'Reject',
            'admin.reopen': 'Send back to review',
            'admin.confirm_payment': 'Confirm payment received',
            'admin.confirm_payment_hint': 'Only press this once the money has actually reached you. It is what changes the status to “Paid”.',
            'admin.payment_ref': 'Transfer reference (optional)',
            'admin.confirm_ask': 'Did you receive the full amount?',
            'admin.confirm_reject': 'Are you sure you want to reject this order?',
            'admin.advance': 'Move to',
            'admin.private_notes': 'Private notes (never shown to the customer)',
            'admin.save_notes': 'Save notes',
            'admin.saved': 'Saved ✓',
            'admin.notifications': 'WhatsApp messages',
            'admin.notif.sent': 'Sent',
            'admin.notif.failed': 'Failed to send',
            'admin.notif.not_configured': 'Not sent automatically',
            'admin.notif.owner': 'To the store',
            'admin.notif.customer': 'To the customer',
            'admin.send_manually': 'Send manually on WhatsApp',
            'admin.retry': 'Retry',
            'admin.wa_warning': 'Automatic WhatsApp sending is not enabled. Messages are saved here and you can send each with one click.',
            'admin.owner_wa_warning': 'The store’s WhatsApp number is not set in .env (OWNER_WHATSAPP).',
            'admin.timeline': 'Order history',
            'admin.payments': 'Payments',
            'admin.customer_link': 'Customer tracking link',
            'admin.copy': 'Copy',
            'admin.password_change': 'Change password',
            'admin.current_password': 'Current password',
            'admin.new_password': 'New password (at least 10 characters)',
            'admin.password_changed': 'Password changed. Please sign in again.',
            'admin.refresh': 'Refresh',
            'admin.pending_count': 'waiting for your approval',
            'admin.actor.customer': 'Customer',
            'admin.quantity': 'Quantity',
            'admin.created': 'Received',
            'admin.step_label': 'Update production stage'
        },
        fr: {
            'lang.toggle': 'Français',
            'brand': 'LeRoyale Needle',
            'close': 'Fermer',
            'loading': 'Chargement…',
            'back_to_store': 'Retour à la boutique',
            'currency_from': 'À partir de',
            'qty': 'Quantité',

            'status.pending_approval': 'En attente d’approbation',
            'status.changes_requested': 'Modifications demandées',
            'status.approved': 'Approuvée',
            'status.awaiting_payment': 'En attente de paiement',
            'status.paid': 'Payée',
            'status.in_production': 'En production',
            'status.ready': 'Prête',
            'status.shipped': 'Expédiée',
            'status.delivered': 'Livrée',
            'status.rejected': 'Refusée',

            'form.title': 'Envoyer votre demande de commande',
            'form.intro': 'Il s’agit d’une demande d’examen, pas d’un achat. La boutique examinera d’abord votre commande puis, une fois approuvée, vous recevrez un lien de paiement. Aucun paiement ne vous est demandé maintenant.',
            'form.customize': 'Personnaliser votre article',
            'form.details': 'Vos coordonnées',
            'form.name': 'Nom complet',
            'form.phone': 'Numéro de mobile (WhatsApp)',
            'form.phone_hint': 'Ajoutez l’indicatif du pays si vous êtes hors du Canada, ex. : +14165551234',
            'form.email': 'Courriel (facultatif)',
            'form.contact': 'Moyen de contact préféré',
            'form.contact.whatsapp': 'WhatsApp',
            'form.contact.phone': 'Appel téléphonique',
            'form.contact.email': 'Courriel',
            'form.notes': 'Notes supplémentaires (facultatif)',
            'form.select': 'Choisir…',
            'form.submit': 'Envoyer la demande de commande',
            'form.submitting': 'Envoi en cours…',
            'form.fix': 'Veuillez corriger les champs indiqués.',
            'form.offline': 'Impossible de joindre le serveur de commandes. Si vous avez ouvert le site comme un fichier sur votre ordinateur, démarrez le serveur (npm start), ou envoyez votre commande par Instagram.',
            'form.via_instagram': 'Envoyer via Instagram',
            'form.copied': 'Commande copiée — collez-la dans la conversation Instagram.',
            'form.estimate': 'Prix estimé',
            'form.estimate_note': 'Le prix final est fixé par la boutique lors de l’approbation de votre commande.',
            'form.custom_title': 'Demande de création personnalisée',

            'err.required': 'Ce champ est obligatoire',
            'err.invalid': 'Valeur invalide',
            'err.too_long': 'Texte trop long',
            'err.rate_limited': 'Trop de tentatives, veuillez réessayer plus tard.',
            'err.not_found': 'Introuvable',
            'err.unauthorized': 'Votre session a expiré. Veuillez vous reconnecter.',
            'err.csrf': 'Impossible de vérifier la requête. Actualisez la page et réessayez.',
            'err.invalid_credentials': 'Identifiants incorrects.',
            'err.too_many_attempts': 'Trop de tentatives. Attendez 15 minutes puis réessayez.',
            'err.invalid_transition': 'Cette action n’est pas possible pour le statut actuel de la commande.',
            'err.price_required': 'Définissez un prix final avant d’approuver.',
            'err.price_invalid': 'Le prix n’est pas valide.',
            'err.message_required': 'Rédigez un message pour le client.',
            'err.message_too_long': 'Le message est trop long.',
            'err.payment_not_allowed': 'Le paiement n’est pas disponible pour cette commande pour le moment.',
            'err.amount_mismatch': 'Le montant ne correspond pas au total de la commande.',
            'err.password_weak': 'Le mot de passe doit comporter au moins 10 caractères.',
            'err.generic': 'Une erreur est survenue, veuillez réessayer.',
            'err.network': 'Impossible de joindre le serveur.',

            'track.title': 'Suivi de commande',
            'track.order': 'Commande',
            'track.received_title': 'Nous avons bien reçu votre commande 🌹',
            'track.received_body': 'Votre commande est en attente d’examen par la boutique. Aucun paiement ne vous sera demandé avant son approbation, et nous vous écrirons sur WhatsApp dès qu’une décision sera prise. Conservez cette page ou ce lien pour suivre votre commande.',
            'track.save_link': 'Enregistrez le lien de cette page',
            'track.copy_link': 'Copier le lien',
            'track.copied': 'Copié ✓',
            'track.explain.pending_approval': 'Votre commande est en cours d’examen. Nous vous informerons bientôt ; aucun paiement n’est nécessaire pour l’instant.',
            'track.explain.changes_requested': 'Nous avons besoin de quelques modifications ou précisions. Contactez-nous sur WhatsApp pour convenir des détails.',
            'track.explain.approved': 'Votre commande est approuvée. Vous pouvez maintenant effectuer le paiement.',
            'track.explain.awaiting_payment': 'En attente de la finalisation de votre paiement et de sa confirmation par la boutique.',
            'track.explain.paid': 'Nous avons reçu votre paiement. Nous allons commencer à préparer votre commande.',
            'track.explain.in_production': 'Votre commande est en cours de broderie.',
            'track.explain.ready': 'Votre commande est prête !',
            'track.explain.shipped': 'Votre commande a été expédiée.',
            'track.explain.delivered': 'Votre commande a été livrée. Nous espérons qu’elle vous plaira 🌹',
            'track.explain.rejected': 'Désolé, nous n’avons pas pu réaliser cette commande.',
            'track.message_from_store': 'Message de la boutique',
            'track.details': 'Détails de la commande',
            'track.product': 'Produit',
            'track.notes': 'Vos notes',
            'track.total': 'Prix final',
            'track.estimate': 'Prix estimé',
            'track.pay_now': 'Payer maintenant',
            'track.contact_whatsapp': 'Contacter la boutique sur WhatsApp',
            'track.timeline': 'Historique de la commande',
            'track.not_found': 'Nous n’avons pas trouvé cette commande. Vérifiez le lien.',
            'ev.created': 'Commande envoyée',
            'ev.approved': 'Commande approuvée',
            'ev.changes_requested': 'Modifications demandées',
            'ev.rejected': 'Commande refusée',
            'ev.reopen': 'Commande renvoyée pour examen',
            'ev.payment_started': 'Paiement commencé',
            'ev.paid': 'Paiement confirmé',
            'ev.status': 'Statut mis à jour',

            'pay.title': 'Finaliser votre paiement',
            'pay.amount': 'Montant à payer',
            'pay.reference': 'Référence (à indiquer dans votre message)',
            'pay.etransfer': 'Envoyez un virement Interac à',
            'pay.manual_note': 'Après l’envoi du paiement, la boutique le confirmera manuellement ; votre commande passera alors à « Payée » et vous recevrez un message de confirmation. La commande n’est pas considérée comme payée avant cette confirmation.',
            'pay.no_instructions': 'La boutique vous enverra les détails de paiement sur WhatsApp.',
            'pay.not_allowed': 'Le paiement n’est pas disponible pour cette commande. Soit elle n’a pas encore été approuvée, soit elle est déjà payée.',
            'pay.back': 'Retour au suivi de la commande',
            'pay.redirecting': 'Redirection vers la page de paiement…',

            'admin.title': 'Gestion des commandes',
            'admin.login': 'Connexion',
            'admin.username': 'Nom d’utilisateur',
            'admin.password': 'Mot de passe',
            'admin.signin': 'Se connecter',
            'admin.logout': 'Se déconnecter',
            'admin.search': 'Rechercher par numéro, nom ou téléphone…',
            'admin.tab.open': 'En cours',
            'admin.tab.all': 'Toutes',
            'admin.no_orders': 'Aucune commande ici.',
            'admin.new_badge': 'Nouveau',
            'admin.customer': 'Client',
            'admin.phone': 'Téléphone',
            'admin.email': 'Courriel',
            'admin.preferred': 'Préfère être contacté par',
            'admin.open_whatsapp': 'Ouvrir WhatsApp',
            'admin.call': 'Appeler',
            'admin.customization': 'Détails de personnalisation',
            'admin.customer_notes': 'Notes du client',
            'admin.price': 'Prix',
            'admin.estimated': 'Estimé',
            'admin.final_price': 'Prix final ($ CAD)',
            'admin.final_price_hint': 'Vous pouvez le modifier avant d’approuver. Les demandes personnalisées nécessitent un prix.',
            'admin.message': 'Message au client (visible par lui et envoyé via WhatsApp)',
            'admin.message_optional': 'facultatif',
            'admin.message_required': 'obligatoire',
            'admin.approve': 'Approuver',
            'admin.approve_update': 'Mettre à jour le prix et renvoyer le lien de paiement',
            'admin.request_changes': 'Demander des modifications',
            'admin.reject': 'Refuser',
            'admin.reopen': 'Renvoyer pour examen',
            'admin.confirm_payment': 'Confirmer la réception du paiement',
            'admin.confirm_payment_hint': 'N’appuyez qu’une fois l’argent réellement reçu. C’est ce qui fait passer le statut à « Payée ».',
            'admin.payment_ref': 'Référence du virement (facultatif)',
            'admin.confirm_ask': 'Avez-vous reçu le montant complet ?',
            'admin.confirm_reject': 'Voulez-vous vraiment refuser cette commande ?',
            'admin.advance': 'Passer à',
            'admin.private_notes': 'Notes privées (jamais visibles par le client)',
            'admin.save_notes': 'Enregistrer les notes',
            'admin.saved': 'Enregistré ✓',
            'admin.notifications': 'Messages WhatsApp',
            'admin.notif.sent': 'Envoyé',
            'admin.notif.failed': 'Échec de l’envoi',
            'admin.notif.not_configured': 'Non envoyé automatiquement',
            'admin.notif.owner': 'À la boutique',
            'admin.notif.customer': 'Au client',
            'admin.send_manually': 'Envoyer manuellement sur WhatsApp',
            'admin.retry': 'Réessayer',
            'admin.wa_warning': 'L’envoi automatique WhatsApp n’est pas activé. Les messages sont enregistrés ici et vous pouvez envoyer chacun en un clic.',
            'admin.owner_wa_warning': 'Le numéro WhatsApp de la boutique n’est pas défini dans .env (OWNER_WHATSAPP).',
            'admin.timeline': 'Historique de la commande',
            'admin.payments': 'Paiements',
            'admin.customer_link': 'Lien de suivi du client',
            'admin.copy': 'Copier',
            'admin.password_change': 'Changer le mot de passe',
            'admin.current_password': 'Mot de passe actuel',
            'admin.new_password': 'Nouveau mot de passe (10 caractères minimum)',
            'admin.password_changed': 'Mot de passe modifié. Veuillez vous reconnecter.',
            'admin.refresh': 'Actualiser',
            'admin.pending_count': 'en attente de votre approbation',
            'admin.actor.customer': 'Client',
            'admin.quantity': 'Quantité',
            'admin.created': 'Reçue',
            'admin.step_label': 'Mettre à jour l’étape de production'
        }
    };

    const LANGS = ['ar', 'en', 'fr'];
    const LANG_NAMES = { ar: 'العربية', en: 'English', fr: 'Français' };

    function detectLang() {
        try {
            const saved = localStorage.getItem('lr_lang');
            if (LANGS.includes(saved)) return saved;
        } catch (e) { /* storage may be blocked */ }
        const browser = String(navigator.language || 'ar').slice(0, 2).toLowerCase();
        return LANGS.includes(browser) ? browser : 'ar';
    }

    let lang = detectLang();
    const listeners = [];
    const lookup = (l, key) => (STR[l] ? STR[l][key] : undefined);

    /** Adds strings for a language (used by the storefront's own dictionary). */
    function addStrings(l, strings) {
        STR[l] = Object.assign(STR[l] || {}, strings);
    }

    // Fallback chain: current language -> English -> Arabic -> the key itself.
    const t = (key, vars) => {
        let s = [lookup(lang, key), lookup('en', key), lookup('ar', key)].find(v => v !== undefined);
        if (s === undefined) s = key;
        if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
        return s;
    };

    /*
     * Elements marked data-i18n / data-i18n-placeholder / data-i18n-aria are translated in place.
     * The Arabic text already written in the HTML is the Arabic version (remembered on first use).
     */
    function applyDom(root) {
        const scope = root || document;
        const resolve = (key, original) => {
            const own = lookup(lang, key);
            if (own !== undefined) return own;
            if (lang === 'ar') return original;
            const en = lookup('en', key);
            return en !== undefined ? en : original;
        };
        scope.querySelectorAll('[data-i18n]').forEach(el => {
            if (el.dataset.i18nAr === undefined) el.dataset.i18nAr = el.textContent;
            el.textContent = resolve(el.dataset.i18n, el.dataset.i18nAr);
        });
        scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            if (el.dataset.i18nPhAr === undefined) el.dataset.i18nPhAr = el.getAttribute('placeholder') || '';
            el.placeholder = resolve(el.dataset.i18nPlaceholder, el.dataset.i18nPhAr);
        });
        scope.querySelectorAll('[data-i18n-aria]').forEach(el => {
            if (el.dataset.i18nAriaAr === undefined) el.dataset.i18nAriaAr = el.getAttribute('aria-label') || '';
            el.setAttribute('aria-label', resolve(el.dataset.i18nAria, el.dataset.i18nAriaAr));
        });
    }

    function applyPageLang() {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        applyDom();
    }

    function setLang(next) {
        lang = LANGS.includes(next) ? next : 'ar';
        try { localStorage.setItem('lr_lang', lang); } catch (e) { /* ignore */ }
        listeners.forEach(fn => fn(lang));
    }

    /** h('div', {class:'x', onclick: fn, dataset:{a:1}}, 'text', child) – safe DOM builder */
    function h(tag, props, ...children) {
        const el = document.createElement(tag);
        for (const [key, value] of Object.entries(props || {})) {
            if (value === undefined || value === null || value === false) continue;
            if (key === 'class') el.className = value;
            else if (key === 'text') el.textContent = value;
            else if (key === 'dataset') Object.assign(el.dataset, value);
            else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
            else if (value === true) el.setAttribute(key, '');
            else el.setAttribute(key, value);
        }
        for (const child of children.flat()) {
            if (child === null || child === undefined || child === false) continue;
            el.append(child.nodeType ? child : document.createTextNode(String(child)));
        }
        return el;
    }

    const money = (cents, currency) => `$${(cents / 100).toFixed(2).replace(/\.00$/, '')} ${currency || 'CAD'}`;

    const LOCALES = { ar: 'ar-u-nu-latn', en: 'en-CA', fr: 'fr-CA' };
    const formatDate = iso => new Intl.DateTimeFormat(LOCALES[lang], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

    class ApiError extends Error {
        constructor(status, data) {
            super((data && data.error) || 'error');
            this.status = status;
            this.code = (data && data.error) || 'generic';
            this.fields = (data && data.fields) || null;
            this.data = data;
        }
    }

    async function api(method, url, { body, csrf } = {}) {
        let res;
        try {
            res = await fetch(url, {
                method,
                credentials: 'same-origin',
                headers: {
                    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
                    ...(csrf ? { 'X-CSRF-Token': csrf } : {})
                },
                body: body !== undefined ? JSON.stringify(body) : undefined
            });
        } catch (e) {
            throw new ApiError(0, { error: 'network' });
        }
        let data = null;
        try { data = await res.json(); } catch (e) { /* empty body */ }
        if (!res.ok) throw new ApiError(res.status, data);
        return data;
    }

    const errorText = err => {
        const key = `err.${err && err.code}`;
        const text = t(key);
        return text === key ? t('err.generic') : text;
    };

    /** Three-way language switch (العربية · English · Français). onChange runs after the language changed. */
    function langSwitcher(onChange) {
        const buttons = LANGS.map(code => h('button', {
            type: 'button', class: 'lr-lang-opt', lang: code,
            onclick: () => {
                if (code === lang) return;
                setLang(code);
                applyPageLang();
                if (onChange) onChange(code);
            }
        }, LANG_NAMES[code]));
        const group = h('div', { class: 'lr-langs', role: 'group', 'aria-label': 'Language' }, buttons);
        const refresh = () => {
            if (group.isConnected) group.dataset.seen = '1';
            else if (group.dataset.seen) { listeners.splice(listeners.indexOf(refresh), 1); return; }
            buttons.forEach((b, i) => {
            const on = LANGS[i] === lang;
            b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
        };
        refresh();
        listeners.push(refresh);
        return group;
    }

    window.LR = {
        t, h, api, ApiError, errorText, money, formatDate, langSwitcher, langButton: langSwitcher,
        applyPageLang, applyDom, setLang, addStrings, LANGS, strings: STR,
        get lang() { return lang; },
        onLang: fn => listeners.push(fn)
    };
})();
