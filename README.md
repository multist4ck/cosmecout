# CosméCoût

**Calculatrice web de coût de revient, de marge et de prix cible pour les professionnels de la cosmétique.**

CosméCoût permet à un **fabricant** de chiffrer un lot à partir de sa formule et à un **commerçant** de chiffrer un achat à partir d’un devis fournisseur ou marque blanche. Les deux modes partagent exactement les mêmes indicateurs hors taxes (HT) afin de comparer deux tailles de lot, deux fournisseurs ou une fabrication interne face à une marque blanche.

- **Démo** — [Essayer CosméCoût dans Google AI Studio](https://cosmecout.ai.studio/)
- **Site officiel** — [CosmeSolutions, laboratoire cosmétique au Maroc](https://cosmesolutions.ma/)
- **Stack** : Vue 3 · Vite 8 · TypeScript · Tailwind CSS v4 · Arithmétique rationnelle `BigInt` sans dépendance
- **Confidentialité** : 100 % côté navigateur, en mémoire de session uniquement (aucun serveur applicatif, compte, base de données, clé API, service Gemini ni télémétrie)

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Formules de calcul](#formules-de-calcul)
- [Démarrage rapide](#démarrage-rapide)
- [Scripts disponibles](#scripts-disponibles)
- [Cas de recette vérifiés](#cas-de-recette-vérifiés)
- [Architecture du dépôt](#architecture-du-dépôt)
- [Intégration WordPress (`[cosmecout]`)](#intégration-wordpress-cosmecout)
- [Charte visuelle CosmeSolutions](#charte-visuelle-cosmesolutions)
- [Publication, données privées et licence](#publication-données-privées-et-licence)

---

## Fonctionnalités

- **Deux scénarios A et B** : scénario B facultatif, bouton **Dupliquer A dans B**, chaque scénario disposant de son propre mode (**Fabricant** ou **Commerçant**).
- **Devise commune HT** : `MAD (DH)` par défaut, ainsi que `EUR (€)` et `USD ($)` (changement de libellé sans taux de change ni conversion des montants).
- **Mode Fabricant (Formule)** :
  - Poids du lot brut en `g` ou `kg` (résultats strictement équivalents pour `10 kg` et `10 000 g`).
  - Lignes d’ingrédients dynamiques avec contrôle exact du total à `100 %` en entiers à 4 décimales, affichage de l’écart exact et raccourci **QSP 100 %** sur la première ligne.
  - Pertes de production (`0 %` inclus à `100 %` exclu), contenance nette en `g`, unités estimées ou unités vendables réelles saisies après production (en distinguant case vide et `0`).
  - Emballages imputés au lot (rebuts compris), main-d’œuvre et autres frais HT.
- **Mode Commerçant (Devis)** :
  - Quantité commandée, prix unitaire HT fournisseur, minimum de commande facultatif (signalé en **Simulation** si la quantité est inférieure au minimum), unités non vendables, transport, étiquetage et autres frais HT.
- **Vente, marge et prix cible** :
  - Prix de vente HT et marge cible facultatifs, commission (`%` du PV HT) et frais fixes par unité vendue.
  - Arrondi déterministe du prix cible **au centime supérieur** si nécessaire pour atteindre la marge cible.
  - Alerte explicite **Perte par vente** pour les marges négatives et contrôle de compatibilité `commission + marge cible < 100 %`.
- **Comparaison A / B & Export CSV** :
  - Tableau comparatif sur ordinateur et cartes empilées sur mobile avec colonne **Écart (B − A)** (en devise, unités ou points de pourcentage `pts`).
  - Export CSV **UTF-8 avec BOM**, séparateur `;`, virgule décimale, neutralisation des cellules texte susceptibles d’être interprétées comme formules de tableur tout en conservant le signe des résultats numériques.
- **Prise en main immédiate** :
  - Bouton **Charger un exemple** pour tester instantanément le mode Fabricant ou Commerçant, sélecteur d’exemples comparatifs A / B et section interactive **Mode d’emploi**.

---

## Formules de calcul

### Mode Fabricant

- `quantité_kg = poids_brut_kg × part / 100` et `coût_ingrédient = quantité_kg × prix_kg`
- `masse_nette_g = poids_brut_g × (1 − taux_perte)`
- `unités_estimées = partie_entière(masse_nette_g ÷ contenance_g)` *(remplacées par les unités vendables réelles si saisies)*
- `coût_du_lot = somme(coûts_ingrédients) + emballages_imputés × prix_emballage + main_d_œuvre + autres_frais`
- `coût_unitaire = coût_du_lot ÷ unités_vendables` *(si `unités_vendables > 0`)*

### Mode Commerçant

- `coût_de_la_commande = quantité_commandée × prix_fournisseur + transport + étiquetage + autres_frais`
- `unités_vendables = quantité_commandée − unités_non_vendables`
- `coût_rendu_unitaire = coût_de_la_commande ÷ unités_vendables` *(si `unités_vendables > 0`)*

### Vente et marge (communs aux deux modes)

| Indicateur | Formule |
|---|---|
| Commission par unité | `prix_HT × taux_commission` |
| Marge par unité HT | `prix_HT × (1 − taux_commission) − frais_fixes − coût_unitaire` |
| Taux de marge sur PV HT | `(marge_par_unité ÷ prix_HT) × 100` |
| Prix cible HT | `(coût_unitaire + frais_fixes) ÷ (1 − taux_commission − taux_marge_cible)` *(arrondi au centime supérieur)* |

---

## Démarrage rapide

### Prérequis

- **Node.js** : `>= 20.18.0` (testé avec Node `22.x` LTS)
- **npm** (ou `bun` avec le fichier `bun.lock` fourni)

### Lancer en local

```bash
git clone <URL_DU_DEPOT>
cd <NOM_DU_DEPOT>
npm ci
npm run dev
```

L’application est disponible sur `http://localhost:3000`.

---

## Scripts disponibles

| Commande | Action |
|---|---|
| `npm run dev` | Démarre le serveur de développement Vite sur le port `3000` |
| `npm test` | Exécute les 17 tests automatisés (`tests/calculator.test.ts`) avec Node Test Runner |
| `npm run lint` | Lance la vérification TypeScript (`tsc --noEmit`) |
| `npm run build` | Compile l’application web statique autonome dans `dist/` (`base: './'`) |
| `npm run preview` | Prévisualise la build de production statique sur le port `3000` |
| `npm run build:wp` | Compile le bundle JS/CSS WordPress dans `wordpress/cosmecout-plugin/assets/` |
| `npm run clean` | Supprime `dist/` et `wordpress/cosmecout-plugin/assets/` |

---

## Cas de recette vérifiés

La suite `tests/calculator.test.ts` couvre l’ensemble des cas de recette du cahier des charges, dont :

- **Ingrédient** : `10 kg`, `5 %`, `80 DH/kg` → `500 g` et `40,00 DH`
- **Lot fabricant** : `10 kg`, `5 % + 95 %` à `80 DH/kg`, pertes `5 %`, pot `100 g`, `100` emballages à `2 DH`, main-d’œuvre `100 DH`, autres frais `40 DH` → `95 pots`, `1 140,00 DH`, `12,00 DH/pot`
- **Comparaison Devis A vs B** : `500 × 20 DH + 600 DH` (`10 600,00 DH`, `21,20 DH/u.`) vs `1 000 × 16 DH + 600 DH` (`16 600,00 DH`, `16,60 DH/u.`) → écarts `B − A` de `+6 000,00 DH` et `−4,60 DH/u.`
- **Devis complet vérifié** : `500 × 20 DH`, transport `600 DH`, étiquetage `600 DH`, PV `40 DH HT`, commission `10 %`, frais fixes `0`, marge cible `40 %` → `11 200,00 DH`, `22,40 DH/u.`, marge `13,60 DH` (`34,00 %`), prix cible `44,80 DH`
- **Arrondi au centime supérieur** : coût unitaire `10 DH`, frais fixes `1 DH`, commission `10 %`, cible `30 %` → `18,34 DH`
- **Cas limites** : marge négative (`−3,20 DH` / `−16,00 %`), taux incompatibles (`30 % + 70 %`), formule incomplète (`99,9 %`), zéro unité vendable, simulation MOQ, numérateur nul, et neutralisation de formules CSV.

---

## Architecture du dépôt

```text
.
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts               # Build web statique autonome (compatible sous-chemin)
├── vite.wp.config.ts            # Build IIFE JS/CSS pour le plugin WordPress
├── src/
│   ├── core/                    # Logique métier pure indépendante de Vue
│   │   ├── decimal.ts           # Arithmétique rationnelle exacte BigInt & parseurs stricts
│   │   ├── types.ts             # Contrats TypeScript
│   │   ├── calculator.ts        # Calculs Fabricant, Commerçant, Marge & Comparateur A/B
│   │   ├── csvExport.ts         # Export CSV UTF-8 BOM + protection formules tableur
│   │   └── presets.ts           # Exemples fictifs (Fabricant, Commerçant, A/B)
│   ├── components/
│   │   ├── AppHeader.vue
│   │   ├── FabricantForm.vue
│   │   ├── CommercantForm.vue
│   │   ├── SalesPricingForm.vue
│   │   ├── ResultsSummary.vue
│   │   ├── ComparisonPanel.vue
│   │   └── TutorialSection.vue
│   ├── styles/
│   │   └── theme.css            # Variables visuelles CosmeSolutions isolées sur .cosmecout-root
│   ├── App.vue
│   ├── index.css
│   ├── main.ts                  # Entrée web autonome
│   └── wp-entry.ts              # Entrée widget WordPress ([cosmecout])
├── tests/
│   └── calculator.test.ts       # 17 tests automatisés
└── wordpress/
    └── cosmecout-plugin/
        ├── cosmecout.php        # Plugin WordPress du shortcode [cosmecout]
        ├── page-template.html   # Contenu HTML SEO pour /outils/calculateur-cout-revient-cosmetique/
        └── assets/              # Généré par npm run build:wp (cosmecout.js, cosmecout.css)
```

---

## Intégration WordPress (`[cosmecout]`)

### Produire le ZIP installable

1. Compilez les ressources embarquées :
   ```bash
   npm run build:wp
   ```
2. Vérifiez la présence de `wordpress/cosmecout-plugin/assets/cosmecout.js` et `wordpress/cosmecout-plugin/assets/cosmecout.css`.
3. Empaquetez le dossier du plugin :
   ```bash
   cd wordpress && zip -r ../cosmecout-plugin.zip cosmecout-plugin -x "*.DS_Store"
   ```
4. Dans WordPress : **Extensions → Ajouter → Téléverser une extension**, importez `cosmecout-plugin.zip` puis activez **CosméCoût — Calculatrice cosmétique**.
5. Publiez la page `/outils/calculateur-cout-revient-cosmetique/` avec le titre **« Calculateur de coût de revient cosmétique et de marge »** en reprenant le modèle HTML fourni dans `wordpress/cosmecout-plugin/page-template.html` (le shortcode `[cosmecout]` est placé près du titre, suivi des définitions, formules, exemples chiffrés et du lien vers ce dépôt).

### Vérifications restantes sur votre instance WordPress

*(Aucun serveur WordPress n’étant disponible dans l’environnement de build, ces contrôles restent à effectuer en environnement cible :)*

- Vérifier que `cosmecout.js` et `cosmecout.css` ne sont chargés que sur la page contenant `[cosmecout]`.
- Contrôler l’absence de conflit CSS entre le thème WordPress et `.cosmecout-root` sur ordinateur et mobile.
- Tester le fonctionnement sous le sous-chemin `/outils/calculateur-cout-revient-cosmetique/`.
- Si une démo publique est publiée, ajouter son adresse au README et remplacer `URL_DEPOT_GITHUB_A_REMPLACER` dans la page WordPress.
- Inclure la page au sitemap XML et vérifier son indexation dans Google Search Console.

---

## Charte visuelle CosmeSolutions

La référence en ligne `https://cosmesolutions.ai.studio/` n’étant pas accessible depuis l’environnement de build, les tokens visuels (`--cs-*` : couleurs, bordures, rayons et familles typographiques) sont centralisés dans `src/styles/theme.css` et portés sur `.cosmecout-root` afin de permettre un ajustement rapide et sans effet de bord sur WordPress.

---

## Publication, données privées et licence

- **Données confidentielles** : ne versionnez que les exemples fictifs fournis dans `src/core/presets.ts`. Gardez vos formules internes, tarifs réels et fichiers de configuration privés hors du dépôt.
- **Licence**. Le propriétaire du projet peut choisir les conditions de réutilisation du code.
