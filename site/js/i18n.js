// Interface language. The HTML is written in English and stays the source of truth; French is a dictionary keyed by
// the exact English text. Text nodes and a few attributes are swapped in place (and swapped back), so adding a
// language means adding one dictionary. Documents (install guide, versions) are separate files per language.

export const LANGS = ['en', 'fr'];

export const FR = {
  // header and footer
  'Skip to content': 'Aller au contenu',
  'Studio': 'Studio',
  'Install': 'Installer',
  'Versions': 'Versions',
  'Language': 'Langue',
  'Switch between light and dark interface': "Basculer l'interface entre clair et sombre",
  'Runs entirely in your browser: your logo, colours and texts are never uploaded. MIT licensed.': "Tout se passe dans votre navigateur : logo, couleurs et textes ne sont jamais envoyés. Licence MIT.",
  'Sponsor this project': 'Soutenir le projet',
  'Not affiliated with the Keycloak project.': 'Sans lien avec le projet Keycloak.',
  // rail
  'Theme settings': 'Réglages du thème',
  'Keycloak': 'Keycloak',
  'Starting points': 'Points de départ',
  'Settings groups': 'Groupes de réglages',
  'Brand': 'Marque', 'Colour': 'Couleur', 'Shape': 'Forme', 'Layout': 'Disposition', 'Words': 'Textes', 'Code': 'Code',
  'Slate': 'Ardoise', 'Forest': 'Forêt', 'Plum': 'Prune', 'Paper': 'Papier', 'Night': 'Nuit',
  'Logo': 'Logo',
  'Choose image': 'Choisir une image',
  'Remove': 'Retirer',
  'PNG, JPEG or WebP. Drop a file here or choose one. It replaces the realm name above the card.': "PNG, JPEG ou WebP. Déposez un fichier ici ou choisissez-en un. Il remplace le nom du realm au-dessus de la carte.",
  'Logo for dark mode': 'Logo pour le mode sombre',
  'Optional. Shown with the dark palette; without it the main logo is used.': "Facultatif. Affiché avec la palette sombre ; sans lui, le logo principal est utilisé.",
  'Browser tab icon': "Icône de l'onglet",
  'A square PNG, 64 pixels or more. It is resized for you.': "Un PNG carré, 64 pixels ou plus. Il est redimensionné pour vous.",
  'Logo height': 'Hauteur du logo',
  'Show the realm name when there is no logo': "Afficher le nom du realm quand il n'y a pas de logo",
  'Hide the language selector': 'Masquer le sélecteur de langue',
  'Realm name in the preview': "Nom du realm dans l'aperçu",
  "Only changes the preview. Keycloak shows the realm's own display name.": "Ne change que l'aperçu. Keycloak affiche le nom d'affichage du realm.",
  'Base theme': 'Thème de base',
  'PatternFly 5, Keycloak 24 and later': 'PatternFly 5, Keycloak 24 et suivants',
  'classic, every Keycloak version': 'classique, toutes les versions de Keycloak',
  'Theme name': 'Nom du thème',
  'The folder name and what you pick in the Admin Console. Lowercase letters, digits and dashes.': "Le nom du dossier, et ce que vous choisissez dans la console d'administration. Minuscules, chiffres et tirets.",
  'Colour scheme': 'Schéma de couleurs',
  "Follow the visitor's system": 'Suivre le système du visiteur',
  'Always light': 'Toujours clair',
  'Always dark': 'Toujours sombre',
  'Give visitors a light/dark switch': 'Proposer un interrupteur clair/sombre aux visiteurs',
  'Switch position': "Position de l'interrupteur",
  'Top, end': 'Haut, fin', 'Top, start': 'Haut, début', 'Bottom, end': 'Bas, fin', 'Bottom, start': 'Bas, début',
  'Follows the system until a visitor clicks it, then remembers their choice.': "Suit le système jusqu'au premier clic du visiteur, puis retient son choix.",
  'Light palette': 'Palette claire', 'Dark palette': 'Palette sombre',
  'Accent': 'Accent', 'Page': 'Page', 'Card': 'Carte', 'Text': 'Texte', 'Quiet text': 'Texte discret', 'Lines': 'Traits',
  'Page background': 'Fond de page',
  'Solid colour': 'Couleur unie', 'Gradient': 'Dégradé', 'Image': 'Image',
  'Gradient end': 'Fin du dégradé', 'Angle': 'Angle',
  'Dim the image': "Assombrir l'image",
  'JPEG, PNG or WebP. Drop a file here or choose one. Large photos are resized to 1920 pixels wide and compressed, so the sign-in page stays quick.': "JPEG, PNG ou WebP. Déposez un fichier ici ou choisissez-en un. Les grandes photos sont réduites à 1920 pixels de large et compressées, pour que la page de connexion reste rapide.",
  'Centred card': 'Carte centrée',
  'Panel on the right, background on the left': 'Panneau à droite, fond à gauche',
  'Border': 'Bordure', 'Inner spacing': 'Espacement intérieur',
  'Message banner': 'Bandeau de message', 'Banner style': 'Style du bandeau', 'Outline': 'Contour', 'Solid': 'Plein',
  'Warnings, errors and success messages above the form. Open One-time code or New password to see one.': "Avertissements, erreurs et succès au-dessus du formulaire. Ouvrez Code à usage unique ou Nouveau mot de passe pour en voir un.",
  'Let visitors collapse a banner': 'Laisser les visiteurs réduire un bandeau',
  'Tooltip': 'Info-bulle', 'Tooltip style': "Style de l'info-bulle", 'Inverse': 'Inversé', 'Accent': 'Accent',
  'Show a sample tooltip in the preview': "Afficher un exemple d'info-bulle dans l'aperçu",
  'Preview only. Keycloak shows tooltips on hover, so none is visible by default.': "Aperçu uniquement. Keycloak affiche les info-bulles au survol : aucune n'est visible par défaut.",
  'Sample tooltip': "Exemple d'info-bulle", 'Show message': 'Afficher le message', 'Collapse message': 'Réduire le message',
  'Sections': 'Sections', 'Gradient end colour': 'Couleur de fin du dégradé', 'Gradient end hex': 'Valeur hexadécimale de fin du dégradé',
  'Desktop preview': "Aperçu ordinateur", 'Mobile preview': 'Aperçu mobile',
  "These are Keycloak's real sign-in pages, captured from": "Ce sont les vraies pages de connexion de Keycloak, capturées depuis",
  ', with your theme laid over them. Keycloak renders the same markup when the theme is installed.': ', avec votre thème appliqué dessus. Keycloak produit le même balisage une fois le thème installé.',
  'Could not save the design in this browser: it lasts until you close the page. Use Save design (.json) to keep it.': "Impossible d'enregistrer la conception dans ce navigateur : elle dure jusqu'à la fermeture de la page. Utilisez Enregistrer la conception (.json) pour la garder.",
  'Start over? Your current design will be lost.': 'Recommencer ? Votre conception actuelle sera perdue.',
  'Keycloak {v} has no keycloak.v2 theme: switched to the classic base.': "Keycloak {v} n'a pas de thème keycloak.v2 : base classique choisie.",
  'Pages in the preview were captured from Keycloak {v}.': "Les pages de l'aperçu ont été capturées sur Keycloak {v}.",
  'Start over with the default design': 'Recommencer avec la conception par défaut',
  'Drafts': 'Brouillons', 'Draft name': 'Nom du brouillon', 'Draft name (optional)': 'Nom du brouillon (facultatif)', 'Save draft': 'Enregistrer un brouillon',
  'Keep a snapshot of this design in this browser': 'Garder un instantané de cette conception dans ce navigateur',
  'Kept in this browser only, up to 10. Loading a draft replaces the design you are editing.': 'Conservés dans ce navigateur uniquement, 10 au maximum. Charger un brouillon remplace la conception en cours.',
  'Load': 'Charger', 'Delete': 'Supprimer', 'No drafts yet.': 'Aucun brouillon pour le moment.',
  'Draft saved: {n}': 'Brouillon enregistré : {n}', 'Draft loaded: {n}': 'Brouillon chargé : {n}',
  'Load this draft? The design you are editing will be replaced.': 'Charger ce brouillon ? La conception en cours sera remplacée.',
  'Could not save the draft: the browser storage is full or blocked. Delete a draft or use Save design (.json).': "Impossible d'enregistrer le brouillon : le stockage du navigateur est plein ou bloqué. Supprimez un brouillon ou utilisez Enregistrer la conception (.json).",
  'That design is too large to keep as a draft.': 'Cette conception est trop volumineuse pour un brouillon.',
  'Corner radius': 'Arrondi des coins', 'Card width': 'Largeur de la carte', 'Card shadow': 'Ombre de la carte',
  'None': 'Aucune', 'Soft': 'Douce', 'Strong': 'Forte',
  'Typeface': 'Police',
  'System font stacks only: nothing is downloaded when someone signs in.': "Polices système uniquement : rien n'est téléchargé quand quelqu'un se connecte.",
  'Move and resize parts of the page. Switch on Edit layout above the preview to drag them, or type exact values here. Desktop and mobile are set separately.': "Déplacez et redimensionnez des éléments de la page. Activez Modifier la disposition au-dessus de l'aperçu pour les faire glisser, ou saisissez des valeurs exactes ici. Ordinateur et mobile se règlent séparément.",
  "Reset this device's layout": 'Réinitialiser la disposition de cet appareil',
  'Device to edit': 'Appareil à modifier',
  'Reword the texts for this language. Leave a box empty to keep Keycloak\'s own wording, shown in grey. Other languages are not touched.': "Reformulez les textes de cette langue. Laissez un champ vide pour garder la formulation de Keycloak, affichée en gris. Les autres langues ne sont pas modifiées.",
  'The preview has no page in this language: the words still go into the download.': "L'aperçu n'a pas de page dans cette langue : les textes sont tout de même inclus dans le téléchargement.",
  'Extra CSS': 'CSS supplémentaire',
  'Added last, so it wins. Applies to the preview and to the download.': "Ajouté en dernier, il l'emporte. S'applique à l'aperçu et au téléchargement.",
  'Generated theme.css': 'theme.css généré',
  'Save design (.json)': 'Enregistrer la conception (.json)',
  'Open design': 'Ouvrir une conception',
  'Start over': 'Recommencer',
  // stage
  'Preview': 'Aperçu',
  'Page to preview': 'Page à prévisualiser',
  'Edit layout': 'Modifier la disposition',
  'Preview language': "Langue de l'aperçu",
  'Devices': 'Appareils', 'Both': 'Les deux', 'Desktop': 'Ordinateur', 'Mobile': 'Mobile',
  'Preview colour scheme': "Schéma de couleurs de l'aperçu", 'System': 'Système', 'Light': 'Clair', 'Dark': 'Sombre',
  'Sign in': 'Connexion', 'Sign-in error': 'Erreur de connexion', 'Register': 'Inscription', 'Forgot password': 'Mot de passe oublié',
  'New password': 'Nouveau mot de passe', 'One-time code': 'Code à usage unique', 'Update profile': 'Mise à jour du profil', 'Terms': 'Conditions',
  'Sign out': 'Déconnexion', 'Error': 'Erreur',
  'Download': 'Téléchargement',
  'Download theme folder (.zip)': 'Télécharger le dossier du thème (.zip)',
  'Download provider JAR (.jar)': 'Télécharger le JAR provider (.jar)',
  'How to install': "Comment l'installer",
  // dynamic strings (used through t())
  'a real server': 'un vrai serveur',
  'That file type is not supported.': "Ce type de fichier n'est pas pris en charge.",
  'The file could not be read.': 'Le fichier est illisible.',
  'That image is too large, even after resizing.': 'Cette image est trop lourde, même après réduction.',
  'That image could not be used.': "Cette image n'a pas pu être utilisée.",
  'That file is not a saved design.': "Ce fichier n'est pas une conception enregistrée.",
  'reworded texts': 'textes modifiés',
  'logo': 'logo',
  'layout': 'disposition',
  'Nothing selected': 'Rien de sélectionné',
  'Position and size': 'Position et taille',
  'Reset': 'Réinitialiser',
  'width': 'largeur', 'height': 'hauteur', 'scale': 'échelle',
  'Logo ': 'Logo ',
  'This theme is always dark (Colour tab)': 'Ce thème est toujours sombre (onglet Couleur)', 'This theme is always light (Colour tab)': 'Ce thème est toujours clair (onglet Couleur)',
  'Page title': 'Titre de la page', 'Form': 'Formulaire', 'Social sign-in': 'Connexion sociale', 'Register link': "Lien d'inscription", 'Language selector': 'Sélecteur de langue',
  'Below 4.5:1, the minimum for body text (WCAG AA)': 'Sous 4,5:1, le minimum pour le texte courant (WCAG AA)',
  'Meets WCAG AA (4.5:1)': 'Respecte WCAG AA (4,5:1)',
};

