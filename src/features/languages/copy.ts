import type { Language } from "./Language";
const copy: Record<string, Record<Exclude<Language,"en">,string>> = {
  "Free AI Wave Check": {
    "es": "AI Wave Check gratuito",
    "fr": "AI Wave Check gratuit",
    "pt-BR": "AI Wave Check grátis",
    "de": "Kostenloser AI Wave Check"
  },
  "Christmas with AI Fin": {
    "es": "Navidad con AI Fin",
    "fr": "Noël avec AI Fin",
    "pt-BR": "Natal com AI Fin",
    "de": "Weihnachten mit AI Fin"
  },
  "Take the Free AI Wave Check": {
    "es": "Haz el AI Wave Check gratis",
    "fr": "Faites le bilan IA gratuit",
    "pt-BR": "Faça o AI Wave Check grátis",
    "de": "Zum kostenlosen AI Wave Check"
  },
  "Find your biggest AI opportunity.": {
    "es": "Descubre dónde puede ayudarte la IA.",
    "fr": "Découvrez où l’IA peut vous aider.",
    "pt-BR": "Descubra onde a IA pode ajudar.",
    "de": "Entdecke, wo dir KI helfen kann."
  },
  "Holiday questions piling up? Answer five quick questions to find where AI could help your business this Christmas.": {
    "es": "¿Se acumulan las consultas navideñas? Responde cinco preguntas para descubrir cómo la IA podría ayudar a tu negocio esta Navidad.",
    "fr": "Les demandes affluent pour les fêtes ? Répondez à cinq questions pour découvrir où l’IA pourrait aider votre entreprise à Noël.",
    "pt-BR": "As dúvidas dos clientes aumentaram neste Natal? Responda a cinco perguntas e descubra onde a IA pode ajudar seu negócio.",
    "de": "Viele Kundenfragen vor Weihnachten? Finde mit fünf kurzen Fragen heraus, wo KI dein Geschäft unterstützen kann."
  },
  "A customer asks a coastal gift shop whether it is open on Christmas Eve.": {
    "es": "Un cliente pregunta si una tienda de regalos costera abre en Nochebuena.",
    "fr": "Un client demande si une boutique en bord de mer ouvre la veille de Noël.",
    "pt-BR": "Um cliente pergunta se uma loja de presentes no litoral abre na véspera de Natal.",
    "de": "Ein Kunde fragt einen Geschenkeladen am Meer, ob er an Heiligabend geöffnet hat."
  },
  "Answer five questions to see your score and first recommendation.": {
    "es": "Responde cinco preguntas para ver tu puntuación y una primera recomendación.",
    "fr": "Répondez à cinq questions pour obtenir votre score et un premier conseil.",
    "pt-BR": "Responda a cinco perguntas para ver sua pontuação e uma primeira recomendação.",
    "de": "Beantworte fünf Fragen für deine Punktzahl und eine erste Empfehlung."
  },
  "What type of business do you run?": {
    "es": "¿Qué tipo de negocio tienes?",
    "fr": "Quel type d’entreprise dirigez-vous ?",
    "pt-BR": "Que tipo de negócio você tem?",
    "de": "Was für ein Unternehmen führst du?"
  },
  "Service business": {
    "es": "Empresa de servicios",
    "fr": "Entreprise de services",
    "pt-BR": "Empresa de serviços",
    "de": "Dienstleistungsunternehmen"
  },
  "Local business": {
    "es": "Negocio local",
    "fr": "Commerce de proximité",
    "pt-BR": "Negócio local",
    "de": "Lokales Geschäft"
  },
  "E-commerce": {
    "es": "Comercio electrónico",
    "fr": "Commerce en ligne",
    "pt-BR": "Comércio eletrônico",
    "de": "Onlinehandel"
  },
  "Multi-location": {
    "es": "Varias sucursales",
    "fr": "Plusieurs établissements",
    "pt-BR": "Várias unidades",
    "de": "Mehrere Standorte"
  },
  "How big is your team?": {
    "es": "¿Cuántas personas hay en tu equipo?",
    "fr": "Combien de personnes compte votre équipe ?",
    "pt-BR": "Quantas pessoas há na sua equipe?",
    "de": "Wie groß ist dein Team?"
  },
  "Just me": {
    "es": "Solo yo",
    "fr": "Moi uniquement",
    "pt-BR": "Só eu",
    "de": "Nur ich"
  },
  "2–10 people": {
    "es": "De 2 a 10 personas",
    "fr": "2 à 10 personnes",
    "pt-BR": "2 a 10 pessoas",
    "de": "2–10 Personen"
  },
  "11–50 people": {
    "es": "De 11 a 50 personas",
    "fr": "11 à 50 personnes",
    "pt-BR": "11 a 50 pessoas",
    "de": "11–50 Personen"
  },
  "51+ people": {
    "es": "51 personas o más",
    "fr": "51 personnes ou plus",
    "pt-BR": "51 pessoas ou mais",
    "de": "Ab 51 Personen"
  },
  "What takes up the most time every week?": {
    "es": "¿Qué te quita más tiempo cada semana?",
    "fr": "Qu’est-ce qui vous prend le plus de temps chaque semaine ?",
    "pt-BR": "O que mais toma seu tempo toda semana?",
    "de": "Was kostet dich jede Woche am meisten Zeit?"
  },
  "Repetitive admin": {
    "es": "Tareas administrativas repetitivas",
    "fr": "Tâches administratives répétitives",
    "pt-BR": "Tarefas administrativas repetitivas",
    "de": "Wiederkehrende Büroarbeit"
  },
  "Customer questions": {
    "es": "Consultas de clientes",
    "fr": "Questions des clients",
    "pt-BR": "Dúvidas dos clientes",
    "de": "Kundenfragen"
  },
  "Marketing content": {
    "es": "Contenido de marketing",
    "fr": "Contenus marketing",
    "pt-BR": "Conteúdo de marketing",
    "de": "Marketinginhalte"
  },
  "A little of everything": {
    "es": "Un poco de todo",
    "fr": "Un peu de tout",
    "pt-BR": "Um pouco de tudo",
    "de": "Von allem etwas"
  },
  "Where are you losing the most opportunities?": {
    "es": "¿Dónde pierdes más oportunidades?",
    "fr": "Où perdez-vous le plus d’occasions ?",
    "pt-BR": "Onde você perde mais oportunidades?",
    "de": "Wo gehen dir die meisten Chancen verloren?"
  },
  "Finding new leads": {
    "es": "Encontrar clientes potenciales",
    "fr": "Trouver de nouveaux prospects",
    "pt-BR": "Encontrar clientes em potencial",
    "de": "Neue Interessenten finden"
  },
  "Following up": {
    "es": "Dar seguimiento",
    "fr": "Relancer les prospects",
    "pt-BR": "Retomar contatos",
    "de": "Bei Interessenten nachfassen"
  },
  "Internal workflows": {
    "es": "Procesos internos",
    "fr": "Processus internes",
    "pt-BR": "Processos internos",
    "de": "Interne Abläufe"
  },
  "Several areas": {
    "es": "Varias áreas",
    "fr": "Plusieurs domaines",
    "pt-BR": "Várias áreas",
    "de": "Mehrere Bereiche"
  },
  "What would you most like AI to improve first?": {
    "es": "¿Qué te gustaría mejorar primero con IA?",
    "fr": "Que souhaitez-vous améliorer en premier avec l’IA ?",
    "pt-BR": "O que você quer melhorar primeiro com IA?",
    "de": "Was möchtest du zuerst mit KI verbessern?"
  },
  "Sales & follow-up": {
    "es": "Ventas y seguimiento",
    "fr": "Ventes et relances",
    "pt-BR": "Vendas e acompanhamento",
    "de": "Vertrieb und Nachfassen"
  },
  "Automation": {
    "es": "Automatización",
    "fr": "Automatisation",
    "pt-BR": "Automação",
    "de": "Automatisierung"
  },
  "Marketing & content": {
    "es": "Marketing y contenido",
    "fr": "Marketing et contenu",
    "pt-BR": "Marketing e conteúdo",
    "de": "Marketing und Inhalte"
  },
  "Customer care": {
    "es": "Atención al cliente",
    "fr": "Service client",
    "pt-BR": "Atendimento ao cliente",
    "de": "Kundenservice"
  },
  "A full AI makeover": {
    "es": "Una transformación integral con IA",
    "fr": "Une transformation globale avec l’IA",
    "pt-BR": "Uma transformação completa com IA",
    "de": "Eine umfassende Umstellung mit KI"
  },
  "Question": {
    "es": "Pregunta",
    "fr": "Question",
    "pt-BR": "Pergunta",
    "de": "Frage"
  },
  "Back": {
    "es": "Atrás",
    "fr": "Retour",
    "pt-BR": "Voltar",
    "de": "Zurück"
  },
  "See my AI Opportunity Score": {
    "es": "Ver mi puntuación",
    "fr": "Voir mon score",
    "pt-BR": "Ver minha pontuação",
    "de": "Meine Punktzahl anzeigen"
  },
  "Email address": {
    "es": "Correo electrónico",
    "fr": "Adresse e-mail",
    "pt-BR": "E-mail",
    "de": "E-Mail-Adresse"
  },
  "Open My Full AI Wave Report": {
    "es": "Abrir mi informe completo",
    "fr": "Ouvrir mon rapport complet",
    "pt-BR": "Abrir meu relatório completo",
    "de": "Meinen vollständigen Bericht öffnen"
  },
  "Saving...": {
    "es": "Guardando…",
    "fr": "Enregistrement…",
    "pt-BR": "Salvando…",
    "de": "Wird gespeichert…"
  },
  "Your score": {
    "es": "Tu puntuación",
    "fr": "Votre score",
    "pt-BR": "Sua pontuação",
    "de": "Deine Punktzahl"
  },
  "Your full report is in English.": {
    "es": "El informe completo está en inglés.",
    "fr": "Le rapport complet est en anglais.",
    "pt-BR": "O relatório completo está em inglês.",
    "de": "Der vollständige Bericht ist auf Englisch."
  },
  "Episodes": {
    "es": "Episodios",
    "fr": "Épisodes",
    "pt-BR": "Episódios",
    "de": "Folgen"
  },
  "Products": {
    "es": "Productos",
    "fr": "Produits",
    "pt-BR": "Produtos",
    "de": "Produkte"
  },
  "Packages": {
    "es": "Paquetes",
    "fr": "Formules",
    "pt-BR": "Pacotes",
    "de": "Pakete"
  },
  "Our Journey": {
    "es": "Nuestra historia",
    "fr": "Notre histoire",
    "pt-BR": "Nossa história",
    "de": "Unsere Geschichte"
  },
  "Members": {
    "es": "Miembros",
    "fr": "Membres",
    "pt-BR": "Membros",
    "de": "Mitglieder"
  },
  "Agencies, contractors, consulting, professional services": {
    "es": "Agencias, contratistas, consultoría y servicios profesionales",
    "fr": "Agences, artisans, conseil et services professionnels",
    "pt-BR": "Agências, empreiteiros, consultoria e serviços profissionais",
    "de": "Agenturen, Handwerk, Beratung und weitere Dienstleistungen"
  },
  "Retail, restaurant, salon, home services and more": {
    "es": "Tiendas, restaurantes, salones y servicios a domicilio",
    "fr": "Commerces, restaurants, salons et services à domicile",
    "pt-BR": "Lojas, restaurantes, salões e serviços em domicílio",
    "de": "Läden, Restaurants, Salons und haushaltsnahe Dienste"
  },
  "Online store or product-based business": {
    "es": "Tienda en línea o negocio de productos",
    "fr": "Boutique en ligne ou vente de produits",
    "pt-BR": "Loja virtual ou venda de produtos",
    "de": "Onlineshop oder Produktverkauf"
  },
  "Several teams, branches, or locations": {
    "es": "Varios equipos, sucursales o locales",
    "fr": "Plusieurs équipes, agences ou sites",
    "pt-BR": "Várias equipes, filiais ou unidades",
    "de": "Mehrere Teams, Filialen oder Standorte"
  },
  "Founder or solo operator": {
    "es": "Trabajo por mi cuenta",
    "fr": "Je travaille à mon compte",
    "pt-BR": "Trabalho por conta própria",
    "de": "Ich arbeite allein"
  },
  "Small team with multiple hats": {
    "es": "Equipo pequeño con varias funciones",
    "fr": "Petite équipe polyvalente",
    "pt-BR": "Equipe pequena com várias funções",
    "de": "Kleines Team mit vielen Aufgaben"
  },
  "Growing operation": {
    "es": "Negocio en crecimiento",
    "fr": "Entreprise en croissance",
    "pt-BR": "Negócio em crescimento",
    "de": "Wachsendes Unternehmen"
  },
  "Larger team or organization": {
    "es": "Equipo u organización grande",
    "fr": "Grande équipe ou organisation",
    "pt-BR": "Equipe ou organização maior",
    "de": "Größeres Team oder Unternehmen"
  },
  "Copying, updating, sorting, reporting, handoffs": {
    "es": "Copiar, actualizar, clasificar, informar y delegar",
    "fr": "Copie, mises à jour, tri, rapports et transmission",
    "pt-BR": "Copiar, atualizar, organizar, relatar e repassar tarefas",
    "de": "Kopieren, Aktualisieren, Sortieren, Berichte und Übergaben"
  },
  "FAQs, support requests, status updates": {
    "es": "Preguntas frecuentes, solicitudes de ayuda y novedades",
    "fr": "Questions fréquentes, assistance et suivi",
    "pt-BR": "Perguntas frequentes, suporte e atualizações",
    "de": "Häufige Fragen, Support und Statusmeldungen"
  },
  "Posts, emails, campaigns, creative production": {
    "es": "Publicaciones, correos, campañas y diseño",
    "fr": "Publications, e-mails, campagnes et création",
    "pt-BR": "Posts, e-mails, campanhas e produção criativa",
    "de": "Beiträge, E-Mails, Kampagnen und Gestaltung"
  },
  "Several recurring tasks are eating the week": {
    "es": "Varias tareas recurrentes ocupan la semana",
    "fr": "Plusieurs tâches récurrentes occupent la semaine",
    "pt-BR": "Várias tarefas repetidas tomam a semana",
    "de": "Mehrere Routineaufgaben füllen die Woche"
  },
  "Not enough qualified opportunities coming in": {
    "es": "Llegan pocos contactos que encajan",
    "fr": "Trop peu de prospects qualifiés",
    "pt-BR": "Poucos contatos com potencial de compra",
    "de": "Zu wenige passende Anfragen"
  },
  "Good leads go quiet or wait too long": {
    "es": "Los contactos pierden interés o esperan demasiado",
    "fr": "Les prospects attendent trop ou cessent de répondre",
    "pt-BR": "Bons contatos somem ou esperam demais",
    "de": "Interessenten springen ab oder warten zu lange"
  },
  "Slow processes and manual bottlenecks": {
    "es": "Procesos lentos y bloqueos manuales",
    "fr": "Processus lents et blocages manuels",
    "pt-BR": "Processos lentos e gargalos manuais",
    "de": "Langsame Prozesse und manuelle Engpässe"
  },
  "More than one major leak needs attention": {
    "es": "Hay varios problemas importantes",
    "fr": "Plusieurs points de blocage à résoudre",
    "pt-BR": "Há mais de um problema importante",
    "de": "Mehrere Engpässe brauchen Aufmerksamkeit"
  },
  "Respond faster and convert more opportunities": {
    "es": "Responder antes y cerrar más ventas",
    "fr": "Répondre plus vite et conclure plus de ventes",
    "pt-BR": "Responder mais rápido e fechar mais vendas",
    "de": "Schneller antworten und mehr Abschlüsse erzielen"
  },
  "Remove repetitive work and connect systems": {
    "es": "Eliminar tareas repetitivas y conectar sistemas",
    "fr": "Supprimer les tâches répétitives et relier les outils",
    "pt-BR": "Eliminar tarefas repetitivas e conectar sistemas",
    "de": "Routinearbeit reduzieren und Systeme verbinden"
  },
  "Create and distribute better content": {
    "es": "Crear y distribuir mejores contenidos",
    "fr": "Créer et diffuser de meilleurs contenus",
    "pt-BR": "Criar e distribuir conteúdo melhor",
    "de": "Bessere Inhalte erstellen und verbreiten"
  },
  "Answer routine questions and improve service": {
    "es": "Responder preguntas frecuentes y mejorar la atención",
    "fr": "Répondre aux questions courantes et améliorer le service",
    "pt-BR": "Responder a perguntas comuns e melhorar o atendimento",
    "de": "Routinefragen beantworten und Service verbessern"
  },
  "Several areas could benefit at once": {
    "es": "Varias áreas podrían beneficiarse a la vez",
    "fr": "Plusieurs domaines pourraient en bénéficier",
    "pt-BR": "Várias áreas podem se beneficiar de uma vez",
    "de": "Mehrere Bereiche könnten gleichzeitig profitieren"
  }
};
export function translate(language: Language, value: string) {
  return language === "en" ? value : copy[value]?.[language] ?? value;
}
