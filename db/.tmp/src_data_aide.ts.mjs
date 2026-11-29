// src/data/aide.ts
var THEMES = [
  {
    id: "chercher",
    titre: "Chercher un logement",
    questions: [
      {
        q: "Faut-il un compte pour chercher ?",
        r: "Non. La recherche et les annonces sont accessibles \xE0 tous. Un compte vous est demand\xE9 seulement pour r\xE9server une visite, enregistrer un favori sur plusieurs appareils ou candidater."
      },
      {
        q: "Que veut dire \xAB V\xE9rifi\xE9 sur place \xBB ?",
        r: "Un agent Xw\xE9 Tch\xE9 s'est rendu dans le logement \xE0 la date indiqu\xE9e sur le badge. Il a contr\xF4l\xE9 les photos, les compteurs d'eau et d'\xE9lectricit\xE9, l'\xE9tat g\xE9n\xE9ral et les rep\xE8res."
      },
      {
        q: "Pourquoi l'adresse exacte n'est-elle pas affich\xE9e ?",
        r: "Pour prot\xE9ger le propri\xE9taire et \xE9viter les visites sans rendez-vous. L'annonce montre la zone et les rep\xE8res. L'adresse exacte vous est envoy\xE9e par WhatsApp apr\xE8s la r\xE9servation de la visite."
      },
      {
        q: "Une annonce est marqu\xE9e \xAB Bient\xF4t disponible \xBB. Que faire ?",
        r: "Le logement est lou\xE9 mais le locataire part \xE0 la date indiqu\xE9e. Touchez \xAB \xCAtre alert\xE9 \xBB pour vous inscrire sur la liste d'attente : vous serez pr\xE9venu d\xE8s qu'il se lib\xE8re."
      }
    ]
  },
  {
    id: "visites",
    titre: "Visites",
    questions: [
      {
        q: "Combien co\xFBte une visite ?",
        r: "[Premi\xE8re visite gratuite ou payante : \xE0 confirmer.] Si une visite ne correspond pas \xE0 l'annonce et que vous r\xE9pondez \xAB Pas satisfait \xBB, la visite suivante vous est offerte."
      },
      {
        q: "Comment se passe la visite ?",
        r: "Vous recevez un code de visite par WhatsApp. Sur place, un agent Xw\xE9 Tch\xE9 vous accueille et valide votre pr\xE9sence par QR code. Apr\xE8s la visite, vous dites si vous \xEAtes satisfait ou non."
      },
      {
        q: "Je ne peux plus venir, comment annuler ?",
        r: "Annulez depuis votre espace au moins 12 h avant le rendez-vous. Apr\xE8s 3 absences sans annulation, la r\xE9servation de visites est temporairement bloqu\xE9e."
      },
      {
        q: "Combien de visites gratuites puis-je avoir ?",
        r: "Jusqu'\xE0 [5] visites gratuites en cours. Votre compteur est toujours visible dans votre espace locataire."
      }
    ]
  },
  {
    id: "paiements",
    titre: "Bail et paiements",
    questions: [
      {
        q: "Quand dois-je payer Xw\xE9 Tch\xE9 ?",
        r: "Uniquement apr\xE8s la signature du bail. La commission est d'un demi-mois de loyer [montant \xE0 valider]. Rien n'est demand\xE9 avant."
      },
      {
        q: "Comment payer ?",
        r: "Par Mobile Money : MTN MoMo, Moov Money ou Celtiis Cash. Vous validez le paiement sur votre t\xE9l\xE9phone. Vous recevez aussit\xF4t un re\xE7u par WhatsApp et en PDF."
      },
      {
        q: "\xC0 qui vont l'avance et la caution ?",
        r: "Au propri\xE9taire, aux montants affich\xE9s dans le bloc \xAB Co\xFBt total \xBB de l'annonce. La caution vous est restitu\xE9e en fin de bail selon l'\xE9tat des lieux."
      },
      {
        q: "Puis-je \xEAtre rembours\xE9 ?",
        r: "Oui, si le bail est annul\xE9 avant votre entr\xE9e dans les lieux ou en cas d'erreur de montant. Consultez nos r\xE8gles de remboursement."
      }
    ]
  },
  {
    id: "proprietaires",
    titre: "Propri\xE9taires",
    questions: [
      {
        q: "Combien co\xFBte la mise en ligne d'un bien ?",
        r: "Le d\xE9p\xF4t et l'\xE9tude de votre annonce sont gratuits. [Conditions pour les propri\xE9taires \xE0 pr\xE9ciser.]"
      },
      {
        q: "Quels documents dois-je fournir ?",
        r: "Une pi\xE8ce d'identit\xE9 et un document de propri\xE9t\xE9 (titre foncier, attestation de d\xE9tention coutumi\xE8re, convention de vente ou permis d'habiter). Un gestionnaire fournit le mandat \xE9crit du propri\xE9taire. [Liste \xE0 valider avec le juriste.]"
      },
      {
        q: "En combien de temps mon annonce est-elle \xE9tudi\xE9e ?",
        r: "Sous 48 h. Un compte \xE0 rebours vous montre o\xF9 en est votre dossier. Il se met en pause si nous vous demandons une correction et reprend d\xE8s votre nouvel envoi."
      },
      {
        q: "Mon annonce a \xE9t\xE9 refus\xE9e. Pourquoi ?",
        r: "Le motif vous est toujours indiqu\xE9 : photos floues, document manquant, montants incomplets\u2026 Corrigez le point demand\xE9 et renvoyez votre annonce en \xE9tude."
      }
    ]
  },
  {
    id: "securite",
    titre: "S\xE9curit\xE9",
    questions: [
      {
        q: "Quelqu'un me demande de payer avant la visite. Est-ce normal ?",
        r: "Non, c'est une arnaque. Xw\xE9 Tch\xE9 ne demande jamais de paiement avant la visite, ni votre code Mobile Money. Ne versez rien et signalez-le."
      },
      {
        q: "Comment reconna\xEEtre un message officiel de Xw\xE9 Tch\xE9 ?",
        r: "Nos messages viennent uniquement de notre compte WhatsApp v\xE9rifi\xE9 \xAB XweTche \xBB. Chaque annonce porte une r\xE9f\xE9rence du type XT-0412."
      }
    ]
  },
  {
    id: "compte",
    titre: "Mon compte",
    questions: [
      {
        q: "Comment me connecter ?",
        r: "Avec votre num\xE9ro de t\xE9l\xE9phone et le mot de passe choisi \xE0 l'inscription. En cas d'oubli, contactez le support Xw\xE9 Tch\xE9."
      },
      {
        q: "J'ai chang\xE9 de num\xE9ro. Que faire ?",
        r: "Contactez le support : nous v\xE9rifions votre identit\xE9 avant de transf\xE9rer votre compte vers le nouveau num\xE9ro."
      }
    ]
  }
];
export {
  THEMES
};