const DICTS = { fr: FR };
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
const originals = new WeakMap(); // node or element -> { text } | { attr: value }
let lang = 'en';

export const getLang = () => lang;

export function t(s) {
  const d = DICTS[lang];
  return (d && d[s]) || s;
}

function swapText(node) {
  const orig = originals.get(node) ?? node.nodeValue;
  const trimmed = orig.trim();
  if (!trimmed) return;
  originals.set(node, orig);
  const d = DICTS[lang];
  node.nodeValue = d && d[trimmed] ? orig.replace(trimmed, d[trimmed]) : orig;
}

function swapAttrs(el) {
  const saved = originals.get(el) ?? {};
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    if (!(a in saved)) saved[a] = el.getAttribute(a);
    const d = DICTS[lang];
    el.setAttribute(a, d && d[saved[a]] ? d[saved[a]] : saved[a]);
  }
  originals.set(el, saved);
}

// Re-translates a subtree. Call after inserting generated markup.
export function translate(root = document.body) {
  // data-no-i18n marks data that only looks like interface text (Keycloak's own wording, status lines).
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && n.hasAttribute('data-no-i18n') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.currentNode; n; n = walker.nextNode()) {
    if (n.nodeType === 3) { if (n.parentElement && !['SCRIPT', 'STYLE', 'PRE', 'CODE'].includes(n.parentElement.tagName)) swapText(n); }
    else if (n.nodeType === 1) swapAttrs(n);
  }
}

export function setLang(next) {
  lang = LANGS.includes(next) ? next : 'en';
  document.documentElement.lang = lang;
  translate(document.body);
  document.title = lang === 'fr' ? 'Keycloak Theme Studio : concevoir, prévisualiser et installer un thème de connexion' : 'Keycloak Theme Studio: design, preview and install a login theme';
}

export function detect() {
  try { const s = localStorage.getItem('kts-lang'); if (LANGS.includes(s)) return s; } catch { /* ignore */ }
  return (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
}
export function remember(l) { try { localStorage.setItem('kts-lang', l); } catch { /* ignore */ } }
